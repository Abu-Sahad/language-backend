// Memory model for the mistakes notebook: when should a corrected sentence
// come back so it is caught just before it is forgotten?
//
// Half-life regression, like the word model (memory.js):
//   P(still said right after Δ days) = 2^(−Δ / h),
//   log2 h = θ · [1, times said right, reviews missed, sentence length, word memory]
// "word memory" is the learner's personal factor from the word model: someone
// who keeps words longer than most probably keeps sentences longer too.
//
// θ starts from values that reproduce the old fixed steps (1, 3, 7, 21 days
// at 90% recall), and is learned from every learner's mistake reviews (each
// review: how long since it was last said right, and whether it was said right
// this time), with a pull towards the start values that fades as reviews pile
// up. The newest 20% of reviews check it against the old fixed steps.
//
// A mistake is "learnt" (no more reviews) once its next interval reaches 60 days.

import { mistakeLog, mistakeLogCount } from "./db.js";
import { personalDelta } from "./memory.js";

const TARGET = 0.9;
const MAX_DAYS = 120;
const THETA0 = [1.2, 1.45, -0.8, -0.3, 0.5];
const FEATURES_BN = ["শুরু", "কতবার ঠিক বলেছেন", "কতবার রিভিশনে ভুল", "বাক্যের দৈর্ঘ্য", "শব্দ মনে রাখার ক্ষমতা"];
const PRIOR_WEIGHT = 15;
const RETRAIN_EVERY = 100;

let theta = [...THETA0];
let trainedOn = -1;
let quality = null;
let pending = false;
const factorCache = new Map();

function factor(userId) {
  const hit = factorCache.get(userId);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.v;
  let v = 0;
  try {
    v = personalDelta(userId);
  } catch {
    v = 0;
  }
  factorCache.set(userId, { at: Date.now(), v });
  return v;
}

const features = (m) => [1, m.fixes, Math.min(m.misses, 5), (Math.min(m.words, 30) - 8) / 8, m.factor ?? 0];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const logH = (m, th = theta) => Math.max(-3, Math.min(11, dot(th, features(m))));
const recallAt = (delta, lh) => Math.min(0.9999, Math.max(0.0001, 2 ** (-delta / 2 ** lh)));

function fit(rows, iterations = 150) {
  const th = [...THETA0];
  const n = rows.length;
  if (!n) return th;
  const xs = rows.map(features);
  const m = new Array(th.length).fill(0);
  const v = new Array(th.length).fill(0);
  for (let it = 1; it <= iterations; it++) {
    const g = th.map((t, j) => (2 * PRIOR_WEIGHT * (t - THETA0[j])) / n);
    rows.forEach((r, i) => {
      const z = Math.max(-3, Math.min(11, dot(th, xs[i])));
      const p = recallAt(r.delta, z);
      const d = ((r.recalled - p) * Math.log(p) * Math.LN2) / (1 - p) / n;
      for (let j = 0; j < th.length; j++) g[j] += d * xs[i][j];
    });
    for (let j = 0; j < th.length; j++) {
      m[j] = 0.9 * m[j] + 0.1 * g[j];
      v[j] = 0.999 * v[j] + 0.001 * g[j] * g[j];
      th[j] -= (0.06 * (m[j] / (1 - 0.9 ** it))) / (Math.sqrt(v[j] / (1 - 0.999 ** it)) + 1e-8);
    }
  }
  return th;
}

function evaluate(rows, th) {
  let loss = 0;
  const scored = rows.map((r) => {
    const p = recallAt(r.delta, logH(r, th));
    loss -= r.recalled ? Math.log(p) : Math.log(1 - p);
    return { p, y: r.recalled };
  });
  scored.sort((a, b) => a.p - b.p);
  let pos = 0;
  let rank = 0;
  scored.forEach((s, i) => {
    if (s.y) {
      pos++;
      rank += i + 1;
    }
  });
  const neg = scored.length - pos;
  return { logLoss: Math.round((loss / rows.length) * 1000) / 1000, auc: pos && neg ? Math.round(((rank - (pos * (pos + 1)) / 2) / (pos * neg)) * 1000) / 1000 : null };
}

export function trainMistakes() {
  trainedOn = mistakeLogCount();
  const rows = mistakeLog()
    .filter((r) => r.delta > 0.01)
    .map((r) => ({ ...r, factor: factor(r.userId) }));
  if (rows.length < 50) {
    theta = [...THETA0];
    quality = null;
    return { reviews: rows.length };
  }
  const cut = Math.floor(rows.length * 0.8);
  const test = rows.slice(cut);
  quality = { testReviews: test.length, model: evaluate(test, fit(rows.slice(0, cut))), fixedSteps: evaluate(test, THETA0) };
  theta = fit(rows);
  return { reviews: rows.length, quality };
}

function ensure() {
  if (trainedOn < 0) trainMistakes();
}

export function maybeRetrainMistakes() {
  if (pending || trainedOn < 0 || mistakeLogCount() - trainedOn < RETRAIN_EVERY) return;
  pending = true;
  setImmediate(() => {
    try {
      trainMistakes();
    } catch (err) {
      console.warn("mistake model training failed:", err?.message ?? err);
    } finally {
      pending = false;
    }
  });
}

/** What db.mistakes / db.markMistake use: the next interval and the chance it is remembered now. */
export function mistakeScheduler(userId) {
  ensure();
  const f = factor(userId);
  return {
    interval: (m) => Math.max(1, Math.min(MAX_DAYS, Math.round(2 ** logH({ ...m, factor: f }) * Math.log2(1 / TARGET)))),
    recall: (m) => (m.at ? recallAt(Math.max(0, (Date.now() - new Date(m.at).getTime()) / 86_400_000), logH({ ...m, factor: f })) : null),
  };
}

export function mistakeModel() {
  ensure();
  return {
    reviews: trainedOn,
    quality,
    weights: theta.map((t, j) => ({ bn: FEATURES_BN[j], value: Math.round(t * 100) / 100, start: THETA0[j] })),
  };
}
