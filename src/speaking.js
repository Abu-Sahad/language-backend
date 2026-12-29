// Speaking analysis and reports.
//
// Everything the learner says to the AI (teacher class, speaking partners,
// chatbot, level check) is stored with the AI's correction, and every mic
// answer with its voice measures (speech.js). From those this builds:
//
// GET  /users/:id/speaking/stats?days=30  the statistics dashboard: daily
//      scores, growth line and forecast, level estimate, mistake types,
//      tenses used, voice measures.
// GET  /users/:id/speaking/report?date=   the day's report ("what went wrong")
//      and the plan for the next day ("what to improve"), as one document.
// POST /users/:id/speaking/report/ai      { date } the AI teacher's own
//      summary of that report, in Bangla (made once per day, then kept).
// GET  /users/:id/speaking/plan           today's plan, made from the last
//      day the learner spoke, with today's progress against its targets.
//
// The measuring itself (mistake classifier, tense finder, scores, growth
// model, priorities) is in analysis.js.

import express from "express";
import { aiEnabled, askAI, BANGLA } from "./chat.js";
import {
  addDays,
  dayOf,
  firstSpeakingAt,
  getUser,
  learnerTurnsSince,
  levelChecks,
  reportAi,
  saveReportAi,
  speechEventsSince,
  today,
} from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { placeOf } from "./data/course.js";
import { days as courseDays } from "./data/curriculum.js";
import { TENSES, tenseById } from "./data/tenseDrills.js";
import { CATEGORIES, CATEGORY, cefr, classifyEdits, dayMeasures, ema, fitLine, priorities, scores, TENSE_SKILL, tensesUsed, toks } from "./analysis.js";

export const speakingRouter = express.Router();

export const COURSE_WORDS = new Set(
  courseDays.flatMap((d) => (d.words ?? []).flatMap((w) => String(w.en ?? "").toLowerCase().split(/[^a-z']+/))).filter((w) => w.length > 2)
);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SOURCE_BN = { partner: "পার্টনারের সাথে কথা", teacher: "শিক্ষকের ক্লাস", check: "লেভেল পরীক্ষা", chat: "চ্যাটবট" };
const sourceOf = (topic) => (topic.startsWith("partner-") ? "partner" : topic === "teacher" ? "teacher" : topic === "check" ? "check" : "chat");
const plain = (s) => toks(s).join(" ");

// Tips without a corrected sentence (the teacher's class) still name the rule.
const TIP_KINDS = [
  [/\b(a|an|the)\b.*(article)|article/i, "article"],
  [/preposition|\b(in|on|at)\s*\/\s*(in|on|at)\b/i, "prep"],
  [/\b(am|is|are)\b/i, "be"],
  [/\b(do|does|did|didn't|don't|doesn't)\b/i, "aux"],
  [/tense|\bpast\b|went|ate|\bwill\b|going to|-ed\b/i, "tense"],
  [/\b(he|she|it)\b.*\bs\b|-s\b|-es\b/i, "agree"],
  [/plural|বহুবচন/i, "plural"],
  [/pronoun|\b(me|my|him|her|them)\b/i, "pronoun"],
  [/order|ক্রম/i, "order"],
];
const kindFromTip = (tip) => TIP_KINDS.find(([re]) => re.test(tip))?.[1] ?? "word";

/** The learner's English answers and mic events from `from` (a date) on, by day. */
function collect(userId, from) {
  const since = new Date(new Date(`${from}T00:00:00Z`).getTime() - 24 * 3600 * 1000).toISOString();
  const events = speechEventsSince(userId, since).map((e) => ({ ...e, date: dayOf(e.at) })).filter((e) => e.date >= from);
  const spokenByDay = new Map();
  for (const e of events) {
    if (e.kind !== "talk") continue;
    const key = `${e.date}|${plain(e.text)}`;
    spokenByDay.set(key, true);
  }
  const turns = [];
  for (const r of learnerTurnsSince(userId, since)) {
    const date = dayOf(r.at);
    if (date < from) continue;
    if (BANGLA.test(r.text)) continue;
    const n = toks(r.text).length;
    if (n < 2) continue;
    const d = r.data ?? {};
    if (d.check === "none") continue; // small talk or a question in a class, not an answer
    const judged = d.check !== "exam";
    let corrected = judged && typeof d.corrected === "string" && d.corrected.trim() && !BANGLA.test(d.corrected) ? d.corrected.trim() : null;
    if (corrected && plain(corrected) === plain(r.text)) corrected = null; // only capitals or commas changed
    const tips = judged ? (Array.isArray(d.feedback) ? d.feedback : []).filter((f) => f && typeof f.tip === "string" && f.tip.trim()).map((f) => f.tip.trim()) : [];
    if (judged && d.check === "right") tips.length = 0;
    let edits = corrected ? classifyEdits(r.text, corrected) : [];
    if (!edits.length && (tips.length || (judged && (d.check === "close" || d.check === "wrong")))) {
      edits = [{ id: kindFromTip(tips.join(" ") || d.tipBn || ""), said: "", fixed: "" }];
    }
    turns.push({
      id: r.id,
      date,
      at: r.at,
      source: sourceOf(r.topic),
      text: r.text,
      corrected,
      tips: tips.length ? tips : typeof d.tipBn === "string" && edits.length ? [d.tipBn] : [],
      judged,
      spoken: spokenByDay.has(`${date}|${plain(r.text)}`),
      edits,
      tenses: tensesUsed(r.text),
    });
  }
  const byDay = new Map();
  const slot = (date) => byDay.get(date) ?? byDay.set(date, { date, turns: [], voice: [] }).get(date);
  for (const t of turns) slot(t.date).turns.push(t);
  for (const e of events) slot(e.date).voice.push(e);
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Days with numbers and scores; the clean-answer prior comes from all of them. */
function measureDays(raw) {
  const judged = raw.flatMap((d) => d.turns.filter((t) => t.judged));
  const prior = judged.length ? (judged.filter((t) => !t.edits.length).length / judged.length) * 100 : 70;
  return raw.map((d) => {
    const m = dayMeasures(d.turns, d.voice, COURSE_WORDS);
    return { ...d, m, s: scores(m, prior) };
  });
}

/** Mistake counts over a set of days, for priorities(). */
function tally(list) {
  const cats = {};
  let turns = 0;
  for (const d of list) {
    turns += d.m.judged;
    for (const [k, v] of Object.entries(d.m.cats)) cats[k] = (cats[k] ?? 0) + v;
  }
  return { turns, cats };
}

/** The learner's current plan day: the first not-done day. */
function courseDay(userId) {
  const user = getUser(userId);
  return user?.path.lesson ?? 1;
}

const TENSE_BN = (id) => tenseById.get(id);
const bnNum = (n) => String(n); // the site writes numbers in English digits

// ---------- Plan for the next day ----------

const FOCUS_EN = {
  tense: "choosing the right tense and verb form (yesterday → went)",
  agree: "subject–verb agreement (he works, she goes, they are)",
  be: "using am/is/are where needed (I am happy, I am going)",
  aux: "do/does/did in questions and negatives (Did you go? I didn't go)",
  article: "articles a/an/the (I am a teacher)",
  prep: "prepositions (at 9, on Monday, in Dhaka, go to)",
  pronoun: "pronouns (he/she, me/my)",
  plural: "plural -s (two books)",
  order: "English word order (I eat rice; Where do you live?)",
  word: "choosing natural words and phrases",
  missing: "complete sentences with a subject and a verb",
  fluency: "speaking with fewer long pauses",
  length: "longer sentences joined with because / but / when",
  vocabulary: "using newer, more exact words",
  pron: "clear pronunciation",
};

/**
 * The plan for the day after `date`, from everything up to that day.
 * days: measured days (oldest first), all up to and including `date`.
 */
function makePlan(days, date, userId) {
  const upTo = days.filter((d) => d.date <= date);
  const recent = upTo.filter((d) => d.date > addDays(date, -3));
  const earlier = upTo.filter((d) => d.date <= addDays(date, -3) && d.date > addDays(date, -10));
  const pri = priorities(tally(recent), tally(earlier), tally(upTo)).filter((p) => p.rate >= 0.04);
  const focus = [];
  const tday = courseDay(userId);

  for (const p of pri.slice(0, 3)) {
    const c = CATEGORY.get(p.id);
    const examples = recent
      .flatMap((d) => d.turns)
      .filter((t) => t.corrected && t.edits.some((e) => e.id === p.id))
      .reverse()
      .filter((t, i, list) => list.findIndex((u) => plain(u.text) === plain(t.text)) === i)
      .slice(0, 3)
      .map((t) => ({ said: t.text, corrected: t.corrected }));
    const per10 = Math.round(p.rate * 10 * 10) / 10;
    const trendBn = p.trend > 0.25 ? " আগের সপ্তাহের চেয়ে বাড়ছে।" : p.trend < -0.25 ? " আগের চেয়ে কমছে, ভালো লক্ষণ।" : "";
    const links = [{ href: placeOf("grammar", c.grammar).href, label: "নিয়মটা দেখুন" }];
    if (p.id === "tense" || p.id === "aux" || p.id === "agree" || p.id === "be") links.push({ href: placeOf("plan", tday).href, label: `Tense অনুশীলন (পাঠ ${bnNum(tday)})` });
    links.push({ href: "/mistakes", label: "ভুলের খাতা" });
    focus.push({
      id: p.id,
      label: c.label,
      whyBn: `শেষ ৩ দিনে ${bnNum(p.count)}বার, প্রতি ১০টা উত্তরে প্রায় ${bnNum(per10)}টা।${trendBn}`,
      ruleBn: c.ruleBn,
      drills: examples,
      targetBn:
        Math.floor(per10 / 2) >= 1
          ? `আজ ১০টা উত্তরে এই ভুল ${bnNum(Math.floor(per10 / 2))}টার বেশি নয় (আগের অর্ধেক)`
          : "আজ এই ভুল একবারও নয়: বলার আগে নিয়মটা এক সেকেন্ড মনে করুন",
      links,
    });
  }

  const last = upTo.at(-1);
  const m = last?.m;
  const recentM = recent.map((d) => d.m);
  const sum = (f) => recentM.reduce((a, x) => a + (f(x) ?? 0), 0);
  const turns3 = sum((x) => x.turns);
  const mlu3 = turns3 ? sum((x) => x.words) / turns3 : null;
  const voiceDays = recentM.filter((x) => x.voice.pausesPerMin != null || x.voice.wpm != null);
  const ppm = voiceDays.length ? voiceDays.reduce((a, x) => a + (x.voice.pausesPerMin ?? 0), 0) / voiceDays.length : null;
  const wpm = voiceDays.filter((x) => x.voice.wpm).length ? voiceDays.reduce((a, x) => a + (x.voice.wpm ?? 0), 0) / voiceDays.filter((x) => x.voice.wpm).length : null;
  const skills = [];
  if ((ppm != null && ppm > 6) || (wpm != null && wpm < 75)) {
    skills.push({
      id: "fluency",
      label: "থেমে থেমে বলা (সাবলীলতা)",
      whyBn: [wpm != null ? `গতি মিনিটে ${bnNum(Math.round(wpm))} শব্দ` : "", ppm != null ? `মিনিটে ${bnNum(Math.round(ppm * 10) / 10)}বার থামা` : ""].filter(Boolean).join(", ") + "। সহজ কথায় মিনিটে ৯০–১২০ শব্দ ভালো।",
      ruleBn: "পুরো বাক্য মনে মনে বানিয়ে তারপর বলবেন না; ছোট টুকরো (I went / to the market / yesterday) করে বলুন। থামলে “um” না বলে “Let me think…” বলুন। Shadowing (শুনে সাথে সাথে বলা) গতি বাড়ায়।",
      drills: [],
      targetBn: wpm != null && wpm < 75 ? `আজ গতি মিনিটে ${bnNum(Math.round(Math.min(110, wpm + 10)))} শব্দের কাছাকাছি` : "আজ লম্বা (১.৫ সেকেন্ডের বেশি) থামা অর্ধেক করুন",
      links: [
        { href: "/conversations", label: "কথোপকথন shadowing" },
        { href: "/partner", label: "পার্টনারের সাথে ৫ মিনিট" },
      ],
    });
  }
  if (mlu3 != null && mlu3 < 6 && turns3 >= 5) {
    const short = recent.flatMap((d) => d.turns).filter((t) => !t.edits.length && toks(t.text).length <= 5).slice(-2);
    skills.push({
      id: "length",
      label: "ছোট উত্তর (বাক্য লম্বা করুন)",
      whyBn: `গড়ে উত্তর ${bnNum(Math.round(mlu3 * 10) / 10)} শব্দের। কথোপকথনে ৮–১২ শব্দের উত্তর ভালো শোনায়।`,
      ruleBn: "উত্তরের সাথে একটা কারণ বা তথ্য জুড়ুন: because, and, but, when, so। যেমন: I like tea → I like tea because it keeps me fresh in the morning.",
      drills: short.map((t) => ({ said: t.text, corrected: `${t.text.replace(/[.!?]+$/, "")} because …` })),
      targetBn: `আজ গড় উত্তর ${bnNum(Math.round(Math.min(12, mlu3 + 2)))} শব্দ`,
      links: [{ href: placeOf("grammar", "connectors").href, label: "because / but / so" }],
    });
  }
  const overused = (m?.overused ?? []).slice(0, 2);
  if (overused.length) {
    skills.push({
      id: "vocabulary",
      label: "একই শব্দ বারবার",
      whyBn: overused.map((o) => `“${o.word}” ${bnNum(o.count)}বার`).join(", ") + "।",
      ruleBn: overused.map((o) => `${o.word} → ${o.try.join(", ")}`).join("; "),
      drills: [],
      targetBn: "আজ প্রতিটার জায়গায় অন্তত ২বার নতুন শব্দটা বলুন",
      links: [{ href: "/daily-words", label: "আজকের শব্দ" }],
    });
  }
  const pronDays = recentM.filter((x) => x.voice.pron != null || x.voice.clarity != null);
  const pron = pronDays.length ? pronDays.reduce((a, x) => a + (x.voice.pron ?? x.voice.clarity), 0) / pronDays.length : null;
  if (pron != null && pron < 70) {
    const wrong = [...new Set(recent.flatMap((d) => d.voice.flatMap((v) => v.detail?.wrong ?? [])))].slice(0, 6);
    skills.push({
      id: "pron",
      label: "উচ্চারণ",
      whyBn: `উচ্চারণের গড় ${bnNum(Math.round(pron))}/১০০।${wrong.length ? ` ঠিক আসেনি: ${wrong.join(", ")}।` : ""}`,
      ruleBn: "ধীরে, প্রতিটা শব্দের শেষ ধ্বনি (s, t, d) পরিষ্কার করে বলুন। কঠিন ধ্বনিগুলো আলাদা করে অনুশীলন করুন।",
      drills: [],
      targetBn: "আজ উচ্চারণ যাচাইয়ে ৭০+",
      links: [{ href: "/sounds", label: "কঠিন ধ্বনি" }],
    });
  }
  // Very halting speech matters more than a third grammar point.
  const halting = (ppm != null && ppm > 10) || (wpm != null && wpm < 60);
  if (halting && skills[0]?.id === "fluency" && focus.length >= 3) focus.splice(2, 1, skills.shift());
  while (focus.length < 3 && skills.length) focus.push(skills.shift());

  // A learned tense the learner hasn't used lately.
  const usedRecently = new Set(recent.flatMap((d) => Object.keys(d.m.tenses)));
  const learned = TENSES.filter((t) => t.day <= tday);
  const missing = learned.filter((t) => !usedRecently.has(t.id));
  const pick = missing.at(-1) ?? null;
  const tenseChallenge = pick
    ? {
        id: pick.id,
        name: pick.name,
        nameBn: pick.nameBn,
        formula: pick.formula,
        useBn: pick.useBn,
        textBn: `শেষ কয়েক দিনে ${pick.name} (${pick.nameBn}) একবারও বলেননি। আজ এটা দিয়ে নিজের জীবনের ৩টা বাক্য বলুন: ${pick.useBn}।`,
        href: placeOf("plan", pick.day).href,
      }
    : null;

  // Simple targets for the day, a little above the latest numbers.
  const acc3 = (() => {
    const j = sum((x) => x.judged);
    return j ? Math.round((sum((x) => x.clean) / j) * 100) : null;
  })();
  const targets = {
    answers: Math.max(15, Math.min(40, Math.round((turns3 / Math.max(1, recent.length)) * 1.2) || 15)),
    accuracy: acc3 != null ? Math.min(95, acc3 + 5) : null,
    mlu: mlu3 != null ? Math.round(Math.min(12, mlu3 + 1) * 10) / 10 : null,
    wpm: wpm != null && wpm < 110 ? Math.round(Math.min(110, wpm + 8)) : null,
  };
  return { forDate: addDays(date, 1), focus, tenseChallenge, targets, more: skills };
}

// ---------- Stats ----------

function statsFor(userId, range) {
  const end = today();
  const first = firstSpeakingAt(userId);
  const firstDay = first ? dayOf(first) : end;
  const from = range === "all" ? firstDay : addDays(end, -range + 1);
  // Scores need the learner's long-run rate, so read a little more history.
  const histFrom = [addDays(end, -120), from].sort()[0];
  const all = measureDays(collect(userId, histFrom));
  const days = all.filter((d) => d.date >= from);
  const t0 = new Date(`${from}T00:00:00Z`).getTime();
  const x = (date) => Math.round((new Date(`${date}T00:00:00Z`).getTime() - t0) / 86_400_000);

  const series = days.map((d) => ({
    date: d.date,
    turns: d.m.turns,
    spoken: d.m.spoken,
    words: d.m.words,
    minutes: d.m.voice.minutes,
    voiceWords: d.m.voice.words,
    mlu: d.m.mlu,
    accuracy: d.m.accuracy,
    errPer100: d.m.errPer100,
    wpm: d.m.voice.wpm,
    pausesPerMin: d.m.voice.pausesPerMin,
    clarity: d.m.voice.clarity,
    pron: d.m.voice.pron,
    scores: d.s,
  }));
  const smooth = ema(series.map((s) => s.scores.overall));
  series.forEach((s, i) => (s.trend = smooth[i] == null ? null : Math.round(smooth[i])));

  const fit = fitLine(series.map((s) => ({ x: x(s.date), y: s.scores.overall, w: Math.sqrt(Math.max(1, s.turns + s.voiceWords / 10)) })));
  const lastX = x(end);
  const components = {};
  for (const k of ["grammar", "fluency", "complexity", "vocabulary", "pronunciation"]) {
    const f = fitLine(series.map((s) => ({ x: x(s.date), y: s.scores[k] ?? null, w: Math.sqrt(Math.max(1, s.turns)) })));
    components[k] = f ? Math.round(f.slope * 7 * 10) / 10 : null;
  }
  const growth = fit
    ? {
        perWeek: Math.round(fit.slope * 7 * 10) / 10,
        fit: Math.round(fit.r2 * 100) / 100,
        now: Math.round(Math.max(0, Math.min(100, fit.intercept + fit.slope * lastX))),
        // A straight line overshoots; the forecast moves at most 12 points from now.
        forecast: (() => {
          const now = fit.intercept + fit.slope * lastX;
          const ahead = fit.intercept + fit.slope * (lastX + 7);
          return Math.round(Math.max(0, Math.min(100, Math.max(now - 12, Math.min(now + 12, ahead)))));
        })(),
        line: [
          { date: series[0].date, value: Math.round(fit.intercept + fit.slope * x(series[0].date)) },
          { date: series.at(-1).date, value: Math.round(fit.intercept + fit.slope * x(series.at(-1).date)) },
        ],
        components,
      }
    : null;

  const sumM = (f) => days.reduce((a, d) => a + (f(d.m) ?? 0), 0);
  const judged = sumM((m) => m.judged);
  const totalTurns = sumM((m) => m.turns);
  const totalWords = sumM((m) => m.words);
  const recentScore = smooth.filter((v) => v != null).at(-1) ?? null;
  const week = all.filter((d) => d.date > addDays(end, -7));
  const weekTurns = week.reduce((a, d) => a + d.m.turns, 0);
  const level = cefr(
    recentScore == null ? null : Math.round(recentScore),
    weekTurns ? week.reduce((a, d) => a + d.m.words, 0) / weekTurns : totalTurns ? totalWords / totalTurns : null,
    all.reduce((a, d) => a + d.m.turns, 0)
  );

  // Mistake types over the range, with the trend inside it (second half vs first half).
  const half = addDays(end, -Math.floor((range === "all" ? Math.max(14, x(end)) : range) / 2));
  const first2 = tally(days.filter((d) => d.date < half));
  const second2 = tally(days.filter((d) => d.date >= half));
  const whole = tally(days);
  const categories = CATEGORIES.map((c) => {
    const count = whole.cats[c.id] ?? 0;
    const a = first2.turns ? (first2.cats[c.id] ?? 0) / first2.turns : null;
    const b = second2.turns ? (second2.cats[c.id] ?? 0) / second2.turns : null;
    const trend = a == null || b == null ? "flat" : b < a * 0.75 ? "down" : b > a * 1.25 && b - a > 0.03 ? "up" : "flat";
    return { id: c.id, label: c.label, count, perTen: whole.turns ? Math.round((count / whole.turns) * 100) / 10 : 0, trend, grammar: c.grammar };
  })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const tday = courseDay(userId);
  const tenseCounts = {};
  for (const d of days) for (const [k, v] of Object.entries(d.m.tenses)) tenseCounts[k] = (tenseCounts[k] ?? 0) + v;
  const tenses = TENSES.map((t) => ({ id: t.id, name: t.name, nameBn: t.nameBn, day: t.day, learned: t.day <= tday, count: tenseCounts[t.id] ?? 0 }));

  const voiceDays = days.filter((d) => d.m.voice.events);
  return {
    range: { from, to: end, days: range },
    series,
    totals: {
      turns: totalTurns,
      words: totalWords,
      spoken: sumM((m) => m.spoken),
      minutes: Math.round(sumM((m) => m.voice.minutes) * 10) / 10,
      micUses: sumM((m) => m.voice.events),
      activeDays: days.length,
      accuracy: judged ? Math.round((sumM((m) => m.clean) / judged) * 100) : null,
      mlu: totalTurns ? Math.round((totalWords / totalTurns) * 10) / 10 : null,
      wpm: voiceDays.filter((d) => d.m.voice.wpm).length
        ? Math.round(voiceDays.reduce((a, d) => a + (d.m.voice.wpm ?? 0), 0) / voiceDays.filter((d) => d.m.voice.wpm).length)
        : null,
      sources: Object.fromEntries(
        Object.keys(SOURCE_BN).map((k) => [k, days.reduce((a, d) => a + d.turns.filter((t) => t.source === k).length, 0)])
      ),
    },
    score: recentScore == null ? null : Math.round(recentScore),
    level,
    growth,
    categories,
    tenses,
    checks: levelChecks(userId, 6).map((c) => ({ level: c.level, at: c.at })),
    reportDates: all.map((d) => d.date).reverse().slice(0, 60),
  };
}

speakingRouter.get("/users/:id/speaking/stats", (req, res) => {
  const id = requireUser(req.params.id);
  const raw = String(req.query.days ?? "30");
  const range = raw === "all" ? "all" : [7, 14, 30, 90].includes(Number(raw)) ? Number(raw) : 30;
  res.json(statsFor(id, range));
});

// ---------- The day's report ----------

function reportFor(userId, date) {
  const all = measureDays(collect(userId, addDays(date, -60)));
  const upTo = all.filter((d) => d.date <= date);
  const day = upTo.find((d) => d.date === date) ?? null;
  const prev = upTo.filter((d) => d.date < date).at(-1) ?? null;
  const week = upTo.filter((d) => d.date < date && d.date >= addDays(date, -7));
  const mean = (f) => {
    const v = week.map(f).filter((n) => n != null);
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
  };
  const avg7 = week.length
    ? { overall: mean((d) => d.s.overall), accuracy: mean((d) => d.m.accuracy), mlu: mean((d) => d.m.mlu), wpm: mean((d) => d.m.voice.wpm), errPer100: mean((d) => d.m.errPer100), turns: mean((d) => d.m.turns) }
    : null;
  const dates = all.map((d) => d.date);
  const nav = { prev: dates.filter((d) => d < date).at(-1) ?? null, next: dates.find((d) => d > date) ?? null };
  if (!day) return { date, empty: true, nav, isToday: date === today() };

  const { m, s } = day;
  // What went wrong, by type, with the learner's own sentences.
  const mistakes = CATEGORIES.map((c) => {
    const turns = day.turns.filter((t) => t.edits.some((e) => e.id === c.id)).filter((t, i, list) => list.findLastIndex((u) => plain(u.text) === plain(t.text)) === i);
    if (!turns.length) return null;
    return {
      id: c.id,
      label: c.label,
      ruleBn: c.ruleBn,
      grammar: c.grammar,
      count: m.cats[c.id] ?? turns.length,
      examples: turns.slice(-4).reverse().map((t) => ({
        said: t.text,
        corrected: t.corrected,
        tip: t.tips[0] ?? "",
        source: SOURCE_BN[t.source],
        words: t.edits.filter((e) => e.id === c.id && (e.said || e.fixed)).map((e) => ({ said: e.said, fixed: e.fixed })),
      })),
    };
  })
    .filter(Boolean)
    .sort((a, b) => b.count - a.count);

  // Where the learner stopped to think: the words before long pauses.
  const pauseWords = {};
  for (const v of day.voice) for (const p of v.detail?.pausesAfter ?? []) if (p.after) pauseWords[p.after.toLowerCase()] = (pauseWords[p.after.toLowerCase()] ?? 0) + 1;
  const pausesAfter = Object.entries(pauseWords).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([word, count]) => ({ word, count }));
  const fluencyNotes = [];
  if (m.voice.wpm != null) fluencyNotes.push(m.voice.wpm < 70 ? "গতি ধীর: ছোট টুকরো করে বলুন, পুরো বাক্য মাথায় বানানোর অপেক্ষা করবেন না।" : m.voice.wpm > 170 ? "খুব দ্রুত বলছেন: একটু ধীরে বললে শব্দগুলো পরিষ্কার হবে।" : "গতি ভালো, স্বাভাবিক কথার মতো।");
  if (pausesAfter.some((p) => ["i", "he", "she", "we", "they", "you", "my"].includes(p.word)))
    fluencyNotes.push("কর্তার (I / he / she) পরে বেশি থেমেছেন, মানে ক্রিয়া খুঁজতে সময় লাগছে। প্রতিদিনের ক্রিয়াগুলোর ৩টা রূপ (go – went – gone) জোরে বলে মুখস্থ করুন।");
  if (pausesAfter.some((p) => ["the", "a", "to", "in", "at", "on"].includes(p.word))) fluencyNotes.push("the / to / in-এর পরে থেমেছেন, মানে নাম বা শব্দ খুঁজছিলেন। বিষয়ভিত্তিক শব্দ (খাবার, কাজ, জায়গা) আগে থেকে ঝালিয়ে নিন।");
  if ((m.voice.fillersPer100 ?? 0) > 4) fluencyNotes.push("“um / uh” বা একই শব্দ দুবার বলা বেশি। ভাবার সময় চুপ থাকুন বা “Let me think” বলুন।");

  const wrongWords = [...new Set(day.voice.flatMap((v) => v.detail?.wrong ?? []))].slice(0, 10);
  const wins = [];
  if (m.accuracy != null && prev?.m.accuracy != null && m.accuracy > prev.m.accuracy + 4) wins.push(`নির্ভুল উত্তর ${prev.m.accuracy}% থেকে বেড়ে ${m.accuracy}%`);
  if (m.mlu != null && prev?.m.mlu != null && m.mlu >= prev.m.mlu + 1) wins.push(`উত্তর লম্বা হয়েছে: গড়ে ${prev.m.mlu} → ${m.mlu} শব্দ`);
  const newTenses = Object.keys(m.tenses).filter((k) => !upTo.filter((d) => d.date < date).some((d) => d.m.tenses[k]));
  if (newTenses.length && upTo.length > 1) wins.push(`প্রথমবার বললেন: ${newTenses.map((k) => TENSE_BN(k)?.name).filter(Boolean).join(", ")}`);
  if (m.courseWords.length >= 3) wins.push(`কোর্সের ${m.courseWords.length}টা শব্দ নিজের কথায় ব্যবহার করেছেন`);
  if (m.longest >= 12) wins.push(`সবচেয়ে লম্বা উত্তর ${m.longest} শব্দের`);
  if (m.voice.minutes >= 3) wins.push(`মোট প্রায় ${m.voice.minutes} মিনিট মুখে ইংরেজি বলেছেন`);
  const best = day.turns
    .filter((t) => t.judged && !t.edits.length)
    .sort((a, b) => toks(b.text).length - toks(a.text).length)
    .slice(0, 3)
    .map((t) => t.text);

  const learnedTenses = TENSES.filter((t) => t.day <= courseDay(userId));
  return {
    date,
    isToday: date === today(),
    empty: false,
    nav,
    m,
    s,
    // Same estimate as the dashboard: the smoothed score and a week of sentence lengths.
    level: (() => {
      const recent = upTo.filter((d) => d.date > addDays(date, -7));
      const t = recent.reduce((a, d) => a + d.m.turns, 0);
      const sm = ema(upTo.map((d) => d.s.overall)).at(-1);
      return cefr(sm == null ? null : Math.round(sm), t ? recent.reduce((a, d) => a + d.m.words, 0) / t : null, upTo.reduce((a, d) => a + d.m.turns, 0));
    })(),
    prev: prev ? { date: prev.date, m: prev.m, s: prev.s } : null,
    avg7,
    sources: Object.fromEntries(Object.keys(SOURCE_BN).map((k) => [k, day.turns.filter((t) => t.source === k).length])),
    mistakes,
    fluency: { wpm: m.voice.wpm, pausesPerMin: m.voice.pausesPerMin, longPauses: m.voice.longPauses, fillersPer100: m.voice.fillersPer100, pausesAfter, notes: fluencyNotes },
    pron: { score: m.voice.pron, clarity: m.voice.clarity, tries: m.voice.assessTries, wrongWords },
    wins,
    best,
    tenses: learnedTenses.map((t) => ({ id: t.id, name: t.name, nameBn: t.nameBn, count: m.tenses[t.id] ?? 0 })),
    plan: makePlan(upTo, date, userId),
    ai: reportAi(userId, date),
    aiAvailable: aiEnabled,
  };
}

const dateParam = (v) => (typeof v === "string" && DATE.test(v) ? v : null);

speakingRouter.get("/users/:id/speaking/report", (req, res) => {
  const id = requireUser(req.params.id);
  let date = dateParam(req.query.date);
  if (!date) {
    // Default: the last day with a few answers to look at (today once they have spoken enough).
    const s = collect(id, addDays(today(), -60));
    date = (s.filter((d) => d.turns.length >= 3).at(-1) ?? s.at(-1))?.date ?? today();
  }
  res.json(reportFor(id, date));
});

// ---------- Today's plan (from the last speaking day before today) ----------

speakingRouter.get("/users/:id/speaking/plan", (req, res) => {
  const id = requireUser(req.params.id);
  const t = today();
  const all = measureDays(collect(id, addDays(t, -60)));
  const before = all.filter((d) => d.date < t);
  if (!before.length) return res.json({ plan: null });
  const from = before.at(-1).date;
  const plan = makePlan(before, from, id);
  const now = all.find((d) => d.date === t)?.m ?? null;
  res.json({
    from,
    plan: { ...plan, forDate: t },
    today: now ? { answers: now.turns, accuracy: now.accuracy, mlu: now.mlu, wpm: now.voice.wpm, cats: now.cats } : null,
  });
});

/** Short English focus points for the AI teacher's prompt (cached for a few minutes). */
const focusCache = new Map();
/**
 * Evidence for the grammar skill model (skills.js) from the last 60 days of
 * spoken/typed answers: each mistake counts against the grammar topic that
 * teaches it (a tense mistake against the tense the fixed sentence uses), and
 * each clean answer counts a little for the tenses it used.
 */
const evidenceCache = new Map();
export function speakingEvidence(userId) {
  const hit = evidenceCache.get(userId);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.value;
  const value = [];
  try {
    for (const day of collect(userId, addDays(today(), -60))) {
      for (const t of day.turns) {
        if (!t.judged) continue;
        if (!t.edits.length) {
          for (const tense of new Set(t.tenses.map((x) => TENSE_SKILL[x]).filter(Boolean)))
            value.push({ skill: tense, correct: true, at: t.at, source: "speaking" });
          continue;
        }
        const seen = new Set();
        for (const e of t.edits) {
          let skill = CATEGORY.get(e.id)?.grammar;
          if (e.id === "tense" && t.corrected) {
            const fixed = tensesUsed(t.corrected).filter((x) => !t.tenses.includes(x));
            skill = TENSE_SKILL[fixed[0]] ?? skill;
          }
          if (skill && !seen.has(skill)) {
            seen.add(skill);
            value.push({ skill, correct: false, at: t.at, source: "speaking", said: t.text, fixed: t.corrected });
          }
        }
      }
    }
  } catch (err) {
    console.warn("speaking evidence failed:", err?.message ?? err);
  }
  evidenceCache.set(userId, { at: Date.now(), value });
  return value;
}

export function speakingFocus(userId) {
  const hit = focusCache.get(userId);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.value;
  let value = [];
  try {
    const t = today();
    const before = measureDays(collect(userId, addDays(t, -30))).filter((d) => d.date < t);
    if (before.length) value = makePlan(before, before.at(-1).date, userId).focus.map((f) => FOCUS_EN[f.id]).filter(Boolean);
  } catch (err) {
    console.warn("speaking focus failed:", err?.message ?? err);
  }
  focusCache.set(userId, { at: Date.now(), value });
  return value;
}

// ---------- The AI teacher's summary ----------

const AI_SYSTEM = `You are a warm, honest English speaking coach for an adult Bangladeshi learner (Bangla is their first language). You get the numbers and real sentences from one day of their spoken English practice with AI tutors, already analysed, and the plan for the next day.
Refer to the day with the word in "dayWord" (আজ for today, সেদিন for a past day). Write in simple, warm Bangla ("আপনি"); English words and sentences in English letters. No markdown, no emoji. Be specific: use their own sentences and numbers, never invent facts. Return JSON:
- "summaryBn": 3–4 sentences: how the day went overall, compared with before if given, and the one most important thing to fix.
- "wrongBn": 2–4 short items, each one mistake pattern seen today: what they said, why it is wrong (the rule in plain Bangla), the right way.
- "tomorrowBn": exactly 3 short, concrete steps for tomorrow, matching the plan's focus.
- "practice": 3–4 objects {"en": a natural English sentence for them to say aloud tomorrow, about their own life/topics, using the focus points, "bn": its Bangla meaning}.`;

speakingRouter.post("/users/:id/speaking/report/ai", async (req, res) => {
  const id = requireUser(req.params.id);
  const date = dateParam(req.body?.date) ?? today();
  if (!aiEnabled) throw new HttpError(503, "AI এখন চালু নেই");
  const r = reportFor(id, date);
  if (r.empty || r.m.turns < 3) throw new HttpError(400, "AI বিশ্লেষণের জন্য এই দিনে অন্তত ৩টা ইংরেজি উত্তর লাগবে");
  const compact = {
    date,
    dayWord: r.isToday ? "আজ" : "সেদিন",
    answers: r.m.turns,
    spokenWithMic: r.m.spoken,
    avgWords: r.m.mlu,
    cleanPercent: r.m.accuracy,
    errorsPer100Words: r.m.errPer100,
    speakingScore: r.s.overall,
    parts: { grammar: r.s.grammar, fluency: r.s.fluency, complexity: r.s.complexity, vocabulary: r.s.vocabulary, pronunciation: r.s.pronunciation },
    wordsPerMinute: r.m.voice.wpm,
    pausesPerMinute: r.m.voice.pausesPerMin,
    previousDay: r.prev ? { date: r.prev.date, score: r.prev.s.overall, cleanPercent: r.prev.m.accuracy, avgWords: r.prev.m.mlu } : null,
    mistakes: r.mistakes.slice(0, 5).map((x) => ({ type: x.label, count: x.count, examples: x.examples.slice(0, 2).map((e) => ({ said: e.said, corrected: e.corrected })) })),
    goodSentences: r.best,
    tensesUsed: r.tenses.filter((t) => t.count).map((t) => t.name),
    planFocus: r.plan.focus.map((f) => f.label),
    tenseChallenge: r.plan.tenseChallenge?.name ?? null,
  };
  let out;
  try {
    out = await askAI(
      { system: AI_SYSTEM, keys: `"summaryBn", "wrongBn", "tomorrowBn", "practice"`, effort: "low", mustHave: "summaryBn", maxTokens: 1400 },
      "",
      [],
      JSON.stringify(compact)
    );
  } catch (err) {
    console.warn("speaking report AI failed:", err?.message ?? err);
    throw new HttpError(502, "AI এখন উত্তর দিতে পারছে না। একটু পরে আবার চেষ্টা করুন।");
  }
  const strs = (v, n, max) => (Array.isArray(v) ? v : []).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, max)).slice(0, n);
  const ai = {
    summaryBn: String(out.summaryBn).trim().slice(0, 900),
    wrongBn: strs(out.wrongBn, 4, 400),
    tomorrowBn: strs(out.tomorrowBn, 3, 300),
    practice: (Array.isArray(out.practice) ? out.practice : [])
      .filter((p) => p && typeof p.en === "string" && !BANGLA.test(p.en) && typeof p.bn === "string")
      .map((p) => ({ en: p.en.trim().slice(0, 200), bn: p.bn.trim().slice(0, 200) }))
      .slice(0, 4),
  };
  saveReportAi(id, date, ai);
  res.json({ ai: reportAi(id, date) });
});

// ---------- For the speaking ML models (speakingML.js) ----------

/** The learner's answers and mic events by day, from `from` (a date) on. */
export const speakingDays = collect;

/**
 * One set of measures over several days together (a 4-week window, say).
 * Word variety is the mean Guiraud (types / √tokens) of 50-word stretches:
 * over a whole window Guiraud falls as the words pile up, so windows of
 * different sizes would not compare.
 */
export function windowMeasures(days) {
  const turns = days.flatMap((d) => d.turns);
  const m = dayMeasures(turns, days.flatMap((d) => d.voice), COURSE_WORDS);
  const words = turns.flatMap((t) => toks(t.text)).filter((w) => !/^\d+$/.test(w));
  const SEG = 50;
  const segs = [];
  for (let i = 0; i + SEG <= words.length; i += SEG) segs.push(new Set(words.slice(i, i + SEG)).size / Math.sqrt(SEG));
  m.variety = segs.length ? Math.round((segs.reduce((x, y) => x + y, 0) / segs.length) * 10) / 10 : m.guiraud;
  return m;
}
