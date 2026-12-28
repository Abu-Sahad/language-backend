// The course as the site shows it: every chapter with its steps turned into
// links, and the roadmap of levels with their chapters. A step that points at
// something that doesn't exist stops the server.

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

const basicsLabels = {
  alphabet: ["A–Z বর্ণমালা", "/basics#alphabet"],
  "phonics-rules": ["উচ্চারণের নিয়ম (Phonics)", "/basics#phonics"],
  numbers: ["সংখ্যা", "/basics#numbers"],
  time: ["দিন, মাস ও সময়", "/basics#time"],
  ...Object.fromEntries(basics.groups.map((g) => [g.id, [`রোজকার শব্দ: ${g.title}`, `/basics#w-${g.id}`]])),
};
const bn = (n) => n.toLocaleString("bn-BD");
const freeChat = { id: "free", title: "Free talk", titleBn: "যেকোনো বিষয়ে কথা (AI)" };

/** Turns a chapter step into a link with a label; throws on a broken reference. */
export function resolveStep(step) {
  const find = (list, key, slug) => {
    const item = list.find((x) => x[key] === slug);
    if (!item) throw new Error(`chapters: unknown ${step.kind} "${slug}"`);
    return item;
  };
  switch (step.kind) {
    case "basics": {
      const entry = basicsLabels[step.slug];
      if (!entry) throw new Error(`chapters: unknown basics "${step.slug}"`);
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
      return { kind: "words", slug: p.id, label: p.title, labelBn: `${p.titleBn} (${bn(p.words.length)}টা শব্দ)`, href: `/vocab/${p.id}` };
    }
    case "listening": {
      const x = find(listening, "id", step.slug);
      return { kind: "listening", slug: x.id, label: x.title, labelBn: x.titleBn, href: `/listening/${x.id}` };
    }
    case "phrases": {
      const p = find(phraseGroups, "id", step.slug);
      return { kind: "phrases", slug: p.id, label: p.title, labelBn: `${p.titleBn} (${bn(p.phrases.length)}টা বাক্য)`, href: `/phrases#pg-${p.id}` };
    }
    case "scenario": {
      const s = scenarioById.get(step.slug);
      if (!s) throw new Error(`chapters: unknown scenario "${step.slug}"`);
      return { kind: "scenario", slug: s.id, label: "Role-play (AI)", labelBn: s.titleBn, href: `/partner?scenario=${s.id}` };
    }
    case "chat": {
      const t = step.slug === "free" ? freeChat : find(chatTopics, "id", step.slug);
      return { kind: "chat", slug: t.id, label: t.title, labelBn: t.titleBn, href: `/chat?topic=${t.id}` };
    }
    case "plan": {
      const [from, to] = step.days;
      const label = from === to ? `Lesson ${from}: ${days[from - 1].title}` : `Lessons ${from}–${to}`;
      const labelBn = from === to ? days[from - 1].titleBn : `পাঠ ${from.toLocaleString("bn-BD")}–${to.toLocaleString("bn-BD")}: শব্দ, বাক্য, অনুশীলন`;
      return { kind: "plan", days: step.days, label, labelBn, href: `/lesson/${from}` };
    }
    case "page":
      return { kind: "page", label: step.label, labelBn: step.labelBn, href: step.href };
    default:
      throw new Error(`chapters: unknown step kind "${step.kind}"`);
  }
}

/** The chapters in order, each step a link. */
export const course = chapters.map((c) => ({ ...c, steps: c.steps.map(resolveStep) }));

/** What lists and neighbours need of a chapter. */
export const summaryOf = (c) => ({ n: c.n, level: c.level, icon: c.icon, title: c.title, titleBn: c.titleBn, goalBn: c.goalBn });

/** The levels, each with its chapters. */
export const roadmap = levels.map(({ steps: _steps, chapters: _chapters, ...l }) => ({
  ...l,
  chapters: course.filter((c) => c.level === l.id).map((c) => ({ ...summaryOf(c), steps: c.steps })),
  passMark: PASS_MARK,
}));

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
