// The word bank: words by level and topic that the lessons and packs leave
// out, so the vocabulary page covers zero to C1. The three files hold plain
// lines (see a.js); they are read and checked here at startup.
//
// Sorted by level and topic in the manner of graded vocabulary books; the choice
// of words is ours and so is every sentence.

import { bankA } from "./a.js";
import { bankB1 } from "./b1.js";
import { bankB2 } from "./b2.js";
import { bankC1 } from "./c1.js";
import { LEVEL_RANK } from "../levelOrder.js";

const POS = new Set(["n", "v", "adj", "adv", "prep", "conj", "pron", "phr"]);

function read(text) {
  const topics = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const cells = line.replace(/^## /, "").split(" | ").map((c) => c.trim());
    if (line.startsWith("## ")) {
      const [id, level, icon, title, titleBn] = cells;
      topics.push({ id, level, icon, title, titleBn, words: [] });
    } else {
      if (cells.length !== 4) throw new Error(`word bank: 4 parts expected in "${line}"`);
      const [en, pos, bn, example] = cells;
      topics.at(-1).words.push({ en, pos, bn, example });
    }
  }
  return topics;
}

export const bankTopics = [bankA, bankB1, bankB2, bankC1].flatMap(read);

/** Words that mean nearly the same: never offered as a wrong choice for each other. */
const NEAR = [
  "abolish, eliminate, remove",
  "accomplish, achieve, attain, complete, fulfil",
  "acquire, obtain, attain, earn, get",
  "aggravate, exacerbate, deteriorate",
  "alleviate, mitigate, diminish, reduce, curb, curtail",
  "allude to, imply, indicate, mention",
  "adapt, adjust",
  "amplify, enhance",
  "assess, evaluate, estimate",
  "assume, guess, hypothesise, speculate, postulate",
  "bolster, reinforce, strengthen",
  "circumvent, evade",
  "coerce, oblige, impose",
  "comply, adhere to, follow, uphold",
  "admit, acknowledge, concede",
  "claim, assert, insist",
  "constitute, represent",
  "contradict, refute, deny",
  "develop, cultivate, foster",
  "devise, create, initiate",
  "disclose, reveal",
  "disrupt, hamper, hinder, impede, interfere",
  "elicit, evoke, provoke, induce",
  "encompass, include, incorporate, contain",
  "endorse, advocate, support, promote",
  "endure, suffer",
  "entail, involve, require",
  "establish, launch",
  "exceed, surpass",
  "implement, conduct, undertake",
  "infer, conclude, draw a conclusion",
  "inhibit, suppress, restrict",
  "launch, embark on, initiate, start, begin",
  "maintain, preserve, sustain, retain, conserve",
  "perceive, realise, recognise, discern",
  "persuade, convince",
  "postpone, delay",
  "predict, anticipate, expect",
  "refuse, reject",
  "require, demand, need",
  "respond, answer",
  "restore, recover, heal",
  "solve, resolve, reconcile",
  "submit, give",
  "transform, change",
  "verify, ascertain",
  "abandon, relinquish, leave, give up",
  "scrutinise, monitor, observe, keep an eye on",
  "obstacle, barrier, constraint, pitfall, setback",
  "aim, purpose, ambition, aspiration, goal, motive",
  "ability, capacity, potential",
  "outcome, consequence, implication, repercussion, result",
  "impact, influence",
  "perspective, approach, attitude, stance",
  "concern, issue",
  "conflict, turmoil, upheaval, crisis",
  "bias, prejudice, discrimination",
  "debate, controversy, discourse",
  "disparity, discrepancy, difference, contrast",
  "integrity, honesty",
  "belief, conviction, notion",
  "criterion, threshold",
  "method, strategy, framework",
  "assumption, hypothesis, theory, premise",
  "belief, conviction, assumption",
  "legacy, heritage",
  "resilience, courage",
  "scrutiny, investigation",
  "effort, endeavour",
  "agreement, consensus, compromise",
  "abundance, prolific, abundant, numerous",
  "anxious, apprehensive, nervous, worried",
  "arbitrary, spontaneous",
  "astute, sensible, wise, cunning",
  "blatant, obvious, explicit, conspicuous",
  "candid, sincere, genuine, honest",
  "coherent, consistent",
  "crucial, essential, vital, significant, paramount, indispensable, necessary, important, main, primary",
  "cumbersome, tedious, arduous",
  "daunting, arduous",
  "adverse, detrimental, harmful",
  "diligent, meticulous, careful",
  "discreet, cautious, sensible",
  "elusive, scarce, rare",
  "exhaustive, comprehensive, rigorous",
  "feasible, viable, plausible",
  "hostile, adverse",
  "imminent, inevitable",
  "inherent, innate, intrinsic",
  "massive, enormous, big",
  "minor, trivial, negligible",
  "modest, humble",
  "mundane, ordinary, typical, common, normal, conventional",
  "prevalent, widespread, ubiquitous, common",
  "obsolete, outdated, old",
  "persistent, stubborn, incessant",
  "precise, accurate",
  "profound, intense, severe, serious",
  "rapid, fast",
  "redundant, superficial",
  "resentful, furious, angry",
  "sceptical, pessimistic",
  "selfish, arrogant, proud",
  "sympathetic, compassionate, considerate, thoughtful, gentle",
  "tentative, temporary",
  "transparent, explicit",
  "vague, ambiguous",
  "various, numerous, several, disparate",
  "volatile, fragile, vulnerable, delicate, weak",
  "adequate, sufficient, enough",
  "suitable, appropriate, convenient, relevant, compatible",
  "eager, enthusiastic, passionate",
  "eloquent, articulate, persuasive, compelling",
  "envious, jealous",
  "overwhelmed, devastated, desperate",
  "impartial, open-minded",
  "consequently, therefore, hence, accordingly, as a result, thereby, subsequently",
  "furthermore, moreover, in addition, as well as",
  "nevertheless, nonetheless, despite, notwithstanding, even though, albeit",
  "ultimately, eventually",
  "generally, on the whole, in general, by and large, predominantly",
  "deliberately, on purpose",
  "conversely, by contrast, on the contrary, whereas, unlike",
  "presumably, apparently, evidently, allegedly, purportedly, ostensibly",
  "regardless of, irrespective of",
  "provided that, as long as",
  "nearly, almost, virtually",
  "quickly, immediately",
  "in light of, with regard to, in terms of, according to",
  "in order to, so as to",
  "take into account, bear in mind, weigh the pros and cons",
  "give rise to, stem from",
  "in the wake of, due to, whereupon, since then",
  "gain momentum, pave the way, lay the foundation",
  "certainly, undeniably",
  "extremely, very, quite, rather, profoundly",
  "seldom, hardly",
  "except, without, apart from",
  "perhaps, presumably",
  "advise, recommend, encourage",
  "wage, payment, salary",
  "goods, product, stock",
  "disease, epidemic, allergy",
  "wound, injury",
  "staff, employee",
  "event, affair",
  "circumstance, situation",
  "strange, unusual",
  "annoying, frustrated",
  "sad, lonely, disappointed",
  "trend, tendency",
  "insight, awareness",
  "diversity, contrast",
  "refugee, immigrant",
  "institution, authority",
  "reform, revolution, innovation",
  "legislation, policy",
  "survey, census, statistics",
].map((line) => line.split(", "));
const near = new Map();
for (const set of NEAR) for (const w of set) near.set(w, new Set([...(near.get(w) ?? []), ...set]));
export const nearWords = (a, b) => near.get(a.toLowerCase())?.has(b.toLowerCase()) ?? false;

/** Every line is complete, the word stands in its sentence as it is, and no word comes twice. */
export function checkBank(hasWord) {
  const ids = new Set();
  const seen = new Map();
  for (const t of bankTopics) {
    if (!t.id || ids.has(t.id)) throw new Error(`word bank: topic id "${t.id}" missing or used twice`);
    ids.add(t.id);
    if (!(t.level in LEVEL_RANK) || !t.icon || !t.title || !t.titleBn || !t.words.length) throw new Error(`word bank ${t.id}: bad heading`);
    for (const w of t.words) {
      const at = `word bank ${t.id}, "${w.en}"`;
      if (!/^[A-Za-z][A-Za-z' -]*$/.test(w.en)) throw new Error(`${at}: letters only`);
      if (!POS.has(w.pos)) throw new Error(`${at}: unknown part of speech "${w.pos}"`);
      if (!/[\u0980-\u09ff]/.test(w.bn)) throw new Error(`${at}: no Bangla meaning`);
      if (!hasWord(w.example, w.en)) throw new Error(`${at}: the word is not in its sentence as it is`);
      const key = w.en.toLowerCase();
      if (seen.has(key)) throw new Error(`${at}: already in ${seen.get(key)}`);
      seen.set(key, t.id);
    }
  }
}
