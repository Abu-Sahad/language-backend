// Speaking analysis: the measuring part (no I/O), used by speaking.js.
//
// - classifyEdits(said, corrected): compares what the learner said with the
//   AI's corrected version, word by word (LCS diff), and names each mistake:
//   tense, subject–verb agreement, missing "be", do/does/did, article,
//   preposition, pronoun, plural, word order, word choice, missing word.
// - tensesUsed(sentence): which tenses a sentence uses (the ids of
//   data/tenseDrills.js), from the verb pattern.
// - dayMeasures / scores: per-day numbers (sentence length, accuracy,
//   errors per 100 words, vocabulary range, speed, pauses, clarity) and
//   0–100 component scores and an overall speaking score.
// - growth: a weighted least-squares line through the daily scores (slope a
//   week, fit, a 7-day forecast) and an exponential moving average.
// - priorities: which mistake types to practise next, from error rates
//   smoothed towards the learner's own long-run rate (empirical Bayes), so
//   one bad sentence doesn't swing the plan, weighted by recent trend.

// ---------- Words ----------

const HELPERS = new Set(["do", "does", "did", "will", "can", "could", "would", "should", "must", "may", "might", "to", "let", "make"]);
const ARTICLES = new Set(["a", "an", "the"]);
const PREPS = new Set(
  "in on at to for from with of by about into onto over under after before between near behind during until till since through across around without inside outside up down off out than like".split(" ")
);
const PRONOUNS = new Set("i me my mine myself you your yours yourself he him his himself she her hers herself it its itself we us our ours ourselves they them their theirs themselves".split(" "));
const SUBJECTS = new Set(["i", "you", "he", "she", "it", "we", "they", "who", "that", "this", "there"]);
const BE = new Set(["am", "is", "are", "was", "were", "be", "been", "being"]);
const DO = new Set(["do", "does", "did"]);
const HAVE = new Set(["have", "has", "had"]);
const DETERMINERS = new Set(
  "a an the my your his her its our their this that these those some any many much few several all both each every no two three four five six seven eight nine ten one lots lot more most".split(" ")
);

// Irregular verbs: base, past, past participle.
const IRREGULAR = `be was been|become became become|begin began begun|break broke broken|bring brought brought|build built built|buy bought bought|catch caught caught|choose chose chosen|come came come|cost cost cost|cut cut cut|do did done|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feel felt felt|fight fought fought|find found found|fly flew flown|forget forgot forgotten|get got gotten|give gave given|go went gone|grow grew grown|have had had|hear heard heard|hit hit hit|hold held held|hurt hurt hurt|keep kept kept|know knew known|learn learnt learnt|leave left left|lend lent lent|let let let|lose lost lost|make made made|mean meant meant|meet met met|pay paid paid|put put put|read read read|ride rode ridden|ring rang rung|rise rose risen|run ran run|say said said|see saw seen|sell sold sold|send sent sent|set set set|shut shut shut|sing sang sung|sit sat sat|sleep slept slept|speak spoke spoken|spend spent spent|stand stood stood|steal stole stolen|swim swam swum|take took taken|teach taught taught|tell told told|think thought thought|throw threw thrown|understand understood understood|wake woke woken|wear wore worn|win won won|write wrote written`
  .split("|")
  .map((x) => x.split(" "));
const LEMMA = new Map();
const PAST = new Set();
const PARTICIPLE = new Set();
for (const [base, past, pp] of IRREGULAR) {
  LEMMA.set(past, base);
  LEMMA.set(pp, base);
  PAST.add(past);
  PARTICIPLE.add(pp);
}
LEMMA.set("were", "be").set("am", "be").set("is", "be").set("are", "be").set("has", "have").set("does", "do").set("gotten", "get").set("got", "get");
PAST.add("were");
PARTICIPLE.add("got");

/** A rough dictionary form: went → go, studies → study, making → make. */
export function lemma(w) {
  if (LEMMA.has(w)) return LEMMA.get(w);
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("ied")) return w.slice(0, -3) + "y";
  if (w.endsWith("ing") && w.length > 5) return undouble(w.slice(0, -3));
  if (w.endsWith("ed") && w.length > 4) return undouble(w.slice(0, -2));
  if (/(ch|sh|ss|x|o)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) return w.slice(0, -1);
  return w;
}
const undouble = (s) => (/([bdgklmnprt])\1$/.test(s) ? s.slice(0, -1) : s);
const sameRoot = (a, b) => {
  const x = lemma(a);
  const y = lemma(b);
  if (x === y) return true;
  // make/making → mak: compare without a final "e"
  const strip = (s) => s.replace(/e$/, "");
  return strip(x) === strip(y) && x.length > 2;
};
const isIng = (w) => w.length > 4 && w.endsWith("ing");
const isPast = (w) => PAST.has(w) || (w.length > 3 && w.endsWith("ed"));

// Words almost every sentence has; the rest show vocabulary range.
const BASIC = new Set(
  `a an the and or but so if as at in on of to for from by with about up down out off over into this that these those it its i me my mine you your he him his she her we us our they them their be am is are was were been being do does did done have has had having go goes went gone going come came get got make made take took say said see saw know think want like good bad big small new old one two three day days time thing things people man woman men women then there here now when what who how why where well really very not no yes all some any many much more most can could will would should may must just also too only after before because again still every other same own way back after first last next little long great right left home house work school today tomorrow yesterday morning night year years week weeks friend friends family mother father brother sister name eat ate drink food water rice tea give gave tell told ask asked help play played look looked need feel felt try use used call called live lived love lots lot sure thank thanks please sorry hello hi okay ok oh nice fine happy`.split(/\s+/)
);
// Words learners lean on, with livelier ones to try.
export const OVERUSED = {
  good: ["great", "nice", "lovely", "delicious (খাবার)", "helpful (মানুষ)"],
  very: ["really", "so", "quite", "extremely"],
  like: ["love", "enjoy", "prefer", "am fond of"],
  big: ["huge", "large", "wide"],
  nice: ["pleasant", "beautiful", "friendly", "kind"],
  bad: ["terrible", "awful", "poor", "not great"],
  go: ["visit", "travel to", "head to"],
  happy: ["glad", "pleased", "delighted"],
  thing: ["(নির্দিষ্ট শব্দ বলুন: phone, plan, problem…)"],
};
const CONNECT = /\b(because|when|if|after|before|while|although|though|that|which|who|so|until|since|then|but)\b/;

// ---------- Tokens ----------

/** Lower-case words with contractions opened: "I'm" → "i am", "didn't" → "did not". */
export function toks(s) {
  return (
    String(s ?? "")
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/\bwon't\b/g, "will not")
      .replace(/\bcan't\b/g, "can not")
      .replace(/\bcannot\b/g, "can not")
      .replace(/n't\b/g, " not")
      .replace(/'m\b/g, " am")
      .replace(/'re\b/g, " are")
      .replace(/'ve\b/g, " have")
      .replace(/'ll\b/g, " will")
      .replace(/\b(he|she|it|that|what|there|where|who|how|here)'s\b/g, "$1 is")
      .replace(/'d\b/g, " would")
      .match(/[a-z]+(?:'[a-z]+)?|\d+/g) ?? []
  );
}

// ---------- Diff ----------

/** Word-level LCS diff → blocks of { said: [], fixed: [] } that changed, with the word before. */
export function diffBlocks(a, b) {
  const n = a.length;
  const m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const blocks = [];
  let cur = null;
  let i = 0;
  let j = 0;
  const open = () => (cur ??= { said: [], fixed: [], before: j > 0 ? b[j - 1] : "", after: "" });
  const close = () => {
    if (cur) {
      cur.after = b[j] ?? "";
      blocks.push(cur);
    }
    cur = null;
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      close();
      i++;
      j++;
    } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) {
      open().fixed.push(b[j++]);
    } else {
      open().said.push(a[i++]);
    }
  }
  close();
  return blocks;
}

// ---------- Mistake types ----------

export const CATEGORIES = [
  { id: "tense", label: "Tense / ক্রিয়ার রূপ", weight: 1.25, grammar: "past-simple", ruleBn: "সময় দেখে ক্রিয়ার রূপ বদলায়: yesterday → went, ate; now → am going; every day → go/goes; already/never → have gone। বলার আগে নিজেকে প্রশ্ন করুন: কখনকার কথা?" },
  { id: "agree", label: "কর্তা-ক্রিয়ার মিল", weight: 1.2, grammar: "present-simple", ruleBn: "he / she / it / একজনের নাম হলে present simple-এ verb-এ s/es: he works, she goes, it has। I/you/we/they-তে s নেই। is/are, was/were, does/do, has/have-ও কর্তার সাথে মেলে।" },
  { id: "be", label: "am / is / are বাদ বা বেশি", weight: 1.15, grammar: "be-verb", ruleBn: "বাংলায় “আমি খুশি” বলতে ক্রিয়া লাগে না, ইংরেজিতে লাগে: I am happy, she is a teacher, I am going। আবার সাধারণ ক্রিয়ার আগে am/is বসে না: I go (I am go নয়)।" },
  { id: "aux", label: "প্রশ্ন ও না-বাচকে do / does / did", weight: 1.15, grammar: "questions", ruleBn: "প্রশ্ন: Do/Does/Did + কর্তা + ক্রিয়ার মূল রূপ (Did you go?)। না-বাচক: don't/doesn't/didn't + মূল রূপ (I didn't go — didn't went নয়)।" },
  { id: "article", label: "a / an / the", weight: 0.85, grammar: "articles", ruleBn: "একটা গোনা যায় এমন জিনিস প্রথমবার: a/an (a teacher, an apple)। আগে বলা বা সবাই চেনে: the (the market, the sun)। পেশার আগেও a: I am a driver।" },
  { id: "prep", label: "Preposition (in / on / at / to …)", weight: 0.95, grammar: "prepositions", ruleBn: "সময়: at 9 o'clock, on Monday, in July। জায়গা: at home, in Dhaka, on the table। যাওয়া: go to school (কিন্তু go home)। এগুলো জোড়ায় মুখস্থ করুন।" },
  { id: "pronoun", label: "Pronoun (I / me / my …)", weight: 1.0, grammar: "pronouns", ruleBn: "কর্তা: I, he, she, they। কর্ম: me, him, her, them (tell me)। মালিকানা: my, his, her, their (my mother)। বাংলার “ও” ইংরেজিতে he বা she — মানুষ দেখে বলুন।" },
  { id: "plural", label: "একবচন / বহুবচন", weight: 0.8, grammar: "plurals", ruleBn: "দুই বা তার বেশি হলে শব্দে s/es: two books, many people (people নিজেই বহুবচন)। a/an-এর পরে একবচন: a book।" },
  { id: "order", label: "শব্দের ক্রম", weight: 1.0, grammar: "sentence-structure", ruleBn: "ইংরেজিতে ক্রম: কর্তা + ক্রিয়া + বাকি (I eat rice — I rice eat নয়)। প্রশ্নে সাহায্যকারী ক্রিয়া আগে: Where do you live?" },
  { id: "word", label: "শব্দ বাছাই", weight: 1.0, grammar: "parts-of-speech", ruleBn: "বাংলা থেকে শব্দ-শব্দ অনুবাদ না করে পুরো বাক্যাংশ শিখুন: make tea (do tea নয়), take a photo, say to / tell me।" },
  { id: "missing", label: "শব্দ বাদ পড়া", weight: 0.9, grammar: "sentence-structure", ruleBn: "ইংরেজি বাক্যে কর্তা আর ক্রিয়া দুটোই লাগে: It is raining (Is raining নয়), I like it (I like নয়)। বাক্য শেষে একবার পুরোটা মনে মনে মিলিয়ে নিন।" },
];
export const CATEGORY = new Map(CATEGORIES.map((c) => [c.id, c]));

function kindOfPair(x, y, before) {
  if (ARTICLES.has(x) && ARTICLES.has(y)) return "article";
  if (PREPS.has(x) && PREPS.has(y)) return "prep";
  if (BE.has(x) && BE.has(y)) {
    const now = new Set(["am", "is", "are"]);
    return (now.has(x) && now.has(y)) || (x === "was" && y === "were") || (x === "were" && y === "was") ? "agree" : "tense";
  }
  if (DO.has(x) && DO.has(y)) return x === "did" || y === "did" ? "tense" : "agree";
  if (HAVE.has(x) && HAVE.has(y)) return x === "had" || y === "had" ? "tense" : "agree";
  if (PRONOUNS.has(x) && PRONOUNS.has(y)) return "pronoun";
  // "didn't went" → "didn't go": after do/did the verb stays in its base form.
  if (sameRoot(x, y) && isPast(x) && lemma(x) === y && (before === "not" || DO.has(before))) return "aux";
  if (sameRoot(x, y)) {
    // book → books after a number: plural; work → works after "he": agreement.
    const sOnly = (p, q) => q === p + "s" || q === p + "es" || (p.endsWith("y") && q === p.slice(0, -1) + "ies");
    if (sOnly(x, y) || sOnly(y, x)) {
      if (DETERMINERS.has(before) || isVerbish(before)) return "plural";
      return "agree";
    }
    return "tense";
  }
  if ((x === "will" && isPast(y)) || (isPast(x) && y === "will")) return "tense";
  return "word";
}
const isVerbish = (w) => LEMMA.has(w) || ["like", "love", "want", "need", "buy", "see", "eat", "have", "read", "make", "get", "take", "visit", "watch", "sell"].includes(lemma(w));

function kindOfMissing(w, block) {
  if (ARTICLES.has(w)) return "article";
  if (PREPS.has(w)) return "prep";
  if (BE.has(w)) return "be";
  if (DO.has(w)) return "aux";
  if (w === "will" || w === "going" || (HAVE.has(w) && block.fixed.length > 1)) return "tense";
  if (PRONOUNS.has(w)) return "pronoun";
  return "missing";
}
function kindOfExtra(w) {
  if (ARTICLES.has(w)) return "article";
  if (PREPS.has(w)) return "prep";
  if (BE.has(w)) return "be";
  if (DO.has(w)) return "aux";
  if (PRONOUNS.has(w)) return "pronoun";
  return "word";
}

/**
 * The mistakes in one corrected sentence: [{ id, said, fixed }], where said
 * and fixed are the changed words ("" when a word was missing or extra).
 */
export function classifyEdits(said, corrected) {
  const a = toks(said);
  const b = toks(corrected);
  if (!a.length || !b.length) return [];
  // Same words, other order.
  if (a.length === b.length && [...a].sort().join(" ") === [...b].sort().join(" ") && a.join(" ") !== b.join(" ")) {
    return [{ id: "order", said: a.join(" "), fixed: b.join(" ") }];
  }
  const out = [];
  for (const block of diffBlocks(a, b)) {
    const { said: s, fixed: f } = block;
    if (s.length && f.length && s.length === f.length && s.length > 1 && [...s].sort().join() === [...f].sort().join()) {
      out.push({ id: "order", said: s.join(" "), fixed: f.join(" ") });
      continue;
    }
    // Pair words position by position; the leftovers are missing or extra.
    const pairs = Math.min(s.length, f.length);
    let before = block.before;
    for (let k = 0; k < pairs; k++) {
      out.push({ id: kindOfPair(s[k], f[k], before), said: s[k], fixed: f[k] });
      before = f[k];
    }
    for (const w of f.slice(pairs)) out.push({ id: kindOfMissing(w, block), said: "", fixed: w });
    for (const w of s.slice(pairs)) out.push({ id: kindOfExtra(w), said: w, fixed: "" });
  }
  // A question that needed do/does/did: "Where you live?" → "Where do you live?"
  return out.slice(0, 8);
}

// ---------- Tenses used ----------

/** Tense ids (data/tenseDrills.js) a sentence uses. */
/** The grammar topic (grammar.js slug) that teaches each tense tensesUsed() finds. */
export const TENSE_SKILL = {
  be: "be-verb",
  ps: "present-simple",
  pc: "present-continuous",
  was: "past-simple",
  past: "past-simple",
  going: "future",
  will: "future",
  pp: "present-perfect",
  pastc: "past-continuous",
};

export function tensesUsed(sentence) {
  const t = toks(sentence);
  const found = new Set();
  for (let i = 0; i < t.length; i++) {
    const w = t[i];
    const n1 = t[i + 1] ?? "";
    const n2 = t[i + 2] ?? "";
    const next = n1 === "not" || n1 === "never" || n1 === "already" || n1 === "just" || n1 === "ever" ? n2 : n1;
    if ((w === "am" || w === "is" || w === "are") && next === "going" && (t[t.indexOf("going", i) + 1] ?? "") === "to") {
      const after = t[t.indexOf("going", i) + 2] ?? "";
      if (!ARTICLES.has(after) && !PREPS.has(after) && after !== "school" && after !== "home") {
        found.add("going");
        continue;
      }
    }
    if ((w === "am" || w === "is" || w === "are") && isIng(next)) found.add("pc");
    else if ((w === "was" || w === "were") && isIng(next)) found.add("pastc");
    else if ((w === "have" || w === "has") && SUBJECTS.has(t[i - 1] ?? "x") && (PARTICIPLE.has(next) || next.endsWith("ed") || next === "been")) found.add("pp");
    else if (w === "will" && next && !PRONOUNS.has(next)) found.add("will");
    else if (w === "did" && (t[i - 1] && SUBJECTS.has(t[i - 1]) || i === 0 || ["what", "where", "when", "why", "how", "who"].includes(t[i - 1]))) found.add("past");
    else if (w === "was" || w === "were") found.add("was");
    else if ((w === "am" || w === "is" || w === "are") && !isIng(next)) found.add("be");
    else if ((w === "do" || w === "does") && (SUBJECTS.has(next) || n1 === "not")) found.add("ps");
    else if (SUBJECTS.has(t[i - 1] ?? "") && t[i - 1] !== "there" && !HELPERS.has(t[i - 2] ?? "") && !BE.has(w) && !HAVE.has(w) && !DO.has(w) && w !== "will" && w !== "can" && w !== "would") {
      if (isPast(w) && !PARTICIPLE.has(w)) found.add("past");
      else if (PAST.has(w)) found.add("past");
      else if (/^[a-z]+$/.test(w) && w.length > 1 && !PREPS.has(w) && !ARTICLES.has(w) && !PRONOUNS.has(w) && w !== "not" && w !== "also" && w !== "always" && w !== "usually" && w !== "often" && w !== "never" && w !== "sometimes") found.add("ps");
    }
  }
  return [...found];
}

// ---------- One day's numbers ----------

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/**
 * turns: [{ text, corrected, tips, judged, spoken, edits, tenses }]
 * voice: speech events of the day.
 */
export function dayMeasures(turns, voice, courseWords) {
  const words = turns.map((t) => toks(t.text));
  const all = words.flat();
  const nWords = all.length;
  const judged = turns.filter((t) => t.judged);
  const clean = judged.filter((t) => !t.edits.length && !t.corrected && !t.tips.length);
  const errors = judged.reduce((a, t) => a + Math.max(t.edits.length, t.corrected || t.tips.length ? 1 : 0), 0);
  const judgedWords = judged.reduce((a, t) => a + toks(t.text).length, 0);
  const cats = {};
  for (const t of judged) for (const e of t.edits) cats[e.id] = (cats[e.id] ?? 0) + 1;
  const tenses = {};
  for (const t of turns) for (const id of t.tenses) tenses[id] = (tenses[id] ?? 0) + 1;
  const types = new Set(all.filter((w) => !/^\d+$/.test(w)));
  const rich = all.filter((w) => !BASIC.has(w) && !/^\d+$/.test(w) && w.length > 2);
  const used = new Set(rich.filter((w) => courseWords.has(w) || courseWords.has(lemma(w))));
  const complex = turns.filter((t) => CONNECT.test(toks(t.text).join(" ")) && toks(t.text).length >= 6).length;
  const counts = {};
  for (const w of all) if (OVERUSED[w]) counts[w] = (counts[w] ?? 0) + 1;

  const ai = voice.filter((v) => v.engine === "ai" && v.kind === "talk");
  const talk = voice.filter((v) => v.kind === "talk");
  const timed = talk.filter((v) => v.wpm && v.words >= 3);
  const aiTime = ai.reduce((a, v) => a + v.seconds, 0);
  const assess = voice.filter((v) => v.kind === "assess");
  const voiceWords = talk.reduce((a, v) => a + v.words, 0);

  return {
    turns: turns.length,
    spoken: turns.filter((t) => t.spoken).length,
    words: nWords,
    mlu: turns.length ? r1(nWords / turns.length) : null,
    longest: words.reduce((a, w) => Math.max(a, w.length), 0),
    judged: judged.length,
    clean: clean.length,
    accuracy: judged.length ? Math.round((clean.length / judged.length) * 100) : null,
    errors,
    errPer100: judgedWords ? r1((errors / judgedWords) * 100) : null,
    cats,
    tenses,
    guiraud: nWords >= 8 ? r1(types.size / Math.sqrt(nWords)) : null,
    richPct: nWords >= 8 ? Math.round((rich.length / nWords) * 100) : null,
    courseWords: [...used].slice(0, 30),
    complexPct: turns.length ? Math.round((complex / turns.length) * 100) : null,
    overused: Object.entries(counts).filter(([, c]) => c >= 3).map(([w, c]) => ({ word: w, count: c, try: OVERUSED[w] })),
    voice: {
      events: voice.length,
      minutes: r1(voice.reduce((a, v) => a + (v.seconds || 0), 0) / 60),
      words: voiceWords,
      wpm: timed.length ? Math.round(timed.reduce((a, v) => a + v.wpm * v.words, 0) / timed.reduce((a, v) => a + v.words, 0)) : null,
      pausesPerMin: aiTime >= 10 ? r1(ai.reduce((a, v) => a + v.pauses, 0) / (aiTime / 60)) : null,
      longPauses: ai.reduce((a, v) => a + v.longPauses, 0),
      fillersPer100: voiceWords >= 20 ? r1((talk.reduce((a, v) => a + v.fillers + v.repeats, 0) / voiceWords) * 100) : null,
      clarity: ai.length ? Math.round(avg(ai.map((v) => v.clarity ?? 0))) : null,
      pron: assess.length ? Math.round(avg(assess.map((v) => v.accuracy ?? 0))) : null,
      assessTries: assess.length,
    },
  };
}

/** 0–100 component scores and the weighted overall score (missing parts are left out). */
export function scores(m, priorAccuracy = 70) {
  const parts = {};
  if (m.judged) {
    // Few judged answers: pull the clean rate towards the learner's usual rate.
    const k = 3;
    const smoothed = ((m.clean + (k * priorAccuracy) / 100) / (m.judged + k)) * 100;
    const perWord = clamp(100 - (m.errPer100 ?? 0) * 4);
    parts.grammar = Math.round(0.55 * smoothed + 0.45 * perWord);
  }
  if (m.turns) parts.complexity = Math.round(clamp(((m.mlu - 2) / 10) * 100) * 0.75 + (m.complexPct ?? 0) * 0.25);
  if (m.guiraud != null) parts.vocabulary = Math.round(clamp(((m.guiraud - 2.5) / 4.5) * 100) * 0.6 + clamp(((m.richPct ?? 0) / 35) * 100) * 0.4);
  const v = m.voice;
  if (v.wpm != null || v.pausesPerMin != null) {
    const w = v.wpm ?? 90;
    const speed = w < 50 ? 35 + (w / 50) * 25 : w < 100 ? 60 + ((w - 50) / 50) * 40 : w <= 170 ? 100 : Math.max(60, 100 - (w - 170) * 0.8);
    const pausePenalty = Math.max(0, (v.pausesPerMin ?? 4) - 4) * 3 + Math.min(15, v.longPauses * 1.5);
    const fillerPenalty = Math.max(0, (v.fillersPer100 ?? 0) - 2) * 2;
    parts.fluency = Math.round(clamp(speed - pausePenalty - fillerPenalty));
  }
  if (v.clarity != null || v.pron != null) parts.pronunciation = Math.round(avg([v.clarity, v.pron].filter((x) => x != null)));
  const W = { grammar: 0.3, fluency: 0.2, complexity: 0.2, vocabulary: 0.15, pronunciation: 0.15 };
  const keys = Object.keys(parts);
  const total = keys.reduce((a, k) => a + W[k], 0);
  const overall = keys.length && (m.turns >= 2 || v.events >= 3) ? Math.round(keys.reduce((a, k) => a + parts[k] * W[k], 0) / total) : null;
  return { ...parts, overall };
}

/** A CEFR guess from the overall score, capped by how long the sentences are. */
export function cefr(score, mlu, turns) {
  if (score == null) return null;
  const bands = ["Pre-A1", "A1", "A2", "B1", "B2", "C1"];
  let i = score < 30 ? 0 : score < 45 ? 1 : score < 60 ? 2 : score < 75 ? 3 : score < 88 ? 4 : 5;
  if (mlu != null) i = Math.min(i, mlu < 3.5 ? 1 : mlu < 6.5 ? 2 : mlu < 9.5 ? 3 : mlu < 12 ? 4 : 5);
  return { level: bands[i], sure: turns >= 40 ? "high" : turns >= 12 ? "medium" : "low" };
}

// ---------- Growth ----------

/** Weighted least squares y = a + b·x. Returns { slope, intercept, r2 } or null. */
export function fitLine(points) {
  const p = points.filter((q) => q.y != null);
  if (p.length < 3) return null;
  const W = p.reduce((a, q) => a + q.w, 0);
  const mx = p.reduce((a, q) => a + q.w * q.x, 0) / W;
  const my = p.reduce((a, q) => a + q.w * q.y, 0) / W;
  const sxx = p.reduce((a, q) => a + q.w * (q.x - mx) ** 2, 0);
  if (sxx === 0) return null;
  const sxy = p.reduce((a, q) => a + q.w * (q.x - mx) * (q.y - my), 0);
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const ssTot = p.reduce((a, q) => a + q.w * (q.y - my) ** 2, 0);
  const ssRes = p.reduce((a, q) => a + q.w * (q.y - (intercept + slope * q.x)) ** 2, 0);
  return { slope, intercept, r2: ssTot ? Math.max(0, 1 - ssRes / ssTot) : 0 };
}

export function ema(values, alpha = 0.4) {
  let e = null;
  return values.map((v) => (v == null ? e : (e = e == null ? v : alpha * v + (1 - alpha) * e)));
}

// ---------- What to practise next ----------

/**
 * recent / earlier: { turns, cats } over the last few days and the days
 * before; all: the whole history. Returns the mistake types, most needed first.
 */
export function priorities(recent, earlier, all) {
  const k = 6; // how many answers' worth of weight the learner's long-run rate gets
  const out = [];
  for (const c of CATEGORIES) {
    const base = all.turns ? (all.cats[c.id] ?? 0) / all.turns : 0;
    const rate = recent.turns ? ((recent.cats[c.id] ?? 0) + k * base) / (recent.turns + k) : base;
    const before = earlier.turns ? ((earlier.cats[c.id] ?? 0) + k * base) / (earlier.turns + k) : null;
    const trend = before != null && before > 0 ? (rate - before) / before : 0;
    const count = recent.cats[c.id] ?? 0;
    if (!count && !(all.cats[c.id] >= 2)) continue;
    out.push({ id: c.id, rate, trend, count, total: all.cats[c.id] ?? 0, score: rate * c.weight * (1 + Math.max(-0.5, Math.min(1, trend)) * 0.5) });
  }
  return out.sort((a, b) => b.score - a.score);
}
