// Listening practice and its model.
//
// GET  /listening                        the pieces (no answers)
// GET  /listening/:item                  one piece: lines, speakers, questions (no answers)
// GET  /users/:id/listening              the learner's listening ability, every piece with
//                                        its predicted score, and the best next piece
// POST /users/:id/listening/:item/answer { answers: [choice…], plays } → right answers,
//                                        Bangla reasons, ability before → after, XP
// GET  /listening/model                  question difficulties and held-out quality
//
// The model is item response theory (as in the level test):
//   P(right) = c + (1 − c) · σ(θ − b)        c = 1 / options (a guess)
// θ is the learner's listening ability, b each question's difficulty. b starts
// from the piece's level (A1 −1.5 … C1 2.5) and is learned from every
// learner's first answers (MAP, prior sd 0.8), alternating with the
// learners' θ; θ starts from the learner's level test, if any. The next piece
// is the unheard one whose predicted score is closest to 70%: hard enough to
// learn from, easy enough to follow. Checked on each learner's newest piece,
// predicted from the ones before, against using the levels alone.

import express from "express";
import { addListeningAnswers, addPracticeXp, allListeningAnswers, getUser, listeningAnswerCount, listeningAnswersFor } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { listening } from "./data/listening.js";

export const listeningRouter = express.Router();

const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const LEVEL_B = { A1: -1.5, A2: -0.5, B1: 0.5, B2: 1.5, C1: 2.5 };
const TEST_THETA = [-2.2, -1.5, -0.5, 0, 0.5, 1.5, 2.5]; // level test roadmap level 0 Starter … 6 C1
const B_SD = 0.8;
const THETA_SD = 1.5;
const GRID = Array.from({ length: 181 }, (_, i) => -4 + i * 0.05);
const TARGET = 0.7;

const byId = new Map(listening.map((x) => [x.id, x]));
const qKey = (item, q) => `${item}#${q}`;
const sig = (t) => 1 / (1 + Math.exp(-t));
const round = (n, dp = 0) => Math.round(n * 10 ** dp) / 10 ** dp;
const guessOf = (key) => {
  const [item, q] = key.split("#");
  return 1 / (byId.get(item)?.questions[Number(q)]?.options.length ?? 3);
};
const priorB = (key) => LEVEL_B[byId.get(key.split("#")[0])?.level] ?? 0;
const pRight = (theta, key, b) => {
  const c = guessOf(key);
  return c + (1 - c) * sig(theta - b);
};

let diff = new Map(); // question key → learned b
let fittedOn = -1;
let quality = null;

const bOf = (key, table = diff) => table.get(key) ?? priorB(key);

/** MAP ability on a grid, given answers [{ key, correct }]. */
function ability(answers, prior = 0, table = diff) {
  let best = { theta: prior, ll: -Infinity };
  const post = GRID.map((t) => {
    let ll = -((t - prior) ** 2) / (2 * THETA_SD ** 2);
    for (const a of answers) {
      const p = pRight(t, a.key, bOf(a.key, table));
      ll += a.correct ? Math.log(p) : Math.log(1 - p);
    }
    if (ll > best.ll) best = { theta: t, ll };
    return ll;
  });
  // Spread: from the curvature of the log posterior around the peak.
  const max = Math.max(...post);
  const w = post.map((l) => Math.exp(l - max));
  const z = w.reduce((a, b) => a + b, 0);
  const mean = GRID.reduce((a, t, i) => a + t * w[i], 0) / z;
  const sd = Math.sqrt(GRID.reduce((a, t, i) => a + (t - mean) ** 2 * w[i], 0) / z);
  return { theta: best.theta, sd };
}

function priorTheta(userId) {
  const user = getUser(userId);
  // The level test's result; without one, the level of the chapter they are at.
  return user ? (TEST_THETA[user.testLevel ?? user.path.level ?? TEST_THETA.length - 1] ?? 0) : 0;
}

/** Alternating MAP: learners' θ given b, then each question's b given θ. */
function fitDifficulty(rows, priors) {
  const table = new Map();
  const byUser = new Map();
  const byQ = new Map();
  for (const r of rows) {
    const key = qKey(r.item, r.q);
    if (!byId.has(r.item)) continue;
    const a = { key, correct: !!r.correct, userId: r.userId };
    (byUser.get(r.userId) ?? byUser.set(r.userId, []).get(r.userId)).push(a);
    (byQ.get(key) ?? byQ.set(key, []).get(key)).push(a);
  }
  const theta = new Map();
  for (let round_ = 0; round_ < 4; round_++) {
    for (const [u, list] of byUser) theta.set(u, ability(list, priors(u), table).theta);
    for (const [key, list] of byQ) {
      const mu = priorB(key);
      let best = { b: mu, ll: -Infinity };
      for (let b = mu - 3; b <= mu + 3.0001; b += 0.05) {
        let ll = -((b - mu) ** 2) / (2 * B_SD ** 2);
        for (const a of list) {
          const p = pRight(theta.get(a.userId), key, b);
          ll += a.correct ? Math.log(p) : Math.log(1 - p);
        }
        if (ll > best.ll) best = { b, ll };
      }
      table.set(key, best.b);
    }
  }
  return table;
}

function evaluate(rows, priors) {
  // The newest piece of each learner (with 2+ pieces) is predicted from the earlier ones.
  const byUser = new Map();
  for (const r of rows) (byUser.get(r.userId) ?? byUser.set(r.userId, []).get(r.userId)).push(r);
  const train = [];
  const tests = [];
  for (const [u, list] of byUser) {
    const items = [...new Set(list.map((r) => r.item))];
    if (items.length < 2) {
      train.push(...list);
      continue;
    }
    const last = items.at(-1);
    train.push(...list.filter((r) => r.item !== last));
    tests.push({ u, past: list.filter((r) => r.item !== last), test: list.filter((r) => r.item === last) });
  }
  const n = tests.reduce((a, t) => a + t.test.length, 0);
  if (n < 30) return null;
  const table = fitDifficulty(train, priors);
  let llM = 0;
  let llL = 0;
  let hits = 0;
  for (const t of tests) {
    const past = t.past.map((r) => ({ key: qKey(r.item, r.q), correct: !!r.correct }));
    const th = ability(past, priors(t.u), table).theta;
    const thL = ability(past, priors(t.u), new Map()).theta;
    for (const r of t.test) {
      const key = qKey(r.item, r.q);
      const p = pRight(th, key, bOf(key, table));
      const pl = pRight(thL, key, priorB(key));
      llM -= r.correct ? Math.log(p) : Math.log(1 - p);
      llL -= r.correct ? Math.log(pl) : Math.log(1 - pl);
      hits += (p >= 0.5) === !!r.correct;
    }
  }
  return { answers: n, model: { logLoss: round(llM / n, 3), accuracy: round(hits / n, 3) }, levelsOnly: { logLoss: round(llL / n, 3) } };
}

function ensureFitted() {
  const count = listeningAnswerCount();
  if (fittedOn >= 0 && count - fittedOn < 30) return;
  fittedOn = count;
  const rows = allListeningAnswers();
  const cache = new Map();
  const priors = (u) => cache.get(u) ?? cache.set(u, priorTheta(u)).get(u);
  if (rows.length < 20) {
    diff = new Map();
    quality = null;
    return;
  }
  quality = evaluate(rows, priors);
  diff = fitDifficulty(rows, priors);
}

// ---------- One learner ----------

function learnerState(userId) {
  ensureFitted();
  const mine = listeningAnswersFor(userId);
  const first = mine.filter((r) => r.attempt === 1).map((r) => ({ key: qKey(r.item, r.q), correct: !!r.correct }));
  const prior = priorTheta(userId);
  const a = ability(first, prior);
  // Each level's comfort: the chance of a right answer on a typical question of that level.
  const comfort = LEVELS.map((L) => ({ level: L, p: round(pRight(a.theta, "x#0", LEVEL_B[L]) * 100) }));
  const level = [...comfort].reverse().find((c) => c.p >= 70)?.level ?? "A1";
  const items = listening.map((x) => {
    const keys = x.questions.map((_, q) => qKey(x.id, q));
    const predicted = keys.reduce((s, k) => s + pRight(a.theta, k, bOf(k)), 0) / keys.length;
    const attempts = mine.filter((r) => r.item === x.id);
    const last = Math.max(0, ...attempts.map((r) => r.attempt));
    const lastRows = attempts.filter((r) => r.attempt === last);
    return {
      id: x.id,
      level: x.level,
      icon: x.icon,
      title: x.title,
      titleBn: x.titleBn,
      kind: x.kind,
      lines: x.lines.length,
      predicted: round(predicted * 100),
      done: last > 0,
      score: last ? lastRows.filter((r) => r.correct).length : null,
      of: x.questions.length,
    };
  });
  const fresh = items.filter((x) => !x.done);
  const pool = fresh.length ? fresh : items.filter((x) => x.score != null && x.score < x.of);
  const next = pool.sort((p, q) => Math.abs(p.predicted / 100 - TARGET) - Math.abs(q.predicted / 100 - TARGET))[0] ?? null;
  return {
    ability: { theta: round(a.theta, 2), sd: round(a.sd, 2), level, comfort, answered: first.length, sure: a.sd < 0.5 ? "high" : a.sd < 0.9 ? "medium" : "low" },
    items,
    next: next?.id ?? null,
  };
}

/** For the daily plan: the next piece and the learner's listening level. */
export function listeningFocus(userId) {
  const s = learnerState(userId);
  const next = s.items.find((x) => x.id === s.next);
  return next ? { ...next, level: next.level, ability: s.ability } : null;
}

// ---------- Routes ----------

const publicItem = (x) => ({
  id: x.id,
  level: x.level,
  icon: x.icon,
  title: x.title,
  titleBn: x.titleBn,
  kind: x.kind,
  speakers: x.speakers,
  lines: x.lines.map(([who, en, bn]) => ({ who, en, bn })),
  questions: x.questions.map(({ q, options }) => ({ q, options })),
});

listeningRouter.get("/listening", (_req, res) => {
  res.json(listening.map(({ id, level, icon, title, titleBn, kind, lines, questions }) => ({ id, level, icon, title, titleBn, kind, lines: lines.length, questions: questions.length })));
});

listeningRouter.get("/listening/model", (_req, res) => {
  ensureFitted();
  res.json({
    answers: fittedOn,
    quality,
    questions: listening.flatMap((x) =>
      x.questions.map((_, q) => {
        const k = qKey(x.id, q);
        return { item: x.id, q, level: x.level, start: priorB(k), learned: diff.has(k) ? round(diff.get(k), 2) : null };
      })
    ),
  });
});

listeningRouter.get("/listening/:item", (req, res) => {
  const x = byId.get(req.params.item);
  if (!x) throw new HttpError(404, "এই listening পাওয়া যায়নি");
  res.json(publicItem(x));
});

listeningRouter.get("/users/:id/listening", (req, res) => {
  res.json(learnerState(requireUser(req.params.id)));
});

listeningRouter.post("/users/:id/listening/:item/answer", (req, res) => {
  const id = requireUser(req.params.id);
  const x = byId.get(req.params.item);
  if (!x) throw new HttpError(404, "এই listening পাওয়া যায়নি");
  const choices = req.body?.answers;
  if (!Array.isArray(choices) || choices.length !== x.questions.length || choices.some((c, i) => !Number.isInteger(c) || c < 0 || c >= x.questions[i].options.length)) {
    throw new HttpError(400, "সব প্রশ্নের উত্তর দিন");
  }
  const plays = Math.max(1, Math.min(20, Number.isInteger(req.body?.plays) ? req.body.plays : 1));
  const before = learnerState(id).ability;
  const answers = x.questions.map((qq, q) => ({ q, choice: choices[q], correct: choices[q] === qq.answer }));
  const attempt = addListeningAnswers(id, x.id, answers, plays);
  let xp = 0;
  if (attempt === 1) for (const a of answers) if (a.correct) xp += addPracticeXp(id, "listening");
  const after = learnerState(id).ability;
  res.json({
    attempt,
    results: x.questions.map((qq, q) => ({ correct: answers[q].correct, answer: qq.answer, whyBn: qq.whyBn })),
    right: answers.filter((a) => a.correct).length,
    before,
    after,
    xp,
  });
});

/** Startup check: every piece is well-formed. */
export function checkListening() {
  const ids = new Set();
  for (const x of listening) {
    if (ids.has(x.id)) throw new Error(`listening: duplicate id ${x.id}`);
    ids.add(x.id);
    if (!LEVEL_B[x.level]) throw new Error(`listening ${x.id}: bad level`);
    for (const [who, en, bn] of x.lines) {
      if (!x.speakers[who]) throw new Error(`listening ${x.id}: unknown speaker ${who}`);
      if (!en?.trim() || !bn?.trim()) throw new Error(`listening ${x.id}: empty line`);
    }
    x.questions.forEach((q, i) => {
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length || new Set(q.options).size !== q.options.length || !q.whyBn) {
        throw new Error(`listening ${x.id} q${i + 1}: bad question`);
      }
    });
  }
}
