// Which words does this learner know already? A Rasch-type item response model:
//
//   chance of knowing word w   p = 1 / (1 + e^(−A · (θ − b_w)))
//   chance of a right answer   c + (1 − c) · p        (c = lucky guess, by question kind)
//
// θ is the learner's vocabulary, b_w how hard the word is, on one scale. b_w
// starts from the word's level and moves with what all learners answer (MAP).
// θ starts from the learner's place in the course and moves with their answers.
// Only what a learner knew before studying the word here counts as evidence;
// practised words would make everyone look better than they are.
//
// Used for: the next words worth learning, the quick check that finds words
// already known, and an estimate of how many of the site's words they know.

import { knowledgeRows, wordTryCount } from "./db.js";
import { dictionary, WORD_LEVELS } from "./library.js";

const A = 1.2;
/** Guess rate and weight of the evidence. "I know this" is a claim, not an answer, so it counts less. */
const KIND = { mean: [0.25, 1], listen: [0.25, 1], gap: [0.25, 1], check: [0.12, 1], recall: [0.02, 1], mark: [0.3, 0.4] };
const WORD_SD = 0.7;
/** Wide: someone who starts at chapter 1 may know a lot already. */
const LEARNER_SD = 2;
const GRID = Array.from({ length: 97 }, (_, i) => -6 + i * 0.125);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const logistic = (z) => 1 / (1 + Math.exp(-z));

export const byWord = new Map(dictionary.map((w) => [w.en.toLowerCase(), w]));
/** Level 0–5 on the scale: B1 words sit at 0. */
const scaleOf = (level) => level - 3;
const priorOf = (w) => scaleOf(w.level) + clamp((w.en.length - 7) * 0.04, -0.2, 0.3);
const prior = new Map(dictionary.map((w) => [w.en.toLowerCase(), priorOf(w)]));

let difficulty = new Map(prior);
let trainedOn = -1;
let quality = null;
let samples = 0;

export const chanceKnown = (theta, en) => logistic(A * (theta - (difficulty.get(en) ?? 0)));
const chanceRight = (theta, b, kind) => {
  const c = KIND[kind]?.[0] ?? 0.25;
  return c + (1 - c) * logistic(A * (theta - b));
};

/** θ from a learner's evidence: posterior mean and spread on a grid. */
function estimate(rows, mean, bs) {
  let total = 0;
  const logs = GRID.map((t) => {
    let ll = -((t - mean) ** 2) / (2 * LEARNER_SD ** 2);
    for (const r of rows) {
      const p = clamp(chanceRight(t, bs.get(r.en) ?? 0, r.kind), 1e-4, 1 - 1e-4);
      ll += (KIND[r.kind]?.[1] ?? 1) * Math.log(r.ok ? p : 1 - p);
    }
    return ll;
  });
  const top = Math.max(...logs);
  const post = logs.map((l) => Math.exp(l - top));
  for (const p of post) total += p;
  const theta = GRID.reduce((a, t, i) => a + (t * post[i]) / total, 0);
  const se = Math.sqrt(GRID.reduce((a, t, i) => a + ((t - theta) ** 2 * post[i]) / total, 0));
  return { theta, se };
}

function groupBy(rows, key) {
  const map = new Map();
  for (const r of rows) {
    const list = map.get(r[key]);
    if (list) list.push(r);
    else map.set(r[key], [r]);
  }
  return map;
}

/** Learners and words in turn: θ given the difficulties, then each b by its MAP on a small grid. */
function fit(rows) {
  let bs = new Map(prior);
  const learners = groupBy(rows, "userId");
  const words = groupBy(rows, "en");
  for (let round = 0; round < 3; round++) {
    const thetas = new Map([...learners].map(([id, list]) => [id, estimate(list, -1, bs).theta]));
    const next = new Map(prior);
    for (const [en, list] of words) {
      const b0 = prior.get(en);
      if (b0 === undefined) continue;
      let best = -Infinity;
      for (let d = -2; d <= 2.001; d += 0.1) {
        let ll = -(d * d) / (2 * WORD_SD ** 2);
        for (const r of list) {
          const p = clamp(chanceRight(thetas.get(r.userId), b0 + d, r.kind), 1e-4, 1 - 1e-4);
          ll += (KIND[r.kind]?.[1] ?? 1) * Math.log(r.ok ? p : 1 - p);
        }
        if (ll > best) {
          best = ll;
          next.set(en, b0 + d);
        }
      }
    }
    bs = next;
  }
  return bs;
}

/** Mean log-loss on real answers, each learner's θ taken from the training rows only. */
function logLoss(test, train, bs) {
  const learners = groupBy(train, "userId");
  const thetas = new Map();
  let loss = 0;
  for (const r of test) {
    if (!thetas.has(r.userId)) thetas.set(r.userId, estimate(learners.get(r.userId) ?? [], -1, bs).theta);
    const p = clamp(chanceRight(thetas.get(r.userId), bs.get(r.en) ?? 0, r.kind), 1e-4, 1 - 1e-4);
    loss -= Math.log(r.ok ? p : 1 - p);
  }
  return loss / test.length;
}

function train() {
  trainedOn = wordTryCount();
  // Oldest first, so the newest fifth is the held-out part.
  const rows = knowledgeRows().filter((r) => prior.has(r.en)).reverse();
  const answers = rows.filter((r) => r.kind !== "mark");
  samples = answers.length;
  quality = null;
  // Too little to say anything about single words: their level is the best guess.
  if (answers.length < 100) {
    difficulty = new Map(prior);
    return;
  }
  const cut = Math.floor(answers.length * 0.8);
  const [old, held] = [answers.slice(0, cut), answers.slice(cut)];
  quality = { testRows: held.length, learned: logLoss(held, old, fit(old)), byLevelOnly: logLoss(held, old, prior) };
  difficulty = fit(rows);
}

/** Trained when first needed, and again after every 200 new answers. */
export function ensureWordModel() {
  if (trainedOn < 0 || wordTryCount() - trainedOn >= 200) train();
}

/** The learner's θ. `level`: where they are (0 Starter … 5 C1), used until they have answered enough. */
export function learnerVocabulary(userId, level) {
  ensureWordModel();
  const rows = knowledgeRows(userId, 600).filter((r) => prior.has(r.en));
  return { ...estimate(rows, scaleOf(level) - 0.4, difficulty), evidence: rows.length };
}

/** Quick check: how much an answer about this word would say about θ. */
export function informationOf(theta, en) {
  const p = chanceKnown(theta, en);
  return p * (1 - p);
}

export function wordModelInfo() {
  ensureWordModel();
  const round = (x) => Math.round(x * 1000) / 1000;
  const moved = [...difficulty].map(([en, b]) => ({ en, shift: round(b - prior.get(en)) })).filter((x) => x.shift !== 0);
  moved.sort((a, b) => b.shift - a.shift);
  return {
    method: "Item response model (Rasch): learner vocabulary against word difficulty, difficulty learned from every learner's first answers",
    levels: WORD_LEVELS,
    words: dictionary.length,
    answers: samples,
    quality: quality && { testRows: quality.testRows, learned: round(quality.learned), byLevelOnly: round(quality.byLevelOnly) },
    harderThanTheirLevel: moved.slice(0, 10).filter((x) => x.shift > 0),
    easierThanTheirLevel: moved.slice(-10).reverse().filter((x) => x.shift < 0),
  };
}
