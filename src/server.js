import "./env.js";
import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import {
  dailyChecklist,
  days,
  phases,
  resources,
  tests,
  weekOf,
  weeks,
} from "./data/curriculum.js";
import { checkDayLessons, lessonFor } from "./data/dayLessons.js";
import { checkTenseDrills, tenseDrillFor } from "./data/tenseDrills.js";
import { pathRouter } from "./path.js";
import { tensesRouter } from "./tenses.js";
import { speakingRouter } from "./speaking.js";
import { levelTestRouter, checkLevelTest } from "./levelTest.js";
import { intervalFor, maybeRetrain, memoryModel, memorySummary, rankDue } from "./memory.js";
import { checkSkills, skillsRouter } from "./skills.js";
import { checkSpeakingML, speakingMLRouter } from "./speakingML.js";
import { checkListening, listeningRouter } from "./listening.js";
import { checkContent } from "./data/checkContent.js";
import { engagementRouter } from "./engagement.js";
import { todayPlanRouter } from "./todayPlan.js";
import * as starter from "./data/starter.js";
import { buildTest, wordsForDays } from "./quiz.js";
import * as tips from "./data/tips.js";
import { HttpError, requireUser } from "./http.js";
import { dictionary, library, libraryCounts } from "./library.js";
import { aiEnabled, aiProviders, chat } from "./chat.js";
import { partnerRouter } from "./partner.js";
import { search } from "./search.js";
import { vocabulary } from "./vocabulary.js";
import { mistakesRouter } from "./mistakes.js";
import { teacherRouter } from "./teacher.js";
import { speechRouter } from "./speech.js";
import { remindersRouter, startReminders } from "./reminders.js";
import { coachRouter } from "./coach.js";
import { wordDaysRouter } from "./wordDays.js";
import { checkDayExtras, dayExtrasFor } from "./data/dayExtras.js";
import { exampleOf } from "./data/examples.js";
import { chapterOfLesson, chapters } from "./data/chapters.js";
import { course, listOfWord, placeOf, wordsOfStep } from "./data/course.js";
import { sounds } from "./data/sounds.js";
import { wordPacks } from "./data/wordPacks.js";
import { chatTopics } from "./data/chatTopics.js";
import {
  activityLastDays,
  addPracticeXp,
  addTestAttempt,
  addWordsToDeck,
  answerReview,
  createUser,
  deckSummary,
  deleteUser,
  dueWords,
  getUser,
  hardestWords,
  openDb,
  saveDayProgress,
  journalStats,
  chatStats,
  testHistory,
} from "./db.js";

const PORT = Number(process.env.PORT ?? 4000);
const CORS_ORIGIN = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((s) => s.trim());

const reviewChecklist = [
  "আগের পাঠগুলোর সব শব্দ রিভিশন করেছি",
  "বাদ পড়া পাঠের কাজ শেষ করেছি",
  "এই পাঠের টেস্ট দিয়েছি",
  "আজকের speaking কাজ করে রেকর্ড করেছি",
];

function checklistFor(day) {
  return day.type === "lesson" ? dailyChecklist : reviewChecklist;
}

function phaseOf(dayNumber) {
  return phases.find((p) => dayNumber >= p.days[0] && dayNumber <= p.days[1]);
}

function findDay(value) {
  const n = Number(value);
  if (!Number.isInteger(n)) return null;
  return days.find((d) => d.day === n) ?? null;
}

const lessonDays = days.filter((d) => d.type === "lesson");
const sentences = lessonDays.flatMap((d) =>
  d.grammar.examples
    .filter((e) => !/[/()]/.test(e.en))
    .map((e) => ({ ...e, day: d.day }))
);

const PRACTICE_KINDS = new Set(["sentence", "dictation", "speech"]);
const journalBadgeTarget = 5;
const grammarBadgeTarget = 58;
const soundBadgeTarget = 14;
const bn = (n) => n.toLocaleString("bn-BD");

function badgesFor(user, history, journal, chats) {
  const s = user.stats;
  const passed = (testId) => {
    const t = user.tests[testId];
    return !!t && t.best / t.total >= 0.8;
  };
  return [
    { id: "first-step", icon: "🌱", title: "প্রথম পদক্ষেপ", hint: "যেকোনো একটা পাঠ শেষ করুন", earned: s.daysDone > 0 || Object.values(user.done).some((list) => list.length > 0) },
    { id: "first-chapter", icon: "🎯", title: "প্রথম অধ্যায় শেষ", hint: "একটা অধ্যায়ের টেস্ট পাস করুন", earned: user.done.chapter.length >= 1 },
    { id: "streak-7", icon: "🔥", title: "৭ দিনের streak", hint: "টানা ৭ দিন পড়ুন", earned: s.bestStreak >= 7 },
    { id: "words-100", icon: "📚", title: "১০০ শব্দ", hint: "রিভিশনে ১০০ শব্দ শিখুন", earned: s.wordsLearned >= 100 },
    { id: "perfect", icon: "💯", title: "পারফেক্ট স্কোর", hint: "যেকোনো টেস্টে ২০/২০", earned: history.some((h) => h.score === h.total) },
    { id: "halfway", icon: "⛰️", title: "অর্ধেক পথ", hint: `${bn(chapters.length / 2)}টা অধ্যায়ের টেস্ট পাস করুন`, earned: user.done.chapter.length >= chapters.length / 2 },
    { id: "writer", icon: "✍️", title: "লেখক", hint: `${bn(journalBadgeTarget)}টা লেখা জমা দিন`, earned: journal.entries >= journalBadgeTarget },
    { id: "chatter", icon: "💬", title: "গল্পবাজ", hint: "চ্যাটবটকে ৫০টা মেসেজ পাঠান", earned: chats.messages >= 50 },
    { id: "reader", icon: "📖", title: "পাঠক", hint: "সব গল্প পড়ে শেষ করুন", earned: user.done.reading.length >= libraryCounts.reading },
    { id: "grammar", icon: "🧠", title: "Grammar জানি", hint: `${bn(grammarBadgeTarget)}টা grammar টপিক শেষ করুন`, earned: user.done.grammar.length >= grammarBadgeTarget },
    { id: "hours-50", icon: "⏱️", title: "৫০ ঘণ্টা", hint: "মোট ৫০ ঘণ্টা পড়ুন", earned: s.totalHours >= 50 },
    { id: "streak-30", icon: "🏅", title: "৩০ দিনের streak", hint: "টানা ৩০ দিন পড়ুন", earned: s.bestStreak >= 30 },
    { id: "words-300", icon: "🧠", title: "৩০০ শব্দ", hint: "রিভিশনে ৩০০ শব্দ শিখুন", earned: s.wordsLearned >= 300 },
    { id: "finisher", icon: "🏆", title: "Final Test পার", hint: "পাঠ ৪৫-এর Final Test-এ ৮০% পান", earned: passed(7) },
    { id: "clear-voice", icon: "🎙️", title: "পরিষ্কার উচ্চারণ", hint: `${bn(soundBadgeTarget)}টা উচ্চারণের পাঠ শেষ করুন`, earned: user.done.sounds.length >= soundBadgeTarget },
    { id: "word-packs", icon: "🗂️", title: "শব্দের রাজা", hint: "১০টা শব্দের প্যাক শেষ করুন", earned: user.done.words.length >= 10 },
    { id: "level-a2", icon: "🌳", title: "A2 পার", hint: "A2 লেভেল-আপ টেস্ট পাস করুন", earned: user.done.level.includes("2") },
    { id: "talker-7", icon: "📞", title: "রোজ কথা", hint: "স্পিকিং পার্টনারের সাথে ৭টা পাঠ বা অধ্যায় নিয়ে পুরো কল করুন", earned: user.done.talk.length >= 7 },
    { id: "chapters-10", icon: "📗", title: "দশ অধ্যায়", hint: "১০টা অধ্যায়ের টেস্ট পাস করুন", earned: user.done.chapter.length >= 10 },
    { id: "chapters-all", icon: "📚", title: "পুরো বই শেষ", hint: "সব অধ্যায়ের টেস্ট পাস করুন", earned: user.done.chapter.length >= chapters.length },
    { id: "level-b1", icon: "🚀", title: "B1 পার", hint: "B1 লেভেল-আপ টেস্ট পাস করুন", earned: user.done.level.includes("4") },
    { id: "level-c1", icon: "👑", title: "C1 পার", hint: "শেষ লেভেল C1-এর টেস্ট পাস করুন", earned: user.done.level.includes("6") },
  ];
}

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// ---------- Curriculum ----------

app.get("/api/plan", (_req, res) => {
  res.json({
    phases,
    weeks,
    tests,
    days: days.map((d) => ({
      day: d.day,
      type: d.type,
      title: d.title,
      titleBn: d.titleBn,
      phase: phaseOf(d.day).id,
      week: weekOf(d.day).n,
      canDo: lessonFor(d.day)?.canDo ?? null,
      testId: d.testId ?? null,
    })),
  });
});

// Matching practice for a plan day, as links the day page can show and tick.
const soundById = new Map(sounds.map((x) => [x.id, x]));
const packById = new Map(wordPacks.map((x) => [x.id, x]));
const chatById = new Map([...chatTopics, { id: "free", icon: "💬", titleBn: "যেকোনো বিষয়ে কথা (AI)" }].map((x) => [x.id, x]));
checkDayExtras({ sounds: soundById, packs: packById, chats: chatById });
checkDayLessons(days, new Set(soundById.keys()));
checkTenseDrills(days);
checkLevelTest();
checkSkills();
checkListening();
checkContent();

function resolveMore({ sound, pack, chat: topic } = {}) {
  const out = [];
  if (sound) {
    const x = soundById.get(sound);
    out.push({ kind: "sounds", slug: x.id, icon: "🎙️", label: `উচ্চারণ: ${x.title}`, labelBn: x.titleBn, href: placeOf("sounds", x.id).href, minutes: 10 });
  }
  if (pack) {
    const x = packById.get(pack);
    out.push({ kind: "words", slug: x.id, icon: x.icon, label: `শব্দের প্যাক: ${x.titleBn}`, labelBn: `${bn(x.words.length)}টা নতুন শব্দ`, href: placeOf("words", x.id).href, minutes: 15 });
  }
  if (topic) {
    const x = chatById.get(topic);
    out.push({ kind: "chat", slug: x.id, icon: "💬", label: `বটের সাথে কথা: ${x.titleBn}`, labelBn: "অন্তত ৫টা উত্তর দিন", href: `/chat?topic=${x.id}`, minutes: 10 });
  }
  return out;
}

app.get("/api/days/:day", (req, res) => {
  const day = findDay(req.params.day);
  if (!day) throw new HttpError(404, "এই পাঠটা নেই (lesson not found)");

  const verbList = day.verbs
    ? starter.verbs.slice(day.verbs[0] - 1, day.verbs[1])
    : [];
  const reviewWords = day.reviewDays
    ? wordsForDays(day.reviewDays[0], day.reviewDays[1])
    : [];

  res.json({
    ...day,
    phase: phaseOf(day.day),
    week: weekOf(day.day),
    chapter: chapterOfLesson(day.day),
    lesson: lessonFor(day.day),
    tense: tenseDrillFor(day),
    verbList,
    reviewWords,
    checklist: checklistFor(day),
    extras: dayExtrasFor(day, resolveMore),
    prev: day.day > 1 ? day.day - 1 : null,
    next: day.day < days.length ? day.day + 1 : null,
  });
});

app.get("/api/starter", (_req, res) => {
  res.json(starter);
});

app.get("/api/guide", (_req, res) => {
  res.json({ resources, dailyChecklist, reviewChecklist });
});

app.get("/api/words", (req, res) => {
  const upTo = Math.min(Math.max(Number(req.query.upTo) || 45, 1), 45);
  res.json({ upTo, words: wordsForDays(1, upTo) });
});

app.get("/api/tests/:id", (req, res) => {
  const result = buildTest(Number(req.params.id));
  if (!result) throw new HttpError(404, "এই টেস্টটি নেই (test not found)");
  res.json(result);
});

app.get("/api/tips", (_req, res) => {
  res.json(tips);
});

app.get("/api/sentences", (req, res) => {
  const upTo = Math.min(Math.max(Number(req.query.upTo) || 45, 1), 45);
  res.json({ upTo, sentences: sentences.filter((s) => s.day <= upTo) });
});

/** Numbers for the home page. */
app.get("/api/overview", (_req, res) => {
  res.json({
    days: days.length,
    lessons: lessonDays.length,
    words: new Set(wordsForDays(1, 45).map((w) => w.en.toLowerCase())).size,
    verbs: starter.verbs.length,
    sentences: sentences.length,
    tests: tests.length,
    mistakes: tips.mistakes.length,
    phrases: tips.situations.reduce((n, s) => n + s.phrases.length, 0),
    ...libraryCounts,
    vocabulary: dictionary.length,
  });
});

// ---------- Learners ----------

app.post("/api/users", (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (name.length < 1 || name.length > 40) {
    throw new HttpError(400, "নাম ১ থেকে ৪০ অক্ষরের মধ্যে দিন");
  }
  const user = createUser({ id: randomUUID(), name, createdAt: new Date().toISOString() });
  res.status(201).json(user);
});

app.get("/api/users/:id", (req, res) => {
  res.json(getUser(requireUser(req.params.id)));
});

app.delete("/api/users/:id", (req, res) => {
  deleteUser(requireUser(req.params.id));
  res.status(204).end();
});

app.get("/api/users/:id/dashboard", (req, res) => {
  const id = requireUser(req.params.id);
  const user = getUser(id);
  const history = testHistory(id);
  res.json({
    stats: user.stats,
    activity: activityLastDays(id, 28),
    tests: history,
    deck: deckSummary(id),
    hardest: hardestWords(id),
    badges: badgesFor(user, history, journalStats(id), chatStats(id)),
    chat: chatStats(id),
    journal: journalStats(id),
    libraryTotals: libraryCounts,
  });
});

// Spaced-repetition review: the words most likely forgotten first, each with its example and the word pack it came from.
const dueNow = (id) =>
  rankDue(id, dueWords(id, 500)).map((w) => ({ ...w, example: exampleOf(w), from: w.day ? null : (listOfWord.get(w.en.toLowerCase()) ?? null) }));

app.get("/api/users/:id/review", (req, res) => {
  const id = requireUser(req.params.id);
  res.json({ due: dueNow(id), deck: deckSummary(id), stats: getUser(id).stats, memory: memorySummary(id) });
});

/** Puts all the words of a chapter in the revision, e.g. of one the learner skipped. */
app.post("/api/users/:id/deck", (req, res) => {
  const id = requireUser(req.params.id);
  const chapter = course.find((c) => c.n === req.body?.chapter);
  if (!chapter) throw new HttpError(400, `chapter: 1–${course.length}`);
  const words = chapter.steps.flatMap((s) => (s.kind === "plan" ? wordsForDays(Number(s.slug), Number(s.slug)) : (wordsOfStep.get(`${s.kind}:${s.slug}`) ?? [])));
  const added = addWordsToDeck(id, words);
  res.json({ added, due: dueNow(id), deck: deckSummary(id), memory: memorySummary(id) });
});

app.post("/api/users/:id/review", (req, res) => {
  const id = requireUser(req.params.id);
  const { en, correct } = req.body ?? {};
  if (typeof en !== "string" || typeof correct !== "boolean") {
    throw new HttpError(400, "en (text) and correct (true/false) are required");
  }
  // The memory model decides when the word comes back (just before it would be forgotten).
  const result = answerReview(id, en, correct, intervalFor(id));
  if (!result) throw new HttpError(404, "এই শব্দটা আপনার রিভিশন তালিকায় নেই");
  maybeRetrain();
  res.json(result);
});

// How the word-memory model is doing (weights, held-out accuracy).
app.get("/api/memory/model", (_req, res) => res.json(memoryModel()));

app.post("/api/users/:id/practice", (req, res) => {
  const id = requireUser(req.params.id);
  const kind = req.body?.kind;
  if (!PRACTICE_KINDS.has(kind)) throw new HttpError(400, "unknown practice kind");
  res.json({ xp: addPracticeXp(id, kind) });
});

app.put("/api/users/:id/days/:day", (req, res) => {
  const userId = requireUser(req.params.id);
  const day = findDay(req.params.day);
  if (!day) throw new HttpError(404, "এই পাঠটা নেই (lesson not found)");

  const expected = checklistFor(day).length;
  const { tasks, hours, note } = req.body ?? {};
  if (
    !Array.isArray(tasks) ||
    tasks.length !== expected ||
    !tasks.every((t) => typeof t === "boolean")
  ) {
    throw new HttpError(400, `tasks must be ${expected} true/false values`);
  }
  if (hours !== null && hours !== undefined) {
    if (typeof hours !== "number" || !Number.isFinite(hours) || hours < 0 || hours > 24) {
      throw new HttpError(400, "ঘণ্টা ০ থেকে ২৪-এর মধ্যে দিন");
    }
  }
  if (note !== undefined && (typeof note !== "string" || note.length > 1000)) {
    throw new HttpError(400, "নোট ১০০০ অক্ষরের বেশি হবে না");
  }

  const doneCount = tasks.filter(Boolean).length;
  const status =
    doneCount === expected ? "done" : doneCount === 0 ? "not_started" : "partial";

  const entry = saveDayProgress(userId, day.day, {
    tasks,
    hours: hours ?? null,
    note: note ?? "",
    status,
    updatedAt: new Date().toISOString(),
  });
  // Once a lesson is under way, its words join the learner's review deck.
  if (doneCount > 0 && day.type === "lesson") addWordsToDeck(userId, wordsForDays(day.day, day.day));
  res.json(entry);
});

app.post("/api/users/:id/tests/:testId", (req, res) => {
  const userId = requireUser(req.params.id);
  const testId = Number(req.params.testId);
  if (!tests.some((t) => t.id === testId)) {
    throw new HttpError(404, "এই টেস্টটি নেই (test not found)");
  }
  const { score, total } = req.body ?? {};
  if (
    !Number.isInteger(score) ||
    !Number.isInteger(total) ||
    total < 1 ||
    total > 100 ||
    score < 0 ||
    score > total
  ) {
    throw new HttpError(400, "score/total সঠিক নয়");
  }
  res.json(addTestAttempt(userId, testId, score, total));
});

app.use("/api", library);
app.use("/api", pathRouter);
app.use("/api", chat);
app.use("/api", partnerRouter);
app.use("/api", search);
app.use("/api", mistakesRouter);
app.use("/api", speechRouter);
app.use("/api", remindersRouter);
app.use("/api", coachRouter);
app.use("/api", wordDaysRouter);
app.use("/api", vocabulary);
app.use("/api", tensesRouter);
app.use("/api", speakingRouter);
app.use("/api", levelTestRouter);
app.use("/api", skillsRouter);
app.use("/api", speakingMLRouter);
app.use("/api", listeningRouter);
app.use("/api", engagementRouter);
app.use("/api", todayPlanRouter);
app.use("/api", teacherRouter);

// ---------- Errors ----------

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "রেকর্ডিং বা লেখাটা খুব বড়। ছোট করে আবার চেষ্টা করুন।" });
  }
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Server error" : err.message });
});

const file = openDb();
checkSpeakingML();

// On Vercel the app is a serverless function (api/index.js): no port, no
// minute timer — a Vercel cron calls /api/cron/reminders instead.
if (!process.env.VERCEL) {
  startReminders();
  app.listen(PORT, () => {
    console.log(`English API running on http://localhost:${PORT}`);
    console.log(`Database: ${file}`);
    console.log(`Chat bot: ${aiEnabled ? `AI (${aiProviders.join(" -> ")}) + guided` : "guided only (put GROQ_API_KEY in backend/.env for free AI mode)"}`);
  });
}

export default app;
