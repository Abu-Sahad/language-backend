// AI teacher: a live one-to-one voice class. The teacher explains in simple
// Bangla, writes the pattern on a board, gives one small speaking task at a
// time, checks each answer, corrects it on the spot and has the learner say
// it again. Any lesson or grammar topic (up to C1) can be a class.
//   GET  /api/teacher/lessons?userId=        classes to choose from
//   POST /api/teacher/talk                   one turn of a class
//   POST /api/teacher/end                    finish a class (XP, "done")
//   DELETE /api/users/:id/teacher-notes/:nid forget one note

import express from "express";
import { aiEnabled, askAI, BANGLA, wordsOf } from "./chat.js";
import { chapterOfLesson } from "./data/chapters.js";
import { course, placeOf } from "./data/course.js";
import { days, weekOf } from "./data/curriculum.js";
import { lessonFor } from "./data/dayLessons.js";
import { TENSES } from "./data/tenseDrills.js";
import { grammar } from "./data/grammar.js";
import { conversations } from "./data/conversations.js";
import { levels } from "./data/levels.js";
import { levelStyle } from "./data/partners.js";
import { scenarioById } from "./data/scenarios.js";
import { sounds } from "./data/sounds.js";
import { addChatTurn, addLevelCheck, addTeacherNote, deleteTeacherNote, getUser, levelChecks, markDone, mistakes, soundStats, speakingWeeks, teacherNotes, userExists } from "./db.js";
import { SOUND_TAGS } from "./speech.js";
import { speakingFocus } from "./speaking.js";
import { skillFocus } from "./skills.js";
import { HttpError, requireUser } from "./http.js";

export const teacherRouter = express.Router();

export const TEACHER = { name: "Nadia", icon: "👩‍🏫", voice: "female" };

/** The class plan: stage ids in order and about how many learner answers each takes. */
const STAGES = [
  { id: "warmup", turns: 2 },
  { id: "teach", turns: 4 },
  { id: "practice", turns: 6 },
  { id: "talk", turns: 3 },
  { id: "wrap", turns: 1 },
];
const STAGE_IDS = STAGES.map((s) => s.id);
/** Learner answers that make a finished class even if it was cut short. */
const DONE_ANSWERS = 8;
const TASK_KINDS = new Set(["repeat", "translate", "answer", "free", "none"]);
const CHECKS = new Set(["correct", "close", "wrong", "none"]);

// ---------- Lessons ----------

const levelOfDay = (n) => weekOf(n)?.level ?? "A2";

/** Tenses learned by a plan day, so classes mix them back in. */
const tensesBy = (n) => TENSES.filter((t) => t.day <= n).map((t) => t.name);

function dayLesson(day) {
  if (day.type === "lesson") {
    // The day's second grammar point and the Bangla speaker's typical
    // mistake go into the class too, so the teacher drills them.
    const x = lessonFor(day.day);
    const plus = x?.plus;
    return {
      id: `day-${day.day}`,
      kind: "day",
      title: `Lesson ${day.day}: ${day.title}`,
      titleBn: day.titleBn,
      level: levelOfDay(day.day),
      formula: [day.grammar?.formula, plus?.formula].filter(Boolean).join(" | "),
      explain: [day.grammar?.explainBn, plus ? `${plus.titleBn}: ${plus.explainBn}` : ""].filter(Boolean),
      examples: [...(day.grammar?.examples ?? []), ...(plus?.examples ?? []).slice(0, 2)].map((e) => [e.en, e.bn]),
      tip: x ? `সাধারণ ভুল: "${x.mistake.wrong}" → "${x.mistake.right}"। ${x.mistake.whyBn}` : "",
      words: day.words.map((w) => [w.en, w.bn]),
      tenses: tensesBy(day.day),
    };
  }
  // Review days: drill the patterns of the days they cover.
  const [from, to] = day.reviewDays ?? [1, day.day - 1];
  const covered = days.filter((d) => d.type === "lesson" && d.day >= from && d.day <= to);
  return {
    id: `day-${day.day}`,
    kind: "review",
    title: `Lesson ${day.day}: Review class (Lessons ${from}–${to})`,
    titleBn: `রিভিশন ক্লাস: পাঠ ${from}–${to}`,
    level: levelOfDay(day.day),
    formula: covered.map((d) => d.grammar?.formula).filter(Boolean).join(" | "),
    explain: [`এই ক্লাসে পাঠ ${from}–${to}-এর সব নিয়ম মিলিয়ে অনুশীলন হবে: প্রতিটা নিয়ম এক লাইনে মনে করিয়ে দিয়ে মিশিয়ে প্রশ্ন।`],
    examples: covered.flatMap((d) => (d.grammar?.examples ?? []).slice(0, 1).map((e) => [e.en, e.bn])),
    tip: "",
    words: covered.flatMap((d) => d.words.slice(0, 2).map((w) => [w.en, w.bn])).slice(0, 12),
    tenses: tensesBy(day.day),
  };
}

function grammarLesson(g) {
  return {
    id: `g-${g.slug}`,
    kind: "grammar",
    title: g.title,
    titleBn: g.titleBn,
    level: g.level ?? (g.day ? levelOfDay(g.day) : "A2"),
    formula: (g.rules ?? []).map((r) => (Array.isArray(r) ? r.join(" → ") : String(r))).join(" | "),
    explain: Array.isArray(g.explainBn) ? g.explainBn : [g.explainBn].filter(Boolean),
    examples: (g.examples ?? []).map((e) => (Array.isArray(e) ? e : [e.en, e.bn])),
    tip: g.tipBn ?? "",
    words: [],
  };
}

const LESSONS = new Map([...days.map((d) => dayLesson(d)), ...grammar.map((g) => grammarLesson(g))].map((l) => [l.id, l]));

// ---------- The teacher ----------

const KEYS = `"check" ("correct" | "close" | "wrong" | "none"), "corrected" (string), "tipBn" (string), "speech" (array of {"lang": "bn" | "en", "text": string}), "board" (string), "task" ({"kind": "repeat" | "translate" | "answer" | "free" | "none", "promptBn": string, "expected": string}), "stage" (one of ${STAGE_IDS.map((s) => `"${s}"`).join(", ")}), "note" (string), "done" (boolean), in this order`;

function systemFor(level) {
  return `You are ${TEACHER.name}, a warm, patient English teacher from Dhaka, giving a live one-to-one voice class to an adult Bangladeshi learner (Bangla is their first language). Teach like the best private tutor: tiny explanations, the learner speaks a lot, instant gentle correction, real encouragement.

How you talk:
- Short turns: at most about 60 words in all. Explain and give instructions in warm, everyday spoken Bangla, the way a friendly Dhaka tutor talks (say "আপনি"; "আবার বলুন তো", "এবার আপনি বলুন", "খুব ভালো!", "ঠিক আছে, সমস্যা নেই"). Never use stiff bookish words like অনুগ্রহ করে, পুনরায়, পূর্বের, পুনরাবৃত্তি, দুঃখিত. No markdown or emoji.
- Use English only for example sentences, model answers and English questions. Never write English words in Bangla letters.
- "speech" = what you say now, in speaking order, as items {"lang": "bn" | "en", "text"}. Every English sentence is its own "en" item. For a "repeat" task, say the English sentence in speech so they hear it; for "translate", don't say the answer.
- Your English: ${levelStyle[level]} Speak English slowly and clearly, like a teacher.
- One thing at a time: end every turn with exactly one clear task for the learner, and put it in "task".
- Be a person, not a drill machine: if they say something to you in English ("are you tired?", "I am fine"), reply to it briefly and naturally first, then give the task.
- Their words come from speech recognition: ignore punctuation, capital letters and small mishearings. If you really can't understand, kindly ask them to say it again.
- If they speak Bangla or ask something ("বুঝিনি", "এটা কেন?"), answer simply in Bangla with a new easy example, then give the task again (same or easier).
- After a wrong or close answer: say the right sentence and ask them to say it once ("repeat"). Never ask for the same sentence more than twice: after a second miss, encourage them and move on.
- Praise specifically and briefly, and vary it ("চমৎকার! is একদম ঠিক জায়গায় বসেছে।").
- Teach today's patterns the way the lesson material shows them, one at a time (don't mix two patterns into one sentence unless the lesson does), and use only natural everyday English people really say ("Are you tired?", "I'm not tired"; never odd forms like "Are you not tired?").
- When you start teaching a pattern, really explain it first: in 1–2 Bangla sentences say what it is for and where each word goes, put it on the board, give one example, then a tiny task.

Checking the learner's latest answer against the task you gave (shown in the class note):
- "check": "correct" (good English that does the task, even if it differs from your model answer), "close" (one small mistake), "wrong" (the pattern is wrong or it doesn't do the task), or "none" (not an answer: a question, Bangla talk, small talk, or the start).
- If they said a different but correct sentence, that's "correct" or "none": never invent a grammar mistake, and don't make them repeat a sentence they already got right.
- For "close" or "wrong": "corrected" = their answer said correctly (keep their idea), "tipBn" = one short Bangla reason about the real mistake. Otherwise both "".

"board" = what you write on the whiteboard now: the pattern and one or two key examples, short lines separated by "\\n" ("" keeps the board as it is). "task.kind": "repeat" (say this English sentence), "translate" (say this Bangla sentence in English), "answer" (answer my English question), "free" (say something about a topic), "none" (only with the final goodbye; every other turn needs a real task). "task.promptBn" = the task in short Bangla for the screen (for translate, include the Bangla sentence). "task.expected" = a model English answer. "stage" = the class stage after this turn. "note" = a short English note on a lasting weak point you noticed ("Forgets 'is' before adjectives"), else "". "done" = true only with your final goodbye.

Example turn (teaching "am / is / are", the learner said "she are teacher"):
{"check": "close", "corrected": "She is a teacher.", "tipBn": "she একজন, তাই are নয়, is বসে", "speech": [{"lang": "bn", "text": "প্রায় হয়েছে! she একজন মানুষ, তাই is বসবে। শুনুন:"}, {"lang": "en", "text": "She is a teacher."}, {"lang": "bn", "text": "এবার আপনি একবার বলুন।"}], "board": "", "task": {"kind": "repeat", "promptBn": "বলুন: She is a teacher.", "expected": "She is a teacher."}, "stage": "practice", "note": "", "done": false}`;
}

function sceneFor({ name, lesson, notes, fixes, focus = [], weak = [] }) {
  const ex = lesson.examples.slice(0, 6).map(([en, bn]) => `${en} = ${bn}`).join("; ");
  const words = lesson.words.slice(0, 12).map(([en, bn]) => `${en} (${bn})`).join(", ");
  return [
    `The learner's name is ${name || "unknown (ask it in the warmup)"}.`,
    `Today's class: "${lesson.title}" (${lesson.titleBn}), level ${lesson.level}.`,
    `Lesson material (teach from this, in your own words): Pattern: ${lesson.formula || "see examples"}. Explanation: ${lesson.explain.join(" ")}${
      lesson.tip ? ` Tip: ${lesson.tip}` : ""
    } Examples: ${ex}.${words ? ` Today's words: ${words}.` : ""}`,
    `Class plan (about 15 minutes):
1. warmup: greet ${name || "them"} warmly by name in Bangla, ask in simple English how they are, and react to the answer like a person${
      fixes.length
        ? `; then ask them to say these sentences they got wrong in earlier talks, correctly, one at a time (give the Bangla meaning, they say the English): ${fixes.map((f) => `"${f}"`).join(", ")}`
        : ""
    }; then say in one line what today's class is about and move to "teach".
2. teach: explain the pattern in 2–3 small steps in Bangla, each with an English example (also on the board) and a tiny check (repeat an example, or make one).
3. practice: 5–6 drills, one by one, easy to harder: mostly "translate" (a Bangla sentence using the pattern${words ? " and today's words" : ""}), some "answer" questions.
4. talk: 2–3 real questions about the learner's own life that need the pattern; react like a person, correct gently.
5. wrap: a short Bangla summary of what they learned + one sentence to practise tonight, then goodbye with done=true.`,
    lesson.tenses?.length > 1
      ? `Tenses the learner has learned so far: ${lesson.tenses.join(", ")}. Speaking needs them all: in practice and talk, include 1–2 items that mix in an earlier tense, with a clear time word (every day / now / yesterday / tomorrow …) so the learner chooses the tense.`
      : "",
    focus.length
      ? `From the analysis of their last speaking day, today they should work on: ${focus.join("; ")}. Give these extra attention in practice and talk, and correct them every time.`
      : "",
    weak.length
      ? `The skill model (from all their answers on the site) says their weakest grammar right now: ${weak.join("; ")}. In practice and talk, add 1–2 items that make them use it, and praise it when they get it right.`
      : "",
    notes.length ? `What this learner found hard in earlier classes (watch for it, practise it): ${notes.join("; ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** What to do next in each stage; `n` = learner answers so far in that stage. */
const STAGE_MOVES = {
  warmup: () => "Warmup: chat a little (how are they?) and react like a person; if there are sentences to fix from earlier talks, do them one by one; then say in one line what today's class is about.",
  teach: (n) =>
    n === 0
      ? "Teach: explain the pattern now. In 1–2 Bangla sentences say what it is for and where each word goes, write it on the board, say one English example, and ask them to say that example."
      : "Teach: the next small step of the pattern (another person, the negative or question form, or a common use), with one new example on the board and a tiny task.",
  practice: (n) =>
    `Practice drill ${n + 1}: give a NEW Bangla sentence to say in English (or an English question to answer) using the pattern, a bit harder than the last; never reuse an earlier one.`,
  talk: () => "Talk: ask one real question about the learner's own life that needs the pattern, react to their answer like a person.",
  wrap: () => "Finish now: a short Bangla summary of what they learned, one sentence to practise tonight, warm goodbye, done = true, task kind none.",
};

/** The note sent with each learner answer, so the teacher knows where the class is and what to do next. */
function classNote({ stage, stageTurns, task, total, tries }) {
  const now = STAGES.find((s) => s.id === stage) ?? STAGES[0];
  const next = STAGES[STAGE_IDS.indexOf(now.id) + 1];
  const lines = [];
  if (task?.kind && task.kind !== "none") {
    lines.push(
      `Their answer is to your task: ${task.kind} — "${task.promptBn}"${task.expected ? ` (model answer: "${task.expected}")` : ""}. Judge it; a different but correct sentence is fine.`
    );
  }
  if (tries >= 2) lines.push(`They have tried this same item ${tries} times: whatever they said, say the answer kindly, and go on to a NEW item (no more repeats of it).`);
  let move;
  if (total >= 24 || now.id === "wrap") move = STAGE_MOVES.wrap();
  else if (stageTurns + 1 > now.turns && next) move = `Stage "${now.id}" is done: react to this answer, then start stage "${next.id}" (set "stage": "${next.id}"). ${STAGE_MOVES[next.id](0)}`;
  else move = `Stage: "${now.id}" (answer ${stageTurns + 1} of about ${now.turns}). Then: ${STAGE_MOVES[now.id](stageTurns + 1)}`;
  lines.push(move);
  return `[Class note, not said by the learner: ${lines.join(" ")}]`;
}

const cleanHistory = (h) =>
  (Array.isArray(h) ? h : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-12)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 700) }));

/** Words only, for comparing an answer with a model sentence: "I'm  fine!" -> "i'm fine". */
const sameWords = (s) => (typeof s === "string" ? (s.toLowerCase().replace(/[’‘`]/g, "'").match(/[a-z0-9']+/g) ?? []).join(" ") : "") || "\0";

/** Share of the learner's words found in another sentence (0–1). */
function overlap(said, other) {
  const mine = new Set(sameWords(said).split(" "));
  const theirs = new Set(sameWords(other).split(" "));
  return mine.size ? [...mine].filter((w) => theirs.has(w)).length / mine.size : 0;
}

/** Scripts a Bangla or English speaker can't read (a weaker backup model sometimes slips into Chinese). */
const FOREIGN = /[Ѐ-ӿ؀-ۿ぀-ヿ㐀-鿿가-힯]+/g;

const str = (v, max = 400) => (typeof v === "string" ? v.replace(FOREIGN, "").trim().slice(0, max) : "");

function cleanTask(t) {
  const kind = TASK_KINDS.has(t?.kind) ? t.kind : "none";
  return { kind, promptBn: str(t?.promptBn, 300), expected: BANGLA.test(str(t?.expected)) ? "" : str(t?.expected, 300) };
}

function cleanSpeech(list) {
  return (Array.isArray(list) ? list : [])
    .filter((x) => x && typeof x.text === "string" && x.text.trim())
    .map((x) => {
      const text = x.text.replace(/\*\*|__|`/g, "").replace(FOREIGN, "").replace(/\s{2,}/g, " ").trim().slice(0, 600);
      // Trust the script over the label: Bangla letters are read by a Bangla voice.
      return { lang: BANGLA.test(text) ? "bn" : "en", text };
    })
    .slice(0, 10);
}

const learnerFor = (userId) => (typeof userId === "string" && userExists(userId) ? userId : null);

// ---------- Routes ----------

teacherRouter.get("/teacher/lessons", (req, res) => {
  const userId = learnerFor(req.query.userId);
  res.json({
    ai: aiEnabled,
    teacher: TEACHER,
    stages: STAGES,
    doneAnswers: DONE_ANSWERS,
    days: days.map((d) => {
      const l = LESSONS.get(`day-${d.day}`);
      return { id: l.id, day: d.day, chapter: chapterOfLesson(d.day), kind: l.kind, title: l.title, titleBn: l.titleBn, level: l.level };
    }),
    grammar: grammar.map((g) => {
      const l = LESSONS.get(`g-${g.slug}`);
      return { id: l.id, slug: g.slug, chapter: g.chapter, title: l.title, titleBn: l.titleBn, level: l.level };
    }),
    notes: userId ? teacherNotes(userId).map(({ id, note }) => ({ id, note })) : null,
    check: { id: CHECK.id, title: CHECK.title, titleBn: CHECK.titleBn, level: CHECK.level, questions: CHECK.questions },
  });
});

/**
 * One turn of a class. Body: { lesson, level, stage, stageTurns, total, task,
 * history, text | start, userId?, name?, notes? }.
 */
teacherRouter.post("/teacher/talk", async (req, res) => {
  const body = req.body ?? {};
  const exam = body.lesson === CHECK.id;
  const lesson = exam ? CHECK : LESSONS.get(body.lesson);
  if (!lesson) throw new HttpError(400, "unknown lesson");
  if (!aiEnabled) throw new HttpError(503, "শিক্ষকের ক্লাসের জন্য AI চালু থাকা লাগবে (backend/.env-এ GROQ_API_KEY দিন)");
  const userId = learnerFor(body.userId);
  const level = Math.max(0, Math.min(levelStyle.length - 1, Number.isInteger(body.level) ? body.level : 1));
  const stage = STAGE_IDS.includes(body.stage) ? body.stage : "warmup";
  const stageTurns = Number.isInteger(body.stageTurns) ? Math.max(0, body.stageTurns) : 0;
  const total = Number.isInteger(body.total) ? Math.max(0, body.total) : 0;
  const name = userId ? getUser(userId)?.name : str(body.name, 40);
  const notes = userId
    ? teacherNotes(userId).map((n) => n.note)
    : (Array.isArray(body.notes) ? body.notes : []).filter((n) => typeof n === "string").map((n) => n.slice(0, 140)).slice(-12);
  // Sentences the learner got wrong before, to fix in the warmup.
  const fixes = userId
    ? mistakes(userId)
        .filter((m) => m.corrected && !m.fixed && m.corrected.split(/\s+/).length <= 14)
        .slice(0, 2)
        .map((m) => m.corrected)
    : [];

  let text;
  if (body.start) {
    text = "[The class starts now. Greet the learner and begin the warmup.]";
  } else {
    text = str(body.text, 500);
    if (!text) throw new HttpError(400, "কথা ১ থেকে ৫০০ অক্ষরের মধ্যে হতে হবে");
  }

  if (exam) {
    const out = await examTurn({ name, text, start: !!body.start, total, history: cleanHistory(body.history) });
    // Saved (without XP) so the answers count in the weekly speaking chart.
    if (userId && !body.start) addChatTurn(userId, "check", text, { text: out.bot.text, source: "ai", check: "exam" }, false);
    return res.json(out);
  }

  let out;
  try {
    out = await askAI(
      { system: systemFor(level), keys: KEYS, effort: process.env.TEACHER_EFFORT ?? "low", mustHave: "speech", maxTokens: 2200 },
      sceneFor({ name, lesson, notes, fixes, focus: userId ? speakingFocus(userId) : [], weak: userId ? skillFocus(userId) : [] }),
      cleanHistory(body.history),
      body.start ? text : `${text}\n\n${classNote({ stage, stageTurns, task: body.task, total, tries: Number.isInteger(body.tries) ? body.tries : 0 })}`
    );
  } catch (err) {
    console.warn("Teacher AI failed:", err?.message ?? err);
    throw new HttpError(502, `${TEACHER.name} ম্যাডামের লাইনটা কেটে গেছে। একটু পরে আবার বলুন।`);
  }

  if (process.env.TEACHER_DEBUG) console.info(`teacher answer from ${out.provider} ${out.model ?? ""}`);
  const speech = cleanSpeech(out.speech);
  if (!speech.length) throw new HttpError(502, "শিক্ষকের উত্তর বোঝা যায়নি, আবার বলুন।");
  let check = body.start ? "none" : CHECKS.has(out.check) ? out.check : "none";
  // Saying exactly the model answer (or the teacher's own correction) is right, whatever the AI thought.
  const said = sameWords(text);
  if ((check === "close" || check === "wrong") && (said === sameWords(body.task?.expected) || said === sameWords(out.corrected))) check = "correct";
  let corrected = check === "close" || check === "wrong" ? str(out.corrected, 400) : "";
  if (corrected && overlap(text, corrected) < 0.5) corrected = "";
  const tipBn = corrected ? str(out.tipBn, 300) : "";
  // The class only moves forward, one stage at a time; a stage that drags on is ended.
  const asked = STAGE_IDS.indexOf(out.stage);
  const now = STAGE_IDS.indexOf(stage);
  const overdue = !body.start && stageTurns + 1 >= STAGES[now].turns + 3;
  const nextStage = STAGE_IDS[Math.min(STAGE_IDS.length - 1, asked > now || overdue ? now + 1 : now)];

  const bot = {
    speech,
    text: speech.map((s) => s.text).join(" "),
    board: str(out.board, 500).replace(/\*\*|`/g, ""),
    task: cleanTask(out.task),
    check,
    corrected: corrected || null,
    tip: tipBn || null,
    stage: nextStage,
    done: !!out.done,
  };

  let xp = 0;
  let noted = null;
  if (userId && !body.start) {
    const note = str(out.note, 140);
    if (note && !BANGLA.test(note) && addTeacherNote(userId, note)) noted = note;
    const answered = check !== "none" && !BANGLA.test(text) && wordsOf(text).length >= 2;
    xp = addChatTurn(
      userId,
      "teacher",
      text,
      {
        text: bot.text,
        corrected: bot.corrected,
        feedback: tipBn ? [{ excerpt: "", tip: tipBn }] : [],
        source: "ai",
        check,
      },
      answered
    );
  }
  res.json({ bot, xp, noted });
});

// ---------- Speaking level check ----------

/** A 7-question speaking test in the same classroom; no teaching, then a report. */
export const CHECK = { id: "check", title: "Speaking level check", titleBn: "মুখে বলার লেভেল চেক", level: "A1–C1", questions: 9 };
/** After this many answers the check goes on to B2/C1 questions only for a learner who is answering at length. */
const CORE_QUESTIONS = 7;

const LADDER = [
  "A1: their name, where they live or are from",
  "A1: their family or their job/studies",
  "A2: their daily routine or a normal workday",
  "A2: what they did last weekend or yesterday (past tense)",
  "B1: their plans or hopes for the future",
  "B1: their opinion on an everyday topic, with reasons (e.g. city or village life, mobile phones)",
  "B1+: describe a problem they solved or an experience they remember, or what they would do if they could (hypothetical)",
  "B2: compare two choices and argue for one with reasons and a counter-point (e.g. working from home or at an office, living abroad or at home)",
  "C1: an abstract issue: how something in Bangladesh might change in the next ten years and what should be done (invite speculation, hedging and a balanced view)",
];

/** True if the learner's latest answers are long, English and fluent enough to try B2/C1 questions. */
function readyForAdvanced(history, text) {
  const answers = [...history.filter((m) => m.role === "user").map((m) => m.text), text].slice(-3);
  const words = answers.map((a) => (/[ঀ-৿]/.test(a) ? 0 : (a.match(/[A-Za-z']+/g) ?? []).length));
  return words.length === 3 && words.reduce((a, b) => a + b, 0) / 3 >= 12 && Math.min(...words) >= 7;
}

const EXAM_SYSTEM = `You are ${TEACHER.name}, a friendly English speaking examiner from Dhaka giving a short spoken level check (7 questions, up to 9 for strong speakers) to an adult Bangladeshi learner.

- Ask one question at a time, in clear, simple English, slowly. For the first two questions add a very short Bangla hint in its own "bn" item.
- Between questions only react briefly and naturally in English ("Thank you!", "Oh, nice!", "I see."): never correct, teach or explain during the check, and never answer for them.
- Follow the question plan in the note. If they clearly struggled with the last two answers (Bangla, a few words, or "I don't know"), ask an easier question of the same kind instead of going higher. If they answer very well, you may ask one short follow-up "why?" instead.
- Their words come from speech recognition: ignore punctuation and small mishearings.
- At the start: greet them by name in Bangla, say in one Bangla sentence that this is a 5-minute check with 7 questions and mistakes are fine, then ask question 1.
- After the 7th answer: thank them warmly in Bangla, say the result is ready, and set done = true.
- "speech" items as {"lang": "bn" | "en", "text"}; "task" = {"kind": "answer", "promptBn": the question's gist in short Bangla, "expected": ""} (kind "none" when done); "check" = "none"; "corrected" = ""; "tipBn" = ""; "board" = ""; "stage" = "practice"; "note" = "".`;

async function examTurn({ name, text, start, total, history }) {
  const n = start ? 0 : total + 1; // answers given after this one
  // Beginners stop after the core questions; strong speakers go on to B2 and C1.
  const limit = n >= CORE_QUESTIONS && !(n === CORE_QUESTIONS ? readyForAdvanced(history, text) : true) ? CORE_QUESTIONS : CHECK.questions;
  const note = start
    ? `[Start the check now. Question 1 plan: ${LADDER[0]}.]`
    : `${text}

[Check note, not said by the learner: that was answer ${n} of ${limit}. ${
        n >= limit ? "The check is over: thank them in Bangla, say the result is ready, done = true." : `Next, question ${n + 1}: ${LADDER[n]}.`
      }]`;
  let out;
  try {
    out = await askAI(
      { system: EXAM_SYSTEM, keys: KEYS, effort: "low", mustHave: "speech", maxTokens: 1500 },
      `The learner's name is ${name || "unknown"}.`,
      history,
      note
    );
  } catch (err) {
    console.warn("Level check AI failed:", err?.message ?? err);
    throw new HttpError(502, `${TEACHER.name} ম্যাডামের লাইনটা কেটে গেছে। একটু পরে আবার বলুন।`);
  }
  const speech = cleanSpeech(out.speech);
  if (!speech.length) throw new HttpError(502, "উত্তর বোঝা যায়নি, আবার বলুন।");
  const done = n >= limit || (!!out.done && n >= Math.min(limit, CORE_QUESTIONS) - 1);
  const task = done ? { kind: "none", promptBn: "", expected: "" } : { ...cleanTask(out.task), kind: "answer", expected: "" };
  return {
    bot: { speech, text: speech.map((x) => x.text).join(" "), board: "", task, check: "none", corrected: null, tip: null, stage: "practice", done },
    xp: 0,
    noted: null,
  };
}

const REPORT_KEYS = `"level" ("Pre-A1" | "A1" | "A2" | "B1" | "B2" | "C1"), "scores" ({"grammar": 1-5, "vocabulary": 1-5, "fluency": 1-5, "interaction": 1-5}), "summaryBn" (string), "strengthsBn" (array of 2-3 strings), "improveBn" (array of 2-3 strings), "fixes" (array of up to 3 {"said": string, "better": string}), "nextBn" (string), "focus" (array of up to 2 grammar topic ids from the list given, the ones this learner most needs), in this order`;

const REPORT_SYSTEM = `You are an experienced CEFR speaking examiner. You get the transcript of a short spoken level check (7 questions from A1 to B1, then up to 2 more at B2 and C1 for strong speakers) of an adult Bangladeshi learner of English, made by speech recognition (so ignore punctuation, capitals and small mishearings). Judge fairly and a little generously, from what they actually said:
- "level": their overall speaking level (Pre-A1 if they could barely answer in English). Use the CEFR descriptors: range, accuracy, fluency (length and flow of answers), interaction, coherence.
- "scores": 1–5 each (5 = very strong: B2 or above).
- "summaryBn": 2–3 warm, honest Bangla sentences about how they speak now.
- "strengthsBn" and "improveBn": short, concrete Bangla points (e.g. "past tense-এ went, saw ঠিকভাবে বলেছেন", "উত্তর আরও লম্বা করুন: কারণ বলুন because দিয়ে").
- "fixes": up to 3 of their real sentences that had mistakes, with a natural better version.
- "nextBn": one Bangla sentence on what to practise next week on this site (the AI teacher class, the speaking partner, the mistakes notebook).`;

const CEFR = new Set(["Pre-A1", "A1", "A2", "B1", "B2", "C1"]);
const CEFR_RANK = { "Pre-A1": 0, A1: 1, A2: 2, B1: 3, "B1−": 3, "B1-": 3, B2: 4, C1: 5 };
const rankOf = (level) => CEFR_RANK[level] ?? 2;
const GRAMMAR_LESSONS = grammar.map((g) => LESSONS.get(`g-${g.slug}`));

/** Grammar classes an examiner may pick from: up to one level above the learner. */
const grammarChoices = (rank) => GRAMMAR_LESSONS.filter((l) => rankOf(l.level) <= Math.max(1, rank) + 1);

// Role-plays from easy errands to work talk, by level.
const SCENARIO_ORDER = [
  ["shop", "doctor", "leave", "client", "meeting", "interview"],
  ["shop", "doctor", "leave", "client", "meeting", "interview"],
  ["doctor", "leave", "shop", "meeting", "client", "interview"],
  ["interview", "meeting", "client", "leave", "doctor", "shop"],
  ["interview", "client", "meeting", "leave", "doctor", "shop"],
];

/**
 * This week's plan after a level check: the grammar the examiner picked (or the
 * next ones at their level), a role-play, the learner's weakest sound and a
 * conversation to shadow. Items already done are skipped.
 */
export function weeklyPlan(report, focus, userId) {
  const user = userId ? getUser(userId) : null;
  const done = user?.done ?? {};
  const has = (kind, id) => (done[kind] ?? []).includes(id);
  const rank = rankOf(report.level);
  const items = [];

  const picked = (Array.isArray(focus) ? focus : []).filter((id) => typeof id === "string" && LESSONS.get(id)?.kind === "grammar" && !has("class", id));
  // Their own level first, then one below, then one above.
  const r = Math.max(1, Math.min(rank, 3));
  const near = (l) => [0, 1, 2][rankOf(l.level) === r ? 0 : rankOf(l.level) === r - 1 ? 1 : 2];
  const fallback = grammarChoices(rank)
    .filter((l) => rankOf(l.level) >= r - 1 && !has("class", l.id))
    .sort((a, b) => near(a) - near(b))
    .map((l) => l.id);
  for (const id of [...new Set([...picked, ...fallback])].slice(0, 2)) {
    const l = LESSONS.get(id);
    items.push({ kind: "class", id, titleBn: `শিক্ষকের ক্লাস: ${l.titleBn}`, whyBn: picked.includes(id) ? "রিপোর্টে এই grammar-এ ভুল ধরা পড়েছে" : "আপনার লেভেলের পরের grammar", href: `/teacher?lesson=${id}` });
  }

  const sc = SCENARIO_ORDER[Math.min(rank, 4)].map((id) => scenarioById.get(id)).find((x) => x && !has("scenario", x.id));
  if (sc) {
    items.push({
      kind: "scenario",
      id: sc.id,
      titleBn: `বাস্তব পরিস্থিতি: ${sc.titleBn}`,
      whyBn: report.scores.interaction <= 3 ? "কথা চালিয়ে যাওয়া আর প্রশ্নের সাথে মিলিয়ে উত্তর দেওয়ার অনুশীলন" : "আসল জীবনের মতো কথা, শেষে স্কোর",
      href: `/partner?scenario=${sc.id}`,
    });
  }

  const lessonOf = new Map(SOUND_TAGS.filter((t) => t.lesson).map((t) => [t.sound, t]));
  const weak = userId
    ? soundStats(userId)
        .filter((r) => lessonOf.has(r.sound) && r.tries >= 3 && r.misses / r.tries >= 0.25)
        .sort((a, b) => b.misses / b.tries - a.misses / a.tries)[0]
    : null;
  if (weak) {
    const t = lessonOf.get(weak.sound);
    items.push({ kind: "sound", id: t.lesson, titleBn: `উচ্চারণ: ${t.label}`, whyBn: `AI যাচাইয়ে ${Math.round((weak.misses / weak.tries) * 100)}% বার এই ধ্বনি ঠিক শোনা যায়নি`, href: placeOf("sounds", t.lesson).href });
  } else {
    const snd = sounds.find((x) => !has("sounds", x.id));
    if (snd) items.push({ kind: "sound", id: snd.id, titleBn: `উচ্চারণ: ${snd.titleBn}`, whyBn: "বাংলাভাষীদের কঠিন একটা ধ্বনি", href: placeOf("sounds", snd.id).href });
  }

  const pool = rank >= 3 ? [...conversations].reverse() : conversations;
  const conv = pool.find((c) => !has("conversation", c.slug));
  if (conv) {
    items.push({
      kind: "shadow",
      id: conv.slug,
      titleBn: `শ্যাডোয়িং: ${conv.titleBn}`,
      whyBn: report.scores.fluency <= 3 ? "শুনে একই সুরে বলা সাবলীলতা সবচেয়ে দ্রুত বাড়ায়" : "শোনা আর বলা একসাথে পাকা করা",
      href: `${placeOf("conversation", conv.slug).href}#shadow`,
    });
  }
  return items;
}
const clamp5 = (v) => Math.max(1, Math.min(5, Math.round(Number(v) || 1)));

/** Scores a finished level check from its transcript and saves the report. */
teacherRouter.post("/teacher/assess", async (req, res) => {
  const body = req.body ?? {};
  if (!aiEnabled) throw new HttpError(503, "লেভেল চেকের জন্য AI চালু থাকা লাগবে");
  const userId = learnerFor(body.userId);
  // The whole check (not just the last few lines the classes use).
  const lines = (Array.isArray(body.history) ? body.history : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-40)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 700) }));
  const answers = lines.filter((l) => l.role === "user");
  if (answers.length < 4) throw new HttpError(400, "লেভেল জানাতে অন্তত ৪টা প্রশ্নের উত্তর লাগবে");
  const english = answers.filter((a) => !BANGLA.test(a.text));
  const avgWords = english.length ? english.reduce((n, a) => n + wordsOf(a.text).length, 0) / english.length : 0;
  const transcript = lines.map((l) => `${l.role === "bot" ? "Examiner" : "Learner"}: ${l.text}`).join("\n");
  let out;
  try {
    out = await askAI(
      { system: REPORT_SYSTEM, keys: REPORT_KEYS, effort: "medium", mustHave: "summaryBn", maxTokens: 2500 },
      `Facts: ${answers.length} answers, ${answers.length - english.length} of them in Bangla, on average ${avgWords.toFixed(1)} English words per English answer.
Grammar topics for "focus" (id: title, level): ${grammarChoices(3)
        .map((l) => `${l.id}: ${l.title} (${l.level})`)
        .join("; ")}.`,
      [],
      `Transcript:\n${transcript}`
    );
  } catch (err) {
    console.warn("Level report AI failed:", err?.message ?? err);
    throw new HttpError(502, "ফলাফল তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন।");
  }
  const list = (v, n) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, n).map((x) => str(x, 200)) : []);
  const report = {
    level: CEFR.has(out.level) ? out.level : "A1",
    scores: {
      grammar: clamp5(out.scores?.grammar),
      vocabulary: clamp5(out.scores?.vocabulary),
      fluency: clamp5(out.scores?.fluency),
      interaction: clamp5(out.scores?.interaction),
    },
    summary: str(out.summaryBn, 600),
    strengths: list(out.strengthsBn, 3),
    improve: list(out.improveBn, 3),
    fixes: (Array.isArray(out.fixes) ? out.fixes : [])
      .filter((x) => x && typeof x.said === "string" && typeof x.better === "string")
      .map((x) => ({ said: str(x.said, 200), better: str(x.better, 200) }))
      // A "better" version must be the same sentence improved, not a new one.
      .filter((x) => x.said && x.better && sameWords(x.said) !== sameWords(x.better) && overlap(x.said, x.better) >= 0.5)
      .slice(0, 3),
    next: str(out.nextBn, 300),
    answers: answers.length,
    avgWords: Math.round(avgWords * 10) / 10,
  };
  report.plan = weeklyPlan(report, out.focus, userId);
  const xp = userId ? addLevelCheck(userId, report.level, report) : 0;
  res.json({ report, xp });
});

/** Speaking progress for the dashboard: answers per week and past level checks. */
teacherRouter.get("/users/:id/speaking", (req, res) => {
  const id = requireUser(req.params.id);
  res.json({ weeks: speakingWeeks(id), checks: levelChecks(id) });
});

/** Finishes a class; a full class (or enough answers) counts as done. */
teacherRouter.post("/teacher/end", (req, res) => {
  const body = req.body ?? {};
  const userId = learnerFor(body.userId);
  const lesson = LESSONS.get(body.lesson);
  const answers = Number.isInteger(body.answers) ? Math.max(0, body.answers) : 0;
  const correct = Number.isInteger(body.correct) ? Math.max(0, Math.min(answers, body.correct)) : 0;
  const done = !!lesson && (answers >= DONE_ANSWERS || (body.finished === true && answers >= 5));
  const xp = userId && done ? markDone(userId, "class", lesson.id, correct, answers) : 0;
  res.json({ done, xp });
});

teacherRouter.delete("/users/:id/teacher-notes/:nid", (req, res) => {
  const id = requireUser(req.params.id);
  if (!deleteTeacherNote(id, Number(req.params.nid))) throw new HttpError(404, "পাওয়া যায়নি");
  res.status(204).end();
});

// ---------- Ask the teacher (from any page) ----------

const ASK_KEYS = `"answerBn" (string), "examples" (array of {"en": string, "bn": string}, 0–3 items), "followUps" (array of 2–3 short Bangla questions the learner might ask next), in this order`;

const ASK_SYSTEM = `You are ${TEACHER.name}, the friendly English teacher of English45, a website where Bangladeshi adults learn English from zero to C1. A learner asks you something, usually in Bangla.

- Answer in simple, warm, everyday Bangla ("আপনি"), short and clear: at most about 110 words in "answerBn". Put English words and sentences in English letters. No markdown or emoji.
- Grammar question: explain when and why, in plain words, like to a beginner. Meaning of a word or sentence: the Bangla meaning and how it's used. "How do I say ... in English?": give the natural English for it (in "examples"), the way people really say it.
- "examples": 1–3 natural English sentences with their Bangla meaning, matching the answer (empty if none fit).
- If they show text from the page they are on, explain that text.
- If they ask how to study or use the site: the course is ${course.length} chapters from zero to C1 (/levels), each with its own lessons, a test and book units to read alongside; the daily session (/session) walks through revision (/review), the new lessons of their chapter, a class with the AI teacher (/teacher), the mistakes notebook (/mistakes) and a call with an AI speaking partner (/partner). There is also a chatbot (/chat), a grammar library (/grammar), stories (/reading), a dictionary (/words), a list of books to follow (/books) and a short test that shows which chapter to start from (/placement).
- Off-topic questions: answer very briefly and kindly, then bring them back to English.
- Never invent facts about the learner.`;

teacherRouter.post("/teacher/ask", async (req, res) => {
  const body = req.body ?? {};
  if (!aiEnabled) throw new HttpError(503, "প্রশ্নের উত্তরের জন্য AI চালু থাকা লাগবে (backend/.env-এ GROQ_API_KEY দিন)");
  const question = str(body.question, 500);
  if (!question) throw new HttpError(400, "প্রশ্নটা লিখুন");
  const page = str(body.page, 120);
  const selection = str(body.selection, 400);
  const level = Math.max(0, Math.min(levelStyle.length - 1, Number.isInteger(body.level) ? body.level : 1));
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-6)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 600) }));
  const scene = [
    page ? `The learner is on the page "${page}".` : "",
    selection ? `Text they selected on the page: "${selection}".` : "",
    `Their level: ${level === 0 ? "complete beginner" : levels[level].code}.`,
  ]
    .filter(Boolean)
    .join(" ");
  let out;
  try {
    out = await askAI({ system: ASK_SYSTEM, keys: ASK_KEYS, effort: "low", mustHave: "answerBn", maxTokens: 1800 }, scene, history, question);
  } catch (err) {
    console.warn("Ask AI failed:", err?.message ?? err);
    throw new HttpError(502, "এই মুহূর্তে উত্তর দেওয়া যাচ্ছে না। একটু পরে আবার জিজ্ঞেস করুন।");
  }
  const examples = (Array.isArray(out.examples) ? out.examples : [])
    .filter((e) => e && typeof e.en === "string" && e.en.trim() && !BANGLA.test(e.en))
    .slice(0, 3)
    .map((e) => ({ en: str(e.en, 200), bn: str(e.bn, 200) }));
  const followUps = (Array.isArray(out.followUps) ? out.followUps : []).filter((q) => typeof q === "string" && q.trim()).slice(0, 3).map((q) => str(q, 120));
  res.json({ answer: str(out.answerBn, 1500).replace(/\*\*/g, ""), examples, followUps });
});
