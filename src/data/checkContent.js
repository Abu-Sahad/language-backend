// Startup check for the library content: every id is unique, every line has
// both languages, every question's answer points at an option, every word of a
// pack has its example, every chapter links to content that exists, everything
// is in a chapter, and no unit of the three starter books is left out. A
// mistake here stops the server instead of showing a broken page to learners.

import { chatTopics } from "./chatTopics.js";
import { conversations } from "./conversations.js";
import { LEVEL_RANK } from "./levelOrder.js";
import * as basics from "./basics.js";
import { checkBank } from "./bank/index.js";
import { bookMap } from "./bookMap.js";
import { chapterOf, chapters } from "./chapters.js";
import { chapterTests } from "./chapterTests.js";
import { warmUps } from "./chapterWarmUps.js";
import { days } from "./curriculum.js";
import { grammar } from "./grammar.js";
import { listening } from "./listening.js";
import { practice } from "./practice.js";
import { referenceById } from "./references.js";
import { sounds } from "./sounds.js";
import { phraseGroups } from "./phrases.js";
import { stories } from "./reading.js";
import { scenarios } from "./scenarios.js";
import { verbs } from "./starter.js";
import { packExamples, wordPacks } from "./wordPacks.js";
import { prompts } from "./writing.js";

function unique(name, items, key) {
  const seen = new Set();
  for (const x of items) {
    const k = x[key];
    if (!k) throw new Error(`${name}: item without ${key}`);
    if (seen.has(k)) throw new Error(`${name}: duplicate ${key} "${k}"`);
    seen.add(k);
  }
  return seen;
}

const filled = (s) => typeof s === "string" && s.trim().length > 0;
/** The word stands in the sentence exactly as it is, so the drill can hide it and take it back. */
const hasWord = (sentence, word) => new RegExp(`(?<![a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z])`, "i").test(sentence);

function checkQuestions(name, questions) {
  questions.forEach((q, i) => {
    const ok =
      filled(q.q) &&
      Array.isArray(q.options) &&
      new Set(q.options).size === q.options.length &&
      Number.isInteger(q.answer) &&
      q.answer >= 0 &&
      q.answer < q.options.length;
    if (!ok) throw new Error(`${name} q${i + 1}: bad question`);
  });
}

export function checkContent() {
  checkBank(hasWord);
  const ids = {
    reading: unique("reading", stories, "slug"),
    conversation: unique("conversations", conversations, "slug"),
    words: unique("word packs", wordPacks, "id"),
    chat: unique("chat topics", chatTopics, "id").add("free"), // "free" = open AI chat (chat.js)
  };
  unique("phrase groups", phraseGroups, "id");
  unique("scenarios", scenarios, "id");
  unique("writing prompts", prompts, "en");

  for (const s of stories) {
    if (!(s.level in LEVEL_RANK)) throw new Error(`reading ${s.slug}: bad level`);
    for (const [en, bn] of s.sentences) if (!filled(en) || !filled(bn)) throw new Error(`reading ${s.slug}: empty sentence`);
    checkQuestions(`reading ${s.slug}`, s.questions);
  }
  for (const c of conversations) {
    if (!(c.level in LEVEL_RANK)) throw new Error(`conversation ${c.slug}: bad level`);
    for (const [who, en, bn] of c.lines) {
      if (!c.roles[who]) throw new Error(`conversation ${c.slug}: unknown role ${who}`);
      if (!filled(en) || !filled(bn)) throw new Error(`conversation ${c.slug}: empty line`);
    }
  }
  for (const p of wordPacks) {
    if (!(p.level in LEVEL_RANK)) throw new Error(`word pack ${p.id}: bad level`);
    for (const w of p.words) {
      if (!filled(w.en) || !filled(w.bn)) throw new Error(`word pack ${p.id}: bad word`);
      if (!filled(w.example) || !hasWord(w.example, w.en)) throw new Error(`word pack ${p.id}: "${w.en}" needs an example with the word in it`);
    }
    const stray = [...packExamples.get(p.id).keys()].find((en) => !p.words.some((w) => w.en === en));
    if (stray) throw new Error(`word pack ${p.id}: an example for "${stray}", which is not in the pack`);
  }
  for (const g of basics.groups) {
    if (!filled(g.introBn) || !filled(g.taskBn)) throw new Error(`basics ${g.id}: needs an intro and a task`);
    for (const w of g.words) if (w.length !== 3 || !w.every(filled)) throw new Error(`basics ${g.id}: "${w[0]}" needs a meaning and a sentence`);
  }
  for (const v of verbs) if (!hasWord(v.example, v.present) || !hasWord(v.pastExample, v.past)) throw new Error(`verb "${v.present}": both forms need a sentence with them`);
  for (const id of packExamples.keys()) if (!ids.words.has(id)) throw new Error(`examples for an unknown word pack "${id}"`);
  for (const g of phraseGroups) for (const [en, bn] of g.phrases) if (!filled(en) || !filled(bn)) throw new Error(`phrases ${g.id}: empty phrase`);
  for (const t of chatTopics) {
    if (!t.steps?.length || !t.closing) throw new Error(`chat topic ${t.id}: no steps or closing`);
    for (const st of t.steps) if (!filled(st.ask) || !filled(st.bn) || !st.suggestions?.length || !st.react?.length) throw new Error(`chat topic ${t.id}: bad step`);
  }
  for (const sc of scenarios) if (!sc.plan?.length || !sc.starters?.length || !filled(sc.role)) throw new Error(`scenario ${sc.id}: incomplete`);

  checkChapters(ids);
  checkBookMap();
}

/** The starter books: units 1 to the last in order, each once, taught by lessons that are in a chapter. */
function checkBookMap() {
  for (const [id, { units, rows }] of Object.entries(bookMap)) {
    if (referenceById.get(id)?.kind !== "syllabus") throw new Error(`book map: unknown book "${id}"`);
    const listed = rows.flatMap((r) => r.numbers);
    if (listed.length !== units || listed.some((n, i) => n !== i + 1)) throw new Error(`book map ${id}: units should run from 1 to ${units}, each once`);
    for (const r of rows) {
      if (!r.lessons.length) throw new Error(`book map ${id}, unit ${r.label}: no lesson`);
      for (const l of r.lessons) if (!chapterOf(...l.split(":"))) throw new Error(`book map ${id}, unit ${r.label}: "${l}" is in no chapter`);
    }
  }
}

/** Chapters: known steps, everything on the site taught exactly once, sound frames and tests. */
function checkChapters(ids) {
  const known = {
    ...ids,
    grammar: unique("grammar", grammar, "slug"),
    sounds: unique("sounds", sounds, "id"),
    listening: unique("listening", listening, "id"),
    phrases: new Set(phraseGroups.map((g) => g.id)),
    scenario: new Set(scenarios.map((s) => s.id)),
  };
  const seen = new Map();
  let day = 1;
  for (const c of chapters) {
    const at = `chapter ${c.n}`;
    for (const s of c.steps) {
      if (s.kind === "plan") {
        if (s.days[0] !== day || s.days[1] < s.days[0]) throw new Error(`${at}: lessons should start at ${day}`);
        day = s.days[1] + 1;
        continue;
      }
      if (!s.slug) continue;
      if (known[s.kind] && !known[s.kind].has(s.slug)) throw new Error(`${at}: unknown ${s.kind} "${s.slug}"`);
      const key = `${s.kind}:${s.slug}`;
      if (seen.has(key) && key !== "chat:free") throw new Error(`${at}: ${key} is already in chapter ${seen.get(key)}`);
      seen.set(key, c.n);
    }
    if (![c.titleBn, c.sceneBn, c.goalBn, c.hookBn, c.quote?.en, c.quote?.bn, c.write?.[0], c.write?.[1]].every(filled)) throw new Error(`${at}: missing text`);
    if (!c.frames.length || !c.canDo.length || !c.refs.length || c.talk.some((t) => t.length !== 3 || !t.every(filled))) throw new Error(`${at}: incomplete`);
    for (const [id, units] of c.refs) {
      const r = referenceById.get(id);
      if (!r) throw new Error(`${at}: unknown book "${id}"`);
      if ((r.kind === "syllabus") !== !!units) throw new Error(`${at}: units of "${id}"`);
    }
    const { questions, pass } = chapterTests.get(c.n);
    if (questions.length < 6 || pass < 1) throw new Error(`${at}: test too short (${questions.length})`);
    checkQuestions(at, questions);
    const warmUp = warmUps.get(c.n);
    if (!warmUp) {
      if (c.n > 1) throw new Error(`${at}: no warm-up`);
      continue;
    }
    if (!warmUp.say.every((x) => filled(x.en) && filled(x.bn))) throw new Error(`${at}: empty line in the warm-up`);
    checkQuestions(`${at} warm-up`, warmUp.questions);
  }
  if (day !== days.length + 1) throw new Error(`chapters: lessons end at ${day - 1}`);
  for (const kind of ["grammar", "sounds", "listening", "reading", "conversation", "words"]) {
    for (const slug of known[kind]) if (!seen.has(`${kind}:${slug}`)) throw new Error(`chapters: ${kind} "${slug}" is in no chapter`);
  }
  for (const g of grammar) if (!g.quiz?.length || !practice[g.slug]?.length) throw new Error(`grammar ${g.slug}: no questions`);
  for (const s of sounds) for (const [w, options, right] of s.drill ?? []) if (!filled(w) || !options[right]) throw new Error(`sound ${s.id}: bad drill "${w}"`);
}
