// Startup check for the library content: every id is unique, every line has
// both languages, every question's answer points at an option, and every
// level step links to content that exists. A mistake here stops the server
// instead of showing a broken page to learners.

import { chatTopics } from "./chatTopics.js";
import { conversations } from "./conversations.js";
import { LEVEL_RANK } from "./levelOrder.js";
import { levels } from "./levels.js";
import { phraseGroups } from "./phrases.js";
import { stories } from "./reading.js";
import { scenarios } from "./scenarios.js";
import { wordPacks } from "./wordPacks.js";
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
    for (const w of p.words) if (!filled(w.en) || !filled(w.bn)) throw new Error(`word pack ${p.id}: bad word`);
  }
  for (const g of phraseGroups) for (const [en, bn] of g.phrases) if (!filled(en) || !filled(bn)) throw new Error(`phrases ${g.id}: empty phrase`);
  for (const t of chatTopics) {
    if (!t.steps?.length || !t.closing) throw new Error(`chat topic ${t.id}: no steps or closing`);
    for (const st of t.steps) if (!filled(st.ask) || !filled(st.bn) || !st.suggestions?.length || !st.react?.length) throw new Error(`chat topic ${t.id}: bad step`);
  }
  for (const sc of scenarios) if (!sc.plan?.length || !sc.starters?.length || !filled(sc.role)) throw new Error(`scenario ${sc.id}: incomplete`);

  // Level roadmap steps must point at real content.
  for (const l of levels) {
    for (const step of l.steps ?? []) {
      const known = ids[step.kind];
      if (known && step.slug && !known.has(step.slug)) throw new Error(`level ${l.id}: unknown ${step.kind} "${step.slug}"`);
    }
  }
}
