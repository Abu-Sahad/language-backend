// The test at the end of each chapter: its own written questions first, then
// questions on its grammar topics, one topic after the other. Items with an
// `item` id are in the skill model's question bank (skills.js), so answering
// them also moves the learner's mastery of that topic.

import { chapters } from "./chapters.js";
import { practice } from "./practice.js";

const PASS = 0.7;

function build(c) {
  const own = c.check.map(([q, options, answer, whyBn]) => ({ q, options, answer, whyBn }));
  const topics = c.steps.filter((s) => s.kind === "grammar").map((s) => s.slug);
  const total = topics.length ? Math.min(10, Math.max(8, topics.length * 3, own.length)) : own.length;
  const out = [...own];
  for (let k = 0; out.length < total; k++) {
    const before = out.length;
    for (const slug of topics) {
      const t = practice[slug]?.[k];
      if (t && out.length < total) out.push({ item: `p-${slug}-${k}`, q: t[0], options: t[1], answer: t[2], whyBn: t[3] });
    }
    if (out.length === before) break;
  }
  return out;
}

/** Chapter number → { questions, pass }: how many right answers finish the chapter. */
export const chapterTests = new Map(
  chapters.map((c) => {
    const questions = build(c);
    return [c.n, { questions, pass: Math.ceil(questions.length * PASS) }];
  })
);
