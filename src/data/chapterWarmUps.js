// The warm-up at the start of each chapter: a word and a sentence to say from
// the Bangla, and a question, from the chapters 1, 2, 4 and 8 places back. So
// every chapter returns four times after its own test, with something else each
// time (its "turn"). Nothing is graded; a wrong answer links to the lesson.

import { chapters } from "./chapters.js";
import { placeOf } from "./course.js";
import { grammar } from "./grammar.js";
import { practice } from "./practice.js";
import { wordPacks } from "./wordPacks.js";

const BACK = [1, 2, 4, 8, 3]; // 3 fills in while there is no chapter 8 places back
const VISITS = 4;

const topicOf = new Map(grammar.map((g) => [g.slug, g]));
const packOf = new Map(wordPacks.map((p) => [p.id, p]));
const slugs = (c, kind) => c.steps.filter((s) => s.kind === kind).map((s) => s.slug);

/** Questions a chapter can come back with: the last ones of its grammar topics first (its test uses the first ones). */
function questionsOf(c) {
  const topics = slugs(c, "grammar");
  if (!topics.length) {
    const from = { href: `/chapter/${c.n}`, label: c.titleBn };
    return c.check.toReversed().map(([q, options, answer, whyBn]) => ({ q, options, answer, whyBn, from }));
  }
  const out = [];
  const longest = Math.max(...topics.map((t) => practice[t].length));
  for (let back = 1; back <= longest; back++) {
    for (const slug of topics) {
      const k = practice[slug].length - back;
      if (k < 0) continue;
      const [q, options, answer, whyBn] = practice[slug][k];
      out.push({ item: `p-${slug}-${k}`, q, options, answer, whyBn, from: { href: placeOf("grammar", slug).href, label: topicOf.get(slug).title } });
    }
  }
  return out;
}

/** One of the chapter's sentence patterns, filled in: another pattern and other words on every turn. */
function sentenceOf(c, turn) {
  const which = turn % c.frames.length;
  const f = c.frames[which];
  const word = which + Math.floor(turn / c.frames.length);
  const fill = (text, side) => text.replace(/\{(\d)\}/g, (_, s) => f.slots[s][word % f.slots[s].length][side]);
  const en = fill(f.en, 0);
  return { bn: fill(f.bn, 1), en: en[0].toUpperCase() + en.slice(1), chapter: c.n };
}

/** One word of the chapter's packs, or nothing if it has none. */
function wordOf(c, turn) {
  const words = slugs(c, "words").flatMap((id) => packOf.get(id).words);
  if (!words.length) return [];
  const { en, bn } = words[(turn * Math.ceil(words.length / BACK.length)) % words.length];
  return [{ bn, en, chapter: c.n }];
}

function build(n) {
  const visits = BACK.map((back, turn) => ({ c: chapters[n - 1 - back], turn }))
    .filter((v) => v.c)
    .slice(0, VISITS);
  // Chapters 2 and 3 have too little behind them: the chapter before them comes back more than once.
  for (let turn = BACK.length; visits.length < 3; turn++) visits.push({ c: visits[0].c, turn });
  const pick = ({ c, turn }) => {
    const pool = questionsOf(c);
    return pool[turn % pool.length];
  };
  return {
    say: [...visits.flatMap((v) => wordOf(v.c, v.turn)), ...visits.map((v) => sentenceOf(v.c, v.turn))],
    questions: visits.map(pick),
  };
}

/** Chapter number → { say, questions }. Chapter 1 has none. */
export const warmUps = new Map(chapters.slice(1).map((c) => [c.n, build(c.n)]));
