// Today's ML plan: one short list that brings every model together, so the
// learner never has to decide where to start.
//
// Each model offers one task and how much it is worth now:
//   words      memory model (memory.js): words most likely forgotten, value = expected recalls saved
//   mistakes   mistake memory (mistakeMemory.js): corrected sentences due, likely forgotten first
//   grammar    skill model (skills.js): the topic it recommends most
//   listening  listening IRT model (listening.js): the piece pitched at ~70% for this learner
//   sounds     pronunciation model (soundModel.js): the weakest sound
//   speaking   speaking ML (speakingML.js): the lever that moves them towards the next level
// The time budget comes from the return model (engagement.js): 10 minutes for
// a learner drifting away, 20 normally, 30 for one on a roll. Tasks are picked
// by value per minute until the budget is full (speaking always gets a place
// when there are 20 minutes), then put in a sensible order: warm-up first,
// speaking last. Each task ticks itself off from today's work.
//
// GET /users/:id/today-plan

import express from "express";
import { placeOf } from "./data/course.js";
import { dueWords, mistakes, workSince } from "./db.js";
import { localMidnight, returnChance, studyTime } from "./engagement.js";
import { requireUser } from "./http.js";
import { listeningFocus } from "./listening.js";
import { rankDue } from "./memory.js";
import { mistakeScheduler } from "./mistakeMemory.js";
import { skillRecommendations } from "./skills.js";
import { speakingAnalysis } from "./speakingML.js";
import { soundsFor } from "./speech.js";

export const todayPlanRouter = express.Router();

const bn = (n) => n.toLocaleString("bn-BD");

const ORDER = ["words", "mistakes", "grammar", "listening", "sounds", "speaking"];
const BUDGET = { high: 10, medium: 20, low: 30 };

function safe(name, fn) {
  try {
    return fn();
  } catch (err) {
    console.warn(`today plan: ${name} failed:`, err?.message ?? err);
    return null;
  }
}

function candidates(id, work) {
  const out = [];

  safe("words", () => {
    const due = rankDue(id, dueWords(id, 500), 500);
    if (!due.length) return;
    const count = Math.min(20, due.length);
    const top = due.slice(0, count);
    const saved = top.reduce((a, w) => a + (1 - (w.recall ?? 50) / 100), 0);
    const avg = Math.round(top.reduce((a, w) => a + (w.recall ?? 50), 0) / count);
    out.push({
      id: "words",
      icon: "🔁",
      title: `${bn(count)}টা শব্দ রিভিশন`,
      whyBn: `স্মৃতির মডেল বলছে এগুলো এখন গড়ে ${bn(avg)}% মনে আছে: আজ না দেখলে অনেকগুলো ভুলে যাবেন।`,
      href: "/review",
      minutes: Math.max(2, Math.round(count * 0.25)),
      value: saved,
      done: work.reviews >= count,
      progress: { now: Math.min(work.reviews, count), goal: count },
    });
  });

  safe("mistakes", () => {
    const list = mistakes(id, mistakeScheduler(id));
    const due = list.filter((m) => m.fixed && m.due);
    const fresh = list.filter((m) => !m.fixed);
    const count = Math.min(5, due.length + fresh.length);
    if (!count) return;
    const value = due.reduce((a, m) => a + (1 - (m.recall ?? 50) / 100), 0) + Math.min(fresh.length, 5) * 0.6;
    out.push({
      id: "mistakes",
      icon: "📒",
      title: `${bn(count)}টা নিজের ভুল ঠিক করে বলা`,
      whyBn: due.length
        ? `${bn(due.length)}টা আগের সংশোধন ফিরে দেখার সময় হয়েছে (মডেলের হিসাবে যেগুলো ভুলে যাচ্ছেন সেগুলো আগে)।`
        : `কথা বলার সময় ${bn(fresh.length)}টা বাক্য সংশোধন হয়েছিল: ঠিকটা নিজে একবার বললে মনে থাকে।`,
      href: "/mistakes",
      minutes: count,
      value: Math.min(value, 5),
      done: work.mistakes >= count,
      progress: { now: Math.min(work.mistakes, count), goal: count },
    });
  });

  safe("grammar", () => {
    const rec = skillRecommendations(id, 1)[0];
    if (!rec) return;
    out.push({
      id: "grammar",
      icon: "🧩",
      title: `Grammar: ${rec.title}`,
      whyBn: `${rec.whyBn} (এখন আয়ত্ত ${bn(rec.mastery)}%)`,
      href: `/smart-practice?skill=${rec.slug}`,
      minutes: 5,
      value: (1 - rec.mastery / 100) * 3 + 0.3,
      done: work.practice >= 10,
      progress: { now: Math.min(work.practice, 10), goal: 10 },
    });
  });

  safe("listening", () => {
    const f = listeningFocus(id);
    if (!f) return;
    const done = work.listening >= 1;
    out.push({
      id: "listening",
      icon: "🎧",
      title: done ? "শুনে বোঝা: আজকেরটা শেষ" : `শুনে বোঝা: ${f.title}`,
      whyBn: done
        ? `আপনার শোনার লেভেল এখন ${f.ability.level}। চাইলে আরেকটা: "${f.title}" (প্রায় ${bn(f.predicted)}% পারবেন)।`
        : `আপনার শোনার লেভেল এখন ${f.ability.level}; এটাতে মডেলের হিসাবে প্রায় ${bn(f.predicted)}% পারবেন: শেখার জন্য ঠিক মাপের।`,
      href: placeOf("listening", f.id).href,
      minutes: 4,
      value: f.ability.answered < 15 ? 2.6 : 1.8,
      done,
      progress: { now: Math.min(work.listening, 1), goal: 1 },
    });
  });

  safe("sounds", () => {
    const s = soundsFor(id).sounds.find((x) => x.tries >= 3 && (x.mastery ?? 100) < 80);
    if (!s) return;
    out.push({
      id: "sounds",
      icon: "👄",
      title: `উচ্চারণ: ${s.label}`,
      whyBn: `উচ্চারণের মডেলে আয়ত্ত ${bn(s.mastery)}%${s.words.length ? `, যেমন ${s.words.slice(0, 3).join(", ")}-এ ভুল হয়েছে` : ""}।`,
      href: s.lesson ? placeOf("sounds", s.lesson).href : "/sounds",
      minutes: 3,
      value: (1 - s.mastery / 100) * 2.5,
      done: work.sounds >= 10,
      progress: { now: Math.min(work.sounds, 10), goal: 10 },
    });
  });

  safe("speaking", () => {
    const a = speakingAnalysis(id);
    const lever = a.ready ? a.next?.plan?.[0] : null;
    const goal = 8;
    out.push({
      id: "speaking",
      icon: "🗣️",
      title: "শিক্ষকের ক্লাসে ১০ মিনিট কথা",
      whyBn: !a.ready
        ? `ML বিশ্লেষণ শুরু করতে আরও ${bn(a.need)}টা উত্তর লাগবে: মুখে বলাটাই আসল অনুশীলন।`
        : lever
          ? `${a.next.level}-তে যেতে মডেলের প্রথম লক্ষ্য: ${lever.bn} ${lever.from} → ${lever.to}${lever.unit && lever.unit !== "%" ? ` ${lever.unit}` : lever.unit}।`
          : `আপনার লেভেল ${a.level.code}: ধরে রাখতে রোজ একটু কথা বলুন।`,
      href: "/teacher",
      minutes: 10,
      value: 4 + (a.window?.turns < 10 ? 1 : 0),
      done: work.answers >= goal,
      progress: { now: Math.min(work.answers, goal), goal },
    });
  });

  return out;
}

export function todayPlan(id) {
  const back = safe("return", () => returnChance(id)) ?? { risk: "low", pReturn: null };
  const fresh = back.pReturn == null;
  const budget = fresh ? 20 : BUDGET[back.risk];
  const work = workSince(id, localMidnight());
  const all = candidates(id, work);

  // Value per minute, greedy within the budget.
  const ranked = [...all].sort((a, b) => b.value / b.minutes - a.value / a.minutes);
  const picked = [];
  let used = 0;
  const speaking = all.find((t) => t.id === "speaking");
  if (speaking && budget >= 20) {
    picked.push(speaking);
    used += speaking.minutes;
  }
  for (const t of ranked) {
    if (picked.includes(t)) continue;
    if (used + t.minutes <= budget) {
      picked.push(t);
      used += t.minutes;
    }
  }
  if (!picked.length && ranked.length) picked.push(ranked[0]);
  const tasks = picked.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)).map(({ value, ...t }) => t);
  const more = all.filter((t) => !picked.includes(t)).map(({ value, ...t }) => t);
  const time = safe("study time", () => studyTime(id));
  return {
    budget,
    minutes: tasks.reduce((a, t) => a + t.minutes, 0),
    done: tasks.filter((t) => t.done).length,
    risk: back.risk,
    gap: back.gap ?? null,
    pReturn: back.pReturn,
    studyTime: time?.typical ? { typical: time.typical, sure: time.sure } : null,
    tasks,
    more,
  };
}

todayPlanRouter.get("/users/:id/today-plan", (req, res) => {
  res.json(todayPlan(requireUser(req.params.id)));
});
