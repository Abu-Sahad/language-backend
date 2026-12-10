// The daily word task: how many words to learn each plan day, and how many
// are learnt. Built on what the well-known vocabulary courses agree on:
// - a small, steady daily quota of high-frequency words (10 a day; 15 or 20
//   for those who want more, from the topic packs, A1 first);
// - meet each word with its sound, meaning and an example in context;
// - recognise it, then recall it yourself (retrieval, not re-reading): a
//   recalled word counts as learnt and joins the spaced revision deck;
// - use it in your own sentence (production makes it stick);
// - a review day every week, and a big review at the end.
//
// GET  /users/:id/word-days           the 45-day map with done / target
// GET  /users/:id/word-days/:day      one day's task
// POST /users/:id/word-days/:day      { en, stage } or { en, check: true }
// PUT  /users/:id/word-goal           { goal: 10 | 15 | 20 }
// POST /words/examples                { words: [en] } AI examples for pack words
// POST /words/use                     { userId, day, en, sentence } checks a sentence

import express from "express";
import { aiEnabled, askAI, BANGLA } from "./chat.js";
import {
  assignExtraWords,
  cachedExamples,
  checkReviewWord,
  markDone,
  raiseWordStage,
  saveExample,
  setStatsHook,
  setWordGoal,
  userExists,
  wordGoal,
  wordState,
} from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { days } from "./data/curriculum.js";
import { dayExtrasFor } from "./data/dayExtras.js";
import { wordPacks } from "./data/wordPacks.js";

export const wordDaysRouter = express.Router();

export const WORD_GOALS = [10, 15, 20];
/** Words asked on a review day: the weakest of the days it covers. */
const REVIEW_SIZE = { review: 40, final: 50 };
const LEARNT = 3;
const lower = (s) => s.toLowerCase();

const dayByNumber = new Map(days.map((d) => [d.day, d]));
const coreWords = new Map(
  days.map((d) => {
    const examples = d.type === "lesson" ? (dayExtrasFor(d, () => [])?.examples ?? {}) : {};
    return [d.day, d.words.map((w) => ({ en: w.en, bn: w.bn, example: examples[w.en] ?? null, source: "core", day: d.day }))];
  })
);
const coreSet = new Set(days.flatMap((d) => d.words.map((w) => lower(w.en))));
/** Topic-pack words not already in the 45 days, easiest packs first. */
const LEVEL_ORDER = { A1: 0, A2: 1, B1: 2 };
const extraPool = [];
{
  const seen = new Set(coreSet);
  for (const p of [...wordPacks].sort((a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9))) {
    for (const w of p.words) {
      const k = lower(w.en);
      if (seen.has(k)) continue;
      seen.add(k);
      extraPool.push({ en: w.en, bn: w.bn, pack: p.titleBn, level: p.level });
    }
  }
}
const extraByEn = new Map(extraPool.map((w) => [lower(w.en), w]));

function kindOf(d) {
  return d.type === "lesson" ? "lesson" : d.type === "final" ? "final" : "review";
}

/** A word's step: what the task recorded, or "learnt" if revision already proved it (box 3+). */
function stageOf(state, en) {
  const k = lower(en);
  const s = state.learn.get(k)?.stage ?? 0;
  return (state.boxes.get(k) ?? 0) >= 3 ? Math.max(s, LEARNT) : s;
}

/** Extra pack words already given to this day. */
function extrasOf(state, day) {
  return [...state.learn.values()]
    .filter((r) => r.source === "extra" && r.day === day)
    .map((r) => ({ en: extraByEn.get(r.en)?.en ?? r.en, bn: r.bn, example: null, source: "extra", day, pack: extraByEn.get(r.en)?.pack ?? null }));
}

/** Extra words a lesson day should have for the goal; a finished day keeps what it had. */
function wantedExtras(state, d, goal) {
  const core = coreWords.get(d.day) ?? [];
  if (state.finished.has(d.day)) return extrasOf(state, d.day).length;
  return Math.max(0, goal - core.length);
}

/** The words of a lesson day for a goal; gives the day more pack words if the goal needs them. */
function lessonWords(userId, state, d, goal, assign) {
  const core = coreWords.get(d.day) ?? [];
  let extras = extrasOf(state, d.day);
  const want = wantedExtras(state, d, goal);
  if (assign && extras.length < want) {
    const taken = new Set([...state.learn.keys()]);
    const fresh = extraPool.filter((w) => !taken.has(lower(w.en))).slice(0, want - extras.length);
    if (fresh.length) {
      assignExtraWords(userId, d.day, fresh);
      for (const w of fresh) state.learn.set(lower(w.en), { en: lower(w.en), bn: w.bn, day: d.day, source: "extra", stage: 0 });
      extras = extrasOf(state, d.day);
    }
  }
  // A lower goal hides the extras not started yet; started ones stay.
  const shown = extras.filter((w, i) => i < want || stageOf(state, w.en) > 0);
  return [...core, ...shown];
}

/** The words a review day covers, weakest first. */
function reviewWords(state, d) {
  const [from, to] = d.reviewDays ?? [1, d.day - 1];
  const words = [];
  for (let n = from; n <= to; n++) {
    const day = dayByNumber.get(n);
    if (!day || day.type !== "lesson") continue;
    words.push(...(coreWords.get(n) ?? []), ...extrasOf(state, n));
  }
  const checked = state.checks.get(d.day) ?? new Set();
  return words
    .map((w) => ({ ...w, stage: stageOf(state, w.en), box: state.boxes.get(lower(w.en)) ?? 0, checked: checked.has(lower(w.en)) }))
    .sort((a, b) => Number(a.checked) - Number(b.checked) || a.box - b.box || a.stage - b.stage);
}

function summary(state, d, goal) {
  if (kindOf(d) === "lesson") {
    const core = coreWords.get(d.day) ?? [];
    const extras = extrasOf(state, d.day);
    const want = wantedExtras(state, d, goal);
    const words = [...core, ...extras.filter((w, i) => i < want || stageOf(state, w.en) > 0)];
    const target = core.length + Math.max(want, words.length - core.length);
    return { target, done: words.filter((w) => stageOf(state, w.en) >= LEARNT).length };
  }
  const all = reviewWords(state, d);
  const target = Math.min(all.length, REVIEW_SIZE[kindOf(d)]);
  return { target, done: Math.min(target, all.filter((w) => w.checked).length) };
}

function taskFor(userId, d) {
  const state = wordState(userId);
  const goal = wordGoal(userId);
  const kind = kindOf(d);
  const base = { day: d.day, kind, title: d.title, titleBn: d.titleBn, goal, covers: kind === "lesson" ? null : (d.reviewDays ?? [1, d.day - 1]) };
  if (kind === "lesson") {
    const words = lessonWords(userId, state, d, goal, true);
    const examples = cachedExamples(words.filter((w) => !w.example).map((w) => lower(w.en)));
    const out = words.map((w) => ({
      ...w,
      example: w.example ?? examples[lower(w.en)] ?? null,
      stage: stageOf(state, w.en),
      box: state.boxes.get(lower(w.en)) ?? 0,
    }));
    return { ...base, words: out, target: out.length, done: out.filter((w) => w.stage >= LEARNT).length };
  }
  const words = reviewWords(state, d);
  const { target, done } = summary(state, d, goal);
  return { ...base, words, target, done };
}

function dayOr404(n) {
  const d = dayByNumber.get(Number(n));
  if (!d) throw new HttpError(404, "এই দিনটা নেই");
  return d;
}

// Every user response carries each day's word progress: { [day]: [done, target] }, and the goal.
setStatsHook((userId) => {
  const state = wordState(userId);
  const goal = wordGoal(userId);
  return {
    wordGoal: goal,
    wordDays: Object.fromEntries(
      days.map((d) => {
        const sum = summary(state, d, goal);
        return [d.day, [sum.done, sum.target]];
      })
    ),
  };
});

wordDaysRouter.get("/users/:id/word-days", (req, res) => {
  const id = requireUser(req.params.id);
  const state = wordState(id);
  const goal = wordGoal(id);
  const list = days.map((d) => ({ day: d.day, kind: kindOf(d), titleBn: d.titleBn, ...summary(state, d, goal) }));
  const learnt = [...state.learn.values()].filter((r) => r.stage >= LEARNT).length;
  res.json({ goal, goals: WORD_GOALS, days: list, learnt });
});

wordDaysRouter.get("/users/:id/word-days/:day", (req, res) => {
  const id = requireUser(req.params.id);
  res.json(taskFor(id, dayOr404(req.params.day)));
});

wordDaysRouter.post("/users/:id/word-days/:day", (req, res) => {
  const id = requireUser(req.params.id);
  const d = dayOr404(req.params.day);
  const en = typeof req.body?.en === "string" ? lower(req.body.en.trim()) : "";
  const task = taskFor(id, d);
  const word = task.words.find((w) => lower(w.en) === en);
  if (!word) throw new HttpError(400, "এই শব্দটা এই দিনের কাজে নেই");

  let xp = 0;
  let learntNow = false;
  if (task.kind === "lesson") {
    const stage = Number(req.body?.stage);
    if (!Number.isInteger(stage) || stage < 1 || stage > 4) throw new HttpError(400, "stage 1–4");
    const r = raiseWordStage(id, { en: word.en, bn: word.bn, day: word.day, source: word.source }, stage);
    xp += r.xp;
    learntNow = r.learntNow;
  } else {
    if (req.body?.check !== true) throw new HttpError(400, "check লাগবে");
    xp += checkReviewWord(id, d.day, word.en);
    // Getting it right on a review day also proves it learnt.
    xp += raiseWordStage(id, { en: word.en, bn: word.bn, day: word.day, source: word.source }, LEARNT).xp;
  }

  const after = taskFor(id, d);
  const complete = after.target > 0 && after.done >= after.target;
  if (complete) xp += markDone(id, "wordday", `day-${d.day}`, after.done, after.target);
  res.json({ xp, learntNow, done: after.done, target: after.target, complete, stage: after.words.find((w) => lower(w.en) === en)?.stage ?? 0 });
});

wordDaysRouter.put("/users/:id/word-goal", (req, res) => {
  const id = requireUser(req.params.id);
  const goal = Number(req.body?.goal);
  if (!WORD_GOALS.includes(goal)) throw new HttpError(400, `goal: ${WORD_GOALS.join(" / ")}`);
  setWordGoal(id, goal);
  res.json({ goal });
});

// ---------- AI help ----------

const EXAMPLE_SYSTEM = `You write example sentences for adult Bangladeshi beginners learning English words.
For each word give one short, natural, everyday sentence (5–10 words, A1–A2 grammar) that shows the meaning clearly, set in Bangladesh when it fits (Dhaka, rickshaw, office, family, bazaar…). The sentence must contain the word itself (a plural or past form is fine).
Return {"examples": [{"en": "the word as given", "example": "..."}]}.`;

/** Whole word, or a simple inflected form, inside a sentence. */
export function containsWord(sentence, word) {
  const s = ` ${lower(sentence).replace(/[^a-z' ]+/g, " ")} `;
  const parts = lower(word).replace(/[^a-z' ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return false;
  const stem = (p) => (p.length > 3 && p.endsWith("e") ? p.slice(0, -1) : p.length > 3 && p.endsWith("y") ? p.slice(0, -1) : p);
  // Each part may take an ending (-s, -ed, -ing), and one word may sit between parts ("wake him up").
  return new RegExp(` ${parts.map((p) => `${stem(p)}[a-z']*`).join(" (?:[a-z']+ )?")} `).test(s);
}

wordDaysRouter.post("/words/examples", async (req, res) => {
  const asked = (Array.isArray(req.body?.words) ? req.body.words : [])
    .filter((w) => typeof w === "string")
    .map((w) => lower(w.trim()))
    .filter((w) => extraByEn.has(w))
    .slice(0, 20);
  const have = cachedExamples(asked);
  const missing = asked.filter((w) => !have[w]);
  if (!missing.length || !aiEnabled) return res.json({ examples: have });
  try {
    const list = missing.map((w) => `${extraByEn.get(w).en} (${extraByEn.get(w).bn})`).join("\n");
    const out = await askAI({ system: EXAMPLE_SYSTEM, keys: `"examples"`, effort: "low", mustHave: "examples", maxTokens: 1500 }, "", [], `Words:\n${list}`);
    for (const e of Array.isArray(out.examples) ? out.examples : []) {
      const en = typeof e?.en === "string" ? lower(e.en.trim()) : "";
      const ex = typeof e?.example === "string" ? e.example.trim().slice(0, 160) : "";
      if (!missing.includes(en) || !ex || BANGLA.test(ex) || !containsWord(ex, en)) continue;
      saveExample(en, ex);
      have[en] = ex;
    }
  } catch (err) {
    console.warn("Word examples failed:", err?.message ?? err);
  }
  res.json({ examples: have });
});

const USE_SYSTEM = `You are a kind English teacher for adult Bangladeshi beginners. The learner wrote one sentence to practise a new word.
Check: is the word used with the right meaning, and is the sentence correct English? Small spelling or capital-letter slips are fine if the meaning is clear.
Return JSON:
- "usedRight": true if the target word (or a normal form of it: plural, past, -ing) is used with the right meaning;
- "correct": true if the sentence has no real grammar mistake;
- "corrected": the sentence with mistakes fixed (same as theirs if nothing to fix);
- "tipBn": one short, warm Bangla sentence: praise if good, otherwise what to fix and why.`;

wordDaysRouter.post("/words/use", async (req, res) => {
  const userId = typeof req.body?.userId === "string" && userExists(req.body.userId) ? req.body.userId : null;
  if (!userId) throw new HttpError(400, "প্রোফাইল লাগবে");
  const d = dayOr404(req.body?.day);
  const en = typeof req.body?.en === "string" ? lower(req.body.en.trim()) : "";
  const sentence = typeof req.body?.sentence === "string" ? req.body.sentence.replace(/\s+/g, " ").trim().slice(0, 300) : "";
  const task = taskFor(userId, d);
  const word = task.kind === "lesson" ? task.words.find((w) => lower(w.en) === en) : null;
  if (!word) throw new HttpError(400, "এই শব্দটা এই দিনের কাজে নেই");
  if ((sentence.match(/[A-Za-z']+/g) ?? []).length < 3) throw new HttpError(400, "অন্তত ৩ শব্দের একটা বাক্য লিখুন");

  const has = containsWord(sentence, word.en);
  let result = {
    usedRight: has,
    correct: has,
    corrected: sentence,
    tipBn: has ? "ভালো! শব্দটা বাক্যে বসিয়েছেন।" : `বাক্যে "${word.en}" শব্দটা রাখুন।`,
    betterBn: "",
    ai: false,
  };
  // The AI also knows irregular forms (buy → bought) that the simple match misses.
  if (aiEnabled) {
    try {
      const out = await askAI(
        { system: USE_SYSTEM, keys: `"usedRight", "correct", "corrected", "tipBn"`, effort: "low", mustHave: "tipBn", maxTokens: 700 },
        "",
        [],
        `Word: ${word.en} (Bangla: ${word.bn})\nSentence: ${sentence}`
      );
      const corrected = typeof out.corrected === "string" ? out.corrected.trim().slice(0, 300) : "";
      const better = typeof out.betterBn === "string" ? out.betterBn.trim().slice(0, 200) : "";
      result = {
        usedRight: out.usedRight === true,
        correct: out.correct === true,
        // A fix with Bangla letters in it is a model slip: keep their sentence.
        corrected: corrected && !BANGLA.test(corrected) ? corrected : sentence,
        tipBn: typeof out.tipBn === "string" ? out.tipBn.slice(0, 200) : "",
        // Only a Bangla note; an English line here just repeats the fix.
        betterBn: BANGLA.test(better) ? better : "",
        ai: true,
      };
    } catch (err) {
      console.warn("Word use check failed:", err?.message ?? err);
    }
  }
  // The word counts as used when its meaning is right; grammar slips are shown but don't block it.
  let xp = 0;
  if (result.usedRight) xp = raiseWordStage(userId, { en: word.en, bn: word.bn, day: word.day, source: word.source }, 4).xp;
  res.json({ ...result, xp });
});
