// Pronunciation model: how well the learner says each hard sound (th, v, w,
// z, -ed …), learned from every learner's AI pronunciation checks.
//
// logit P(word said right) = μ + a_sound + b_word + θ_learner,sound
//
// - μ, a_sound and b_word are learned from all learners together (MAP
//   logistic regression, ridge priors, Adam): which sounds are hard for
//   Bangla speakers in general, and which words are hard even for good
//   speakers. A miss on a hard word ("clothes") then counts for less than a
//   miss on an easy one ("very").
// - θ_learner,sound: the learner's skill on that sound, MAP with a prior that
//   pulls it towards the learner's own skill over all sounds (which itself is
//   pulled to 0), so one try says little and a learner good at "v" is
//   probably not hopeless at "w". Each result counts less as it ages (half
//   after 30 days): pronunciation that improved shows as improved.
// - Checked on each learner's newest 20% of results (predicted before
//   seeing them) against the plain miss rate.
// - Old totals from before results were logged (sound_stats) count as
//   evidence too, at half weight.
//
// The model refits in the background every 300 new results.

import { allSoundEvents, soundEventCount, soundEventsFor, soundStats } from "./db.js";

const HALF_LIFE = 30; // days for a result's weight to halve
const SD_SOUND = 1; // prior spread of sound difficulty
const SD_WORD = 0.7; // … of word difficulty
const SD_LEARNER = 1; // … of the learner's overall skill
const SD_SPECIFIC = 0.7; // … of a sound away from the learner's overall skill
const REFIT_EVERY = 300;
const DAY = 86_400_000;

const sig = (t) => 1 / (1 + Math.exp(-t));
const round = (n, dp = 0) => Math.round(n * 10 ** dp) / 10 ** dp;

let pop = { mu: 1.2, sound: new Map(), word: new Map(), wordN: new Map() };
let fittedOn = -1;
let quality = null;
let pending = false;

// ---------- The population model ----------

function fitPopulation(rows, iters = 60) {
  const sounds = [...new Set(rows.map((r) => r.sound))];
  const words = [...new Set(rows.map((r) => r.word))];
  const si = new Map(sounds.map((s, i) => [s, i]));
  const wi = new Map(words.map((w, i) => [w, i]));
  // Each learner's own skill is left out here (learner effects average out over many learners);
  // a per-learner mean offset keeps one very weak learner from making every word look hard.
  const byUser = new Map();
  for (const r of rows) {
    const u = byUser.get(r.userId) ?? byUser.set(r.userId, { n: 0, ok: 0 }).get(r.userId);
    u.n++;
    u.ok += r.ok;
  }
  const base = rows.reduce((a, r) => a + r.ok, 0) / Math.max(1, rows.length);
  const offset = new Map(
    [...byUser].map(([id, u]) => {
      const rate = (u.ok + 2 * base) / (u.n + 2);
      return [id, Math.log(rate / (1 - rate)) - Math.log(base / (1 - base))];
    })
  );
  const P = 1 + sounds.length + words.length;
  const x = new Float64Array(P);
  x[0] = Math.log(base / (1 - base));
  const m1 = new Float64Array(P);
  const m2 = new Float64Array(P);
  const n = rows.length;
  for (let it = 1; it <= iters; it++) {
    const g = new Float64Array(P);
    for (let k = 1; k <= sounds.length; k++) g[k] = x[k] / SD_SOUND ** 2 / n;
    for (let k = 0; k < words.length; k++) g[1 + sounds.length + k] = x[1 + sounds.length + k] / SD_WORD ** 2 / n;
    for (const r of rows) {
      const s = 1 + si.get(r.sound);
      const w = 1 + sounds.length + wi.get(r.word);
      const p = sig(x[0] + x[s] + x[w] + offset.get(r.userId));
      const e = (p - r.ok) / n;
      g[0] += e;
      g[s] += e;
      g[w] += e;
    }
    for (let k = 0; k < P; k++) {
      m1[k] = 0.9 * m1[k] + 0.1 * g[k];
      m2[k] = 0.999 * m2[k] + 0.001 * g[k] * g[k];
      x[k] -= (0.1 * (m1[k] / (1 - 0.9 ** it))) / (Math.sqrt(m2[k] / (1 - 0.999 ** it)) + 1e-8);
    }
  }
  const wordN = new Map();
  for (const r of rows) wordN.set(r.word, (wordN.get(r.word) ?? 0) + 1);
  return {
    mu: x[0],
    sound: new Map(sounds.map((s, i) => [s, x[1 + i]])),
    word: new Map(words.map((w, i) => [w, x[1 + sounds.length + i]])),
    wordN,
  };
}

// ---------- One learner ----------

/** MAP of θ for one logistic term with offsets; returns { theta, sd }. */
function mapTheta(items, priorMean, priorSd) {
  let t = priorMean;
  let info = 1 / priorSd ** 2;
  for (let it = 0; it < 25; it++) {
    let g = (t - priorMean) / priorSd ** 2;
    info = 1 / priorSd ** 2;
    for (const e of items) {
      const p = sig(e.off + t);
      g += e.w * (p - e.ok);
      info += e.w * p * (1 - p);
    }
    const step = g / info;
    t -= Math.max(-1, Math.min(1, step));
    if (Math.abs(step) < 1e-4) break;
  }
  return { theta: t, sd: 1 / Math.sqrt(info) };
}

function evidence(userId, now = Date.now(), upTo = null) {
  const list = (upTo ?? soundEventsFor(userId)).map((e) => ({
    sound: e.sound,
    word: e.word,
    ok: e.ok,
    w: 0.5 ** ((now - new Date(e.at).getTime()) / DAY / HALF_LIFE),
    count: 1,
    at: e.at,
  }));
  if (!upTo) {
    // Totals from before results were logged: what the log doesn't already cover, at half weight.
    const logged = new Map();
    for (const e of list) logged.set(e.sound, (logged.get(e.sound) ?? 0) + 1);
    for (const s of soundStats(userId)) {
      const extra = s.tries - (logged.get(s.sound) ?? 0);
      if (extra <= 0) continue;
      const misses = Math.max(0, Math.min(extra, s.misses - list.filter((e) => e.sound === s.sound && !e.ok).length));
      const w = 0.5 * 0.5 ** ((now - new Date(s.updatedAt).getTime()) / DAY / HALF_LIFE);
      list.push({ sound: s.sound, word: "", ok: 1, w: w * (extra - misses), count: extra - misses, at: s.updatedAt });
      list.push({ sound: s.sound, word: "", ok: 0, w: w * misses, count: misses, at: s.updatedAt });
    }
  }
  return list.filter((e) => e.w > 0);
}

const offOf = (e) => pop.mu + (pop.sound.get(e.sound) ?? 0) + (pop.word.get(e.word) ?? 0);

/** Skill per sound: { sound → { theta, sd, mastery, n } } plus the learner's overall θ. */
export function learnerSounds(userId, rows = null, now = Date.now()) {
  ensureFitted();
  const ev = evidence(userId, now, rows);
  const items = ev.map((e) => ({ ...e, off: offOf(e) }));
  const overall = mapTheta(items, 0, SD_LEARNER);
  const out = new Map();
  for (const sound of new Set([...pop.sound.keys(), ...ev.map((e) => e.sound)])) {
    const mine = items.filter((e) => e.sound === sound);
    const t = mapTheta(mine, overall.theta, SD_SPECIFIC);
    const base = pop.mu + (pop.sound.get(sound) ?? 0);
    out.set(sound, {
      theta: t.theta,
      sd: t.sd,
      mastery: sig(base + t.theta), // on a typical word
      everyone: sig(base), // a typical learner on a typical word
      tries: mine.reduce((a, e) => a + e.count, 0),
      recentMisses: mine.filter((e) => e.word && !e.ok).slice(-8).map((e) => e.word).reverse(),
    });
  }
  return { overall, sounds: out };
}

/** The hardest words of a sound for everyone (seen 5+ times), hardest first. */
export function hardWords(sound, limit = 6, skip = []) {
  return [...pop.word.entries()]
    .filter(([w]) => (pop.wordN.get(w) ?? 0) >= 5 && wordSounds.get(w)?.has(sound) && !skip.includes(w))
    .sort((a, b) => a[1] - b[1])
    .slice(0, limit)
    .map(([w]) => w);
}
const wordSounds = new Map(); // word → Set(sound), from the events

// ---------- Fitting and checking ----------

function evaluate(rows) {
  // Hold out each learner's newest 20%; predict each from the earlier 80%.
  const byUser = new Map();
  for (const r of rows) (byUser.get(r.userId) ?? byUser.set(r.userId, []).get(r.userId)).push(r);
  const train = [];
  const tests = [];
  for (const [id, list] of byUser) {
    const cut = Math.floor(list.length * 0.8);
    if (list.length < 10) {
      train.push(...list);
      continue;
    }
    train.push(...list.slice(0, cut));
    tests.push({ id, past: list.slice(0, cut), test: list.slice(cut) });
  }
  if (tests.reduce((a, t) => a + t.test.length, 0) < 30) return null;
  const saved = pop;
  pop = fitPopulation(train);
  let llM = 0;
  let llB = 0;
  let n = 0;
  const scored = [];
  for (const t of tests) {
    const at = new Date(t.test[0].at).getTime();
    const model = learnerSounds(t.id, t.past, at).sounds;
    for (const e of t.test) {
      const st = model.get(e.sound);
      const p = Math.min(0.999, Math.max(0.001, st ? sig(pop.mu + (pop.sound.get(e.sound) ?? 0) + (pop.word.get(e.word) ?? 0) + st.theta) : 0.7));
      const mine = t.past.filter((x) => x.sound === e.sound);
      const b = (mine.reduce((a, x) => a + x.ok, 0) + 1) / (mine.length + 2); // the plain rate so far
      llM -= e.ok ? Math.log(p) : Math.log(1 - p);
      llB -= e.ok ? Math.log(b) : Math.log(1 - b);
      scored.push({ p, y: e.ok });
      n++;
    }
  }
  pop = saved;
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
  return { tests: n, model: { logLoss: round(llM / n, 3), auc: pos && neg ? round((rank - (pos * (pos + 1)) / 2) / (pos * neg), 3) : null }, missRate: { logLoss: round(llB / n, 3) } };
}

export function fitSounds() {
  const rows = allSoundEvents();
  fittedOn = soundEventCount();
  wordSounds.clear();
  for (const r of rows) (wordSounds.get(r.word) ?? wordSounds.set(r.word, new Set()).get(r.word)).add(r.sound);
  if (rows.length < 30) {
    quality = null;
    return { results: rows.length };
  }
  quality = evaluate(rows);
  pop = fitPopulation(rows);
  return { results: rows.length, quality };
}

function ensureFitted() {
  if (fittedOn < 0) fitSounds();
}

export function maybeRefitSounds() {
  if (pending || fittedOn < 0 || soundEventCount() - fittedOn < REFIT_EVERY) return;
  pending = true;
  setImmediate(() => {
    try {
      fitSounds();
    } catch (err) {
      console.warn("sound model fit failed:", err?.message ?? err);
    } finally {
      pending = false;
    }
  });
}

export function soundModelInfo() {
  ensureFitted();
  return {
    results: fittedOn,
    quality,
    sounds: [...pop.sound.entries()].map(([s, a]) => ({ sound: s, everyone: round(sig(pop.mu + a) * 100) })).sort((a, b) => a.everyone - b.everyone),
  };
}
