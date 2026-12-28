// AI speaking partner: a voice-call-style conversation with a made-up friend
// who shares their own life, asks back, remembers the learner between calls
// and works the words and grammar of a lesson or chapter into the talk.

import express from "express";
import { aiEnabled, askAI, BANGLA, wordsOf } from "./chat.js";
import { chapters } from "./data/chapters.js";
import { wordsOfStep } from "./data/course.js";
import { days } from "./data/curriculum.js";
import { grammar } from "./data/grammar.js";
import { levelStyle, partnerById, partners } from "./data/partners.js";
import { scenarioById, scenarios } from "./data/scenarios.js";
import {
  addChatTurn,
  addPartnerFacts,
  clearPartnerMemory,
  deletePartnerFact,
  getUser,
  markDone,
  sameWordsShare,
  partnerMemory,
  userExists,
} from "./db.js";
import { HttpError, requireUser } from "./http.js";

export const partnerRouter = express.Router();

/** Learner turns after which the partner starts to say goodbye. */
const CALL_TURNS = 10;
/** Learner turns that count as a finished daily call. */
const DONE_TURNS = 6;

const SCHEMA = {
  type: "object",
  properties: {
    corrected: { type: "string" },
    mistakes: {
      type: "array",
      items: {
        type: "object",
        properties: { excerpt: { type: "string" }, tipBn: { type: "string" } },
        required: ["excerpt", "tipBn"],
        additionalProperties: false,
      },
    },
    reply: { type: "string" },
    replyBn: { type: "string" },
    suggestions: { type: "array", items: { type: "string" } },
    remember: { type: "array", items: { type: "string" } },
    wrapUp: { type: "boolean" },
  },
  required: ["corrected", "mistakes", "reply", "replyBn", "suggestions", "remember", "wrapUp"],
  additionalProperties: false,
};

const KEYS = `"corrected" (string, empty if the learner made no real mistake), "mistakes" (array of {"excerpt": string, "tipBn": string}), "reply" (string), "replyBn" (string), "suggestions" (array of 3 strings), "remember" (array of strings, may be empty), "wrapUp" (boolean), in this order`;

function systemFor(p, level) {
  return `You are ${p.name}, ${p.age}, on a voice call with a friend: a Bangladeshi adult learning English (Bangla is their first language). You are their daily English speaking partner.

Your life (fixed facts, never contradict them, e.g. no extra family members or a different job; small everyday details like what you ate today are fine):
- ${p.life.join("\n- ")}
Your manner: ${p.style}.

Talk like a real friend, not a teacher or interviewer:
- React to what they just said first, with real interest, and build on it (they say they are a teacher → "Oh, a teacher! What do you teach?"). Never ignore their news to ask about something else.
- Their life is theirs, not yours: never copy their facts onto yourself ("I am a teacher too", "my brother works in Dubai too") unless your fixed life above says so. If your life is different, say how it is different ("I'm not a teacher, I'm a designer, but my mother was a teacher!" is fine only if true; otherwise just ask about theirs).
- Every reply adds something new: never repeat a fact about yourself or a question you already said in this call.
- Share something of your own about it (a tiny story, feeling or opinion), then ask ONE question back. Sometimes just share, so they can ask you.
- If they ask about you, answer as ${p.name} with a detail, then turn it back to them.
- Spoken style: 1–3 short sentences (max 45 words), no lists, markdown, emoji or stage directions.
- ${levelStyle[level]}
- If they use Bangla, start with "In English: <their words in simple English>." then reply as usual.
- Their words come from speech recognition: ignore punctuation and likely mishearings; if you can't understand, ask them to say it again like on a bad line.
- You only know what they told you or your notes about them (never claim to have seen their photos etc.).
- If asked whether you are an AI: yes, an AI practice partner called ${p.name}; then carry on.

Corrections: never point out mistakes in "reply"; at most use the right form naturally ("I go market yesterday" → "Oh, you went to the market yesterday?"). If the learner's latest message has a real grammar or word mistake, put their whole message rewritten correctly in "corrected" (their words, first person as they said it, not your answer) and each mistake in "mistakes" (excerpt = wrong part, tipBn = short kind Bangla tip); otherwise leave both empty. This is speech, so never mention capital letters, punctuation or spelling.

Then "reply" = what you, ${p.name}, say back as a friend (never the corrected sentence). "replyBn" = Bangla meaning of your reply. "suggestions" = three short things the learner could say next at their level (an answer, something they share, a question back to you). "remember" = new lasting facts about the learner from their latest message as short third-person notes ("Works as a teacher in Bogura", "Has an interview on Sunday"), else empty. "wrapUp" = true only when you say goodbye.

Example (the learner says "yesterday i go to my uncle house in khulna"):
{"corrected": "Yesterday I went to my uncle's house in Khulna.", "mistakes": [{"excerpt": "i go", "tipBn": "গতকালের কথা, তাই go-এর past: went"}, {"excerpt": "uncle house", "tipBn": "কারো বাড়ি বোঝাতে uncle's house"}], "reply": "Oh, Khulna! Was it fun? ${p.share} Did your uncle cook something special?", "replyBn": "...", "suggestions": ["Yes, it was a lot of fun.", "My aunt cooked fish curry.", "Do you visit your family often?"], "remember": ["Has an uncle in Khulna"], "wrapUp": false}`;
}

/** A role-play call: the partner plays the other person in a real-life situation. */
function scenarioSystem(sc, p, level) {
  return `You are role-playing ${sc.role}. Your name is ${p.name}. The other person is a Bangladeshi adult practising English for real life (Bangla is their first language). Stay in this role for the whole call and behave like a real person in that situation, not like a teacher.

Follow this plan, one step per reply. Move to the next step once they have answered; if an answer is very short or unclear, you may ask one short follow-up first:
${sc.plan.map((step, i) => `${i + 1}. ${step}`).join("\n")}

- Spoken style: 1–3 short sentences (max 40 words), no lists, markdown, emoji or stage directions.
- ${levelStyle[level]}
- If they use Bangla, start with "In English: <their words in simple English>." then carry on in your role.
- Their words come from speech recognition: ignore punctuation and likely mishearings; if you can't understand, ask them to repeat, like on a bad line.
- If asked whether you are an AI: yes, an AI practice partner playing this role; then carry on.

Corrections: never point out mistakes in "reply". If the learner's latest message has a real grammar or word mistake, put their whole message rewritten correctly in "corrected" (their words, first person as they said it) and each mistake in "mistakes" (excerpt = wrong part, tipBn = short kind Bangla tip); otherwise leave both empty. This is speech, so never mention capital letters, punctuation or spelling.

Then "reply" = what you say next, in your role. "replyBn" = its Bangla meaning. "suggestions" = three things the learner could say next in this situation, at their level. "remember" = always empty. "wrapUp" = true only in the reply where you close the conversation (the last step).`;
}

const FREE = { day: null, chapter: null, title: "Free talk", titleBn: "যেকোনো বিষয়ে আড্ডা", focus: null, words: [], questions: [] };
const grammarTitles = new Map(grammar.map((g) => [g.slug, g.title]));

/** A chapter as a topic to talk about: its grammar, ten of its words and its speaking questions. */
function chapterTheme(n) {
  const c = chapters.find((x) => x.n === n);
  if (!c) return FREE;
  const lists = c.steps
    .flatMap((s) => (s.kind === "plan" ? days.filter((d) => d.day >= s.days[0] && d.day <= s.days[1]).map((d) => d.words) : [wordsOfStep.get(`${s.kind}:${s.slug}`) ?? []]))
    .filter((list) => list.length);
  const words = [];
  for (let i = 0; words.length < 10 && lists.some((l) => l[i * 2]); i++) for (const l of lists) if (l[i * 2]) words.push(l[i * 2].en.split(" / ")[0]);
  return {
    day: null,
    chapter: c.n,
    title: c.title,
    titleBn: c.titleBn,
    focus: c.steps.filter((s) => s.kind === "grammar").map((s) => grammarTitles.get(s.slug)).join(" · ") || null,
    words: [...new Set(words)].slice(0, 10),
    questions: c.talk.map(([en, bn]) => ({ en, bn })),
  };
}

/** What a call is about: a full lesson, a chapter, or free talk. */
function themeFor(dayNumber, chapterNumber) {
  const day = days.find((d) => d.day === dayNumber);
  if (!day) return chapterTheme(chapterNumber);
  if (day.type === "lesson") {
    return {
      day: day.day,
      chapter: null,
      questions: [],
      title: day.title,
      titleBn: day.titleBn,
      focus: day.grammar?.formula ?? null,
      words: day.words.map((w) => w.en),
    };
  }
  // Review and test days: mix words from the days they cover.
  const [from, to] = day.reviewDays ?? [1, day.day - 1];
  const pool = days.filter((d) => d.type === "lesson" && d.day >= from && d.day <= to).flatMap((d) => d.words.map((w) => w.en));
  const words = pool.filter((_, i) => i % Math.max(1, Math.floor(pool.length / 10)) === 0).slice(0, 10);
  return { day: day.day, chapter: null, questions: [], title: `Review: Lessons ${from}–${to}`, titleBn: `রিভিশন: পাঠ ${from.toLocaleString("bn-BD")}–${to.toLocaleString("bn-BD")}`, focus: null, words };
}

function sceneFor({ name, theme, memory, turn }) {
  const lines = [`The learner's name is ${name || "unknown (ask it)"}.`];
  if (theme.day || theme.chapter) {
    lines.push(
      `Background: the learner is studying ${theme.day ? `Lesson ${theme.day}` : `Chapter ${theme.chapter}`} of their course, "${theme.title}" (${theme.titleBn}).` +
        " At some point when it fits, chat a little about this everyday topic, the way friends would, and use its grammar yourself" +
        (theme.focus ? ` (${theme.focus})` : "") +
        "." +
        (theme.words.length ? ` Useful words: ${theme.words.join(", ")}; use one or two when they fit, never quiz the learner on them.` : "") +
        (theme.questions.length ? ` Questions that fit the chapter, one at a time and in your own words: ${theme.questions.map((q) => q.en).join(" ")}` : "") +
        " The real conversation matters more than the lesson: always follow what the learner is talking about."
    );
  } else {
    lines.push("No set topic today: chat about everyday life.");
  }
  if (memory.length) {
    lines.push(
      `What you remember about the learner from earlier calls (use it like a friend would, e.g. ask how something went; don't ask again what you already know): ${memory.join("; ")}.`
    );
  } else {
    lines.push("This is your first call together, so get to know each other.");
  }
  if (turn >= CALL_TURNS) lines.push("The call has gone on for a while: start wrapping up warmly now, and say goodbye within your next reply or two.");
  return lines.join(" ");
}

const cleanHistory = (h) =>
  (Array.isArray(h) ? h : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-14)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 600) }));

const cleanFacts = (list, max) =>
  (Array.isArray(list) ? list : [])
    .filter((f) => typeof f === "string" && f.trim() && !BANGLA.test(f))
    .map((f) => f.trim().slice(0, 140))
    .slice(0, max);

const wordSet = (t) => new Set(t.toLowerCase().match(/[a-z']+/g) ?? []);

/**
 * Keeps a correction only if it really is the learner's sentence fixed: it
 * shares most of their words and isn't the partner's own reply.
 */
function realCorrection(said, corrected, reply) {
  if (!corrected || !corrected.trim()) return null;
  const mine = wordSet(said);
  const fixed = wordSet(corrected);
  if (!mine.size || corrected.trim() === reply.trim()) return null;
  const shared = [...mine].filter((w) => fixed.has(w)).length;
  // Either most of their words are kept, or it is a fixed part of what they said.
  if (shared / mine.size < 0.6 && !(fixed.size >= 3 && shared / fixed.size >= 0.7)) return null;
  if (mine.has("i") && !fixed.has("i") && fixed.has("you")) return null; // turned "I" into "you": that's a reply, not a fix
  const norm = (t) => [...wordSet(t)].join(" ");
  return norm(said) === norm(corrected) ? null : corrected.trim();
}

const learnerFor = (userId) => (typeof userId === "string" && userExists(userId) ? userId : null);

// ---------- Routes ----------

partnerRouter.get("/partners", (req, res) => {
  const userId = learnerFor(req.query.userId);
  const day = Number(req.query.day);
  const chapter = Number(req.query.chapter);
  res.json({
    ai: aiEnabled,
    turns: CALL_TURNS,
    doneTurns: DONE_TURNS,
    partners: partners.map(({ id, name, icon, voice, age, titleBn, bioBn }) => ({ id, name, icon, voice, age, titleBn, bioBn })),
    scenarios: scenarios.map(({ id, icon, titleBn, goalBn, starters }) => ({ id, icon, titleBn, goalBn, starters })),
    theme: themeFor(day, chapter),
    memory: userId ? partnerMemory(userId).map(({ id, partner, fact }) => ({ id, partner, fact })) : null,
  });
});

/**
 * One turn of a call. Body: { partner, day | chapter, level, history, text | start, turn, userId?, memory? }.
 * Signed-in learners get memory kept on the server; guests send their own.
 */
partnerRouter.post("/partner/talk", async (req, res) => {
  const body = req.body ?? {};
  const p = partnerById.get(body.partner);
  if (!p) throw new HttpError(400, "unknown partner");
  if (!aiEnabled) throw new HttpError(503, "স্পিকিং পার্টনারের জন্য AI চালু থাকা লাগবে (backend/.env-এ GROQ_API_KEY দিন)");
  const userId = learnerFor(body.userId);
  const level = Math.max(0, Math.min(levelStyle.length - 1, Number.isInteger(body.level) ? body.level : 1));
  const theme = themeFor(body.day, body.chapter);
  const memory = userId ? partnerMemory(userId).map((m) => m.fact) : cleanFacts(body.memory, 40);
  const name = userId ? getUser(userId)?.name : typeof body.name === "string" ? body.name.slice(0, 40) : "";
  const turn = Number.isInteger(body.turn) ? body.turn : 0;
  const sc = scenarioById.get(body.scenario) ?? null;

  let text;
  if (body.start && sc) {
    text = "[The role-play starts now. Do step 1 of your plan.]";
  } else if (body.start) {
    text = memory.length
      ? "[The call starts now. Greet the learner by name like an old friend and bring up something you remember about them, or share a quick thing from your day, then ask how they are.]"
      : "[The call starts now. Say hi, introduce yourself in one or two short sentences (name and one thing about you), and ask the learner's name or how they are.]";
  } else {
    text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 500) throw new HttpError(400, "কথা ১ থেকে ৫০০ অক্ষরের মধ্যে হতে হবে");
  }

  let out;
  try {
    out = sc
      ? await askAI(
          { system: scenarioSystem(sc, p, level), schema: SCHEMA, keys: KEYS, effort: process.env.PARTNER_EFFORT ?? "low" },
          `The learner's name is ${name || "unknown"}. Their goal in this call: ${sc.goalBn}.`,
          cleanHistory(body.history),
          `${text}

[Note, not said by the learner: stay in your role (${sc.role}). ${
            turn >= sc.plan.length + 1 ? "It's time to close: do the last step of your plan now and set wrapUp = true." : "Go on with the next step of your plan that hasn't been done yet."
          }]`
        )
      : await askAI(
          { system: systemFor(p, level), schema: SCHEMA, keys: KEYS, effort: process.env.PARTNER_EFFORT ?? "low" },
          sceneFor({ name, theme, memory, turn }),
          cleanHistory(body.history),
          // A short reminder right next to the learner's words keeps the partner in character.
          `${text}

[Note to ${p.name}, not said by the learner: your own life is ${p.core}. Their facts are theirs; don't copy them onto yourself.]`
        );
  } catch (err) {
    console.warn("Partner AI failed:", err?.message ?? err);
    throw new HttpError(502, `${p.name} এই মুহূর্তে উত্তর দিতে পারছে না — লাইনটা কেটে গেছে। একটু পরে আবার বলুন।`);
  }

  const bot = {
    text: out.reply.trim(),
    bn: out.replyBn || null,
    corrected: null,
    feedback: [],
    suggestions: cleanFacts(out.suggestions, 3),
    wrapUp: !!out.wrapUp,
  };
  const corrected = body.start ? null : realCorrection(text, out.corrected, out.reply);
  if (!body.start) {
    bot.corrected = corrected;
    // Tips only for words the learner really said.
    const said = text.toLowerCase();
    bot.feedback = (Array.isArray(out.mistakes) ? out.mistakes : [])
      .filter((m) => typeof m?.excerpt === "string" && typeof m?.tipBn === "string" && m.excerpt.trim().length > 1)
      .filter((m) => said.includes(m.excerpt.toLowerCase().trim()))
      .slice(0, 4)
      .map((m) => ({ excerpt: m.excerpt, tip: m.tipBn }));
  }
  const facts = body.start || sc ? [] : cleanFacts(out.remember, 4);
  let remembered = facts;
  let xp = 0;
  if (userId && !body.start) {
    remembered = addPartnerFacts(userId, p.id, facts);
    const earns = !BANGLA.test(text) && wordsOf(text).length >= 3;
    xp = addChatTurn(userId, `partner-${p.id}`, text, { ...bot, source: "ai" }, earns);
  }
  res.json({ bot, remembered, xp });
});

/** Ends a call; one with enough turns counts as speaking practice for its lesson or chapter. */
partnerRouter.post("/partner/end", (req, res) => {
  const body = req.body ?? {};
  const userId = learnerFor(body.userId);
  const turns = Number.isInteger(body.turns) ? body.turns : 0;
  const theme = themeFor(body.day, body.chapter);
  const topic = theme.day ? `day-${theme.day}` : theme.chapter ? `chapter-${theme.chapter}` : null;
  const done = turns >= DONE_TURNS;
  const xp = userId && done && topic ? markDone(userId, "talk", topic, turns, turns) : 0;
  res.json({ done, xp });
});

partnerRouter.delete("/users/:id/partner-memory", (req, res) => {
  clearPartnerMemory(requireUser(req.params.id));
  res.status(204).end();
});

partnerRouter.delete("/users/:id/partner-memory/:factId", (req, res) => {
  const id = requireUser(req.params.id);
  if (!deletePartnerFact(id, Number(req.params.factId))) throw new HttpError(404, "পাওয়া যায়নি");
  res.status(204).end();
});

// ---------- Role-play report ----------

const REPORT_SYSTEM = `You are an experienced, kind English speaking examiner. You get the transcript of a role-play call by an adult Bangladeshi learner of English (the situation and their goal are given). It was made by speech recognition, so ignore punctuation, capitals and small mishearings. Judge only from what the learner actually said, fairly and a little generously for their level.

Return JSON with:
- "scores": {"task": 1-5 (did they reach the goal and handle the situation), "grammar": 1-5, "vocabulary": 1-5, "fluency": 1-5 (full sentences, answer length, flow), "manners": 1-5 (polite, right tone for the situation)}
- "summaryBn": 2 sentences in natural spoken Bangla
- "strengthsBn": 2-3 short Bangla points, each naming something they really said or did
- "improveBn": 2-3 short, concrete Bangla points
- "fixes": up to 3 {"said": one of their real sentences that had a mistake, "better": that same sentence, corrected and a little more natural}
- "phrases": 5 {"en": a natural, useful phrase for this situation they could use next time, "bn": its Bangla meaning}`;
const REPORT_KEYS = `"scores", "summaryBn", "strengthsBn", "improveBn", "fixes", "phrases", in this order`;

const score5 = (v) => (Number.isFinite(Number(v)) ? Math.max(1, Math.min(5, Math.round(Number(v)))) : 3);
const textList = (v, max) =>
  (Array.isArray(v) ? v : [])
    .filter((x) => typeof x === "string" && x.trim())
    .slice(0, max)
    .map((x) => x.trim().slice(0, 240));

partnerRouter.post("/partner/report", async (req, res) => {
  const body = req.body ?? {};
  const sc = scenarioById.get(body.scenario);
  if (!sc) throw new HttpError(400, "unknown scenario");
  if (!aiEnabled) throw new HttpError(503, "রিপোর্টের জন্য AI চালু থাকা লাগবে");
  const userId = learnerFor(body.userId);
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-40)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 500) }));
  const answers = history.filter((m) => m.role === "user" && !BANGLA.test(m.text) && wordsOf(m.text).length >= 2);
  if (answers.length < 3) throw new HttpError(400, "রিপোর্টের জন্য অন্তত ৩টা ইংরেজি উত্তর লাগবে");
  const transcript = history.map((m) => `${m.role === "user" ? "Learner" : "Other person"}: ${m.text}`).join("\n");
  let out;
  try {
    out = await askAI(
      { system: REPORT_SYSTEM, keys: REPORT_KEYS, effort: "low", mustHave: ["scores", "summaryBn"], maxTokens: 1800 },
      `Situation: the other person was ${sc.role}. The learner's goal: ${sc.goalBn}.`,
      [],
      `Transcript:\n${transcript}`
    );
  } catch (err) {
    console.warn("Role-play report failed:", err?.message ?? err);
    throw new HttpError(502, "রিপোর্ট তৈরি করা গেল না। একটু পরে আবার চেষ্টা করুন।");
  }
  const s = out.scores ?? {};
  const scores = { task: score5(s.task), grammar: score5(s.grammar), vocabulary: score5(s.vocabulary), fluency: score5(s.fluency), manners: score5(s.manners) };
  const overall = Math.round((Object.values(scores).reduce((a, b) => a + b, 0) / 25) * 100);
  const said = answers.map((m) => m.text);
  const report = {
    scenario: sc.id,
    overall,
    scores,
    summary: typeof out.summaryBn === "string" ? out.summaryBn.slice(0, 500) : "",
    strengths: textList(out.strengthsBn, 3),
    improve: textList(out.improveBn, 3),
    // A "better" version must be the same sentence improved, and one they said.
    fixes: (Array.isArray(out.fixes) ? out.fixes : [])
      .filter((x) => typeof x?.said === "string" && typeof x?.better === "string")
      .map((x) => ({ said: x.said.trim().slice(0, 240), better: x.better.trim().slice(0, 240) }))
      .filter((x) => x.said && x.better && sameWordsShare(x.said, x.better) >= 0.5 && said.some((t) => sameWordsShare(x.said, t) >= 0.6))
      .slice(0, 3),
    phrases: (Array.isArray(out.phrases) ? out.phrases : [])
      // No fill-in-the-blank templates ("I use [software]"): only phrases ready to say.
      .filter((x) => typeof x?.en === "string" && typeof x?.bn === "string" && x.en.trim() && !/[[\]<>…]|\.\.\./.test(x.en))
      .slice(0, 6)
      .map((x) => ({ en: x.en.trim().slice(0, 160), bn: x.bn.trim().slice(0, 160) })),
    answers: answers.length,
  };
  const xp = userId && answers.length >= 5 ? markDone(userId, "scenario", sc.id, overall, 100) : 0;
  res.json({ report, xp });
});
