// Speaking ML: models that learn from every learner's speaking, not from
// hand-set rules.
//
// 1. Level model: ordinal logistic regression ("proportional odds"). Twelve
//    measures of a 4-week window of speaking (sentence length, clean answers,
//    mistakes per 100 words, word variety, rare words, joined sentences, tenses,
//    speed, pauses, fillers, clarity, pronunciation) give a latent score
//    η = w·x, and P(level ≤ k) = σ(θ_k − η). It is trained on every learner's
//    labelled snapshots: the AI examiner's verdict in the speaking level check
//    (weight 1) and the adaptive level test (weight 0.3: a grammar/reading test,
//    so a weaker label for speaking). The weights start from a prior that
//    matches the old hand-set score, and the data pulls them away from it as it
//    grows (L2 pull towards the prior). Held-out learners (one in five) check
//    it against the prior and the old rule.
// 2. Speaking style: each learner's five sides (accuracy, fluency, sentence
//    building, vocabulary, pronunciation), relative to their own level and
//    standardised over all learners, are grouped by k-means. The clusters start
//    from five named styles and stay tied to them (centroids shrunk towards the
//    named style), so a cluster always has a name and a tip.
// 3. Peer insight: among learners of the same style, those whose latent level
//    rose most over 8 weeks are compared with the rest on what they did
//    (answers a week, days, mic use, class/partner answers, grammar practice,
//    word review). Correlation, not proof, and the page says so.
// 4. What to raise: from the learner's latent score, the gap to the next
//    level's threshold is split over the measures with the most weight and the
//    most room, as concrete targets ("sentence length 5.2 → 6.8 words").
//
// The models refresh in the background (every 6 hours, or after 10 new labels)
// in small slices so the server never blocks; until then the prior is used.
//
// GET /users/:id/speaking/ml   the learner's ML analysis
// GET /speaking/model          the models: weights, held-out quality, clusters

import express from "express";
import { cefr, scores } from "./analysis.js";
import { addDays, allLevelChecks, allLevelTestResults, dayOf, levelChecks, levelLabelCount, speakingLearners, studyCounts, today } from "./db.js";
import { requireUser } from "./http.js";
import { speakingDays, windowMeasures } from "./speaking.js";

export const speakingMLRouter = express.Router();

export const LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1"];
const WINDOW = 28; // days of speaking in one snapshot
const MIN_TURNS = 5; // answers a snapshot needs
const REFRESH_MS = 6 * 3600_000;
const COHORT_DAYS = 56; // two windows: then and now
const COHORT_MAX = 3000;
const TRAIN_MAX_USERS = 4000;
const LABELS_PER_USER = 8;
const TEST_WEIGHT = 0.3;
const PRIOR_W = 20; // pseudo-snapshots of pull towards the prior weights
const PRIOR_T = 10; // … and thresholds
const SLICE = 20; // learners per event-loop turn in the background job

const clip = (z) => Math.max(-3, Math.min(3, z));
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const sig = (t) => 1 / (1 + Math.exp(-t));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const round = (n, dp = 0) => (n == null ? null : Math.round(n * 10 ** dp) / 10 ** dp);
const pause = () => new Promise((r) => setImmediate(r));

// ---------- Measures ----------

// Each measure is put on a common scale z = ±(T(v) − centre)/scale, signed so
// that higher z is always better (fewer mistakes, fewer pauses). Fixed centres
// (a typical A2/B1 learner) keep the prior weights meaningful before any data.
const F = (id, bn, unit, get, centre, scale, w0, { log = false, lower = false, lo = 0, hi = 100, dp = 0 } = {}) => ({ id, bn, unit, get, centre, scale, w0, log, lower, lo, hi, dp });
export const FEATURES = [
  F("mlu", "গড় বাক্যের দৈর্ঘ্য", "শব্দ", (m) => m.mlu, 6, 0.45, 0.5, { log: true, lo: 1, hi: 30, dp: 1 }),
  F("accuracy", "নির্ভুল উত্তর", "%", (m) => (m.judged >= 3 ? ((m.clean + 1.8) / (m.judged + 3)) * 100 : null), 60, 20, 0.33),
  F("errors", "প্রতি ১০০ শব্দে ভুল", "টা", (m) => (m.judged >= 3 ? m.errPer100 : null), 8, 5, 0.17, { lower: true, hi: 50, dp: 1 }),
  F("variety", "শব্দের বৈচিত্র্য", "", (m) => m.variety ?? m.guiraud, 4.5, 1.2, 0.2, { lo: 1, hi: 15, dp: 1 }),
  F("rich", "সাধারণের বাইরের শব্দ", "%", (m) => m.richPct, 25, 10, 0.14),
  F("complex", "জোড়া বাক্য (because/when/if…)", "%", (m) => m.complexPct, 25, 20, 0.2),
  F("tenses", "যত রকম tense বলেছেন", "টা", (m) => Object.keys(m.tenses ?? {}).length, 3, 1.5, 0.17, { hi: 10 }),
  F("wpm", "বলার গতি", "শব্দ/মিনিট", (m) => (m.voice.wpm == null ? null : Math.min(170, m.voice.wpm)), 100, 30, 0.17, { lo: 20, hi: 170 }),
  F("pauses", "প্রতি মিনিটে থামা", "বার", (m) => m.voice.pausesPerMin, 6, 3, 0.08, { lower: true, hi: 30, dp: 1 }),
  F("fillers", "um/uh আর পুনরাবৃত্তি (প্রতি ১০০ শব্দে)", "টা", (m) => m.voice.fillersPer100, 4, 3, 0.08, { lower: true, hi: 40, dp: 1 }),
  F("clarity", "AI কতটা স্পষ্ট শুনেছে", "%", (m) => m.voice.clarity, 70, 15, 0.08),
  F("pron", "উচ্চারণ যাচাইয়ের স্কোর", "%", (m) => m.voice.pron, 70, 15, 0.08),
];
const W0 = FEATURES.map((f) => f.w0);
const TH0 = [-3.2, -1.4, 0.4, 2.0, 3.6];

const toZ = (f, v) => clip(((f.log ? Math.log(Math.max(0.5, v)) - Math.log(f.centre) : v - f.centre) / (f.log ? f.scale : f.scale)) * (f.lower ? -1 : 1));
const fromZ = (f, z) => {
  const u = (f.lower ? -z : z) * f.scale;
  const v = f.log ? f.centre * Math.exp(u) : f.centre + u;
  return Math.max(f.lo, Math.min(f.hi, v));
};

/**
 * A window's measures as a model input. Missing measures (no mic use, say) are
 * filled with the mean of the learner's other measures: "assume like the rest
 * of your speaking", which neither rewards nor punishes not using the mic.
 */
export function featurize(m) {
  const raw = FEATURES.map((f) => {
    const v = f.get(m);
    return v == null || !Number.isFinite(v) ? null : v;
  });
  const z = raw.map((v, j) => (v == null ? null : toZ(FEATURES[j], v)));
  const present = z.filter((v) => v != null);
  const fill = mean(present) ?? 0;
  return { raw, z, x: z.map((v) => v ?? fill), present: present.length };
}

// ---------- Level model (ordinal logistic regression) ----------

export function levelProbs(eta, th) {
  const c = th.map((t) => sig(t - eta));
  return LEVELS.map((_, k) => Math.max(1e-9, (k < th.length ? c[k] : 1) - (k > 0 ? c[k - 1] : 0)));
}
const argmax = (p) => p.reduce((best, v, i) => (v > p[best] ? i : best), 0);
/** The median level: steadier than the single most likely one for ordered levels. */
export const medianLevel = (p) => {
  let c = 0;
  for (let k = 0; k < p.length; k++) if ((c += p[k]) >= 0.5) return k;
  return p.length - 1;
};

/** Fits w and θ by Adam on the weighted log-likelihood plus an L2 pull to the prior. */
export function fitOrdinal(rows, { w0 = W0, th0 = TH0, iters = 300, lr = 0.05 } = {}) {
  let w = [...w0];
  let th = [...th0];
  if (!rows.length) return { w, th };
  const P = w.length + th.length;
  const m1 = new Array(P).fill(0);
  const m2 = new Array(P).fill(0);
  const total = rows.reduce((a, r) => a + r.wt, 0);
  for (let it = 1; it <= iters; it++) {
    const gw = new Array(w.length).fill(0);
    const gt = new Array(th.length).fill(0);
    for (const r of rows) {
      const eta = dot(w, r.x);
      const k = r.y;
      const up = k < th.length ? sig(th[k] - eta) : 1;
      const dn = k > 0 ? sig(th[k - 1] - eta) : 0;
      const p = Math.max(1e-9, up - dn);
      const dUp = k < th.length ? up * (1 - up) : 0;
      const dDn = k > 0 ? dn * (1 - dn) : 0;
      if (k < th.length) gt[k] -= (r.wt * dUp) / p;
      if (k > 0) gt[k - 1] += (r.wt * dDn) / p;
      const ge = (r.wt * (dUp - dDn)) / p;
      for (let j = 0; j < w.length; j++) gw[j] += ge * r.x[j];
    }
    for (let j = 0; j < w.length; j++) gw[j] = (gw[j] + PRIOR_W * (w[j] - w0[j])) / total;
    for (let k = 0; k < th.length; k++) gt[k] = (gt[k] + PRIOR_T * (th[k] - th0[k])) / total;
    const g = [...gw, ...gt];
    const params = [...w, ...th];
    for (let i = 0; i < P; i++) {
      m1[i] = 0.9 * m1[i] + 0.1 * g[i];
      m2[i] = 0.999 * m2[i] + 0.001 * g[i] * g[i];
      params[i] -= (lr * (m1[i] / (1 - 0.9 ** it))) / (Math.sqrt(m2[i] / (1 - 0.999 ** it)) + 1e-8);
    }
    w = params.slice(0, w.length);
    th = params.slice(w.length);
    for (let k = 1; k < th.length; k++) th[k] = Math.max(th[k], th[k - 1] + 0.3); // keep the thresholds in order
  }
  return { w, th };
}

/** Exact / within-one / mean error (in levels) / log-loss of a predictor on rows. */
function score(rows, predict) {
  let exact = 0;
  let near = 0;
  let err = 0;
  let ll = 0;
  let wsum = 0;
  let hasProbs = false;
  for (const r of rows) {
    const { level, probs } = predict(r);
    const d = Math.abs(level - r.y);
    exact += r.wt * (d === 0);
    near += r.wt * (d <= 1);
    err += r.wt * d;
    if (probs) {
      hasProbs = true;
      ll -= r.wt * Math.log(probs[r.y]);
    }
    wsum += r.wt;
  }
  return { exact: round(exact / wsum, 3), within1: round(near / wsum, 3), mae: round(err / wsum, 2), logloss: hasProbs ? round(ll / wsum, 3) : null };
}

/** A learner's stable fold (one in five held out). */
function fold(userId) {
  let h = 2166136261;
  for (const ch of userId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 5;
}

/** Held-out check: train on 4/5 of the learners, score on the rest; the old rule and the prior as baselines. */
export function evaluate(rows) {
  const test = rows.filter((r) => fold(r.userId) === 0 && r.wt === 1); // judge on examiner labels only
  const train = rows.filter((r) => fold(r.userId) !== 0);
  if (test.length < 10 || train.length < 20) return null;
  const fit = fitOrdinal(train);
  const counts = LEVELS.map((_, k) => train.filter((r) => r.y === k).reduce((a, r) => a + r.wt, 0));
  const majority = argmax(counts);
  const byModel = (p) => (r) => {
    const probs = levelProbs(dot(p.w, r.x), p.th);
    return { level: medianLevel(probs), probs };
  };
  return {
    n: test.length,
    learners: new Set(test.map((r) => r.userId)).size,
    model: score(test, byModel(fit)),
    prior: score(test, byModel({ w: W0, th: TH0 })),
    rule: score(test, (r) => ({ level: r.rule ?? majority })),
    majority: score(test, () => ({ level: majority })),
  };
}

// ---------- Speaking style (k-means tied to named styles) ----------

export const AXES = [
  { id: "accuracy", bn: "নির্ভুলতা", f: ["accuracy", "errors"] },
  { id: "fluency", bn: "সাবলীলতা", f: ["wpm", "pauses", "fillers"] },
  { id: "building", bn: "বাক্য গঠন", f: ["mlu", "complex", "tenses"] },
  { id: "vocabulary", bn: "শব্দভান্ডার", f: ["variety", "rich"] },
  { id: "pronunciation", bn: "উচ্চারণ", f: ["clarity", "pron"] },
];
const FIDX = new Map(FEATURES.map((f, j) => [f.id, j]));

export const STYLES = [
  {
    id: "careful",
    nameBn: "সাবধানী ও নির্ভুল",
    c: [1.2, -0.6, -0.6, -0.2, 0.2],
    descBn: "যা বলেন প্রায় নির্ভুল, কিন্তু বাক্য ছোট আর ধীরে — ভুলের ভয়ে ঝুঁকি কম নেন।",
    tipBn: "ভুলের ভয় কমান: প্রতিটা উত্তরে because / when / but দিয়ে আরেকটা ভাবনা জুড়ুন, আর বেশি করে মাইকে বলুন। ভুল হলে শিক্ষক ঠিক করে দেবেন।",
  },
  {
    id: "bold",
    nameBn: "সাহসী বক্তা",
    c: [-1.0, 0.8, 0.6, 0.2, -0.2],
    descBn: "দ্রুত আর বড় বাক্যে বলেন — দারুণ; কিন্তু ভুল একটু বেশি থেকে যায়।",
    tipBn: "গতি রাখুন, তবে প্রতিটা সংশোধন জোরে দুবার বলুন, আর স্মার্ট অনুশীলনে আপনার বারবারের ভুলের টপিকগুলো ঠিক করুন।",
  },
  {
    id: "wordsmith",
    nameBn: "শব্দপ্রেমী",
    c: [-0.2, -0.4, -0.3, 1.2, -0.2],
    descBn: "শব্দ ভালো জানেন আর নানা শব্দ ব্যবহার করেন, কিন্তু বাক্য গঠন ও সাবলীলতা একটু পিছিয়ে।",
    tipBn: "জানা শব্দগুলো পুরো বাক্যের ছাঁচে বসান: শ্যাডোইং করুন আর পার্টনারের সাথে লম্বা উত্তর দিন।",
  },
  {
    id: "clear",
    nameBn: "স্পষ্ট উচ্চারণ",
    c: [-0.2, 0.2, -0.4, -0.4, 1.2],
    descBn: "উচ্চারণ পরিষ্কার, AI সহজে বোঝে; বাক্যের দৈর্ঘ্য আর শব্দভান্ডারে জায়গা আছে।",
    tipBn: "ভালো উচ্চারণ কাজে লাগান: প্রতিদিনের নতুন শব্দগুলো নিজের বাক্যে বলুন, আর ২-৩টা বাক্য জুড়ে উত্তর দিন।",
  },
  {
    id: "balanced",
    nameBn: "ভারসাম্যপূর্ণ",
    c: [0, 0, 0, 0, 0],
    descBn: "সব দিক মোটামুটি সমান — কোনো একটা দিকে খুব পিছিয়ে নেই।",
    tipBn: "এখন উন্নতির উপায় একটাই: বেশি কথা বলা। রোজ শিক্ষকের ক্লাস বা পার্টনারের সাথে ১০ মিনিট।",
  },
];
const STYLE_PULL = 8; // pseudo-learners pulling each centroid towards its named style

/** The five sides, each relative to the learner's own average (so style, not level). */
export function rawStyle(z) {
  const axes = AXES.map((a) => mean(a.f.map((id) => z[FIDX.get(id)]).filter((v) => v != null)));
  const present = axes.filter((v) => v != null);
  if (present.length < 2) return null;
  const avg = mean(present);
  return axes.map((v) => (v == null ? null : v - avg));
}
/** Standardised over all learners (once there are enough): a missing side counts as typical. */
const standardise = (s, norm) => s.map((v, i) => (v == null ? 0 : norm ? (v - norm.mean[i]) / norm.sd[i] : v));
const dist2 = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
const nearest = (v, centroids) => centroids.reduce((best, c, i) => (dist2(v, c) < dist2(v, centroids[best]) ? i : best), 0);

export function kmeans(vectors, iters = 15) {
  let centroids = STYLES.map((s) => [...s.c]);
  let assign = vectors.map((v) => nearest(v, centroids));
  for (let it = 0; it < iters; it++) {
    centroids = STYLES.map((s, c) => {
      const mine = vectors.filter((_, i) => assign[i] === c);
      return s.c.map((p, d) => (mine.reduce((a, v) => a + v[d], 0) + STYLE_PULL * p) / (mine.length + STYLE_PULL));
    });
    const next = vectors.map((v) => nearest(v, centroids));
    const moved = next.some((a, i) => a !== assign[i]);
    assign = next;
    if (!moved) break;
  }
  return { centroids, assign };
}

// ---------- Peer insight ----------

const ACTS = [
  { id: "answers", bn: "সপ্তাহে উত্তর", unit: "টা" },
  { id: "days", bn: "সপ্তাহে কথা বলার দিন", unit: "দিন" },
  { id: "mic", bn: "মাইকে বলা উত্তর", unit: "%" },
  { id: "teacher", bn: "সপ্তাহে শিক্ষকের ক্লাসে উত্তর", unit: "টা" },
  { id: "partner", bn: "সপ্তাহে পার্টনারের সাথে উত্তর", unit: "টা" },
  { id: "practice", bn: "সপ্তাহে grammar অনুশীলনের প্রশ্ন", unit: "টা" },
  { id: "reviews", bn: "সপ্তাহে শব্দ ঝালাই", unit: "টা" },
];

function activities(userId, days, from, to) {
  const turns = days.flatMap((d) => d.turns);
  const weeks = COHORT_DAYS / 7;
  const study = studyCounts(userId, `${from}T00:00:00.000Z`, `${addDays(to, 1)}T00:00:00.000Z`);
  return {
    answers: turns.length / weeks,
    days: days.filter((d) => d.turns.length || d.voice.length).length / weeks,
    mic: turns.length ? (turns.filter((t) => t.spoken).length / turns.length) * 100 : 0,
    teacher: turns.filter((t) => t.source === "teacher").length / weeks,
    partner: turns.filter((t) => t.source === "partner").length / weeks,
    practice: study.practice / weeks,
    reviews: study.reviews / weeks,
  };
}

function peerInsight(peers) {
  const ok = peers.filter((p) => p.gain != null);
  if (ok.length < 9) return null;
  const sorted = [...ok].sort((a, b) => b.gain - a.gain);
  const gainers = sorted.slice(0, Math.ceil(ok.length / 3)).filter((p) => p.gain > 0.1);
  const others = sorted.slice(gainers.length);
  if (gainers.length < 3 || others.length < 3) return null;
  const acts = ACTS.map((a) => {
    const g = mean(gainers.map((p) => p.acts[a.id]));
    const o = mean(others.map((p) => p.acts[a.id]));
    const eps = a.unit === "%" ? 5 : 0.5;
    return { ...a, gainers: round(g, 1), others: round(o, 1), lift: (g + eps) / (o + eps) };
  })
    .filter((a) => a.lift >= 1.25 && a.gainers - a.others >= (a.unit === "%" ? 5 : 0.5))
    .sort((a, b) => b.lift - a.lift)
    .slice(0, 3)
    .map(({ lift, ...a }) => ({ ...a, lift: round(lift, 1) }));
  return { n: ok.length, gainers: gainers.length, gain: round(mean(gainers.map((p) => p.gain)), 2), acts };
}

// ---------- State and the background refresh ----------

const state = {
  model: { w: W0, th: TH0 },
  trained: false,
  at: 0,
  labels: { checks: 0, tests: 0, learners: 0, rows: 0 },
  quality: null,
  norm: null,
  cohort: null, // { learners, centroids, sizes, insight: Map(styleIndex → insight), all, typical }
  running: null,
};

const eta = (x, model = state.model) => dot(model.w, x);
const latentLevel = (x, model = state.model) => {
  const probs = levelProbs(eta(x, model), model.th);
  return { probs, level: medianLevel(probs), expected: probs.reduce((a, p, k) => a + p * k, 0) };
};

/** Labelled snapshots for training: [{ userId, x, y, wt, rule }] from every learner's level checks and tests. */
async function trainingRows() {
  const since = new Date(Date.now() - 365 * 86_400_000).toISOString();
  const labels = new Map();
  const add = (userId, y, at, wt) => {
    if (at < since || y < 0) return;
    const list = labels.get(userId) ?? labels.set(userId, []).get(userId);
    list.push({ y, at, wt });
  };
  const checks = allLevelChecks();
  const tests = allLevelTestResults();
  for (const c of checks) add(c.userId, LEVELS.indexOf(c.level), c.at, 1);
  const TEST_TO_CEFR = [0, 1, 2, 2, 3, 4, 5]; // roadmap 0 Starter … 6 C1 (B1− counts as A2)
  for (const t of tests) add(t.userId, TEST_TO_CEFR[t.level] ?? -1, t.at, TEST_WEIGHT);
  const rows = [];
  let n = 0;
  for (const [userId, list] of [...labels.entries()].slice(-TRAIN_MAX_USERS)) {
    const mine = list.sort((a, b) => a.at.localeCompare(b.at)).slice(-LABELS_PER_USER);
    const first = addDays(dayOf(mine[0].at), -WINDOW + 1);
    let days;
    try {
      days = speakingDays(userId, first);
    } catch {
      continue;
    }
    for (const l of mine) {
      const end = dayOf(l.at);
      const win = days.filter((d) => d.date <= end && d.date > addDays(end, -WINDOW));
      const m = windowMeasures(win);
      if (m.turns < MIN_TURNS) continue;
      const f = featurize(m);
      const s = scores(m);
      const rule = cefr(s.overall, m.mlu, m.turns);
      rows.push({ userId, x: f.x, y: l.y, wt: l.wt, rule: rule ? LEVELS.indexOf(rule.level) : null });
    }
    if (++n % SLICE === 0) await pause();
  }
  return { rows, checks: checks.length, tests: tests.length };
}

/** Every recent learner's style and 8-week change, for the clusters and the peer insight. */
async function cohort() {
  const now = today();
  const from = addDays(now, -COHORT_DAYS + 1);
  const mid = addDays(now, -WINDOW + 1);
  const ids = speakingLearners(`${addDays(from, -1)}T00:00:00.000Z`, COHORT_MAX);
  const people = [];
  let n = 0;
  for (const userId of ids) {
    try {
      const days = speakingDays(userId, from);
      const mNow = windowMeasures(days.filter((d) => d.date >= mid));
      const mThen = windowMeasures(days.filter((d) => d.date < mid));
      if (mNow.turns >= MIN_TURNS) {
        const f = featurize(mNow);
        const style = rawStyle(f.z);
        const then = mThen.turns >= MIN_TURNS ? featurize(mThen) : null;
        people.push({
          userId,
          raw: f.raw,
          level: latentLevel(f.x).level,
          eta: eta(f.x),
          gain: then ? eta(f.x) - eta(then.x) : null,
          style,
          acts: activities(userId, days, from, now),
        });
      }
    } catch (err) {
      console.warn("speaking ML cohort: skipped a learner:", err?.message ?? err);
    }
    if (++n % SLICE === 0) await pause();
  }
  const styled = people.filter((p) => p.style);
  // Standardise the sides over all learners once there are enough of them.
  let norm = null;
  if (styled.length >= 30) {
    const m = AXES.map((_, i) => mean(styled.map((p) => p.style[i]).filter((v) => v != null)) ?? 0);
    const sd = AXES.map((_, i) => {
      const xs = styled.map((p) => p.style[i]).filter((v) => v != null);
      const v = xs.length > 1 ? xs.reduce((a, x) => a + (x - m[i]) ** 2, 0) / (xs.length - 1) : 1;
      return Math.max(0.15, Math.sqrt(v));
    });
    norm = { mean: m, sd };
  }
  const vectors = styled.map((p) => standardise(p.style, norm));
  const { centroids, assign } = kmeans(vectors);
  styled.forEach((p, i) => (p.cluster = assign[i]));
  const insight = new Map(STYLES.map((_, c) => [c, peerInsight(styled.filter((p) => p.cluster === c))]));
  // Each level's typical measures, from the learners the model places there (needs 5).
  const typical = LEVELS.map((_, k) => {
    const at = people.filter((p) => p.level === k);
    return at.length >= 5 ? FEATURES.map((_, j) => mean(at.map((p) => p.raw[j]).filter((v) => v != null))) : null;
  });
  return {
    learners: people.length,
    norm,
    centroids,
    sizes: STYLES.map((_, c) => styled.filter((p) => p.cluster === c).length),
    insight,
    all: peerInsight(people),
    typical,
  };
}

async function refresh() {
  const t0 = Date.now();
  const { rows, checks, tests } = await trainingRows();
  const learners = new Set(rows.map((r) => r.userId)).size;
  const quality = evaluate(rows);
  const model = rows.length ? fitOrdinal(rows) : { w: W0, th: TH0 };
  state.model = model;
  state.trained = rows.length > 0;
  state.labels = { checks, tests, learners, rows: rows.length };
  state.quality = quality;
  const c = await cohort();
  state.cohort = c;
  state.norm = c.norm;
  state.at = Date.now();
  console.log(
    `Speaking ML: ${rows.length} labelled snapshots from ${learners} learners, ${c.learners} learners in the style model (${Date.now() - t0} ms)` +
      (quality ? `; held-out exact ${quality.model.exact} (rule ${quality.rule.exact}, prior ${quality.prior.exact})` : "")
  );
}

/** Starts a refresh unless one is running; resolves when it is done. */
export function refreshSpeakingML() {
  if (!state.running) {
    state.running = refresh()
      .catch((err) => console.warn("speaking ML refresh failed:", err?.message ?? err))
      .finally(() => (state.running = null));
  }
  return state.running;
}

function maybeRefresh() {
  if (state.running) return;
  const labels = levelLabelCount();
  if (!state.at || Date.now() - state.at > REFRESH_MS || labels >= state.labels.checks + state.labels.tests + 10) void refreshSpeakingML();
}

/** Server start: build the models in the background. */
export function checkSpeakingML() {
  setTimeout(() => void refreshSpeakingML(), 3000).unref?.();
}

// ---------- One learner ----------

const SURE_BN = { low: "আরও কথা বললে নিশ্চিত হবে", medium: "মোটামুটি নিশ্চিত", high: "যথেষ্ট তথ্য থেকে" };

function levers(f, x, model) {
  const e = eta(x, model);
  const now = medianLevel(levelProbs(e, model.th));
  if (now >= LEVELS.length - 1) return null;
  const gap = model.th[now] - e + 0.15; // a little past the threshold
  if (gap <= 0) return null;
  const avg = mean(f.z.filter((v) => v != null)) ?? 0;
  const cands = FEATURES.map((ft, j) => ({ ft, j }))
    .filter(({ j }) => f.z[j] != null && model.w[j] > 0.03 && f.z[j] < 2.8)
    .map(({ ft, j }) => ({ ft, j, ease: model.w[j] * (1 + Math.max(0, avg - f.z[j])) }))
    .sort((a, b) => b.ease - a.ease)
    .slice(0, 3);
  if (!cands.length) return null;
  const sum = cands.reduce((a, c) => a + c.ease, 0);
  return {
    level: LEVELS[now + 1],
    plan: cands.map(({ ft, j, ease }) => {
      const dz = (gap * (ease / sum)) / model.w[j];
      const to = fromZ(ft, Math.min(3, f.z[j] + dz));
      return { id: ft.id, bn: ft.bn, unit: ft.unit, from: round(f.raw[j], ft.dp), to: round(to, ft.dp), lower: ft.lower };
    }),
  };
}

function analyse(userId) {
  const now = today();
  const days = speakingDays(userId, addDays(now, -WINDOW * 3));
  const model = state.model;

  // The level now (last 4 weeks) and every week over the last 8 weeks.
  const winOf = (end) => windowMeasures(days.filter((d) => d.date <= end && d.date > addDays(end, -WINDOW)));
  const trajectory = [];
  for (let i = 7; i >= 0; i--) {
    const end = addDays(now, -7 * i);
    const m = winOf(end);
    if (m.turns < MIN_TURNS) continue;
    const l = latentLevel(featurize(m).x, model);
    trajectory.push({ date: end, level: LEVELS[l.level], expected: round(l.expected, 2), turns: m.turns });
  }
  const m = winOf(now);
  const last = levelChecks(userId, 1)[0];
  const base = {
    window: { from: addDays(now, -WINDOW + 1), to: now, turns: m.turns, minutes: m.voice.minutes },
    trajectory,
    lastCheck: last ? { level: last.level, at: last.at } : null,
    model: modelBrief(),
  };
  if (m.turns < MIN_TURNS) return { ready: false, need: MIN_TURNS - m.turns, ...base };

  const f = featurize(m);
  const l = latentLevel(f.x, model);
  const sure = m.turns >= 40 ? "high" : m.turns >= 15 ? "medium" : "low";
  const s = scores(m);
  const rule = cefr(s.overall, m.mlu, m.turns);
  const next = levers(f, f.x, model);
  const typical = state.cohort?.typical;
  const nextIdx = Math.min(LEVELS.length - 1, l.level + 1);
  // What a learner one level up typically shows: from real learners there (5+), else what the model implies.
  const impliedZ = (() => {
    const lo = nextIdx > 0 ? model.th[nextIdx - 1] : model.th[0] - 1.5;
    const hi = nextIdx < model.th.length ? model.th[nextIdx] : model.th.at(-1) + 1.5;
    const wsum = model.w.reduce((a, v) => a + Math.max(0, v), 0) || 1;
    return (lo + hi) / 2 / wsum;
  })();
  const features = FEATURES.map((ft, j) => {
    const fromData = typical?.[nextIdx]?.[j];
    return {
      id: ft.id,
      bn: ft.bn,
      unit: ft.unit,
      value: round(f.raw[j], ft.dp),
      z: f.z[j] == null ? null : round(f.z[j], 2),
      weight: round(model.w[j], 3),
      lower: ft.lower,
      typicalNext: round(fromData ?? fromZ(ft, impliedZ), ft.dp),
      typicalFrom: fromData != null ? "learners" : "model",
    };
  });

  // Style.
  let style = null;
  const raw = rawStyle(f.z);
  if (raw) {
    const v = standardise(raw, state.cohort?.norm ?? null);
    const centroids = state.cohort?.centroids ?? STYLES.map((st) => st.c);
    const c = nearest(v, centroids);
    const st = STYLES[c];
    const insight = state.cohort?.insight.get(c) ?? null;
    const peers = insight ?? state.cohort?.all ?? null;
    const myActs = activities(userId, days.filter((d) => d.date > addDays(now, -COHORT_DAYS)), addDays(now, -COHORT_DAYS + 1), now);
    style = {
      id: st.id,
      nameBn: st.nameBn,
      descBn: st.descBn,
      tipBn: st.tipBn,
      axes: AXES.map((a, i) => ({ id: a.id, bn: a.bn, value: raw[i] == null ? null : round(v[i], 2) })),
      size: state.cohort?.sizes[c] ?? null,
      peers: peers
        ? {
            group: insight ? "style" : "all",
            n: peers.n,
            gainers: peers.gainers,
            acts: peers.acts.map((a) => ({ ...a, you: round(myActs[a.id], 1) })),
          }
        : null,
    };
  }

  return {
    ready: true,
    ...base,
    level: {
      code: LEVELS[l.level],
      index: l.level,
      expected: round(l.expected, 2),
      probs: l.probs.map((p, k) => ({ level: LEVELS[k], p: round(p, 3) })),
      sure,
      sureBn: SURE_BN[sure],
    },
    ruleLevel: rule?.level ?? null,
    features,
    next,
    style,
  };
}

function modelBrief() {
  return {
    trained: state.trained,
    at: state.at ? new Date(state.at).toISOString() : null,
    labels: state.labels,
    quality: state.quality ? { n: state.quality.n, model: state.quality.model, rule: state.quality.rule } : null,
    learners: state.cohort?.learners ?? 0,
    computing: !!state.running,
  };
}

// ---------- Routes ----------

const cache = new Map(); // userId → { at, value }
/** The learner's speaking ML analysis (cached for a minute, or until the models refresh). */
export function speakingAnalysis(id) {
  maybeRefresh();
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 60_000 && hit.modelAt === state.at) return hit.value;
  const value = analyse(id);
  cache.set(id, { at: Date.now(), modelAt: state.at, value });
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  return value;
}

speakingMLRouter.get("/users/:id/speaking/ml", (req, res) => {
  res.json(speakingAnalysis(requireUser(req.params.id)));
});

speakingMLRouter.get("/speaking/model", (_req, res) => {
  maybeRefresh();
  res.json({
    ...modelBrief(),
    quality: state.quality,
    weights: FEATURES.map((f, j) => ({ id: f.id, bn: f.bn, w: round(state.model.w[j], 3), prior: f.w0 })),
    thresholds: state.model.th.map((t) => round(t, 2)),
    styles: STYLES.map((s, c) => ({ id: s.id, nameBn: s.nameBn, size: state.cohort?.sizes[c] ?? 0 })),
  });
});
