// Adaptive level test (computerised adaptive testing with item response theory).
//
// Instead of the same 15 questions for everyone, each answer moves the
// estimate of the learner's ability (θ, in logits) and the next question is
// the one that tells most at that ability: beginners get easy questions,
// strong learners climb quickly to B2/C1 questions. It stops when the
// estimate is precise enough (standard error ≤ 0.45) or after 24 questions.
//
// Model: 3-parameter logistic with the guessing floor fixed at 1/(options),
//   P(correct | θ) = c + (1 − c) / (1 + e^(−a(θ − b)))
// θ is estimated by EAP (the mean of the posterior over a grid, normal prior);
// the next item maximises Fisher information at θ (one of the top 3, at
// random, so learners don't all see the same questions).
//
// The difficulties b start from the level each question was written for and
// are then learned from real answers (calibration): for every item with
// enough answers, b is re-estimated by maximum a posteriori over a grid, with
// the learners' final θ held fixed and the written level as the prior. So the
// test gets more accurate the more people take it.
//
// POST /level-test/next  { answers: [{ id, choice (−1 = don't know) }] } → the next question, or the result
// POST /level-test/save  { userId, answers }           → saves a finished test (and its answers for calibration)
// GET  /users/:id/level-tests                          → the learner's past results
// GET  /level-test/model                               → how many items, how many learned from data

import express from "express";
import { addLevelTest, allTestResponses, itemParams, levelTests, saveItemParams, setStartChapter, testResponseCount, userExists } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { levels } from "./data/levels.js";
import { placement } from "./data/placement.js";
import { grammar } from "./data/grammar.js";
import { firstChapterOf } from "./data/chapters.js";

export const levelTestRouter = express.Router();

// Starting difficulty of each roadmap level (0 Starter … 6 C1), in logits.
const LEVEL_B = [-2.6, -1.6, -0.7, 0.1, 0.9, 1.8, 2.7];
const CUTS = LEVEL_B.slice(1).map((b, i) => (b + LEVEL_B[i]) / 2); // band edges between levels
const A = 1.3; // discrimination, the same for all items
const MIN_ITEMS = 10;
const MAX_ITEMS = 24;
const TARGET_SE = 0.45;
const GRID = Array.from({ length: 91 }, (_, i) => -4 + i * 0.1); // θ from −4 to 5
const PRIOR = { mean: 0, sd: 2 }; // wide, so strong learners aren't pulled down

// ---------- The item bank ----------

const PLACEMENT_B = { basics: -2.4, phase1: -1.4, phase2: -0.6 };
const GRAMMAR_LEVEL = { B1: 4, B2: 5, C1: 6 };

function buildBank() {
  const items = [];
  const seen = new Set();
  const add = (id, q, options, answer, b0, level, source) => {
    const key = q.toLowerCase().replace(/\s+/g, " ").trim();
    if (seen.has(key) || !Array.isArray(options) || options.length < 2 || !(answer >= 0 && answer < options.length)) return;
    seen.add(key);
    items.push({ id, q, options, answer, b0, level, source, c: 1 / options.length });
  };
  for (const l of levels)
    l.test.forEach((t, k) => add(`lv${l.id}-${k}`, t.q, t.options, t.answer, LEVEL_B[l.id] + (k - 4.5) * 0.04, l.id, `লেভেল টেস্ট (${l.code})`));
  placement.forEach((t, k) => add(`pl-${k}`, t.q, t.options, t.answer, PLACEMENT_B[t.section] ?? -1, t.section === "basics" ? 0 : t.section === "phase1" ? 1 : 2, "লেভেল টেস্ট"));
  for (const g of grammar) {
    const lv = GRAMMAR_LEVEL[g.level];
    if (lv == null || g.day || g.area === "writing") continue;
    g.quiz.forEach((t, k) => add(`g-${g.slug}-${k}`, t.q, t.options, t.answer, LEVEL_B[lv] + (k - 1) * 0.1, lv, `Grammar: ${g.title}`));
  }
  return items;
}
const BANK = buildBank();
const BY_ID = new Map(BANK.map((i) => [i.id, i]));

// Learned difficulties (item id → b), loaded from the database on first use.
const learned = new Map();
let loaded = false;
let calibratedAt = 0; // response count at the last calibration
const bOf = (item) => learned.get(item.id)?.b ?? item.b0;

function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  for (const r of itemParams()) if (BY_ID.has(r.id)) learned.set(r.id, { b: r.b, n: r.n });
  calibratedAt = testResponseCount();
}

// ---------- The model ----------

const prob = (theta, item) => item.c + (1 - item.c) / (1 + Math.exp(-A * (theta - bOf(item))));
function information(theta, item) {
  const p = prob(theta, item);
  return (A * A * (p - item.c) ** 2 * (1 - p)) / ((1 - item.c) ** 2 * p);
}

/** Posterior over the θ grid after the responses; returns { theta, se, post }. */
function estimate(responses) {
  const logPost = GRID.map((t) => -((t - PRIOR.mean) ** 2) / (2 * PRIOR.sd ** 2));
  for (const r of responses) {
    const item = BY_ID.get(r.id);
    GRID.forEach((t, g) => {
      const p = prob(t, item);
      logPost[g] += r.correct ? Math.log(p) : Math.log(1 - p);
    });
  }
  const max = Math.max(...logPost);
  const w = logPost.map((l) => Math.exp(l - max));
  const sum = w.reduce((a, b) => a + b, 0);
  const post = w.map((x) => x / sum);
  const theta = GRID.reduce((a, t, g) => a + t * post[g], 0);
  const se = Math.sqrt(GRID.reduce((a, t, g) => a + (t - theta) ** 2 * post[g], 0));
  return { theta, se, post };
}

const levelOf = (theta) => CUTS.filter((c) => theta >= c).length;

/** Chance the learner is at each roadmap level (posterior mass inside its band). */
function levelChances(post) {
  const out = LEVEL_B.map(() => 0);
  GRID.forEach((t, g) => (out[levelOf(t)] += post[g]));
  return out.map((p) => Math.round(p * 100));
}

function nextItem(theta, used) {
  const ranked = BANK.filter((i) => !used.has(i.id))
    .map((i) => ({ i, info: information(theta, i) }))
    .sort((x, y) => y.info - x.info)
    .slice(0, 3);
  return ranked.length ? ranked[Math.floor(Math.random() * ranked.length)].i : null;
}

// ---------- Calibration (learning item difficulty from answers) ----------

const B_PRIOR_SD = 0.7;
const MIN_ANSWERS = 12;

export function calibrate() {
  ensureLoaded();
  const rows = allTestResponses();
  calibratedAt = rows.length;
  const byItem = new Map();
  for (const r of rows) if (BY_ID.has(r.id)) (byItem.get(r.id) ?? byItem.set(r.id, []).get(r.id)).push(r);
  const out = [];
  for (const [id, rs] of byItem) {
    if (rs.length < MIN_ANSWERS) continue;
    const item = BY_ID.get(id);
    let best = item.b0;
    let bestScore = -Infinity;
    for (let b = item.b0 - 2.5; b <= item.b0 + 2.5; b += 0.02) {
      let ll = -((b - item.b0) ** 2) / (2 * B_PRIOR_SD ** 2);
      for (const r of rs) {
        const p = item.c + (1 - item.c) / (1 + Math.exp(-A * (r.theta - b)));
        ll += r.correct ? Math.log(p) : Math.log(1 - p);
      }
      if (ll > bestScore) {
        bestScore = ll;
        best = b;
      }
    }
    const b = Math.round(best * 100) / 100;
    learned.set(id, { b, n: rs.length });
    out.push({ id, b, n: rs.length });
  }
  if (out.length) saveItemParams(out);
  return out.length;
}

// ---------- Routes ----------

const bn = (n) => n.toLocaleString("bn-BD");
/** Where to start at each roadmap level: its first chapter. */
const LEVEL_ADVICE = [
  `একদম শুরু থেকে: অক্ষর, সংখ্যা, প্রথম কথা আর নিজের পরিচয় (অধ্যায় ১–${bn(firstChapterOf(1) - 1)})।`,
  "A1 লেভেলের অধ্যায়গুলো থেকে শুরু করুন; ভিত্তি মজবুত হলে বাকি সব সহজ হবে।",
  "A1-এর লেভেল টেস্ট দিয়ে নিশ্চিত হয়ে A2 লেভেলের প্রথম অধ্যায় থেকে এগোন।",
  "আগের লেভেল টেস্টগুলো দ্রুত দিয়ে নিন, তারপর এখান থেকে: অভিজ্ঞতা, অফিস, ইন্টারভিউ আর গল্প বলা।",
  "B1 লেভেল: ইদানীং কী করছেন, অন্যের কথা জানানো, কল্পনা আর জীবন্ত বর্ণনা।",
  "B2 লেভেল: অতীতের কল্পনা, আফসোস, phrasal verb, বিতর্ক আর IELTS-এর প্রস্তুতি।",
  "C1 লেভেল: জোর দেওয়া, কম কথায় বলা, সাবধানী ভাষা, একাডেমিক লেখা আর মিটিং চালানো। AI শিক্ষকের লেভেল চেকেও নিজেকে যাচাই করুন।",
].map((textBn, level) => {
  const n = firstChapterOf(level);
  return { href: `/chapter/${n}`, label: `অধ্যায় ${bn(n)} থেকে শুরু`, textBn };
});

/** Checks the client's answers: known items, no repeats, a valid choice (−1 = "don't know", counted wrong). */
function readAnswers(raw) {
  if (!Array.isArray(raw) || raw.length > MAX_ITEMS) throw new HttpError(400, "উত্তরের তালিকা ঠিক নেই");
  const seen = new Set();
  return raw.map((a) => {
    const item = BY_ID.get(a?.id);
    if (!item || seen.has(item.id) || !Number.isInteger(a.choice) || a.choice < -1 || a.choice >= item.options.length)
      throw new HttpError(400, "উত্তরের তালিকা ঠিক নেই");
    seen.add(item.id);
    return { id: item.id, choice: a.choice, correct: a.choice === item.answer };
  });
}

function result(responses, est) {
  const level = levelOf(est.theta);
  const l = levels[level];
  const chances = levelChances(est.post);
  // Where inside the level's band the learner is, 0–100.
  const lo = level === 0 ? -4 : CUTS[level - 1];
  const hi = level === LEVEL_B.length - 1 ? 5 : CUTS[level];
  return {
    theta: Math.round(est.theta * 100) / 100,
    se: Math.round(est.se * 100) / 100,
    level,
    code: l.code,
    titleBn: l.titleBn,
    sure: chances[level],
    within: Math.round(Math.max(0, Math.min(1, (est.theta - lo) / (hi - lo))) * 100),
    chances: levels.map((x, i) => ({ id: x.id, code: x.code, chance: chances[i] })),
    advice: LEVEL_ADVICE[level],
    answered: responses.length,
    correct: responses.filter((r) => r.correct).length,
    review: responses.map((r) => {
      const item = BY_ID.get(r.id);
      return { q: item.q, options: item.options, answer: item.answer, choice: r.choice, correct: r.correct, level: levels[item.level].code };
    }),
  };
}

const finished = (n, se) => n >= MAX_ITEMS || (n >= MIN_ITEMS && se <= TARGET_SE);

levelTestRouter.post("/level-test/next", (req, res) => {
  ensureLoaded();
  const responses = readAnswers(req.body?.answers ?? []);
  const est = estimate(responses);
  if (finished(responses.length, est.se)) return res.json({ done: true, result: result(responses, est) });
  const item = nextItem(est.theta, new Set(responses.map((r) => r.id)));
  if (!item) return res.json({ done: true, result: result(responses, est) });
  res.json({
    done: false,
    item: { id: item.id, q: item.q, options: item.options },
    n: responses.length + 1,
    max: MAX_ITEMS,
    // How sure the test already is (100 = done), for the progress bar.
    certainty: Math.round(Math.max(0, Math.min(1, (PRIOR.sd - est.se) / (PRIOR.sd - TARGET_SE))) * 100),
  });
});

const lastSave = new Map(); // userId → time of the last saved test

levelTestRouter.post("/level-test/save", (req, res) => {
  ensureLoaded();
  const userId = typeof req.body?.userId === "string" && userExists(req.body.userId) ? req.body.userId : null;
  if (!userId) throw new HttpError(400, "প্রোফাইল লাগবে");
  const responses = readAnswers(req.body?.answers ?? []);
  const est = estimate(responses);
  if (!finished(responses.length, est.se)) throw new HttpError(400, "টেস্ট এখনো শেষ হয়নি");
  // One saved test per learner every 10 minutes, so repeats don't skew the calibration.
  if (Date.now() - (lastSave.get(userId) ?? 0) < 10 * 60_000) return res.json({ saved: false });
  lastSave.set(userId, Date.now());
  const r = result(responses, est);
  addLevelTest(userId, { theta: r.theta, se: r.se, level: r.level, responses });
  setStartChapter(userId, firstChapterOf(r.level), { untouched: true });
  // Re-learn item difficulties once enough new answers have come in.
  if (testResponseCount() - calibratedAt >= 25) {
    try {
      calibrate();
    } catch (err) {
      console.warn("Calibration failed:", err?.message ?? err);
    }
  }
  res.json({ saved: true });
});

levelTestRouter.get("/users/:id/level-tests", (req, res) => {
  const id = requireUser(req.params.id);
  res.json({
    tests: levelTests(id).map((t) => ({ ...t, code: levels[t.level]?.code ?? "?", titleBn: levels[t.level]?.titleBn ?? "" })),
  });
});

levelTestRouter.get("/level-test/model", (_req, res) => {
  ensureLoaded();
  res.json({
    items: BANK.length,
    byLevel: levels.map((l) => ({ code: l.code, items: BANK.filter((i) => i.level === l.id).length })),
    learned: learned.size,
    answers: testResponseCount(),
    maxItems: MAX_ITEMS,
    minItems: MIN_ITEMS,
  });
});

/** Startup check: every item has a valid answer, every level some items. */
export function checkLevelTest() {
  const empty = levels.filter((l) => !BANK.some((i) => i.level === l.id));
  if (empty.length) throw new Error(`level test: no items for ${empty.map((l) => l.code).join(", ")}`);
  return BANK.length;
}
