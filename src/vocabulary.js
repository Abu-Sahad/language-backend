// The vocabulary page: every word from zero to C1 in one place, where the
// learner marks what they have read, practises it and revises it.
//
// GET  /vocabulary                      all words with level, topic, example
// GET  /users/:id/vocabulary            the learner's marks, revision state, estimate and next words
// PUT  /users/:id/vocabulary/mark       { words: [en], mark: "read" | "known" | null }
// GET  /users/:id/vocabulary/practice   ?from=mine|weak|next|check|level:B1|topic:… &n=10
// POST /users/:id/vocabulary/answer     { en, ok, kind, picked? }
// POST /users/:id/vocabulary/explain    { en }               AI: a word explained in Bangla
// POST /users/:id/vocabulary/story      { words: [en] }      AI: a short story with the learner's words
// POST /users/:id/vocabulary/sentence   { en, sentence }     AI: checks their own sentence

import express from "express";
import { aiEnabled, askAI, BANGLA } from "./chat.js";
import { nearWords } from "./data/bank/index.js";
import { exampleOf } from "./data/examples.js";
import { addPracticeXp, addWordTry, answerReview, getUser, markWords, saveWordNote, wordMixUps, wordNote, wordShelf } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { dictionary, verbPast, WORD_LEVELS, wordTopics } from "./library.js";
import { intervalFor, maybeRetrain, rankDue } from "./memory.js";
import { checkUse, containsWord } from "./wordDays.js";
import { byWord, chanceKnown, informationOf, learnerVocabulary, wordModelInfo } from "./wordModel.js";

export const vocabulary = express.Router();

const lower = (s) => s.toLowerCase();
/** "Hello / Hi" → "Hello"; "cold (sick)" → "cold". */
const plain = (en) => en.split(" / ")[0].replace(/\s*\(.*\)/, "").trim();

// ---------- All words ----------

const everyWord = {
  levels: WORD_LEVELS.map((code, i) => ({ code, count: dictionary.filter((w) => w.level === i).length })),
  topics: wordTopics
    .map((t) => ({ ...t, count: dictionary.filter((w) => w.topic === t.id).length }))
    .filter((t) => t.count),
  words: dictionary.map(({ en, bn, level, topic, pos, day }) => ({
    en, bn, level, topic, pos, day,
    past: verbPast.get(lower(en)) ?? null,
    example: exampleOf({ en, bn }),
  })),
};

vocabulary.get("/vocabulary", (_req, res) => {
  // The same for everyone and changed only by a deploy: the phone needn't fetch it on every visit.
  res.set("Cache-Control", "public, max-age=600, stale-while-revalidate=86400");
  res.json(everyWord);
});
vocabulary.get("/vocabulary/model", (_req, res) => res.json(wordModelInfo()));

// ---------- The learner's words ----------

/** Roadmap level (0–6) of the learner → level in WORD_LEVELS (0–5). */
const ROADMAP_TO_WORD = [0, 1, 2, 3, 3, 4, 5];
const levelOf = (user) => ROADMAP_TO_WORD[user.testLevel ?? (user.path ? (user.path.level ?? 6) : 0)] ?? 0;

const statusOf = (shelf, en) => {
  const key = lower(en);
  const card = shelf.deck.get(key);
  if (card) return card.box >= 5 ? "strong" : "learning";
  return shelf.marks.get(key) === "known" ? "known" : null;
};

/** A word or a short expression, not a sentence, a pair of opposites or an abbreviation: those are learnt in their lessons. */
const isWord = (w) => /^[A-Za-z][a-z' -]*$/.test(w.en) && w.en.split(" ").length <= 3;

/** 0–1, always the same for a word. */
const spread = (en) => ([...en].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % 100) / 100;

/** Words not touched yet that are worth learning next: within reach, not known already, easier levels first when it is close. */
function nextWords(theta, shelf, n) {
  const perTopic = new Map();
  return dictionary
    .filter((w) => isWord(w) && !statusOf(shelf, w.en))
    // Many words are equally good; a fixed little push per word gives a mixed list instead of an alphabetical one.
    .map((w) => ({ w, off: Math.abs(chanceKnown(theta, lower(w.en)) - 0.45) + w.level * 0.02 + spread(w.en) * 0.08 }))
    .sort((a, b) => a.off - b.off)
    .filter(({ w }) => {
      const used = perTopic.get(w.topic) ?? 0;
      perTopic.set(w.topic, used + 1);
      return used < 3;
    })
    .slice(0, n)
    .map(({ w }) => w);
}

function shelfFor(id) {
  const user = getUser(id);
  const shelf = wordShelf(id);
  const { theta, se, evidence } = learnerVocabulary(id, levelOf(user));
  const cards = [...shelf.deck.values()];
  const recall = new Map(rankDue(id, cards, Infinity).map((w) => [lower(w.en), w.recall]));

  // How many of the site's words they know: what they showed, and for the rest the model's chance.
  const count = (t) =>
    dictionary.reduce((sum, w) => {
      const s = statusOf(shelf, w.en);
      if (s === "known" || s === "strong") return sum + 1;
      const seen = s === "learning" ? recall.get(lower(w.en)) : null;
      return sum + (seen != null ? seen / 100 : chanceKnown(t, lower(w.en)));
    }, 0);
  const round = (x) => Math.round(x / 10) * 10;
  const size = evidence < 8 ? null : { words: round(count(theta)), from: round(count(theta - 1.28 * se)), to: round(count(theta + 1.28 * se)), answers: evidence };

  return {
    theta,
    se,
    shelf,
    body: {
      ai: aiEnabled,
      level: levelOf(user),
      /** en → [status, chance of remembering now (%), due today, right, wrong] */
      words: Object.fromEntries([
        ...[...shelf.marks].filter(([en, mark]) => mark === "known" && !shelf.deck.has(en)).map(([en]) => [en, ["known", null, false, 0, 0]]),
        ...[...shelf.deck].map(([en, c]) => [en, [c.box >= 5 ? "strong" : "learning", recall.get(en) ?? null, c.dueOn <= shelf.today, c.right, c.wrong]]),
      ]),
      due: cards.filter((c) => c.dueOn <= shelf.today).length,
      size,
      next: nextWords(theta, shelf, 12).map((w) => ({ en: w.en, chance: Math.round(chanceKnown(theta, lower(w.en)) * 100) })),
    },
  };
}

vocabulary.get("/users/:id/vocabulary", (req, res) => res.json(shelfFor(requireUser(req.params.id)).body));

vocabulary.put("/users/:id/vocabulary/mark", (req, res) => {
  const id = requireUser(req.params.id);
  const { words, mark } = req.body ?? {};
  if (!["read", "known", null].includes(mark)) throw new HttpError(400, "mark: read | known | null");
  const picked = [...new Set((Array.isArray(words) ? words : []).filter((w) => typeof w === "string").map(lower))].map((w) => byWord.get(w)).filter(Boolean);
  if (!picked.length || picked.length > 200) throw new HttpError(400, "১ থেকে ২০০টা শব্দ দিন");
  markWords(id, picked, mark);
  res.json({ marked: picked.length });
});

// ---------- Practice ----------

const shuffle = (items) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const bnWords = (s) => new Set(s.split(/[^\u0980-\u09ff]+/).filter((w) => w.length > 2 && !/^(করা|হওয়া|দেওয়া|নেওয়া|থাকা|এমন|কোনো|যায়|একটা)$/.test(w)));
const sharesMeaning = (a, b) => {
  const words = bnWords(a.bn);
  return a.bn === b.bn || [...bnWords(b.bn)].some((w) => words.has(w));
};
/** Shared letter pairs, 0–1: affect and effect look alike. */
function looksLike(a, b) {
  const pairs = (s) => new Set(Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)));
  const [x, y] = [pairs(lower(a)), pairs(lower(b))];
  const both = [...x].filter((p) => y.has(p)).length;
  return (2 * both) / Math.max(1, x.size + y.size);
}

/**
 * Three wrong choices: words learners really confuse with this one first, then
 * ones that look alike, of the same kind and level. Never one that means the same.
 */
function wrongChoices(word, mixUps) {
  const fits = (w) => w !== word && !sharesMeaning(w, word) && !nearWords(w.en, word.en) && lower(plain(w.en)) !== lower(plain(word.en));
  const known = (mixUps.get(lower(word.en)) ?? []).map((en) => byWord.get(en)).filter((w) => w && fits(w));
  const pool = shuffle(dictionary)
    .filter((w) => Math.abs(w.level - word.level) <= 1 && (!word.pos || !w.pos || w.pos === word.pos) && w.en.includes(" ") === word.en.includes(" ") && fits(w))
    .slice(0, 150)
    // Same topic words are often near in meaning, so they come last.
    .map((w) => ({ w, s: looksLike(w.en, word.en) + (w.level === word.level ? 0.1 : 0) - (w.topic === word.topic ? 0.3 : 0) }))
    .sort((a, b) => b.s - a.s);
  const out = [];
  for (const w of [...known.slice(0, 2), ...pool.map((p) => p.w)]) {
    if (out.length === 3) break;
    if (!out.includes(w) && !out.some((o) => sharesMeaning(o, w))) out.push(w);
  }
  return out;
}

const hideWord = (sentence, en) => {
  if (!sentence) return null;
  const re = new RegExp(`(?<![A-Za-z])${plain(en).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "i");
  return re.test(sentence) ? sentence.replace(re, "_____") : null;
};

/** One question. The better the word is known, the more the learner has to bring up themselves. */
function question(word, box, i, mixUps, check) {
  const example = exampleOf(word);
  const gap = hideWord(example, word.en);
  const kinds = box === null || box <= 1 ? ["mean", "listen", gap ? "gap" : "mean"] : box <= 3 ? [gap ? "gap" : "listen", "recall", "listen"] : ["recall", gap ? "gap" : "recall"];
  const kind = check ? "check" : kinds[i % kinds.length];
  const base = { en: word.en, bn: word.bn, say: plain(word.en), example, kind, level: word.level };
  if (kind === "recall") return { ...base, gap };
  const options = shuffle([word, ...wrongChoices(word, mixUps)]).map(({ en, bn }) => ({ en, bn }));
  return { ...base, gap: kind === "gap" ? gap : null, options };
}

vocabulary.get("/users/:id/vocabulary/practice", (req, res) => {
  const id = requireUser(req.params.id);
  const from = String(req.query.from ?? "mine");
  const n = Math.max(5, Math.min(20, Number(req.query.n) || 10));
  const { theta, se, shelf, body } = shelfFor(id);
  const own = [...shelf.deck.keys()].map((en) => byWord.get(en)).filter(Boolean);
  const chance = (w) => body.words[lower(w.en)]?.[1] ?? 0;
  const [what, arg] = from.split(/:(.*)/s);

  let words;
  if (what === "check") {
    // Untouched words that tell the most about the learner. While θ is still
    // unsure they are spread as wide as the doubt: someone placed at the start
    // who knows a lot is met by hard words in the first round already.
    const left = new Set(dictionary.filter((w) => isWord(w) && !statusOf(shelf, w.en)));
    words = [];
    for (let i = 0; i < n && left.size; i++) {
      const at = Math.max(-3.5, Math.min(3, theta + se * 1.6 * ((2 * (i + 0.5)) / n - 1)));
      let best = null;
      let top = -1;
      for (const w of left) {
        const s = informationOf(at, lower(w.en)) + Math.random() * 0.03;
        if (s > top) [best, top] = [w, s];
      }
      left.delete(best);
      words.push(best);
    }
  } else if (what === "next") words = nextWords(theta, shelf, n);
  else if (what === "weak") words = own.sort((a, b) => chance(a) - chance(b)).slice(0, n);
  else if (what === "mine") words = shuffle(own).slice(0, n);
  else if (what === "level" || what === "topic") {
    const level = WORD_LEVELS.indexOf(arg);
    const pool = dictionary.filter((w) => (what === "level" ? w.level === level : w.topic === arg));
    if (!pool.length) throw new HttpError(400, "এই তালিকাটা নেই");
    // The learner's own words of it first, then new ones.
    const mine = shuffle(pool.filter((w) => shelf.deck.has(lower(w.en))));
    words = [...mine.slice(0, Math.ceil(n * 0.6)), ...shuffle(pool.filter((w) => !statusOf(shelf, w.en))), ...mine.slice(Math.ceil(n * 0.6))].slice(0, n);
  } else throw new HttpError(400, "from: mine | weak | next | check | level:… | topic:…");

  const mixUps = new Map();
  for (const m of wordMixUps()) mixUps.set(m.en, [...(mixUps.get(m.en) ?? []), m.picked]);
  res.json({ from, items: words.map((w, i) => question(w, shelf.deck.get(lower(w.en))?.box ?? null, i, mixUps, what === "check")) });
});

const KINDS = new Set(["mean", "listen", "gap", "recall", "check"]);

vocabulary.post("/users/:id/vocabulary/answer", (req, res) => {
  const id = requireUser(req.params.id);
  const { ok, kind } = req.body ?? {};
  const word = typeof req.body?.en === "string" ? byWord.get(lower(req.body.en)) : null;
  if (!word || typeof ok !== "boolean" || !KINDS.has(kind)) throw new HttpError(400, "en, ok, kind লাগবে");
  const picked = !ok && typeof req.body.picked === "string" && byWord.has(lower(req.body.picked)) ? lower(req.body.picked) : null;

  const shelf = wordShelf(id);
  const card = shelf.deck.get(lower(word.en));
  addWordTry(id, { en: word.en, ok, kind, picked, fresh: !card && !shelf.marks.has(lower(word.en)) });

  let xp = 0;
  let days = null;
  let status = card ? (card.box >= 5 ? "strong" : "learning") : null;
  if (card) {
    // Once a day a word moves in the revision; more practice the same day is just practice.
    const seenToday = card.lastSeen && Date.now() - new Date(card.lastSeen).getTime() < 12 * 3_600_000;
    if (!seenToday) {
      const r = answerReview(id, card.en, ok, intervalFor(id));
      xp = r?.xp ?? 0;
      days = r?.days ?? null;
      status = r?.box >= 5 ? "strong" : "learning";
      maybeRetrain();
    }
  } else if (ok && kind === "check") {
    markWords(id, [word], "known");
    status = "known";
  } else if (!ok) {
    markWords(id, [word], "read");
    status = "learning";
  }
  if (!xp && ok) xp = addPracticeXp(id, "word");
  res.json({ xp, days, status, added: !card && !ok });
});

// ---------- AI ----------

const needAI = () => {
  if (!aiEnabled) throw new HttpError(503, "এর জন্য AI চালু থাকা লাগবে");
};
const busy = (what, err) => {
  console.warn(`${what} failed:`, err?.message ?? err);
  return new HttpError(502, "AI এখন উত্তর দিতে পারছে না। একটু পরে আবার চেষ্টা করুন।");
};
const str = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const isEn = (s) => /[A-Za-z]/.test(s) && !BANGLA.test(s);
const pairList = (list, max) =>
  (Array.isArray(list) ? list : []).map((x) => ({ en: str(x?.en, 200), bn: str(x?.bn, 200) })).filter((x) => isEn(x.en) && BANGLA.test(x.bn)).slice(0, max);

const EXPLAIN_SYSTEM = `You explain one English word to an adult Bangladeshi learner whose first language is Bangla. Be exact: only facts you are sure of.
Return JSON:
- "whenBn": 1–2 short Bangla sentences: what the word means and when people use it (formal, spoken, about whom or what);
- "examples": 3 {"en": a short natural sentence with the word exactly as given, "bn": its natural Bangla}; from everyday life, work and study in Bangladesh;
- "partners": up to 4 {"en": a common word partnership with the word (e.g. "heavy rain"), "bn": Bangla meaning};
- "family": up to 4 {"en": a real related form (e.g. "decide" → "decision (n)"), "bn": Bangla meaning}; empty if there are none;
- "trickBn": one or two short Bangla sentences that paint one clear everyday scene in which this word fits perfectly, to picture while saying the word (e.g. for "reluctant": শীতের সকালে লেপ ছেড়ে উঠতে মন চাইছে না, সেই মুহূর্তটা ভাবুন). No sound-alikes, no splitting of the word, no word origins.
Write natural, everyday Bangla.`;

vocabulary.post("/users/:id/vocabulary/explain", async (req, res) => {
  requireUser(req.params.id);
  const word = typeof req.body?.en === "string" ? byWord.get(lower(req.body.en)) : null;
  if (!word) throw new HttpError(400, "শব্দটা তালিকায় নেই");
  const kept = wordNote(word.en);
  if (kept) return res.json(JSON.parse(kept));
  needAI();
  let out;
  try {
    out = await askAI(
      { system: EXPLAIN_SYSTEM, keys: `"whenBn", "examples", "partners", "family", "trickBn"`, effort: "low", mustHave: ["whenBn", "examples"], maxTokens: 1500 },
      "", [], `Word: ${plain(word.en)}\nMeaning on the learner's card: ${word.bn}\nLevel: ${WORD_LEVELS[word.level]}`
    );
  } catch (err) {
    throw busy("Word explanation", err);
  }
  const note = {
    when: BANGLA.test(str(out.whenBn, 400)) ? str(out.whenBn, 400) : "",
    examples: pairList(out.examples, 3).filter((x) => containsWord(x.en, plain(word.en))),
    partners: pairList(out.partners, 4),
    family: pairList(out.family, 4).filter((x) => lower(plain(x.en)) !== lower(plain(word.en))),
    trick: BANGLA.test(str(out.trickBn, 300)) ? str(out.trickBn, 300) : "",
  };
  if (!note.when || !note.examples.length) throw busy("Word explanation", "nothing usable");
  saveWordNote(word.en, JSON.stringify(note));
  res.json(note);
});

const STORY_SYSTEM = `You write very short stories for adult Bangladeshi learners of English, to help them remember words they have just studied.
Write one story of 6 to 9 short sentences that uses EVERY given word naturally, in the meaning given, at the learner's level: apart from the given words use only simple words. Bangladeshi names and places. A small surprise or a smile at the end. Nothing about politics or religion.
Return JSON:
- "title": short English title;
- "lines": the sentences in order, each {"en": the sentence, "bn": natural Bangla};
- "questions": exactly 3 {"q": a simple English question about the story, "options": 3 different short answers, "answer": 0, 1 or 2 = the only right one}. Vary the position of the right answer, and check each answer against the story once more before you reply.`;

vocabulary.post("/users/:id/vocabulary/story", async (req, res) => {
  const id = requireUser(req.params.id);
  needAI();
  const words = [...new Set((Array.isArray(req.body?.words) ? req.body.words : []).filter((w) => typeof w === "string").map(lower))].map((w) => byWord.get(w)).filter(Boolean).slice(0, 8);
  if (words.length < 3) throw new HttpError(400, "গল্পের জন্য অন্তত ৩টা শব্দ লাগবে");
  const level = WORD_LEVELS[Math.max(1, levelOf(getUser(id)))];
  const used = (lines) => words.filter((w) => lines.some((l) => containsWord(l.en, plain(w.en))));
  let best = null;
  // A story that leaves out many of the words gets one more try.
  for (let tries = 0; tries < 2 && (!best || best.used.length < words.length - 1); tries++) {
    try {
      const out = await askAI(
        { system: STORY_SYSTEM, keys: `"title", "lines", "questions"`, effort: "medium", mustHave: ["title", "lines"], maxTokens: 2200 },
        "", [], `Learner's level: ${level}\nWords: ${words.map((w) => `${plain(w.en)} (${w.bn})`).join("; ")}`
      );
      const lines = pairList(out.lines, 12);
      const questions = (Array.isArray(out.questions) ? out.questions : [])
        .map((q) => ({ q: str(q?.q, 200), options: (Array.isArray(q?.options) ? q.options : []).map((o) => str(o, 120)).filter(Boolean), answer: q?.answer }))
        .filter((q) => q.q && q.options.length === 3 && new Set(q.options.map(lower)).size === 3 && [0, 1, 2].includes(q.answer))
        .slice(0, 3);
      const got = { title: str(out.title, 100), lines, questions, used: used(lines) };
      if (lines.length >= 4 && (!best || got.used.length > best.used.length)) best = got;
    } catch (err) {
      if (tries || best) break;
      console.warn("Word story, first try:", err?.message ?? err);
    }
  }
  if (!best) throw busy("Word story", "nothing usable");
  res.json({ ...best, used: best.used.map((w) => w.en), missed: words.filter((w) => !best.used.includes(w)).map((w) => w.en) });
});

vocabulary.post("/users/:id/vocabulary/sentence", async (req, res) => {
  const id = requireUser(req.params.id);
  const word = typeof req.body?.en === "string" ? byWord.get(lower(req.body.en)) : null;
  if (!word) throw new HttpError(400, "শব্দটা তালিকায় নেই");
  const result = await checkUse({ en: plain(word.en), bn: word.bn }, req.body?.sentence);
  res.json({ ...result, xp: result.usedRight && result.correct ? addPracticeXp(id, "sentence") : 0 });
});
