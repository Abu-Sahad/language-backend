// Engagement models: when the learner usually studies, and how likely they
// are to come back soon.
//
// 1. Study time: the time of day of each day's first activity over the last
//    45 days (newer days count more, half after 14 days), smoothed around the
//    clock (kernel density, σ 45 min). The peak is the learner's usual start;
//    the suggested reminder is 30 minutes before it.
// 2. Return model: logistic regression learned from every learner's history
//    of active days. For each learner and each past day it looks at
//    [days since last active, active days in the last 14, streak, total
//    active days] and whether they studied that day or the next two. Fitted by
//    Adam with an L2 pull towards sensible start weights; one learner in five
//    is held out to check it against the plain average. Used to send a gentler
//    reminder and to make the daily plan shorter when the learner is drifting
//    away: a small plan they will do beats a big one they won't.
//
// GET /users/:id/engagement   { studyTime, return }
// GET /engagement/model

import express from "express";
import { activeDaysFor, activityTimes, addDays, allActiveDays, today } from "./db.js";
import { requireUser } from "./http.js";

export const engagementRouter = express.Router();

const TZ = process.env.APP_TZ ?? "Asia/Dhaka";
const DAY = 86_400_000;
const round = (n, dp = 0) => Math.round(n * 10 ** dp) / 10 ** dp;
const sig = (t) => 1 / (1 + Math.exp(-t));

// ---------- Time helpers ----------

const partsFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function local(iso) {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}
/** The ISO time of today's local midnight in APP_TZ. */
export function localMidnight() {
  const now = new Date();
  const p = Object.fromEntries(partsFmt.formatToParts(now).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  const offset = asUtc - Math.floor(now.getTime() / 60000) * 60000; // local − UTC
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day) - offset).toISOString();
}
const hhmm = (m) => `${String(Math.floor((((m % 1440) + 1440) % 1440) / 60)).padStart(2, "0")}:${String((((m % 1440) + 1440) % 1440) % 60).padStart(2, "0")}`;
const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / DAY);

// ---------- 1. Study time ----------

export function studyTime(userId) {
  const since = new Date(Date.now() - 45 * DAY).toISOString();
  const firsts = new Map(); // date → first minute of the day
  for (const at of activityTimes(userId, since)) {
    const l = local(at);
    if (!firsts.has(l.date)) firsts.set(l.date, l.minutes);
  }
  if (firsts.size < 4) return { days: firsts.size, typical: null, suggested: null, sure: "low" };
  const now = today();
  const bins = new Array(96).fill(0); // 15-minute slots
  let total = 0;
  for (const [date, minutes] of firsts) {
    const w = 0.5 ** (daysBetween(date, now) / 14);
    total += w;
    for (let b = 0; b < 96; b++) {
      let d = Math.abs(b * 15 + 7.5 - minutes);
      d = Math.min(d, 1440 - d);
      bins[b] += w * Math.exp(-(d * d) / (2 * 45 * 45));
    }
  }
  const peak = bins.reduce((best, v, i) => (v > bins[best] ? i : best), 0);
  const typical = peak * 15;
  // How concentrated: the share of days that started within 90 minutes of the peak.
  let near = 0;
  for (const [date, minutes] of firsts) {
    let d = Math.abs(minutes - typical);
    d = Math.min(d, 1440 - d);
    if (d <= 90) near += 0.5 ** (daysBetween(date, now) / 14);
  }
  const share = near / total;
  return {
    days: firsts.size,
    typical: hhmm(typical),
    suggested: hhmm(Math.round((typical - 30) / 15) * 15),
    share: round(share * 100),
    sure: share >= 0.6 && firsts.size >= 7 ? "high" : share >= 0.4 ? "medium" : "low",
  };
}

// ---------- 2. Return model ----------

const W0 = [0.8, -1.1, 2.2, 0.25, 0.15];
const PRIOR = 10;
const FEATURES_BN = ["শুরু", "শেষ পড়ার পর কত দিন", "গত ১৪ দিনে কত দিন পড়েছেন", "টানা কত দিন", "মোট কত দিন পড়েছেন"];
let model = { w: [...W0] };
let fittedAt = 0;
let quality = null;
let rowsUsed = 0;

const feats = (s) => [1, Math.log(1 + s.gap), s.recent / 14, Math.log(1 + s.streak), Math.log(1 + s.total)];

/** The state at the start of `day` from a sorted list of active dates before it. */
function stateAt(dates, day) {
  const before = dates.filter((d) => d < day);
  if (!before.length) return null;
  const last = before.at(-1);
  let streak = 1;
  for (let i = before.length - 1; i > 0 && daysBetween(before[i - 1], before[i]) === 1; i--) streak++;
  const from = addDays(day, -14);
  return { gap: daysBetween(last, day), recent: before.filter((d) => d >= from).length, streak, total: before.length };
}

function examples(perUser, end) {
  const rows = [];
  for (const [userId, dates] of perUser) {
    if (dates.length < 2) continue;
    const set = new Set(dates);
    for (let day = addDays(dates[0], 1); day <= end; day = addDays(day, 1)) {
      const s = stateAt(dates, day);
      if (!s || s.gap > 45) continue;
      const y = set.has(day) || set.has(addDays(day, 1)) || set.has(addDays(day, 2)) ? 1 : 0;
      rows.push({ userId, x: feats(s), y });
    }
  }
  return rows;
}

function fit(rows, iters = 200) {
  const w = [...W0];
  if (!rows.length) return w;
  const m = new Array(w.length).fill(0);
  const v = new Array(w.length).fill(0);
  const n = rows.length;
  for (let it = 1; it <= iters; it++) {
    const g = w.map((x, j) => (PRIOR * (x - W0[j])) / n);
    for (const r of rows) {
      const p = sig(r.x.reduce((a, x, j) => a + x * w[j], 0));
      for (let j = 0; j < w.length; j++) g[j] += ((p - r.y) * r.x[j]) / n;
    }
    for (let j = 0; j < w.length; j++) {
      m[j] = 0.9 * m[j] + 0.1 * g[j];
      v[j] = 0.999 * v[j] + 0.001 * g[j] * g[j];
      w[j] -= (0.05 * (m[j] / (1 - 0.9 ** it))) / (Math.sqrt(v[j] / (1 - 0.999 ** it)) + 1e-8);
    }
  }
  return w;
}

function scoreRows(rows, predict) {
  let ll = 0;
  const s = rows.map((r) => {
    const p = Math.min(0.999, Math.max(0.001, predict(r)));
    ll -= r.y ? Math.log(p) : Math.log(1 - p);
    return { p, y: r.y };
  });
  s.sort((a, b) => a.p - b.p);
  let pos = 0;
  let rank = 0;
  s.forEach((x, i) => {
    if (x.y) {
      pos++;
      rank += i + 1;
    }
  });
  const neg = s.length - pos;
  return { logLoss: round(ll / rows.length, 3), auc: pos && neg ? round((rank - (pos * (pos + 1)) / 2) / (pos * neg), 3) : null };
}

const fold = (id) => {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 5;
};

export function fitReturn() {
  const end = addDays(today(), -3); // labels need the next two days
  const perUser = new Map();
  for (const r of allActiveDays(addDays(today(), -180))) (perUser.get(r.userId) ?? perUser.set(r.userId, []).get(r.userId)).push(r.date);
  let rows = examples(perUser, end);
  if (rows.length > 60000) rows = rows.filter((_, i) => i % Math.ceil(rows.length / 60000) === 0);
  rowsUsed = rows.length;
  fittedAt = Date.now();
  if (rows.length < 100) {
    model = { w: [...W0] };
    quality = null;
    return;
  }
  const train = rows.filter((r) => fold(r.userId) !== 0);
  const test = rows.filter((r) => fold(r.userId) === 0);
  if (test.length >= 50 && train.length >= 100) {
    const w = fit(train);
    const rate = train.reduce((a, r) => a + r.y, 0) / train.length;
    quality = { tests: test.length, model: scoreRows(test, (r) => sig(r.x.reduce((a, x, j) => a + x * w[j], 0))), average: scoreRows(test, () => rate) };
  } else quality = null;
  model = { w: fit(rows) };
}

function ensureFitted() {
  if (!fittedAt || Date.now() - fittedAt > 6 * 3600_000) {
    try {
      fitReturn();
    } catch (err) {
      console.warn("return model failed:", err?.message ?? err);
      fittedAt = Date.now();
    }
  }
}

/** The chance the learner studies today or in the next two days (null for a brand-new learner). */
export function returnChance(userId) {
  ensureFitted();
  const dates = activeDaysFor(userId);
  const t = today();
  if (dates.includes(t)) return { pReturn: 1, studiedToday: true, gap: 0, risk: "low" };
  const s = stateAt(dates, t);
  if (!s) return { pReturn: null, studiedToday: false, gap: null, risk: "low" };
  const p = sig(feats(s).reduce((a, x, j) => a + x * model.w[j], 0));
  return { pReturn: round(p, 3), studiedToday: false, gap: s.gap, risk: p < 0.45 ? "high" : p < 0.7 ? "medium" : "low" };
}

engagementRouter.get("/users/:id/engagement", (req, res) => {
  const id = requireUser(req.params.id);
  res.json({ studyTime: studyTime(id), return: returnChance(id) });
});

engagementRouter.get("/engagement/model", (_req, res) => {
  ensureFitted();
  res.json({
    rows: rowsUsed,
    at: fittedAt ? new Date(fittedAt).toISOString() : null,
    quality,
    weights: model.w.map((w, j) => ({ bn: FEATURES_BN[j], value: round(w, 2), start: W0[j] })),
  });
});
