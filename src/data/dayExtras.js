// Per-day extras for the 45-day plan: an example sentence for every word,
// a set of exercises, and matching practice elsewhere on the site.
// Lesson days have hand-written grammar questions and a typed translation;
// vocabulary and word-order questions are built from the day's own words
// and grammar examples. Review days mix questions from the days they cover.

import { days } from "./curriculum.js";
import part1 from "./dayExtras1.js";
import part2 from "./dayExtras2.js";
import part3 from "./dayExtras3.js";

const extras = { ...part1, ...part2, ...part3 };

/** Small seeded random numbers, so a day's exercises are the same on every load. */
function seeded(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const choice = ([q, options, answer, whyBn]) => ({ type: "choice", q, options, answer, whyBn });

/** A meaning question: one of the day's words with two others from the same day as distractors. */
function vocabQuestion(words, index, toEnglish, rand) {
  const right = words[index % words.length];
  const others = shuffle(words.filter((w) => w !== right), rand).slice(0, 2);
  const options = shuffle([right, ...others], rand);
  return {
    type: "choice",
    q: toEnglish ? `"${right.bn}" ইংরেজিতে কী?` : `"${right.en}" মানে কী?`,
    options: options.map((w) => (toEnglish ? w.en : w.bn)),
    answer: options.indexOf(right),
    whyBn: `${right.en} = ${right.bn}`,
    speak: right.en,
  };
}

/** Put the words of an example sentence in order. */
function orderQuestion(example, rand) {
  const words = example.en.replace(/[.?!]$/, "").split(/\s+/);
  let mixed = shuffle(words, rand);
  if (mixed.join(" ") === words.join(" ")) mixed = [...words].reverse();
  return { type: "order", bn: example.bn, words: mixed, answer: words.join(" "), en: example.en };
}

const translateQuestion = ([bn, accept]) => ({ type: "type", bn, accept });

function lessonExercises(day) {
  const x = extras[day.day];
  const rand = seeded(day.day);
  const examples = day.grammar?.examples ?? [];
  return [
    ...x.q.map(choice),
    vocabQuestion(day.words, day.day * 3, true, rand),
    vocabQuestion(day.words, day.day * 3 + 5, false, rand),
    ...(examples.length ? [orderQuestion(examples[day.day % examples.length], rand)] : []),
    translateQuestion(x.tr),
  ];
}

/** Review and final days: one grammar question per covered day, plus two translations. */
function reviewExercises(day) {
  const [from, to] = day.reviewDays;
  const covered = days.filter((d) => d.type === "lesson" && d.day >= from && d.day <= to && extras[d.day]);
  const rand = seeded(day.day);
  const step = Math.max(1, Math.ceil(covered.length / 10)); // the final test covers 38 days: keep it to ~10
  const picked = covered.filter((_, i) => i % step === 0);
  const grammar = picked.map((d) => ({ ...choice(extras[d.day].q[d.day % 4]), fromDay: d.day }));
  const typed = shuffle(covered, rand)
    .slice(0, 2)
    .map((d) => ({ ...translateQuestion(extras[d.day].tr), fromDay: d.day }));
  return [...grammar, ...typed];
}

/** Everything extra for one plan day, or null when it has none. */
export function dayExtrasFor(day, resolve) {
  if (day.type === "lesson") {
    const x = extras[day.day];
    if (!x) return null;
    return {
      examples: Object.fromEntries(day.words.map((w, i) => [w.en, x.ex[i]])),
      exercises: lessonExercises(day),
      more: resolve(x.more),
    };
  }
  if (day.reviewDays) return { examples: {}, exercises: reviewExercises(day), more: [] };
  return null;
}

/** Fails fast at startup if the extras and the plan drift apart. */
export function checkDayExtras({ sounds, packs, chats }) {
  for (const d of days) {
    if (d.type !== "lesson") continue;
    const x = extras[d.day];
    if (!x) throw new Error(`dayExtras: Day ${d.day} has no extras`);
    if (x.ex.length !== d.words.length) throw new Error(`dayExtras: Day ${d.day} needs ${d.words.length} examples, has ${x.ex.length}`);
    for (const [q, options, answer] of x.q) {
      if (!(answer >= 0 && answer < options.length)) throw new Error(`dayExtras: Day ${d.day} bad answer for "${q}"`);
    }
    if (!x.tr?.[1]?.length) throw new Error(`dayExtras: Day ${d.day} needs a translation`);
    const { sound, pack, chat } = x.more ?? {};
    if (sound && !sounds.has(sound)) throw new Error(`dayExtras: Day ${d.day} unknown sound "${sound}"`);
    if (pack && !packs.has(pack)) throw new Error(`dayExtras: Day ${d.day} unknown pack "${pack}"`);
    if (chat && !chats.has(chat)) throw new Error(`dayExtras: Day ${d.day} unknown chat "${chat}"`);
  }
}
