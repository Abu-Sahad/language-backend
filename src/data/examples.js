// The example sentence of every word taught in a lesson or a word pack, of the
// word bank and of the 100 verbs, for the revision cards, the dictionary and the chat's word help.

import * as basics from "./basics.js";
import { bankTopics } from "./bank/index.js";
import { days } from "./curriculum.js";
import { dayExtrasFor } from "./dayExtras.js";
import { verbs } from "./starter.js";
import { wordPacks } from "./wordPacks.js";

/** By meaning too: "cold" is ঠান্ডা in one pack and সর্দি in another. */
const keyOf = ({ en, bn }) => `${en.toLowerCase()}|${bn}`;

const examples = new Map(verbs.map((v) => [keyOf({ en: v.present, bn: v.bn }), v.example]));
for (const g of basics.groups) for (const [en, bn, example] of g.words) examples.set(keyOf({ en, bn }), example);
for (const t of bankTopics) for (const w of t.words) examples.set(keyOf(w), w.example);
for (const d of days) {
  if (d.type !== "lesson") continue;
  const written = dayExtrasFor(d, () => [])?.examples ?? {};
  for (const w of d.words) examples.set(keyOf(w), written[w.en]);
}
// Set last, so a pack's sentence wins: the word stands in it exactly as asked.
for (const p of wordPacks) for (const w of p.words) examples.set(keyOf(w), w.example);

export const exampleOf = (word) => examples.get(keyOf(word)) ?? null;
