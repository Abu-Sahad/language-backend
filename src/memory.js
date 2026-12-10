// Memory model for word review: when will this learner forget this word?
//
// Half-life regression (Settles & Meeder, "A Trainable Spaced Repetition
// Model for Language Learning", ACL 2016 — the model behind Duolingo's review):
//
//   chance of recall after Δ days   p = 2^(−Δ / h)
//   memory half-life (days)         h = 2^(θ · x + δ_learner)
//
// x describes the word for this learner (how often it was recalled / forgotten,
// how hard the word is for everyone, its length). θ is learned from every
// learner's reviews by gradient descent on log-loss, starting from (and
// regularised towards) weights that reproduce the old fixed 1-2-4-7-15-30 day
// boxes, so it behaves sensibly before there is any data.
//
// δ_learner personalises it: a learner who remembers better than the model
// expects gets longer gaps, one who forgets faster gets shorter ones (MAP
// estimate with a normal prior, so a few reviews barely move it).
//
// A word is shown again when its chance of recall falls to TARGET (90%), and
// due words are reviewed most-at-risk first.

import { reviewLog, reviewLogCount, reviewLogFor, seenWords, wordTotals } from "./db.js";

const TARGET = 0.9;
const MAX_DAYS = 180;
const FEATURES = ["bias", "recalled", "forgotten", "word difficulty", "word length"];
/** Weights that mimic the fixed Leitner boxes (the prior and the cold start). */
const THETA0 = [-0.8, 3.25, -1.0, -2.0, -0.3];
const PRIOR_WEIGHT = 20; // pull towards THETA0, worth about this many reviews
const MAX_ROWS = 20000; // newest reviews used for training
const DELTA_SD = 0.5; // prior spread of the personal factor (log2 units)

let theta = [...THETA0];
let wordErr = new Map(); // lower(en) → smoothed share of reviews forgotten (all learners)
let trainedOn = -1; // review_log size at the last training
let quality = null; // held-out evaluation of the last training
let trainedAt = null;
const personal = new Map(); // userId → { n, delta }

// ---------- The model ----------

function features(w) {
  const err = wordErr.get(w.en.toLowerCase()) ?? 1 / 3;
  return [1, Math.sqrt(1 + w.right), Math.sqrt(1 + w.wrong), err - 1 / 3, (Math.min(w.en.length, 18) - 6) / 6];
}
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
/** log2 of the memory half-life (days). */
const logHalfLife = (w, th = theta, delta = 0) => Math.max(-4, Math.min(12, dot(th, features(w)) + delta));
const recallAt = (delta, logH) => Math.min(0.9999, Math.max(0.0001, 2 ** (-delta / 2 ** logH)));

function loadWordDifficulty() {
  wordErr = new Map(wordTotals().map((r) => [r.en, (r.wrong + 1) / (r.right + r.wrong + 3)]));
}

/** Mean log-loss and AUC of predictions on review rows. */
function evaluate(rows, th, deltaOf = () => 0) {
  if (!rows.length) return null;
  let loss = 0;
  const scored = rows.map((r) => {
    const p = recallAt(r.delta, logHalfLife(r, th, deltaOf(r)));
    loss -= r.recalled ? Math.log(p) : Math.log(1 - p);
    return { p, y: r.recalled };
  });
  // AUC: chance a remembered review got a higher predicted recall than a forgotten one.
  scored.sort((a, b) => a.p - b.p);
  let pos = 0;
  let neg = 0;
  let rankSum = 0;
  scored.forEach((s, i) => {
    if (s.y) {
      pos++;
      rankSum += i + 1;
    } else neg++;
  });
  const auc = pos && neg ? (rankSum - (pos * (pos + 1)) / 2) / (pos * neg) : null;
  return { logLoss: loss / rows.length, auc };
}

/** Gradient descent (Adam) on mean log-loss + a pull towards THETA0. */
function fit(rows, iterations = 120) {
  const th = [...THETA0];
  const n = rows.length;
  if (!n) return th;
  const k = th.length;
  const xs = new Float64Array(n * k);
  rows.forEach((r, i) => features(r).forEach((v, j) => (xs[i * k + j] = v)));
  const m = new Float64Array(k);
  const v = new Float64Array(k);
  const grad = new Float64Array(k);
  const rate = 0.08;
  for (let it = 1; it <= iterations; it++) {
    for (let j = 0; j < k; j++) grad[j] = (2 * PRIOR_WEIGHT * (th[j] - THETA0[j])) / n;
    for (let i = 0; i < n; i++) {
      let z = 0;
      for (let j = 0; j < k; j++) z += th[j] * xs[i * k + j];
      z = z < -4 ? -4 : z > 12 ? 12 : z;
      const r = rows[i];
      const p = recallAt(r.delta, z);
      // d(log-loss)/dz for p = 2^(−Δ/2^z):  (y − p) · ln p · ln 2 / (1 − p)
      const g = ((r.recalled - p) * Math.log(p) * Math.LN2) / (1 - p) / n;
      for (let j = 0; j < k; j++) grad[j] += g * xs[i * k + j];
    }
    for (let j = 0; j < k; j++) {
      m[j] = 0.9 * m[j] + 0.1 * grad[j];
      v[j] = 0.999 * v[j] + 0.001 * grad[j] * grad[j];
      th[j] -= (rate * (m[j] / (1 - 0.9 ** it))) / (Math.sqrt(v[j] / (1 - 0.999 ** it)) + 1e-8);
    }
  }
  return th;
}

/**
 * Re-learns θ from the review history: first on the older 80% to measure, on
 * the newest 20%, how well it predicts compared with the old fixed boxes;
 * then on everything.
 */
export function trainMemory() {
  loadWordDifficulty();
  const rows = reviewLog(MAX_ROWS).filter((r) => r.delta > 0.01);
  trainedOn = reviewLogCount();
  trainedAt = new Date().toISOString();
  personal.clear();
  if (rows.length < 50) {
    theta = [...THETA0];
    quality = null;
    return { samples: rows.length };
  }
  const cut = Math.floor(rows.length * 0.8);
  const train = rows.slice(0, cut);
  const test = rows.slice(cut);
  const model = evaluate(test, fit(train));
  const boxes = evaluate(test, THETA0);
  const share = test.reduce((a, r) => a + r.recalled, 0) / test.length;
  const constant = -(share * Math.log(Math.max(share, 1e-4)) + (1 - share) * Math.log(Math.max(1 - share, 1e-4)));
  quality = { testRows: test.length, model, fixedBoxes: boxes, constantLogLoss: constant };
  theta = fit(rows);
  return { samples: rows.length, quality };
}

function ensureTrained() {
  if (trainedOn < 0) trainMemory();
}

/** Retrains after every 200 new reviews, after the current response has gone out. */
let pending = false;
export function maybeRetrain() {
  if (pending || trainedOn < 0 || reviewLogCount() - trainedOn < 200) return;
  pending = true;
  setImmediate(() => {
    try {
      trainMemory();
    } catch (err) {
      console.warn("Memory model training failed:", err?.message ?? err);
    } finally {
      pending = false;
    }
  });
}

/** The learner's personal memory factor δ (log2 units; 0 = like everyone), MAP on a grid. */
export function personalDelta(userId) {
  ensureTrained();
  const n = reviewLogCount(userId);
  const cached = personal.get(userId);
  if (cached && cached.n === n) return cached.delta;
  const rows = reviewLogFor(userId).filter((r) => r.delta > 0.01);
  let delta = 0;
  if (rows.length >= 10) {
    const base = rows.map((r) => logHalfLife(r));
    let best = -Infinity;
    for (let d = -2; d <= 2.0001; d += 0.05) {
      let ll = -(d * d) / (2 * DELTA_SD ** 2);
      rows.forEach((r, i) => {
        const p = recallAt(r.delta, base[i] + d);
        ll += r.recalled ? Math.log(p) : Math.log(1 - p);
      });
      if (ll > best) {
        best = ll;
        delta = Math.round(d * 100) / 100;
      }
    }
  }
  personal.set(userId, { n, delta });
  return delta;
}

const daysSince = (iso, now) => Math.max(0, (now - new Date(iso).getTime()) / 86_400_000);

// ---------- What the rest of the app uses ----------

/** Days until the next review of a word (after the answer was recorded), for answerReview. */
export function intervalFor(userId) {
  ensureTrained();
  const delta = personalDelta(userId);
  return (w) => {
    const h = 2 ** logHalfLife(w, theta, delta);
    // p = TARGET when Δ = h · log2(1/TARGET)
    return Math.max(1, Math.min(MAX_DAYS, Math.round(h * Math.log2(1 / TARGET))));
  };
}

/** Due words, most likely to be forgotten first, each with its chance of recall now (0–100). */
export function rankDue(userId, words, limit = 30) {
  ensureTrained();
  const delta = personalDelta(userId);
  const now = Date.now();
  return words
    .map(({ right, wrong, lastSeen, ...w }) => ({
      ...w,
      recall: lastSeen ? Math.round(recallAt(daysSince(lastSeen, now), logHalfLife({ en: w.en, right, wrong }, theta, delta)) * 100) : null,
    }))
    .sort((a, b) => (a.recall ?? -1) - (b.recall ?? -1))
    .slice(0, limit);
}

/** The learner's memory at a glance: how much of the deck they'd remember now and in a week. */
export function memorySummary(userId) {
  ensureTrained();
  const delta = personalDelta(userId);
  const now = Date.now();
  const words = seenWords(userId);
  const week = 7;
  let sumNow = 0;
  let sumWeek = 0;
  let atRisk = 0;
  for (const w of words) {
    const logH = logHalfLife(w, theta, delta);
    const d = daysSince(w.lastSeen, now);
    const p = recallAt(d, logH);
    sumNow += p;
    sumWeek += recallAt(d + week, logH);
    if (p < 0.8) atRisk++;
  }
  const n = words.length;
  return {
    words: n,
    recallNow: n ? Math.round((sumNow / n) * 100) : null,
    recallInWeek: n ? Math.round((sumWeek / n) * 100) : null,
    atRisk,
    // 2^δ: how much longer (or shorter) this learner keeps words than the model's average learner.
    factor: Math.round(2 ** delta * 100) / 100,
    reviews: reviewLogCount(userId),
    target: Math.round(TARGET * 100),
  };
}

/** How the model is doing, for the curious (GET /api/memory/model). */
export function memoryModel() {
  ensureTrained();
  return {
    method: "Half-life regression (Settles & Meeder 2016) + personal factor",
    target: TARGET,
    weights: Object.fromEntries(FEATURES.map((f, i) => [f, Math.round(theta[i] * 1000) / 1000])),
    reviews: trainedOn,
    trainedAt,
    quality,
  };
}
