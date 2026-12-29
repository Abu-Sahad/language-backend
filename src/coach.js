// AI coaching that turns practice into learning:
// - POST /journal/levelup: a diary entry corrected, then rewritten one level
//   higher, with what changed and why, and new words to keep.
// - POST /answer/check: one answer to a question, said or typed: right or not,
//   how it should be, and a fuller way to say it.
// - POST /words/harvest: after a class or a call, the words the learner was
//   missing (said in Bangla, fixed in a correction, taught on the board),
//   added to their revision deck.
// - POST /users/:id/words/many: saves picked words to the revision deck.

import express from "express";
import { aiEnabled, askAI, BANGLA } from "./chat.js";
import { addWordsToDeck, sameWordsShare, userExists } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { recordWritingEvidence } from "./skills.js";

export const coachRouter = express.Router();

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const learnerFor = (userId) => (typeof userId === "string" && userExists(userId) ? userId : null);
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const enWord = (v) => str(v, 60).replace(/[.!?]+$/, "");
const okPhrase = (w) => /^[A-Za-z][A-Za-z0-9' ,.?!-]*$/.test(w) && w.split(/\s+/).length <= 14;
const okEn = (w) => /^[A-Za-z][A-Za-z' -]*$/.test(w) && w.split(/\s+/).length <= 5;

// Words too basic to be worth a revision card.
const BASIC = new Set(
  "a an the and or but so if as at in on of to for from by with about some any many much more most very too also just not no yes this that these those it its i you he she we they me him her us them my your his our their be am is are was were been do does did have has had go went come came get got make made take took say said see saw know think want like good bad big small new old one two day time thing people man woman then there here now when what who how why where well really after before afterward afterwards"
    .split(" ")
);

function cleanWords(list, max) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .map((w) => ({ en: enWord(w?.en), bn: str(w?.bn, 120), why: str(w?.whyBn ?? w?.why, 160) }))
    .filter((w) => okEn(w.en) && !BASIC.has(w.en.toLowerCase()) && w.bn && BANGLA.test(w.bn) && !seen.has(w.en.toLowerCase()) && seen.add(w.en.toLowerCase()))
    .slice(0, max);
}

// ---------- Diary: correct, then level up ----------

const LEVELUP_SYSTEM = `You are a warm English writing teacher for adult Bangladeshi learners (Bangla is their first language). You get one diary entry, the learner's level and a target level one step higher.

Return JSON:
- "corrected": their text with only real mistakes fixed (grammar, wrong word, missing article, tense). Keep their sentences, words and ideas; no new facts.
- "upgraded": the same ideas written at the target level: natural, more connected (linking words, varied sentence starts, a few better words). Never add new facts or events; at most 30% longer. It must still be easy to learn from at their level.
- "mistakes": up to 6 {"from": the wrong part as they wrote it, "to": the fix, "whyBn": very short Bangla reason}. Empty if there were no real mistakes. Never about capital letters or punctuation unless it changes the meaning.
- "changes": up to 6 {"from": a part of the corrected text, "to": how the upgraded text says it, "whyBn": very short Bangla note on why this is better (e.g. "because দিয়ে দুটো বাক্য জুড়ে দেওয়া হয়েছে")}.
- "newWords": up to 6 {"en": a useful word or short phrase from "upgraded" they did not use, "bn": Bangla meaning}.
- "praiseBn": one warm, specific Bangla sentence about what they did well.

Write all Bangla in natural, everyday spoken Bangla.`;
const LEVELUP_KEYS = `"corrected", "upgraded", "mistakes", "changes", "newWords", "praiseBn", in this order`;

const pairs = (list, max) =>
  (Array.isArray(list) ? list : [])
    .map((x) => ({ from: str(x?.from, 200), to: str(x?.to, 200), why: str(x?.whyBn ?? x?.why, 200) }))
    // A "change" is a phrase, not the whole text again.
    .filter((x) => x.from && x.to && x.from !== x.to && x.from.length <= 140)
    .slice(0, max);

coachRouter.post("/journal/levelup", async (req, res) => {
  if (!aiEnabled) throw new HttpError(503, "এর জন্য AI চালু থাকা লাগবে (backend/.env-এ GROQ_API_KEY দিন)");
  const text = str(req.body?.text, 3000);
  const words = text.match(/[A-Za-z']+/g) ?? [];
  if (words.length < 5) throw new HttpError(400, "অন্তত ৫টা ইংরেজি শব্দ লিখুন");
  const level = Math.max(0, Math.min(LEVELS.length - 2, Number.isInteger(req.body?.level) ? req.body.level : 1));
  let out;
  try {
    out = await askAI(
      { system: LEVELUP_SYSTEM, keys: LEVELUP_KEYS, effort: "low", mustHave: ["corrected", "upgraded"], maxTokens: 2500 },
      `The learner's level is about ${LEVELS[level]}; the target for "upgraded" is ${LEVELS[level + 1]}.`,
      [],
      `Diary entry:\n${text}`
    );
  } catch (err) {
    console.warn("Level-up failed:", err?.message ?? err);
    throw new HttpError(502, "AI এখন উত্তর দিতে পারছে না। একটু পরে আবার চেষ্টা করুন।");
  }
  const corrected = str(out.corrected, 4000) || text;
  let upgraded = str(out.upgraded, 5000);
  // A rewrite about something else is no use: it must keep their ideas.
  if (!upgraded || sameWordsShare(corrected, upgraded) < 0.35) upgraded = "";
  // The AI's corrections are grammar evidence for the learner's skill map.
  const learner = learnerFor(req.body?.userId);
  let evidence = 0;
  if (learner) {
    try {
      evidence = recordWritingEvidence(learner, text, corrected);
    } catch (err) {
      console.warn("writing evidence failed:", err?.message ?? err);
    }
  }
  res.json({
    evidence,
    level: LEVELS[level],
    target: LEVELS[level + 1],
    corrected,
    upgraded,
    mistakes: pairs(out.mistakes, 6),
    changes: upgraded ? pairs(out.changes, 6) : [],
    newWords: upgraded ? cleanWords(out.newWords, 6).filter((w) => upgraded.toLowerCase().includes(w.en.toLowerCase())) : [],
    praise: str(out.praiseBn, 300),
  });
});

// ---------- One answer to one question ----------

const ANSWER_SYSTEM = `You are a kind English teacher for adult Bangladeshi learners. The learner answered a question in English about their own life. It may be typed or spoken (speech-to-text), so never mind capital letters, punctuation and small slips of the machine.
Return JSON:
- "correct": true if the answer has no real grammar or word mistake and does answer the question;
- "corrected": their whole answer with only the real mistakes fixed, in English, keeping their meaning, facts and simple style (the same as theirs if nothing to fix);
- "tipBn": one or two short, warm sentences in everyday Bangla: if it is right, one specific thing they did well; if not, what to fix and why (name the rule). If they didn't answer the question, say so kindly;
- "better": one natural way a friend would say the same thing in English, at most 5 words longer than theirs and only a little harder, with no new facts. Empty string if their own answer is already as good.`;

coachRouter.post("/answer/check", async (req, res) => {
  const learner = learnerFor(req.body?.userId);
  if (!learner) throw new HttpError(400, "প্রোফাইল লাগবে");
  const question = str(req.body?.question, 300);
  const text = str(req.body?.text, 600).replace(/\s+/g, " ");
  if (!question) throw new HttpError(400, "প্রশ্নটা নেই");
  if ((text.match(/[A-Za-z']+/g) ?? []).length < 2) throw new HttpError(400, "অন্তত দুই শব্দে ইংরেজিতে উত্তর দিন");
  if (!aiEnabled) throw new HttpError(503, "AI এখন চালু নেই।");
  const level = Math.max(0, Math.min(LEVELS.length - 1, Number.isInteger(req.body?.level) ? req.body.level : 0));
  let out;
  try {
    out = await askAI(
      { system: ANSWER_SYSTEM, keys: `"correct", "corrected", "tipBn", "better"`, effort: "low", mustHave: "tipBn", maxTokens: 700 },
      `The learner's level is about ${LEVELS[level]}.`,
      [],
      `Question: ${question}\nAnswer: ${text}`
    );
  } catch (err) {
    console.warn("Answer check failed:", err?.message ?? err);
    throw new HttpError(502, "AI এখন উত্তর দিতে পারছে না। একটু পরে আবার চেষ্টা করুন।");
  }
  const english = (v) => {
    const s = str(v, 600);
    return s && !BANGLA.test(s) ? s : "";
  };
  const corrected = english(out.corrected) || text;
  const plain = (s) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  // The model sometimes says "correct" and still changes words: a real change means it wasn't.
  const changed = plain(corrected) !== plain(text);
  const better = english(out.better);
  try {
    recordWritingEvidence(learner, text, corrected);
  } catch (err) {
    console.warn("answer evidence failed:", err?.message ?? err);
  }
  res.json({ correct: out.correct === true && !changed, corrected, tipBn: str(out.tipBn, 300), better: better && plain(better) !== plain(corrected) ? better : "" });
});

// ---------- Words a class or call showed were missing ----------

const HARVEST_SYSTEM = `You help an adult Bangladeshi learner of English build vocabulary from their own speaking practice. You get the transcript of a lesson or a call (the learner's lines came from speech recognition).

Pick up to 6 English words or short phrases (max 4 words) this learner should add to their revision list, in this order of priority:
1. things they said in Bangla, or a Bangla word inside English, because they didn't know the English (give the English);
2. words from a correction that replaced their wrong or missing word;
3. useful new words the teacher or partner taught or used that are at or slightly above the learner's level.
Skip: names, numbers, words they already used correctly, and very basic words (I, go, good, the, is…).
Only real vocabulary that means something on its own: a noun, verb, adjective, adverb or a fixed expression (e.g. "traffic jam", "apply for", "deadline"). Never a grammar pattern or a sentence fragment (not "have been working", "strength is that", "did you go").
"bn" must be the exact everyday Bangla meaning, as a Bangladeshi would say it; check it once more before answering (e.g. "get angry" = "রেগে যাওয়া"; never a wrong or opposite meaning).

Return {"words": [{"en": "...", "bn": "natural Bangla meaning", "whyBn": "very short Bangla reason, e.g. আপনি বাংলায় 'বাজার' বলেছিলেন"}]} (empty array if nothing fits).`;

/** Tense patterns and sentence pieces, not vocabulary ("have been working", "strength is that"). */
const GRAMMAR_BIT = /^(have|has|had|is|am|are|was|were|will|would|do|does|did|be|been)\s|\s(is|are|was|were)\s+that$|\sthat$/i;

coachRouter.post("/words/harvest", async (req, res) => {
  if (!aiEnabled) return res.json({ words: [], added: 0 });
  const userId = learnerFor(req.body?.userId);
  const lines = (Array.isArray(req.body?.lines) ? req.body.lines : [])
    .filter((l) => l && (l.role === "user" || l.role === "bot") && typeof l.text === "string")
    .slice(-40)
    .map((l) => ({ role: l.role, text: l.text.slice(0, 500), corrected: str(l.corrected, 300), board: str(l.board, 300) }));
  if (lines.filter((l) => l.role === "user").length < 3) return res.json({ words: [], added: 0 });
  const transcript = lines
    .map((l) =>
      l.role === "user"
        ? `Learner: ${l.text}${l.corrected ? `\n  (correction: ${l.corrected})` : ""}`
        : `Teacher/partner: ${l.text}${l.board ? `\n  (board: ${l.board.replace(/\n/g, " / ")})` : ""}`
    )
    .join("\n");
  let out;
  try {
    out = await askAI({ system: HARVEST_SYSTEM, keys: `"words"`, effort: "medium", mustHave: false, maxTokens: 1600 }, "", [], `Transcript:\n${transcript}`);
  } catch (err) {
    console.warn("Word harvest failed:", err?.message ?? err);
    return res.json({ words: [], added: 0 });
  }
  const learnerSaid = lines
    .filter((l) => l.role === "user")
    .map((l) => l.text.toLowerCase())
    .join(" ");
  // Drop words the learner already used themselves.
  const words = cleanWords(out.words, 6)
    .filter((w) => !GRAMMAR_BIT.test(w.en))
    .filter((w) => !new RegExp(`\\b${w.en.toLowerCase().replace(/[^a-z' ]/g, "")}\\b`).test(learnerSaid));
  const added = userId && words.length ? addWordsToDeck(userId, words.map((w) => ({ en: w.en.toLowerCase(), bn: w.bn, day: 0 }))) : 0;
  res.json({ words, added });
});

coachRouter.post("/users/:id/words/many", (req, res) => {
  const id = requireUser(req.params.id);
  // Single words, or short phrases a report taught ("Could you tell me more about the role?").
  const seen = new Set();
  const words = (Array.isArray(req.body?.words) ? req.body.words : [])
    .map((w) => ({ en: str(w?.en, 120).replace(/\s+/g, " "), bn: str(w?.bn, 200) }))
    .filter((w) => {
      const key = w.en.toLowerCase();
      const ok = okPhrase(w.en) && !BASIC.has(key) && w.bn && BANGLA.test(w.bn) && !seen.has(key);
      seen.add(key);
      return ok;
    })
    .slice(0, 20);
  if (!words.length) throw new HttpError(400, "শব্দ আর মানে দুটোই লাগবে");
  const added = addWordsToDeck(id, words.map((w) => ({ en: w.en.includes(" ") ? w.en : w.en.toLowerCase(), bn: w.bn, day: 0 })));
  res.json({ added });
});
