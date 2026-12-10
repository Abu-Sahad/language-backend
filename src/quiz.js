import { days, tests } from "./data/curriculum.js";
import { verbs } from "./data/starter.js";

const QUESTION_COUNT = 20;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function wordsForDays(from, to) {
  const words = [];
  for (const d of days) {
    if (d.day < from || d.day > to || d.type !== "lesson") continue;
    for (const word of d.words) words.push({ ...word, day: d.day });
    // Days 1-11 also teach ten Starter Kit verbs each; quiz their meanings.
    if (d.verbs && !d.verbsShowPast) {
      const [a, b] = d.verbs;
      for (const v of verbs.slice(a - 1, b)) words.push({ en: v.present, bn: v.bn, day: d.day });
    }
  }
  return words;
}

const allWords = wordsForDays(1, 45);

export function buildTest(testId) {
  const test = tests.find((t) => t.id === testId);
  if (!test) return null;

  const pool = wordsForDays(test.coversDays[0], test.coversDays[1]);
  const picked = shuffle(pool).slice(0, Math.min(QUESTION_COUNT, pool.length));

  const questions = picked.map((word, i) => {
    // Alternate direction: Bangla -> English, then English -> Bangla.
    const askEnglish = i % 2 === 0;
    const key = askEnglish ? "en" : "bn";
    const promptKey = askEnglish ? "bn" : "en";
    const distractorSource = pool.length >= 8 ? pool : allWords;
    // Skip words that share the prompt's meaning (say/speak = বলা), or one
    // prompt would have two right answers.
    const distractors = shuffle(
      distractorSource.filter(
        (w) => w[key] !== word[key] && w[promptKey] !== word[promptKey]
      )
    )
      .map((w) => w[key])
      .filter((value, idx, arr) => arr.indexOf(value) === idx)
      .slice(0, 3);
    const options = shuffle([word[key], ...distractors]);
    return {
      id: i + 1,
      prompt: askEnglish ? word.bn : word.en,
      promptLang: askEnglish ? "bn" : "en",
      askBn: askEnglish ? "ইংরেজিতে কী হবে?" : "বাংলা অর্থ কী?",
      options,
      answer: options.indexOf(word[key]),
      speak: word.en,
    };
  });

  return { test, questions };
}
