// Library routes: basics, grammar, conversations, reading, dictionary,
// pronunciation, word packs, the level roadmap, placement test and the
// writing journal.
import express from "express";
import * as basics from "./data/basics.js";
import { conversations } from "./data/conversations.js";
import { days } from "./data/curriculum.js";
import { grammar } from "./data/grammar.js";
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
import {
  addJournalEntry,
  deleteJournalEntry,
  journalEntries,
  journalStats,
  markDone,
  savePlacement,
  userExists,
} from "./db.js";
import { HttpError, requireUser } from "./http.js";

export const library = express.Router();

export const libraryCounts = {
  grammar: grammar.length,
  conversations: conversations.length,
  reading: stories.length,
  listening: listening.length,
  phrasebook: phraseGroups.reduce((n, g) => n + g.phrases.length, 0),
  chatTopics: chatTopics.length,
  sounds: sounds.length,
  wordPacks: wordPacks.length,
  packWords: wordPacks.reduce((n, p) => n + p.words.length, 0),
  levels: levels.length,
};

const collections = {
  grammar: { items: grammar, summary: ({ slug, title, titleBn, day, level, summaryBn }) => ({ slug, title, titleBn, day, level, summaryBn }) },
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
      prev: i > 0 ? summary(items[i - 1]) : null,
      next: i < items.length - 1 ? summary(items[i + 1]) : null,
    });
  });
}

library.get("/basics", (_req, res) => res.json(basics));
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

// ---------- Level roadmap ----------

const basicsLabels = {
  alphabet: ["A–Z বর্ণমালা", "/basics#alphabet"],
  "phonics-rules": ["উচ্চারণের নিয়ম (Phonics)", "/basics#phonics"],
  numbers: ["সংখ্যা", "/basics#numbers"],
  time: ["দিন, মাস ও সময়", "/basics#time"],
  ...Object.fromEntries(basics.groups.map((g) => [g.id, [`রোজকার শব্দ: ${g.title}`, "/basics#words"]])),
};
const freeChat = { id: "free", title: "Free talk", titleBn: "যেকোনো বিষয়ে কথা (AI)" };

/** Turns a roadmap step into a link with a label; throws on a broken reference. */
function resolveStep(step) {
  const find = (list, key, slug) => {
    const item = list.find((x) => x[key] === slug);
    if (!item) throw new Error(`levels.js: unknown ${step.kind} "${slug}"`);
    return item;
  };
  switch (step.kind) {
    case "basics": {
      const entry = basicsLabels[step.slug];
      if (!entry) throw new Error(`levels.js: unknown basics "${step.slug}"`);
      return { kind: "basics", slug: step.slug, label: entry[0], href: entry[1] };
    }
    case "grammar": {
      const g = find(grammar, "slug", step.slug);
      return { kind: "grammar", slug: g.slug, label: g.title, labelBn: g.titleBn, href: `/grammar/${g.slug}` };
    }
    case "reading": {
      const r = find(stories, "slug", step.slug);
      return { kind: "reading", slug: r.slug, label: r.title, labelBn: r.titleBn, href: `/reading/${r.slug}` };
    }
    case "conversation": {
      const c = find(conversations, "slug", step.slug);
      return { kind: "conversation", slug: c.slug, label: c.title, labelBn: c.titleBn, href: `/conversations/${c.slug}` };
    }
    case "sounds": {
      const s = find(sounds, "id", step.slug);
      return { kind: "sounds", slug: s.id, label: s.title, labelBn: s.titleBn, href: `/sounds/${s.id}` };
    }
    case "words": {
      const p = find(wordPacks, "id", step.slug);
      return { kind: "words", slug: p.id, label: p.title, labelBn: `${p.titleBn} (${p.words.length} শব্দ)`, href: `/vocab/${p.id}` };
    }
    case "chat": {
      const t = step.slug === "free" ? freeChat : find(chatTopics, "id", step.slug);
      return { kind: "chat", slug: t.id, label: t.title, labelBn: t.titleBn, href: `/chat?topic=${t.id}` };
    }
    case "plan": {
      const [from, to] = step.days;
      return { kind: "plan", days: step.days, label: `45-day plan: Day ${from}–${to}`, labelBn: "প্রতিদিনের পাঠ", href: `/day/${from}` };
    }
    case "page":
      return { kind: "page", label: step.label, href: step.href };
    default:
      throw new Error(`levels.js: unknown step kind "${step.kind}"`);
  }
}

const roadmap = levels.map((l) => ({ ...l, steps: l.steps.map(resolveStep), passMark: PASS_MARK }));
library.get("/levels", (_req, res) => res.json(roadmap));

// Every word on the site in one searchable list.
export const dictionary = (() => {
  const seen = new Map();
  const add = (en, bn, tag, day = null) => {
    const key = en.toLowerCase();
    if (!seen.has(key)) seen.set(key, { en, bn, tags: [tag], day });
    else if (!seen.get(key).tags.includes(tag)) seen.get(key).tags.push(tag);
  };
  for (const d of days) {
    if (d.type !== "lesson") continue;
    for (const w of d.words) add(w.en, w.bn, `Day ${d.day}`, d.day);
  }
  for (const v of verbs) add(v.present, v.bn, "Verb");
  for (const g of basics.groups) for (const [en, bn] of g.words) add(en, bn, g.title);
  for (const p of wordPacks) for (const w of p.words) add(w.en, w.bn, `${p.level} · ${p.titleBn}`);
  return [...seen.values()].sort((a, b) => a.en.localeCompare(b.en));
})();
export const verbPast = new Map(verbs.map((v) => [v.present.toLowerCase(), v.past]));

library.get("/dictionary", (_req, res) => {
  res.json(dictionary.map((w) => ({ ...w, past: verbPast.get(w.en.toLowerCase()) ?? null })));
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
  if (typeof userId === "string" && userExists(userId)) savePlacement(userId, score);
  res.json({ score, total: placement.length, correct, ...recommend(score) });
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
  level: new Set(levels.map((l) => String(l.id))),
  exercise: new Set(days.map((d) => `day-${d.day}`)),
};

library.post("/users/:id/done", (req, res) => {
  const id = requireUser(req.params.id);
  const { kind, slug, score, total } = req.body ?? {};
  if (!doneKinds[kind]?.has(slug)) throw new HttpError(400, "unknown lesson");
  if (kind === "level" && !(Number.isInteger(score) && score >= PASS_MARK)) {
    throw new HttpError(400, `লেভেল পার হতে অন্তত ${PASS_MARK.toLocaleString("bn-BD")}টা সঠিক লাগবে`);
  }
  const okScore = Number.isInteger(score) && Number.isInteger(total) && score >= 0 && score <= total && total <= 100;
  res.json({ xp: markDone(id, kind, slug, okScore ? score : null, okScore ? total : null) });
});
