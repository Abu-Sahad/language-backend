// Library routes: basics, grammar, conversations, reading, dictionary,
// pronunciation, word packs, the level roadmap, placement test and the
// writing journal.
import express from "express";
import * as basics from "./data/basics.js";
import { bankTopics } from "./data/bank/index.js";
import { conversations } from "./data/conversations.js";
import { course, placeOf, roadmap, summaryOf, wordsOfStep } from "./data/course.js";
import { days } from "./data/curriculum.js";
import { exampleOf } from "./data/examples.js";
import { grammar } from "./data/grammar.js";
import { lessons } from "./data/lessons/index.js";
import { placement, recommend } from "./data/placement.js";
import { stories } from "./data/reading.js";
import { listening } from "./data/listening.js";
import { verbs } from "./data/starter.js";
import { phraseGroups } from "./data/phrases.js";
import { chatTopics } from "./data/chatTopics.js";
import { checkWriting, prompts } from "./data/writing.js";
import { sounds } from "./data/sounds.js";
import { wordPacks } from "./data/wordPacks.js";
import { levels, PASS_MARK } from "./data/levels.js";
import { bookMap } from "./data/bookMap.js";
import { chapterLevelOf, chapterOfLesson, chapters } from "./data/chapters.js";
import { chapterTests } from "./data/chapterTests.js";
import { warmUps } from "./data/chapterWarmUps.js";
import { referenceById, references } from "./data/references.js";
import {
  addJournalEntry,
  addWordsToDeck,
  deleteJournalEntry,
  journalEntries,
  journalStats,
  markDone,
  savePlacement,
  setStartChapter,
  userExists,
} from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { closeLevel } from "./path.js";

export const library = express.Router();

export const libraryCounts = {
  basics: basics.groups.length + 4, // + alphabet, sounds, numbers, time
  grammar: grammar.length,
  conversations: conversations.length,
  reading: stories.length,
  listening: listening.length,
  phraseGroups: phraseGroups.length,
  phrasebook: phraseGroups.reduce((n, g) => n + g.phrases.length, 0),
  chatTopics: chatTopics.length,
  sounds: sounds.length,
  wordPacks: wordPacks.length,
  packWords: wordPacks.reduce((n, p) => n + p.words.length, 0),
  levels: levels.length,
  chapters: chapters.length,
};

const collections = {
  grammar: { items: grammar, summary: ({ slug, title, titleBn, day, level, area, chapter, summaryBn }) => ({ slug, title, titleBn, day, level, area, chapter, summaryBn }) },
  conversations: {
    items: conversations,
    summary: ({ slug, icon, title, titleBn, day, level, lines }) => ({ slug, icon, title, titleBn, day, level, lines: lines.length }),
  },
  reading: {
    items: stories,
    summary: ({ slug, icon, title, titleBn, level, day, sentences }) => ({
      slug, icon, title, titleBn, level, day,
      words: sentences.reduce((n, [en]) => n + en.split(/\s+/).length, 0),
    }),
  },
};

// List and detail routes for each collection, with neighbours for paging.
for (const [name, { items, summary }] of Object.entries(collections)) {
  library.get(`/${name}`, (_req, res) => res.json(items.map(summary)));
  library.get(`/${name}/:slug`, (req, res) => {
    const i = items.findIndex((t) => t.slug === req.params.slug);
    if (i < 0) throw new HttpError(404, "পাওয়া যায়নি (not found)");
    res.json({
      ...items[i],
      ...(name === "grammar" ? { lesson: lessons.get(items[i].slug) ?? null } : {}),
      prev: i > 0 ? summary(items[i - 1]) : null,
      next: i < items.length - 1 ? summary(items[i + 1]) : null,
    });
  });
}

/** `drills`: the words of each section, one by one, for the recall practice. */
const basicsPage = {
  ...basics,
  drills: Object.fromEntries([...wordsOfStep].filter(([step]) => step.startsWith("basics:")).map(([step, words]) => [step.slice("basics:".length), words])),
};
library.get("/basics", (_req, res) => res.json(basicsPage));
library.get("/phrases", (_req, res) => res.json(phraseGroups));

// ---------- Pronunciation & word packs ----------

const soundSummary = ({ id, icon, title, titleBn, level }) => ({ id, icon, title, titleBn, level });
library.get("/sounds", (_req, res) => res.json(sounds.map(soundSummary)));
library.get("/sounds/:id", (req, res) => {
  const i = sounds.findIndex((s) => s.id === req.params.id);
  if (i < 0) throw new HttpError(404, "পাওয়া যায়নি (not found)");
  res.json({
    ...sounds[i],
    prev: i > 0 ? soundSummary(sounds[i - 1]) : null,
    next: i < sounds.length - 1 ? soundSummary(sounds[i + 1]) : null,
  });
});

library.get("/wordpacks", (_req, res) => res.json(wordPacks));

// ---------- The course ----------

library.get("/levels", (_req, res) => res.json(roadmap));

library.get("/chapters/:n", (req, res) => {
  const i = course.findIndex((c) => String(c.n) === req.params.n);
  if (i < 0) throw new HttpError(404, "এই অধ্যায়টা নেই (chapter not found)");
  const { check: _check, refs, ...c } = course[i];
  const level = levels[c.level];
  res.json({
    ...c,
    levelCode: level.code,
    levelTitleBn: level.titleBn,
    lastInLevel: course[i + 1]?.level !== c.level,
    refs: refs.map(([id, units]) => {
      const { title, by, unitBn, whyBn, bd } = referenceById.get(id);
      return { id, title, by, bd: !!bd, whyBn, units: units ? `${unitBn} ${bd ? units.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : units}` : null };
    }),
    warmUp: warmUps.get(c.n) ?? null,
    test: chapterTests.get(c.n),
    prev: i > 0 ? summaryOf(course[i - 1]) : null,
    next: i < course.length - 1 ? summaryOf(course[i + 1]) : null,
  });
});

// ---------- Books ----------

/** Every book the course follows; a syllabus book with the first and the last chapter that cites it. */
const bookList = references.map((r) => {
  const cited = r.kind === "syllabus" ? chapters.filter((c) => c.refs.some(([id]) => id === r.id)).map((c) => c.n) : [];
  return { ...r, chapters: cited.length ? [cited[0], cited.at(-1)] : null };
});
library.get("/references", (_req, res) => res.json(bookList));

/** The three starter books unit by unit, with the lessons here that teach each unit. */
const starterBooks = Object.entries(bookMap).map(([id, { units, rows }]) => {
  const { title, by, whyBn } = referenceById.get(id);
  return {
    id,
    title,
    by,
    whyBn,
    units,
    rows: rows.map((r) => ({
      units: r.label,
      lessons: r.lessons.map((l) => placeOf(...l.split(":"))),
    })),
  };
});
library.get("/books", (_req, res) => res.json(starterBooks));

/** The levels words are sorted in; the roadmap's seven levels map onto them (B1− is B1). */
export const WORD_LEVELS = ["Starter", "A1", "A2", "B1", "B2", "C1"];
const ROADMAP_TO_WORD = [0, 1, 2, 3, 3, 4, 5];

/**
 * Every word on the site in one searchable list. `level` (an index in
 * WORD_LEVELS) is the easiest place that teaches the word, `topic` that place.
 */
export const wordTopics = [];
export const dictionary = (() => {
  const seen = new Map();
  const add = (en, bn, tag, topic, { day = null, pos = null } = {}) => {
    const key = en.toLowerCase();
    const has = seen.get(key);
    if (!has) return seen.set(key, { en, bn, tags: [tag], day, level: topic.level, topic: topic.id, pos });
    if (!has.tags.includes(tag)) has.tags.push(tag);
    if (topic.level < has.level) Object.assign(has, { level: topic.level, topic: topic.id });
  };
  const topicOf = (id, icon, titleBn, level) => {
    let topic = wordTopics.find((t) => t.id === id);
    if (!topic) wordTopics.push((topic = { id, icon, titleBn, level }));
    return topic;
  };
  for (const d of days) {
    if (d.type !== "lesson") continue;
    const level = ROADMAP_TO_WORD[chapters[chapterOfLesson(d.day) - 1].level];
    const topic = topicOf(`lessons-${level}`, "📖", "পাঠের শব্দ", level);
    for (const w of d.words) add(w.en, w.bn, `পাঠ ${d.day.toLocaleString("bn-BD")}`, topic, { day: d.day });
  }
  for (const v of verbs) add(v.present, v.bn, "Verb", topicOf("verbs", "⚡", "১০০টা জরুরি verb", 1), { pos: "v" });
  for (const g of basics.groups) {
    const topic = topicOf(`basics-${g.id}`, g.icon, g.title, ROADMAP_TO_WORD[chapterLevelOf("basics", g.id) ?? 0]);
    for (const [en, bn] of g.words) add(en, bn, g.title, topic);
  }
  for (const p of wordPacks) {
    const topic = topicOf(`pack-${p.id}`, p.icon, p.titleBn, WORD_LEVELS.indexOf(p.level));
    for (const w of p.words) add(w.en, w.bn, `${p.level} · ${p.titleBn}`, topic);
  }
  for (const t of bankTopics) {
    const topic = topicOf(`bank-${t.id}`, t.icon, t.titleBn, WORD_LEVELS.indexOf(t.level));
    for (const w of t.words) add(w.en, w.bn, `${t.level} · ${t.titleBn}`, topic, { pos: w.pos });
  }
  return [...seen.values()].sort((a, b) => a.en.localeCompare(b.en));
})();
export const verbPast = new Map(verbs.map((v) => [v.present.toLowerCase(), v.past]));

library.get("/dictionary", (_req, res) => {
  res.json(dictionary.map(({ en, bn, tags, day }) => ({ en, bn, tags, day })).map((w) => ({ ...w, past: verbPast.get(w.en.toLowerCase()) ?? null, example: exampleOf(w) })));
});

// ---------- Placement test ----------

library.get("/placement", (_req, res) => {
  res.json(placement.map(({ section, q, options }) => ({ section, q, options })));
});

library.post("/placement", (req, res) => {
  const { answers, userId } = req.body ?? {};
  if (!Array.isArray(answers) || answers.length !== placement.length) {
    throw new HttpError(400, `answers must list ${placement.length} choices`);
  }
  const correct = placement.map((p) => p.answer);
  const score = answers.filter((a, i) => a === correct[i]).length;
  const advice = recommend(score);
  if (typeof userId === "string" && userExists(userId)) {
    savePlacement(userId, score);
    setStartChapter(userId, advice.chapter, { untouched: true });
  }
  res.json({ score, total: placement.length, correct, ...advice });
});

// ---------- Writing ----------

const knownWords = dictionary.flatMap((w) => w.en.toLowerCase().split(/[\s/]+/));

function readText(body) {
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (text.length < 1 || text.length > 5000) throw new HttpError(400, "লেখা ১ থেকে ৫০০০ অক্ষরের মধ্যে হতে হবে");
  return text;
}

library.get("/writing/prompts", (_req, res) => res.json(prompts));

library.post("/writing/check", (req, res) => {
  res.json(checkWriting(readText(req.body), knownWords));
});

library.get("/users/:id/journal", (req, res) => {
  const id = requireUser(req.params.id);
  res.json({ entries: journalEntries(id), stats: journalStats(id) });
});

library.post("/users/:id/journal", (req, res) => {
  const id = requireUser(req.params.id);
  const text = readText(req.body);
  const prompt = typeof req.body.prompt === "string" ? req.body.prompt.slice(0, 300) : "";
  const check = checkWriting(text, knownWords);
  const { id: entryId, xp } = addJournalEntry(id, prompt, text, check.words);
  res.status(201).json({ id: entryId, xp, check });
});

library.delete("/users/:id/journal/:entryId", (req, res) => {
  const id = requireUser(req.params.id);
  if (!deleteJournalEntry(id, Number(req.params.entryId))) throw new HttpError(404, "লেখাটা পাওয়া যায়নি");
  res.status(204).end();
});

// ---------- Finished lessons ----------

const doneKinds = {
  grammar: new Set(grammar.map((g) => g.slug)),
  reading: new Set(stories.map((s) => s.slug)),
  conversation: new Set(conversations.map((c) => c.slug)),
  basics: new Set(["alphabet", "phonics-rules", "numbers", "time", ...basics.groups.map((g) => g.id)]),
  sounds: new Set(sounds.map((s) => s.id)),
  words: new Set(wordPacks.map((p) => p.id)),
  phrases: new Set(phraseGroups.map((g) => g.id)),
  level: new Set(levels.map((l) => String(l.id))),
  chapter: new Set(chapters.map((c) => String(c.n))),
  /** The talking and writing page of a chapter. */
  speak: new Set(chapters.map((c) => String(c.n))),
  exercise: new Set(days.map((d) => `day-${d.day}`)),
};

library.post("/users/:id/done", (req, res) => {
  const id = requireUser(req.params.id);
  const { kind, slug, score, total } = req.body ?? {};
  if (!doneKinds[kind]?.has(slug)) throw new HttpError(400, "unknown lesson");
  if (kind === "level" && !(Number.isInteger(score) && score >= PASS_MARK)) {
    throw new HttpError(400, `লেভেল পার হতে অন্তত ${PASS_MARK.toLocaleString("bn-BD")}টা সঠিক লাগবে`);
  }
  if (kind === "chapter") {
    const test = chapterTests.get(Number(slug));
    if (!Number.isInteger(score) || total !== test.questions.length || score < test.pass) {
      throw new HttpError(400, `অধ্যায় শেষ করতে অন্তত ${test.pass.toLocaleString("bn-BD")}টা সঠিক লাগবে`);
    }
  }
  const okScore = Number.isInteger(score) && Number.isInteger(total) && score >= 0 && score <= total && total <= 100;
  if (kind === "level") closeLevel(id, Number(slug));
  const xp = markDone(id, kind, slug, okScore ? score : null, okScore ? total : null);
  // The words of a finished pack or basics section join the spaced revision.
  const words = wordsOfStep.get(`${kind}:${slug}`);
  if (words) addWordsToDeck(id, words, { learnt: true });
  res.json({ xp });
});
