// The course as the site shows it: every chapter with its lessons in study
// order, each a numbered page of the chapter (/chapter/6/3), then what there is
// to say and write (/chapter/6/speak) and the test (/chapter/6/test). A step
// that points at something that doesn't exist stops the server.

import * as basics from "./basics.js";
import { chapters } from "./chapters.js";
import { chatTopics } from "./chatTopics.js";
import { conversations } from "./conversations.js";
import { days } from "./curriculum.js";
import { grammar } from "./grammar.js";
import { levels, PASS_MARK } from "./levels.js";
import { listening } from "./listening.js";
import { phraseGroups } from "./phrases.js";
import { stories } from "./reading.js";
import { scenarioById } from "./scenarios.js";
import { sounds } from "./sounds.js";
import { wordPacks } from "./wordPacks.js";

/** Minutes a lesson takes. A full lesson ("plan"): 10 for its words, 20 for the rest. */
export const MINUTES = { basics: 10, grammar: 15, plan: 30, words: 10, phrases: 5, sounds: 5, reading: 6, listening: 5, conversation: 6 };

// ---------- Names ----------

const BASICS = {
  alphabet: ["The letters A–Z", "A–Z বর্ণমালা"],
  "phonics-rules": ["Letters that work together", "অক্ষর জোড়া লাগলে কেমন শোনায়"],
  numbers: ["Numbers", "সংখ্যা"],
  time: ["Days, months and the clock", "দিন, মাস আর ঘড়ির সময়"],
};
const BASICS_EN = {
  greetings: "Greetings and good manners",
  survival: "Words to get by",
  family: "Family",
  colors: "Colours",
  shopping: "At a shop",
  jobs: "Jobs",
  actions: "Everyday verbs",
  home: "Things at home",
  food: "Food",
  places: "Places",
  body: "The body",
  adjectives: "Describing words",
};
for (const g of basics.groups) {
  if (!BASICS_EN[g.id]) throw new Error(`course: no English name for basics "${g.id}"`);
  BASICS[g.id] = [BASICS_EN[g.id], g.title];
}

const named = (key, list) => {
  const found = new Map(list.map((x) => [x[key], [x.title, x.titleBn]]));
  return (slug) => found.get(slug);
};
/** [English, Bangla] name of a lesson, by kind. */
const NAMES = {
  basics: (slug) => BASICS[slug],
  grammar: named("slug", grammar),
  reading: named("slug", stories),
  conversation: named("slug", conversations),
  listening: named("id", listening),
  sounds: named("id", sounds),
  words: named("id", wordPacks),
  phrases: named("id", phraseGroups),
  chat: named("id", [{ id: "free", title: "Free talk", titleBn: "যেকোনো বিষয়ে কথা" }, ...chatTopics]),
  scenario: (slug) => (scenarioById.has(slug) ? ["Role-play", scenarioById.get(slug).titleBn] : undefined),
};
function namesOf({ kind, slug }) {
  const names = NAMES[kind]?.(slug);
  if (!names) throw new Error(`chapters: unknown ${kind} "${slug}"`);
  return { label: names[0], labelBn: names[1] };
}
const lesson = (s) => ({ kind: s.kind, slug: s.slug, ...namesOf(s), minutes: MINUTES[s.kind] });
/** A full lesson: talk, rule, words and practice of one of the 45. `review`: it brings back the ones before it. */
const fullLesson = (d) => ({ kind: "plan", slug: String(d.day), label: d.title, labelBn: d.titleBn, minutes: MINUTES.plan, ...(d.type === "lesson" ? {} : { review: true }) });

// ---------- The order inside a chapter ----------

const TALK = new Set(["chat", "scenario", "page"]);
const topicDay = new Map(grammar.map((g) => [g.slug, g.day]));

/** Takes from the lists in turn until all are empty. */
function inTurn(...lists) {
  const out = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

/**
 * A rule, then words or a sound, then the next rule…; after them the stories
 * and talks that use it all, and last the review lesson if there is one. A full
 * lesson comes right after the rules it practises. A chapter with fewer than
 * two rules keeps the order it is written in.
 */
function inStudyOrder(steps) {
  const of = (...kinds) => steps.filter((s) => kinds.includes(s.kind)).map(lesson);
  const [from, to] = steps.find((s) => s.kind === "plan")?.days ?? [1, 0];
  const full = days.slice(from - 1, to);
  const plain = full.filter((d) => d.type === "lesson");
  const waiting = of("grammar");
  if (waiting.length + full.length < 2) return steps.map((s) => (s.kind === "plan" ? fullLesson(full[0]) : lesson(s)));

  const rules = [];
  plain.forEach((d, i) => {
    const own = waiting.findLastIndex((t) => topicDay.get(t.slug) === d.day);
    // A lesson without a rule of its own: one of the rules no later lesson waits for goes before it.
    const free = waiting.length > 0 && !plain.slice(i + 1).some((x) => topicDay.get(waiting[0].slug) === x.day);
    rules.push(...waiting.splice(0, own >= 0 ? own + 1 : free ? 1 : 0), fullLesson(d));
  });
  rules.push(...waiting);

  const side = inTurn(of("words"), of("sounds", "phrases"));
  const out = [];
  rules.forEach((r, i) => {
    out.push(r, ...side.slice(Math.round((i * side.length) / rules.length), Math.round(((i + 1) * side.length) / rules.length)));
  });
  return [...out, ...inTurn(of("reading"), of("listening"), of("conversation")), ...full.filter((d) => d.type !== "lesson").map(fullLesson)];
}

/** What a chapter has besides its lessons: talks with the AI, a role-play, a page to use. */
const liveLink = (s) =>
  s.kind === "page" ? { kind: "page", label: s.label, labelBn: s.labelBn, href: s.href } : { kind: s.kind, slug: s.slug, ...namesOf(s), href: s.kind === "chat" ? `/chat?topic=${s.slug}` : `/partner?scenario=${s.slug}` };

/** The chapters in order; `steps` are the lessons, each with its page, `live` the talks with the AI. */
export const course = chapters.map((c) => ({
  ...c,
  steps: inStudyOrder(c.steps.filter((s) => !TALK.has(s.kind))).map((s, i) => ({ ...s, href: `/chapter/${c.n}/${i + 1}` })),
  live: c.steps.filter((s) => TALK.has(s.kind)).map(liveLink),
}));

const places = new Map(course.flatMap((c) => c.steps.map((s) => [`${s.kind}:${s.slug}`, { ...s, chapter: c.n }])));
/** A lesson with its chapter and its page: ("grammar", "be-verb"), ("plan", 4). */
export function placeOf(kind, slug) {
  const place = places.get(`${kind}:${slug}`);
  if (!place) throw new Error(`course: no lesson ${kind}:${slug}`);
  return place;
}

/** What lists and neighbours need of a chapter. */
export const summaryOf = (c) => ({ n: c.n, level: c.level, icon: c.icon, title: c.title, titleBn: c.titleBn, goalBn: c.goalBn });

/** The levels, each with its chapters. */
export const roadmap = levels.map(({ steps: _steps, chapters: _chapters, ...l }) => ({
  ...l,
  chapters: course.filter((c) => c.level === l.id).map((c) => ({ ...summaryOf(c), steps: c.steps })),
  passMark: PASS_MARK,
}));

// ---------- Words ----------

/** "big / small" = "বড় / ছোট" are two words to learn; "Hello / Hi" = "হ্যালো" is one word with two forms. */
const pairs = (list) =>
  list.flatMap(([en, bn]) => {
    const ens = en.replace(/\s*\(.*\)/, "").split(" / ");
    const bns = bn.split(" / ");
    return ens.length === bns.length ? ens.map((e, i) => ({ en: e, bn: bns[i] })) : [{ en: ens.join(" / "), bn }];
  });
const wordLists = [
  ...wordPacks.map((p) => [`words:${p.id}`, p.titleBn, p.words.map(({ en, bn }) => ({ en, bn }))]),
  ...basics.groups.map((g) => [`basics:${g.id}`, g.title, pairs(g.words)]),
  ["basics:numbers", "সংখ্যা", pairs(basics.numbers.map((n) => [n.en, n.bn]))],
  ["basics:time", "দিন ও মাস", pairs([...basics.days, ...basics.months])],
];
/** The new words of a word pack or basics section, for the revision deck: "kind:slug" → [{ en, bn }]. */
export const wordsOfStep = new Map(wordLists.map(([step, , words]) => [step, words]));
/** The Bangla name of the list a word was learnt from (the first one that has it). */
export const listOfWord = new Map(wordLists.toReversed().flatMap(([, name, words]) => words.map((w) => [w.en.toLowerCase(), name])));
