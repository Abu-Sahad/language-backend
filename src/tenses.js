// Tense practice: the AI check for "say it about your own life".
//
// POST /tense/check   { userId, tense, prompt, sentence }
//   → { correct, rightTense, corrected, tipBn, ai }

import express from "express";
import { aiEnabled, askAI, BANGLA } from "./chat.js";
import { userExists } from "./db.js";
import { HttpError } from "./http.js";
import { tenseById } from "./data/tenseDrills.js";
import { TENSE_SKILL } from "./analysis.js";
import { recordTenseEvidence } from "./skills.js";

export const tensesRouter = express.Router();

const SYSTEM = `You are a kind English teacher for adult Bangladeshi beginners doing a tense drill.
The learner answered a Bangla question in English, about their own life, and should use the target tense.
It may be typed or spoken (speech-to-text), so ignore capital letters and punctuation.
Return JSON:
- "rightTense": true if the answer uses the target tense correctly where it is needed (other tenses may appear too if natural);
- "correct": true if there is no real grammar mistake;
- "corrected": the whole answer with mistakes fixed, in English only, keeping their meaning (same as theirs if nothing to fix);
- "tipBn": one or two short, warm Bangla sentences: praise if good, otherwise what to fix and why (name the rule, e.g. "গতকালের কথা, তাই go-এর past: went").`;

tensesRouter.post("/tense/check", async (req, res) => {
  const userId = typeof req.body?.userId === "string" && userExists(req.body.userId) ? req.body.userId : null;
  if (!userId) throw new HttpError(400, "প্রোফাইল লাগবে");
  const tense = tenseById.get(req.body?.tense);
  if (!tense) throw new HttpError(400, "অজানা tense");
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.slice(0, 200) : "";
  const sentence = typeof req.body?.sentence === "string" ? req.body.sentence.replace(/\s+/g, " ").trim().slice(0, 400) : "";
  if ((sentence.match(/[A-Za-z']+/g) ?? []).length < 3) throw new HttpError(400, "অন্তত ৩ শব্দের একটা বাক্য বলুন বা লিখুন");
  if (!aiEnabled) throw new HttpError(503, "AI এখন চালু নেই। নমুনা উত্তরের সাথে মিলিয়ে নিজে যাচাই করুন।");

  try {
    const out = await askAI(
      { system: SYSTEM, keys: `"rightTense", "correct", "corrected", "tipBn"`, effort: "low", mustHave: "tipBn", maxTokens: 700 },
      "",
      [],
      `Target tense: ${tense.name} (${tense.formula})\nQuestion (Bangla): ${prompt}\nAnswer: ${sentence}`
    );
    const raw = typeof out.corrected === "string" ? out.corrected.trim().slice(0, 400) : "";
    // A fix with Bangla letters in it is a model slip: keep their answer.
    const corrected = raw && !BANGLA.test(raw) ? raw : sentence;
    // The model sometimes says "correct" and still fixes words; a real fix means it wasn't.
    const plain = (s) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
    const changed = plain(corrected) !== plain(sentence);
    // Evidence for the grammar skill model: did they use this tense right?
    try {
      recordTenseEvidence(userId, TENSE_SKILL[tense.id], out.rightTense === true && out.correct === true && !changed);
    } catch (err) {
      console.warn("Tense evidence failed:", err?.message ?? err);
    }
    res.json({
      rightTense: out.rightTense === true,
      correct: out.correct === true && !changed,
      corrected,
      tipBn: typeof out.tipBn === "string" ? out.tipBn.slice(0, 300) : "",
      ai: true,
    });
  } catch (err) {
    console.warn("Tense check failed:", err?.message ?? err);
    throw new HttpError(502, "AI এখন উত্তর দিতে পারছে না। একটু পরে আবার চেষ্টা করুন, বা নমুনার সাথে মিলিয়ে নিন।");
  }
});
