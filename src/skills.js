// Grammar skill model: how well does the learner know each grammar topic,
// what should they practise next, and the Smart Practice that trains it.
//
// Knowledge tracing (Bayesian Knowledge Tracing, Corbett & Anderson 1995,
// with forgetting): for every grammar topic the model keeps P(known). Every
// piece of evidence updates it with Bayes' rule —
//   a practice or lesson-quiz answer, a grammar question in the smart level
//   test, a tense check, and mistakes (or clean sentences) in the learner's
//   spoken/typed English with the AI teacher, partner and chatbot —
// using the chance of a slip (knows it, still wrong) and of a lucky guess
// (1 / number of options). After each piece the learner may have learned a
// bit more (T); between pieces, knowledge fades slowly (half-life H days).
// The start value comes from the learner's level (an A1 topic is probably
// known by a B1 learner). T and S are fitted to all learners' answers by
// maximum likelihood, checked on the newest 20% of answers.
//
// The recommender ranks topics by how much practising them would help:
// weak topics that come up in the learner's speaking first, then topics whose
// knowledge has faded, then the next new topic at their level.
//
// Smart Practice serves questions from the chosen topics (the lesson quizzes,
// the extra book-style questions of data/practice.js, and questions the AI wrote and a second AI
// pass solved blind and agreed with); the answer is checked on the server and
// the topic's mastery moves at once.
//
// GET  /users/:id/skills                 mastery of every topic + recommendations
// GET  /users/:id/practice/smart?skill=  a session of 10 questions
// POST /users/:id/practice/answer        { item, choice, source } → right/wrong, why, mastery before → after
// GET  /skills/model                     fitted parameters and accuracy

import express from "express";
import { aiEnabled, askAI, BANGLA } from "./chat.js";
import {
  addAiItems,
  addPracticeXp,
  addSkillEvent,
  aiItems,
  reportCounts,
  reportedBy,
  reportItem,
  retireAiItem,
  allLevelTestAnswers,
  allSkillEvents,
  getUser,
  levelTestAnswers,
  skillEventCount,
  skillEvents,
  writingItems,
} from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { speakingEvidence } from "./speaking.js";
import { grammar } from "./data/grammar.js";
import { chapterLevelOf } from "./data/chapters.js";
import { levels } from "./data/levels.js";
import { lessons } from "./data/lessons/index.js";
import { practice } from "./data/practice.js";
import { CATEGORIES, CATEGORY, classifyEdits, TENSE_SKILL, tensesUsed, toks } from "./analysis.js";

export const skillsRouter = express.Router();

// ---------- Skills and the question bank ----------

/** Roadmap level (0 Starter … 6 C1) of each grammar topic: where the roadmap teaches it. */
const topicLevel = (g) => chapterLevelOf("grammar", g.slug);
const SKILLS = grammar.map((g, order) => ({ slug: g.slug, title: g.title, titleBn: g.titleBn, level: topicLevel(g), order }));
const SKILL = new Map(SKILLS.map((s) => [s.slug, s]));
// How much each topic matters for speaking (the analysis' mistake weights).
const SPEAK_WEIGHT = new Map();
for (const c of CATEGORIES) SPEAK_WEIGHT.set(c.grammar, Math.max(SPEAK_WEIGHT.get(c.grammar) ?? 0, c.weight));

const BANK = new Map(); // item id → { id, skill, q, options, answer, whyBn, origin }
const BY_SKILL = new Map(SKILLS.map((s) => [s.slug, []]));
function addItem(item) {
  if (BANK.has(item.id) || !BY_SKILL.has(item.skill)) return;
  BANK.set(item.id, item);
  BY_SKILL.get(item.skill).push(item);
}
for (const g of grammar) {
  g.quiz.forEach((t, k) => addItem({ id: `q-${g.slug}-${k}`, skill: g.slug, q: t.q, options: t.options, answer: t.answer, whyBn: t.whyBn ?? "", origin: "quiz" }));
  (practice[g.slug] ?? []).forEach(([q, options, answer, whyBn], k) =>
    addItem({ id: `p-${g.slug}-${k}`, skill: g.slug, q, options, answer, whyBn, origin: "book" })
  );
  for (const e of lessons.get(g.slug)?.exercises ?? []) {
    if (e.item) addItem({ id: e.item, skill: g.slug, q: e.bn ? `${e.q} (${e.bn})` : e.q, options: e.options, answer: e.answer, whyBn: e.whyBn, origin: "lesson" });
  }
}
let aiLoaded = false;
function loadAiItems() {
  if (aiLoaded) return;
  aiLoaded = true;
  for (const r of aiItems()) addItem({ id: `ai-${r.id}`, skill: r.skill, q: r.q, options: r.options, answer: r.answer, whyBn: r.whyBn, origin: "ai" });
}

/** Skill of a smart-level-test grammar item ("g-<slug>-<k>"). */
function testItemSkill(id) {
  const slug = id.slice(2, id.lastIndexOf("-"));
  return SKILL.has(slug) ? slug : null;
}

// ---------- The model ----------

const HALF_LIFE = 60; // days for knowledge above the start value to fade by half
const SPEAK = { guess: 0.15, slip: 0.25, weight: 0.5 }; // speaking evidence is noisier
// Diary writing, checked by the AI: like speaking (no options to guess from), a little surer.
const WRITE = { guess: 0.15, slip: 0.2, weight: 0.6 };
const SOURCE_WEIGHT = { practice: 1, quiz: 0.8, test: 1, tense: 0.7, speaking: SPEAK.weight, writing: WRITE.weight };
/** Evidence from free speaking or writing, not from a question with options. */
const isFree = (e) => e.source === "speaking" || e.source === "writing";
let params = { T: 0.12, S: 0.1 };
let quality = null;
let fittedOn = -1;
let fittedAt = null;

/** Start value of P(known), from how far the topic is below or above the learner's level. */
function startValue(learnerLevel, skillLevel, studied) {
  const gap = learnerLevel - skillLevel;
  const p = gap >= 2 ? 0.75 : gap === 1 ? 0.55 : gap === 0 ? 0.3 : gap === -1 ? 0.12 : 0.05;
  return studied ? Math.max(p, 0.4) : p;
}

const guessOf = (e) => (e.source === "speaking" ? SPEAK.guess : e.source === "writing" ? WRITE.guess : 1 / (BANK.get(e.item)?.options.length ?? 3));
const slipOf = (e, S) => (e.source === "speaking" ? SPEAK.slip : e.source === "writing" ? WRITE.slip : S);

/** Chance of a right answer before seeing it, and P(known) after it. */
function step(p, e, { T, S }) {
  const G = guessOf(e);
  const s = slipOf(e, S);
  const w = SOURCE_WEIGHT[e.source] ?? 1;
  const pRight = p * (1 - s) + (1 - p) * G;
  const post = e.correct ? (p * (1 - s)) / pRight : (p * s) / (1 - pRight);
  const p1 = p + w * (post - p);
  const learned = p1 + (1 - p1) * T * w;
  // A wrong answer never raises the estimate (the learning step may not outweigh the evidence).
  return { pRight, p: e.correct ? learned : Math.min(p, learned) };
}
const fade = (p, start, days) => (p > start ? start + (p - start) * 2 ** (-days / HALF_LIFE) : p);
const DAY = 86_400_000;

/**
 * Replays a learner's evidence (sorted by time) per topic; returns the state
 * of every topic now, and 14 days ago for the trend.
 */
function trace(events, startOf, theta = params, now = Date.now()) {
  const state = new Map();
  const ago = now - 14 * DAY;
  for (const e of events) {
    const t = new Date(e.at).getTime();
    let st = state.get(e.skill);
    if (!st) {
      const start = startOf(e.skill, state);
      st = { p: start, start, last: null, n: 0, right: 0, qn: 0, qright: 0, wrongRecent: 0, speakWrong: 0, writeWrong: 0, pAgo: start, said: null };
      state.set(e.skill, st);
    }
    if (st.last != null) st.p = fade(st.p, st.start, (t - st.last) / DAY);
    if (t <= ago) st.pAgo = st.p;
    st.p = step(st.p, e, theta).p;
    if (t <= ago) st.pAgo = st.p;
    st.last = t;
    st.n++;
    if (e.correct) st.right++;
    else if (t > ago) st.wrongRecent++;
    if (!isFree(e)) {
      st.qn++;
      if (e.correct) st.qright++;
    }
    if (!e.correct && e.source === "writing") {
      st.writeWrong++;
      if (e.said && e.fixed && !st.said) st.said = { said: e.said, fixed: e.fixed };
    }
    if (!e.correct && e.source === "speaking") {
      st.speakWrong++;
      if (e.said && e.fixed) st.said = { said: e.said, fixed: e.fixed };
    }
  }
  // Fading up to now (pAgo stays the start value if all evidence is from the last 14 days).
  for (const st of state.values()) if (st.last != null) st.p = fade(st.p, st.start, (now - st.last) / DAY);
  return state;
}

/**
 * Ability carry-over: a topic the learner hasn't practised yet starts from how
 * well they know the other topics of its level (shrunk towards the level-based
 * value, worth 3 topics), or, if none, a nudge from the level below.
 */
function withAbility(base, level, state) {
  const at = (l) => {
    let sum = 0;
    let n = 0;
    for (const [slug, st] of state) if (SKILL.get(slug)?.level === l) (sum += st.p), n++;
    return { mean: n ? sum / n : null, n };
  };
  const same = at(level);
  if (same.n) return (same.n * same.mean + 3 * base) / (same.n + 3);
  const below = at(level - 1);
  if (below.n >= 2) return Math.min(0.8, Math.max(0.05, base + (below.mean - 0.5) * 0.5));
  return base;
}

// ---------- Fitting T and S to everyone's answers ----------

function everyonesEvents() {
  const rows = allSkillEvents().map((e) => ({ ...e, correct: !!e.correct }));
  for (const r of allLevelTestAnswers()) {
    const skill = testItemSkill(r.item);
    if (skill) rows.push({ userId: r.userId, skill, item: r.item, correct: !!r.correct, source: "test", at: r.at });
  }
  rows.sort((a, b) => a.at.localeCompare(b.at));
  return rows;
}

/**
 * Log-likelihood of each answer given the learner's answers before it.
 * mode "train": only rows not held out; "test": every row replayed, only
 * held-out rows counted (each learner's newest 20%); "all": everything.
 */
function score(rows, theta, mode) {
  const users = new Map(); // userId → Map(skill → { p, last })
  let ll = 0;
  let n = 0;
  const pairs = [];
  for (const e of rows) {
    if (isFree(e) || (mode === "train" && e.test)) continue;
    let state = users.get(e.userId);
    if (!state) users.set(e.userId, (state = new Map()));
    let st = state.get(e.skill);
    if (!st) {
      const start = withAbility(0.3, SKILL.get(e.skill).level, state);
      state.set(e.skill, (st = { p: start, start, last: null }));
    }
    const t = new Date(e.at).getTime();
    if (st.last != null) st.p = fade(st.p, st.start, (t - st.last) / DAY);
    const r = step(st.p, e, theta);
    const pr = Math.min(0.999, Math.max(0.001, r.pRight));
    if (mode !== "test" || e.test) {
      ll += e.correct ? Math.log(pr) : Math.log(1 - pr);
      n++;
      if (mode === "test") pairs.push({ p: pr, y: e.correct });
    }
    st.p = r.p;
    st.last = t;
  }
  return { ll, n, pairs };
}

function auc(pairs) {
  const s = [...pairs].sort((a, b) => a.p - b.p);
  let pos = 0;
  let rank = 0;
  s.forEach((x, i) => {
    if (x.y) {
      pos++;
      rank += i + 1;
    }
  });
  const neg = s.length - pos;
  return pos && neg ? (rank - (pos * (pos + 1)) / 2) / (pos * neg) : null;
}

const GRID_T = [0.03, 0.06, 0.1, 0.15, 0.2, 0.3];
const GRID_S = [0.03, 0.06, 0.1, 0.15, 0.2, 0.25];

export function fitSkills() {
  const rows = everyonesEvents();
  fittedOn = skillEventCount();
  fittedAt = new Date().toISOString();
  if (rows.length < 100) {
    quality = null;
    return { answers: rows.length };
  }
  // Hold out each learner's newest 20% of answers to measure how well the model predicts.
  const perUser = new Map();
  for (const e of rows) if (!isFree(e)) (perUser.get(e.userId) ?? perUser.set(e.userId, []).get(e.userId)).push(e);
  for (const list of perUser.values()) list.slice(Math.floor(list.length * 0.8)).forEach((e) => (e.test = true));
  const bestOf = (mode) => {
    let best = null;
    for (const T of GRID_T)
      for (const S of GRID_S) {
        const r = score(rows, { T, S }, mode);
        if (!best || r.ll > best.ll) best = { T, S, ll: r.ll };
      }
    return best;
  };
  const best = bestOf("train");
  const held = score(rows, { T: best.T, S: best.S }, "test");
  const train = rows.filter((e) => !e.test && !isFree(e));
  const rate = train.reduce((a, e) => a + (e.correct ? 1 : 0), 0) / Math.max(1, train.length);
  const baseLoss = -held.pairs.reduce((a, x) => a + (x.y ? Math.log(rate) : Math.log(1 - rate)), 0) / Math.max(1, held.n);
  quality = {
    testAnswers: held.n,
    model: { logLoss: -held.ll / Math.max(1, held.n), auc: auc(held.pairs) },
    averageOnly: { logLoss: baseLoss },
  };
  const refit = bestOf("all");
  retireFaulty(rows);
  params = { T: refit.T, S: refit.S };
  return { answers: rows.length, params, quality };
}

function ensureFitted() {
  if (fittedOn < 0) {
    try {
      fitSkills();
    } catch (err) {
      fittedOn = 0;
      console.warn("Skill model fit failed:", err?.message ?? err);
    }
  }
}
let refitPending = false;
function maybeRefit() {
  if (refitPending || fittedOn < 0 || skillEventCount() - fittedOn < 300) return;
  refitPending = true;
  setImmediate(() => {
    try {
      fitSkills();
    } catch (err) {
      console.warn("Skill model fit failed:", err?.message ?? err);
    } finally {
      refitPending = false;
    }
  });
}

// ---------- One learner ----------

/** The learner's level for start values: the roadmap level they're on, or the smart test's, if higher. */
/** The level of the chapter they are at, or the level test's result if that is higher. */
const learnerLevel = (user) => Math.max(user.path.level ?? levels.length - 1, user.testLevel ?? 0);

function evidenceFor(userId) {
  const rows = skillEvents(userId).map((e) => ({ ...e, correct: !!e.correct }));
  for (const r of levelTestAnswers(userId)) {
    const skill = testItemSkill(r.item);
    if (skill) rows.push({ skill, item: r.item, correct: !!r.correct, source: "test", at: r.at });
  }
  for (const e of speakingEvidence(userId)) if (SKILL.has(e.skill)) rows.push({ ...e, item: "speaking" });
  return rows.sort((a, b) => a.at.localeCompare(b.at));
}

const STATUS_BN = { strong: "আয়ত্তে", learning: "শিখছেন", weak: "দুর্বল", new: "শুরু হয়নি" };

function masteryOf(userId, user = getUser(userId)) {
  ensureFitted();
  loadAiItems();
  const L = learnerLevel(user);
  const studied = new Set(user.done.grammar);
  const startOf = (slug, state) => withAbility(startValue(L, SKILL.get(slug).level, studied.has(slug)), SKILL.get(slug).level, state);
  const state = trace(evidenceFor(userId), startOf);
  // The level their answers show: the highest where they've practised at least half the topics, mostly well.
  let shown = 0;
  for (const l of levels) {
    const topics = SKILLS.filter((x) => x.level === l.id);
    const done = topics.filter((x) => state.has(x.slug));
    if (topics.length && done.length >= topics.length / 2 && done.reduce((a, x) => a + state.get(x.slug).p, 0) / done.length >= 0.7) shown = l.id;
  }
  const skills = SKILLS.map((s) => {
    const st = state.get(s.slug);
    const p = st ? st.p : startOf(s.slug, state);
    const mastery = Math.round(p * 100);
    const status = !st && !studied.has(s.slug) ? "new" : mastery >= 80 ? "strong" : mastery >= 50 ? "learning" : "weak";
    return {
      slug: s.slug,
      title: s.title,
      titleBn: s.titleBn,
      level: s.level,
      code: levels[s.level]?.code ?? "",
      mastery,
      trend: st ? Math.round((st.p - st.pAgo) * 100) : 0,
      evidence: st?.n ?? 0,
      right: st?.right ?? 0,
      asked: st?.qn ?? 0,
      askedRight: st?.qright ?? 0,
      wrongRecent: st?.wrongRecent ?? 0,
      speakWrong: st?.speakWrong ?? 0,
      writeWrong: st?.writeWrong ?? 0,
      example: st?.said ?? null,
      lastAt: st?.last ? new Date(st.last).toISOString() : null,
      status,
      statusBn: STATUS_BN[status],
      studied: studied.has(s.slug),
      items: BY_SKILL.get(s.slug).length,
    };
  });
  return { level: Math.max(L, shown), skills };
}

/** What to practise next, best first, each with the reason in Bangla. */
function recommend({ level, skills }, n = 3) {
  const now = Date.now();
  const scored = [];
  for (const s of skills) {
    if (s.level > level + 1) continue;
    const gap = 1 - s.mastery / 100;
    const speak = SPEAK_WEIGHT.get(s.slug) ?? 0.8;
    const idle = s.lastAt ? (now - new Date(s.lastAt).getTime()) / DAY : null;
    let value;
    let kind;
    const why = [];
    if (s.evidence > 0 && s.mastery < 80) {
      kind = "practice";
      value = gap * speak * (1 + Math.min(s.speakWrong, 6) * 0.15 + Math.min(s.wrongRecent, 5) * 0.1);
      if (s.speakWrong) why.push(`কথা বলার সময় এই নিয়মে ${s.speakWrong.toLocaleString("bn-BD")} বার ভুল`);
      if (s.writeWrong) why.push(`ডায়েরিতে লেখায় ${s.writeWrong.toLocaleString("bn-BD")} বার ভুল`);
      if (s.asked) why.push(`প্রশ্নে ${s.askedRight.toLocaleString("bn-BD")}/${s.asked.toLocaleString("bn-BD")} ঠিক`);
    } else if (s.evidence > 0 && idle != null && idle > 21) {
      kind = "review";
      value = gap * speak * 0.8 + 0.05;
      why.push(`${Math.round(idle).toLocaleString("bn-BD")} দিন অনুশীলন হয়নি, একটু ঝালিয়ে নিন`);
    } else if (s.evidence === 0) {
      // Not practised yet: topics at their level first, then the next level's, in the course's order.
      kind = "new";
      value = gap * speak * (s.level <= level ? 0.6 : 0.3) - s.level * 0.01 - SKILL.get(s.slug).order * 0.0002;
      why.push(
        s.studied
          ? "পড়েছেন, কিন্তু এখনো যাচাই হয়নি"
          : s.level <= level
            ? `আপনার লেভেলের (${levels[s.level]?.code}) টপিক, এখনো অনুশীলন হয়নি`
            : `পরের ধাপ: ${levels[s.level]?.code} লেভেলের টপিক`
      );
    } else continue;
    scored.push({ ...s, kind, value, whyBn: why.join(" · ") || "এটাতে আরেকটু অনুশীলন দরকার" });
  }
  return scored.sort((a, b) => b.value - a.value).slice(0, n);
}

/** Weakest topics for the AI teacher's class plan (English, one line each). */
/** The skill model's top recommendations, for the daily plan. */
export function skillRecommendations(userId, n = 3) {
  return recommend(masteryOf(userId), n);
}

export function skillFocus(userId) {
  try {
    const m = masteryOf(userId);
    return recommend(m, 2)
      .filter((s) => s.kind === "practice" && s.mastery < 65)
      .map((s) => `${s.title} (mastery ${s.mastery}%${s.example ? `; e.g. they said "${s.example.said}" → "${s.example.fixed}"` : ""})`);
  } catch (err) {
    console.warn("skill focus failed:", err?.message ?? err);
    return [];
  }
}

// ---------- AI-written questions ----------

const GEN_SYSTEM = `You write multiple-choice English grammar practice questions for adult Bangladeshi learners (Bangla speakers).
Return JSON {"items": [...]} with exactly 5 objects, each:
- "q": an English sentence with one gap written as ___ (or a Bangla instruction like "কোনটা ঠিক?" when the options are whole sentences);
- "options": exactly 3 short options; EXACTLY ONE is correct in standard modern English, the other two are clearly wrong (typical learner mistakes), not just less common;
- "answer": the index (0, 1 or 2) of the correct option — vary its position;
- "whyBn": one short Bangla sentence giving the rule (English words in English letters).
Use everyday Bangladeshi life (names like Rahim, Nadia; places like Dhaka, Sylhet). Test only the given topic. Do not repeat the example questions.`;

const VERIFY_SYSTEM = `You are a strict English grammar examiner checking practice questions before learners see them.
For each question (in order) return an object:
- "answer": the index of the ONLY correct option in standard modern English; -1 if two or more options could be correct (in any reasonable reading, including other tenses or meanings) or none is;
- "onTopic": true only if the question really tests the named grammar topic;
- "whyOk": true only if the Bangla explanation states a correct rule for this question.
Return JSON {"checks": [...]}.`;

const genAt = new Map(); // skill → time of the last generation
const retired = new Set(); // AI question ids taken out since startup
function retire(itemId) {
  if (!itemId.startsWith("ai-")) return;
  retireAiItem(Number(itemId.slice(3)));
  retired.add(itemId);
}

/**
 * Data check on AI-written questions: one that learners answer right no more
 * often than blind guessing (after 8+ answers, including those who know the
 * topic well) probably has a wrong key or two right options — take it out.
 */
function retireFaulty(rows) {
  const stats = new Map();
  for (const e of rows) {
    if (!e.item?.startsWith("ai-") || isFree(e)) continue;
    const s = stats.get(e.item) ?? stats.set(e.item, { n: 0, right: 0 }).get(e.item);
    s.n++;
    if (e.correct) s.right++;
  }
  let n = 0;
  for (const [id, s] of stats) {
    const chance = 1 / (BANK.get(id)?.options.length ?? 3);
    if (s.n >= 8 && s.right / s.n <= chance && !retired.has(id)) {
      retire(id);
      n++;
    }
  }
  return n;
}
const MAX_AI_PER_SKILL = 40;

function validItem(it) {
  if (!it || typeof it.q !== "string" || !Array.isArray(it.options) || it.options.length !== 3) return null;
  const q = it.q.trim().slice(0, 200);
  const options = it.options.map((o) => (typeof o === "string" ? o.trim().slice(0, 120) : ""));
  if (!q || options.some((o) => !o) || new Set(options.map((o) => o.toLowerCase())).size !== 3) return null;
  if (!q.includes("___") && !BANGLA.test(q)) return null;
  if (options.some((o) => BANGLA.test(o))) return null;
  const answer = Number(it.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer > 2) return null;
  const whyBn = typeof it.whyBn === "string" ? it.whyBn.trim().slice(0, 240) : "";
  if (!BANGLA.test(whyBn)) return null;
  return { q, options, answer, whyBn };
}

/**
 * Asks the AI for 5 new questions on a topic, then has it solve them blind;
 * keeps only those where the two agree (and the question has exactly one answer).
 */
export async function generateItems(slug) {
  const g = grammar.find((x) => x.slug === slug);
  if (!g || !aiEnabled) return [];
  const existing = BY_SKILL.get(slug).map((i) => i.q);
  const material = `Topic: ${g.title} (${g.titleBn}), level ${levels[SKILL.get(slug).level]?.code}.
Rules: ${g.rules.map(([a, b]) => `${a}: ${b}`).join("; ")}
Examples: ${g.examples.map(([en]) => en).join(" | ")}
Tip: ${g.tipBn}
Existing questions (write different ones): ${existing.slice(0, 12).join(" | ")}`;
  const out = await askAI({ system: GEN_SYSTEM, keys: `"items"`, effort: "low", mustHave: "items", maxTokens: 1800 }, "", [], material);
  const items = (Array.isArray(out.items) ? out.items : []).map(validItem).filter(Boolean);
  const seen = new Set(existing.map((q) => q.toLowerCase()));
  const fresh = items.filter((i) => !seen.has(i.q.toLowerCase()));
  if (!fresh.length) return [];
  const check = await askAI(
    { system: VERIFY_SYSTEM, keys: `"checks"`, effort: "medium", mustHave: "checks", maxTokens: 900 },
    "",
    [],
    `Grammar topic: ${g.title}\n` +
      fresh.map((i, k) => `${k + 1}. ${i.q}\n   0) ${i.options[0]}  1) ${i.options[1]}  2) ${i.options[2]}\n   Explanation: ${i.whyBn}`).join("\n")
  );
  const checks = Array.isArray(check.checks) ? check.checks : [];
  // Keep a question only if the examiner, solving it blind, found the same single answer, on topic, with a right explanation.
  const agreed = fresh.filter((i, k) => Number(checks[k]?.answer) === i.answer && checks[k]?.onTopic === true && checks[k]?.whyOk === true);
  const saved = addAiItems(slug, agreed);
  for (const r of saved) addItem({ id: `ai-${r.id}`, skill: slug, q: r.q, options: r.options, answer: r.answer, whyBn: r.whyBn, origin: "ai" });
  return saved;
}

/** In the background: more questions for a topic whose bank is running low for this learner. */
function topUp(slug) {
  if (!aiEnabled) return;
  const aiCount = BY_SKILL.get(slug).filter((i) => i.origin === "ai").length;
  if (aiCount >= MAX_AI_PER_SKILL || Date.now() - (genAt.get(slug) ?? 0) < 10 * 60_000) return;
  genAt.set(slug, Date.now());
  generateItems(slug).then(
    (r) => r.length && console.log(`AI practice: ${r.length} new verified questions for ${slug}`),
    (err) => console.warn(`AI practice generation failed (${slug}):`, err?.message ?? err)
  );
}

// ---------- Routes ----------

const pub = (i) => ({ id: i.id, skill: i.skill, title: SKILL.get(i.skill).title, q: i.q, options: i.options, ai: i.origin === "ai" });
const shuffle = (xs) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

skillsRouter.get("/users/:id/skills", (req, res) => {
  const id = requireUser(req.params.id);
  const m = masteryOf(id);
  const count = (st) => m.skills.filter((s) => s.status === st).length;
  res.json({
    level: m.level,
    levelCode: levels[m.level]?.code ?? "",
    skills: m.skills,
    recommend: recommend(m),
    summary: { strong: count("strong"), learning: count("learning"), weak: count("weak"), new: count("new") },
  });
});

/** Picks n questions on a topic: never seen first, then ones answered wrong, never ones answered right this week. */
function pickItems(slug, n, history, reported = new Set()) {
  const week = Date.now() - 7 * DAY;
  const rightRecently = new Set(history.filter((e) => e.correct && new Date(e.at).getTime() > week).map((e) => e.item));
  const seen = new Set(history.map((e) => e.item));
  const all = BY_SKILL.get(slug).filter((i) => !rightRecently.has(i.id) && !reported.has(i.id) && !retired.has(i.id));
  // Book and lesson questions first; AI-written ones only once those are used up.
  const unseen = all.filter((i) => !seen.has(i.id));
  const fresh = [...shuffle(unseen.filter((i) => i.origin !== "ai")), ...shuffle(unseen.filter((i) => i.origin === "ai"))];
  const again = shuffle(all.filter((i) => seen.has(i.id)));
  if (fresh.length < n + 3) topUp(slug);
  return [...fresh, ...again].slice(0, n);
}

skillsRouter.get("/users/:id/practice/smart", (req, res) => {
  const id = requireUser(req.params.id);
  const m = masteryOf(id);
  const history = skillEvents(id).map((e) => ({ ...e, correct: !!e.correct }));
  const reported = reportedBy(id);
  const only = typeof req.query.skill === "string" && SKILL.has(req.query.skill) ? req.query.skill : null;
  const recs = recommend(m, 4);
  let plan;
  if (only) {
    plan = [[only, 7], ...recs.filter((r) => r.slug !== only).slice(0, 3).map((r) => [r.slug, 1])];
  } else {
    plan = recs.slice(0, 3).map((r) => [r.slug, 3]);
    // One review question from a topic they already know, so it stays known.
    const known = m.skills.filter((s) => s.status === "strong" && s.evidence > 0);
    if (known.length) plan.push([known[Math.floor(Math.random() * known.length)].slug, 1]);
  }
  const items = [];
  for (const [slug, n] of plan) items.push(...pickItems(slug, n, history, reported));
  // Fill up to 10 from the next recommendations if a topic ran out.
  for (const r of recommend(m, 8)) {
    if (items.length >= 10) break;
    for (const it of pickItems(r.slug, 10 - items.length, history, reported)) if (!items.some((x) => x.id === it.id)) items.push(it);
  }
  const focus = [...new Set(items.map((i) => i.skill))].map((slug) => {
    const s = m.skills.find((x) => x.slug === slug);
    return { slug, title: s.title, titleBn: s.titleBn, mastery: s.mastery, code: s.code };
  });
  // Interleaved (topics mixed, not in blocks): harder while practising, better remembered later.
  res.json({ items: shuffle(items.slice(0, 10)).map(pub), focus, ai: aiEnabled });
});

skillsRouter.post("/users/:id/practice/answer", (req, res) => {
  const id = requireUser(req.params.id);
  loadAiItems();
  const item = BANK.get(req.body?.item);
  if (!item) throw new HttpError(400, "অজানা প্রশ্ন");
  const choice = req.body?.choice;
  if (!Number.isInteger(choice) || choice < 0 || choice >= item.options.length) throw new HttpError(400, "উত্তর ঠিক নেই");
  const source = req.body?.source === "quiz" ? "quiz" : "practice";
  // An answer changes the skills, not the rest of the profile: read that once.
  const user = getUser(id);
  const mastery = () => masteryOf(id, user).skills.find((s) => s.slug === item.skill).mastery;
  const before = mastery();
  const correct = choice === item.answer;
  addSkillEvent(id, { skill: item.skill, item: item.id, correct, source });
  const after = mastery();
  // XP for Smart Practice (lesson quizzes give theirs when finished).
  const xp = source === "practice" ? addPracticeXp(id, correct ? "skillRight" : "skillTry") : 0;
  maybeRefit();
  res.json({ correct, answer: item.answer, whyBn: item.whyBn, skill: item.skill, before, after, xp });
});

/** "This question is wrong": an AI-written one is taken out for everyone at once; others are listed for review. */
skillsRouter.post("/users/:id/practice/report", (req, res) => {
  const id = requireUser(req.params.id);
  const item = BANK.get(req.body?.item);
  if (!item) throw new HttpError(400, "অজানা প্রশ্ন");
  reportItem(id, item.id);
  if (item.origin === "ai") retire(item.id);
  res.json({ ok: true, removed: item.origin === "ai" });
});

skillsRouter.get("/skills/model", (_req, res) => {
  ensureFitted();
  loadAiItems();
  const origins = { quiz: 0, lesson: 0, book: 0, ai: 0 };
  for (const i of BANK.values()) origins[i.origin]++;
  res.json({
    method: "Bayesian Knowledge Tracing with forgetting; T and S fitted by maximum likelihood",
    params: { learn: params.T, slip: params.S, halfLifeDays: HALF_LIFE },
    answers: fittedOn,
    fittedAt,
    quality,
    topics: SKILLS.length,
    questions: origins,
    aiWriting: aiEnabled,
    aiRetired: retired.size,
    // Book and quiz questions learners reported, for the site owner to check.
    reported: reportCounts().filter((r) => BANK.get(r.item)?.origin !== "ai").slice(0, 20),
  });
});

/** Records an answer from a tense check (tenses.js) as evidence. */
/**
 * Evidence from a diary entry the AI corrected: each kind of mistake counts
 * against the grammar topic that teaches it (a tense mistake against the tense
 * of the fixed sentence), each clean sentence a little for the tenses it uses.
 * A sentence is counted once, however often the entry is checked again.
 */
export function recordWritingEvidence(userId, text, corrected) {
  if (!userId || typeof text !== "string" || typeof corrected !== "string") return 0;
  const split = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => toks(x).length >= 2);
  const said = split(text);
  const fixed = split(corrected);
  // Pair the sentences when the AI kept them one to one; else judge the whole entry at once.
  const pairs = said.length === fixed.length ? said.map((x, i) => [x, fixed[i]]) : [[text, corrected]];
  const seen = new Set(writingItems(userId));
  let added = 0;
  for (const [a, b] of pairs.slice(0, 30)) {
    const item = `w-${hashText(toks(a).join(" "))}`;
    if (seen.has(item)) continue;
    seen.add(item);
    const same = toks(a).join(" ") === toks(b).join(" ");
    const events = [];
    if (same) {
      for (const t of new Set(tensesUsed(a).map((x) => TENSE_SKILL[x]).filter(Boolean))) events.push({ skill: t, correct: true });
    } else {
      const skills = new Set();
      for (const e of classifyEdits(a, b)) {
        let skill = CATEGORY.get(e.id)?.grammar;
        if (e.id === "tense") skill = TENSE_SKILL[tensesUsed(b).filter((x) => !tensesUsed(a).includes(x))[0]] ?? skill;
        if (skill) skills.add(skill);
      }
      for (const sk of skills) events.push({ skill: sk, correct: false });
    }
    for (const ev of events.slice(0, 3)) {
      if (!SKILL.has(ev.skill)) continue;
      addSkillEvent(userId, { skill: ev.skill, item, correct: ev.correct, source: "writing" });
      added++;
    }
  }
  return added;
}
function hashText(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

export function recordTenseEvidence(userId, tenseSkill, correct) {
  if (SKILL.has(tenseSkill)) addSkillEvent(userId, { skill: tenseSkill, item: "tense-check", correct, source: "tense" });
}

/** Startup check: every practice question is well-formed and every topic has questions. */
export function checkSkills() {
  for (const [slug, list] of Object.entries(practice)) {
    if (!SKILL.has(slug)) throw new Error(`practice: unknown grammar topic ${slug}`);
    list.forEach(([q, options, answer, whyBn], k) => {
      const where = `practice ${slug} #${k + 1}`;
      if (typeof q !== "string" || !q.trim()) throw new Error(`${where}: no question`);
      if (!Array.isArray(options) || options.length < 2 || new Set(options).size !== options.length) throw new Error(`${where}: bad options`);
      if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) throw new Error(`${where}: bad answer`);
      if (typeof whyBn !== "string" || !BANGLA.test(whyBn)) throw new Error(`${where}: no Bangla reason`);
    });
  }
  const thin = SKILLS.filter((s) => BY_SKILL.get(s.slug).length < 6).map((s) => s.slug);
  if (thin.length) throw new Error(`practice: too few questions for ${thin.join(", ")}`);
  const unwritten = SKILLS.filter((s) => !lessons.has(s.slug)).map((s) => s.slug);
  if (unwritten.length) throw new Error(`lessons: no full lesson for ${unwritten.join(", ")}`);
  for (const slug of lessons.keys()) if (!SKILL.has(slug)) throw new Error(`lessons: unknown grammar topic ${slug}`);
  const qs = new Map();
  for (const i of BANK.values()) {
    // The same gap sentence twice in a topic is the same question, whatever the options.
    const key = `${i.skill}|${i.q.toLowerCase().replace(/ \([^()]*\)$/, "")}|${i.q.includes("___") ? "" : [...i.options].sort().join("|").toLowerCase()}`;
    if (qs.has(key)) throw new Error(`practice: duplicate question ${i.id} = ${qs.get(key)}`);
    qs.set(key, i.id);
  }
  return BANK.size;
}
