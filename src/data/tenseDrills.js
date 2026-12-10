// Tense practice for every plan day, done by the learner (they say or type
// every sentence; nothing is just read). Speaking needs tenses, so each day
// drills the tenses learned so far, with the day's own tense in focus and the
// older ones mixed in (spiral review, as in Murphy's Essential Grammar in Use
// and the "review and practice" pages of Headway):
//   say     Bangla sentence with a time word → say it in English. The time
//           word (প্রতিদিন, এখন, গতকাল …) tells which tense, so the learner
//           learns to choose the tense, not only to build it.
//   forms   an English sentence → make it negative / a question.
//   ladder  one sentence climbed through every tense learned so far
//           (every day → now → yesterday → tomorrow → already …).
//   open    say something true about your own life in the tense (AI checks).
//
// English sentences are built from the verb forms below, so every tense of a
// situation is consistent; the Bangla is written by hand.

export const TENSES = [
  {
    id: "be",
    day: 1,
    name: "am / is / are",
    nameBn: "be verb (বর্তমান)",
    formula: "I am · he/she/it is · you/we/they are",
    useBn: "এখন কেমন, কোথায়, কী (now, today)",
    negDay: 2,
    negBn: "am/is/are-এর পরে not",
    qBn: "Am/Is/Are আগে, তারপর subject",
  },
  {
    id: "ps",
    day: 4,
    name: "Present simple",
    nameBn: "সাধারণ বর্তমান",
    formula: "I work · he works",
    useBn: "অভ্যাস ও রুটিন (every day, usually)",
    negDay: 5,
    negBn: "don't / doesn't + verb-এর মূল রূপ",
    qBn: "Do / Does + subject + verb-এর মূল রূপ",
  },
  {
    id: "pc",
    day: 10,
    name: "Present continuous",
    nameBn: "চলমান বর্তমান",
    formula: "am/is/are + verb-ing",
    useBn: "এই মুহূর্তে চলছে (now)",
    negDay: 10,
    negBn: "am/is/are + not + verb-ing",
    qBn: "Am/Is/Are + subject + verb-ing",
  },
  {
    id: "was",
    day: 16,
    name: "was / were",
    nameBn: "be verb (অতীত)",
    formula: "I/he/she/it was · you/we/they were",
    useBn: "অতীতে কেমন বা কোথায় ছিল (yesterday)",
    negDay: 16,
    negBn: "wasn't / weren't",
    qBn: "Was / Were + subject",
  },
  {
    id: "past",
    day: 17,
    name: "Past simple",
    nameBn: "সাধারণ অতীত",
    formula: "verb-ed / V2 (went, ate)",
    useBn: "অতীতে হয়ে শেষ (yesterday, last week)",
    negDay: 19,
    negBn: "didn't + verb-এর মূল রূপ (went নয়, go)",
    qBn: "Did + subject + verb-এর মূল রূপ",
  },
  {
    id: "going",
    day: 22,
    name: "going to",
    nameBn: "ভবিষ্যৎ: আগে থেকে ঠিক করা",
    formula: "am/is/are going to + verb",
    useBn: "ঠিক করা পরিকল্পনা (tomorrow, next week)",
    negDay: 22,
    negBn: "am/is/are + not going to + verb",
    qBn: "Am/Is/Are + subject + going to + verb",
  },
  {
    id: "will",
    day: 23,
    name: "will",
    nameBn: "ভবিষ্যৎ",
    formula: "will + verb",
    useBn: "ভবিষ্যৎ, প্রতিশ্রুতি, তখনই নেওয়া সিদ্ধান্ত",
    negDay: 23,
    negBn: "won't (will not) + verb",
    qBn: "Will + subject + verb",
  },
  {
    id: "pp",
    day: 31,
    name: "Present perfect",
    nameBn: "পুরাঘটিত বর্তমান",
    formula: "have/has + V3",
    useBn: "ইতিমধ্যে হয়ে গেছে, জীবনের অভিজ্ঞতা (already, yet, ever)",
    negDay: 31,
    negBn: "haven't / hasn't + V3 … yet",
    qBn: "Have / Has + subject + V3 … yet?",
  },
  {
    id: "pastc",
    day: 33,
    name: "Past continuous",
    nameBn: "চলমান অতীত",
    formula: "was/were + verb-ing",
    useBn: "অতীতের নির্দিষ্ট সময়ে চলছিল (at nine last night)",
    negDay: 33,
    negBn: "wasn't / weren't + verb-ing",
    qBn: "Was / Were + subject + verb-ing",
  },
];
const TENSE = new Map(TENSES.map((t) => [t.id, t]));

/** The tense(s) a lesson day is about; days without one mix all known tenses. */
const FOCUS = {
  1: ["be"], 2: ["be"], 3: ["be"], 4: ["ps"], 5: ["ps"], 6: ["ps"], 8: ["be", "ps"], 9: ["ps"],
  10: ["pc"], 11: ["pc", "ps"], 16: ["was"], 17: ["past"], 18: ["past"], 19: ["past"], 20: ["past"],
  22: ["going"], 23: ["will"], 31: ["pp"], 32: ["pp", "past"], 33: ["pastc"], 36: ["will"], 43: ["pastc", "past"],
};

// Default time words for each tense: [English, Bangla].
const CUE = {
  ps: ["every day", "প্রতিদিন"],
  pc: ["now", "এখন"],
  past: ["yesterday", "গতকাল"],
  going: ["tomorrow", "আগামীকাল (আগে থেকে ঠিক করা)"],
  will: ["tomorrow", "আগামীকাল"],
  pp: ["already", "ইতিমধ্যে"],
  pastc: ["at nine last night", "গতকাল রাত ৯টায়"],
};

// Action situations. v: base, he-form, past, V3, -ing. cue: time-word
// overrides. bn: one sentence per tense (fut = going to / will); a missing
// pp or pastc means that tense doesn't fit the situation.
const A = (s, v, o, cue, bn) => ({ s, v: v.split(" "), o, cue, bn });
const ACTIONS = [
  A("I", "go goes went gone going", "to the office", { pastc: ["at nine yesterday morning", "গতকাল সকাল ৯টায়"] }, {
    ps: "আমি প্রতিদিন অফিসে যাই।",
    pc: "আমি এখন অফিসে যাচ্ছি।",
    past: "আমি গতকাল অফিসে গিয়েছিলাম।",
    fut: "আমি আগামীকাল অফিসে যাব।",
    pastc: "গতকাল সকাল ৯টায় আমি অফিসে যাচ্ছিলাম।",
  }),
  A("My mother", "cook cooks cooked cooked cooking", "dinner", { ps: ["every evening", "প্রতি সন্ধ্যায়"], pastc: ["at eight last night", "গতকাল রাত ৮টায়"] }, {
    ps: "আমার মা প্রতি সন্ধ্যায় রাতের খাবার রান্না করেন।",
    pc: "আমার মা এখন রাতের খাবার রান্না করছেন।",
    past: "আমার মা গতকাল রাতের খাবার রান্না করেছিলেন।",
    fut: "আমার মা আগামীকাল রাতের খাবার রান্না করবেন।",
    pp: "আমার মা ইতিমধ্যে রাতের খাবার রান্না করে ফেলেছেন।",
    pastc: "গতকাল রাত ৮টায় আমার মা রাতের খাবার রান্না করছিলেন।",
  }),
  A("We", "watch watches watched watched watching", "TV", { ps: ["every night", "প্রতি রাতে"] }, {
    ps: "আমরা প্রতি রাতে টিভি দেখি।",
    pc: "আমরা এখন টিভি দেখছি।",
    past: "আমরা গতকাল টিভি দেখেছিলাম।",
    fut: "আমরা আগামীকাল টিভি দেখব।",
    pastc: "গতকাল রাত ৯টায় আমরা টিভি দেখছিলাম।",
  }),
  A("Karim", "write writes wrote written writing", "the report", { ps: ["every week", "প্রতি সপ্তাহে"], pastc: ["at ten yesterday morning", "গতকাল সকাল ১০টায়"] }, {
    ps: "করিম প্রতি সপ্তাহে রিপোর্টটা লেখে।",
    pc: "করিম এখন রিপোর্টটা লিখছে।",
    past: "করিম গতকাল রিপোর্টটা লিখেছিল।",
    fut: "করিম আগামীকাল রিপোর্টটা লিখবে।",
    pp: "করিম ইতিমধ্যে রিপোর্টটা লিখে ফেলেছে।",
    pastc: "গতকাল সকাল ১০টায় করিম রিপোর্টটা লিখছিল।",
  }),
  A(
    "I",
    "have has had had having",
    "breakfast",
    { ps: ["every morning", "প্রতিদিন সকালে"], past: ["this morning", "আজ সকালে"], going: ["tomorrow morning", "আগামীকাল সকালে (আগে থেকে ঠিক করা)"], will: ["tomorrow morning", "আগামীকাল সকালে"], pastc: ["at eight yesterday morning", "গতকাল সকাল ৮টায়"] },
    {
      ps: "আমি প্রতিদিন সকালে নাস্তা করি।",
      pc: "আমি এখন নাস্তা করছি।",
      past: "আমি আজ সকালে নাস্তা করেছি।",
      fut: "আমি আগামীকাল সকালে নাস্তা করব।",
      pp: "আমি ইতিমধ্যে নাস্তা করে ফেলেছি।",
      pastc: "গতকাল সকাল ৮টায় আমি নাস্তা করছিলাম।",
    }
  ),
  A(
    "They",
    "play plays played played playing",
    "cricket",
    { ps: ["every Friday", "প্রতি শুক্রবার"], past: ["last Friday", "গত শুক্রবার"], going: ["next Friday", "আগামী শুক্রবার (আগে থেকে ঠিক করা)"], will: ["next Friday", "আগামী শুক্রবার"], pastc: ["at four yesterday afternoon", "গতকাল বিকেল ৪টায়"] },
    {
      ps: "ওরা প্রতি শুক্রবার ক্রিকেট খেলে।",
      pc: "ওরা এখন ক্রিকেট খেলছে।",
      past: "ওরা গত শুক্রবার ক্রিকেট খেলেছিল।",
      fut: "ওরা আগামী শুক্রবার ক্রিকেট খেলবে।",
      pastc: "গতকাল বিকেল ৪টায় ওরা ক্রিকেট খেলছিল।",
    }
  ),
  A("I", "call calls called called calling", "my mother", { ps: ["every evening", "প্রতি সন্ধ্যায়"], pastc: ["at seven last night", "গতকাল সন্ধ্যা ৭টায়"] }, {
    ps: "আমি প্রতি সন্ধ্যায় মাকে ফোন করি।",
    pc: "আমি এখন মাকে ফোন করছি।",
    past: "আমি গতকাল মাকে ফোন করেছিলাম।",
    fut: "আমি আগামীকাল মাকে ফোন করব।",
    pp: "আমি ইতিমধ্যে মাকে ফোন করেছি।",
    pastc: "গতকাল সন্ধ্যা ৭টায় আমি মাকে ফোন করছিলাম।",
  }),
  A("Nadia", "read reads read read reading", "the newspaper", { ps: ["every morning", "প্রতিদিন সকালে"], pastc: ["at seven yesterday morning", "গতকাল সকাল ৭টায়"] }, {
    ps: "নাদিয়া প্রতিদিন সকালে পত্রিকা পড়ে।",
    pc: "নাদিয়া এখন পত্রিকা পড়ছে।",
    past: "নাদিয়া গতকাল পত্রিকা পড়েছিল।",
    fut: "নাদিয়া আগামীকাল পত্রিকা পড়বে।",
    pp: "নাদিয়া ইতিমধ্যে পত্রিকা পড়ে ফেলেছে।",
    pastc: "গতকাল সকাল ৭টায় নাদিয়া পত্রিকা পড়ছিল।",
  }),
  A(
    "They",
    "clean cleans cleaned cleaned cleaning",
    "the house",
    { ps: ["every Saturday", "প্রতি শনিবার"], past: ["last Saturday", "গত শনিবার"], going: ["next Saturday", "আগামী শনিবার (আগে থেকে ঠিক করা)"], will: ["next Saturday", "আগামী শনিবার"], pastc: ["at ten yesterday morning", "গতকাল সকাল ১০টায়"] },
    {
      ps: "ওরা প্রতি শনিবার ঘর পরিষ্কার করে।",
      pc: "ওরা এখন ঘর পরিষ্কার করছে।",
      past: "ওরা গত শনিবার ঘর পরিষ্কার করেছিল।",
      fut: "ওরা আগামী শনিবার ঘর পরিষ্কার করবে।",
      pp: "ওরা ইতিমধ্যে ঘর পরিষ্কার করে ফেলেছে।",
      pastc: "গতকাল সকাল ১০টায় ওরা ঘর পরিষ্কার করছিল।",
    }
  ),
  A("My brother", "study studies studied studied studying", "English", { ps: ["every night", "প্রতি রাতে"], pastc: ["at ten last night", "গতকাল রাত ১০টায়"] }, {
    ps: "আমার ভাই প্রতি রাতে ইংরেজি পড়ে।",
    pc: "আমার ভাই এখন ইংরেজি পড়ছে।",
    past: "আমার ভাই গতকাল ইংরেজি পড়েছিল।",
    fut: "আমার ভাই আগামীকাল ইংরেজি পড়বে।",
    pastc: "গতকাল রাত ১০টায় আমার ভাই ইংরেজি পড়ছিল।",
  }),
  A(
    "I",
    "buy buys bought bought buying",
    "vegetables",
    { ps: ["every Friday", "প্রতি শুক্রবার"], past: ["last Friday", "গত শুক্রবার"], going: ["next Friday", "আগামী শুক্রবার (আগে থেকে ঠিক করা)"], will: ["next Friday", "আগামী শুক্রবার"], pastc: ["at five yesterday afternoon", "গতকাল বিকেল ৫টায়"] },
    {
      ps: "আমি প্রতি শুক্রবার সবজি কিনি।",
      pc: "আমি এখন সবজি কিনছি।",
      past: "আমি গত শুক্রবার সবজি কিনেছিলাম।",
      fut: "আমি আগামী শুক্রবার সবজি কিনব।",
      pp: "আমি ইতিমধ্যে সবজি কিনে ফেলেছি।",
      pastc: "গতকাল বিকেল ৫টায় আমি সবজি কিনছিলাম।",
    }
  ),
  A("We", "eat eats ate eaten eating", "lunch", { pastc: ["at one yesterday afternoon", "গতকাল দুপুর ১টায়"] }, {
    ps: "আমরা প্রতিদিন দুপুরের খাবার খাই।",
    pc: "আমরা এখন দুপুরের খাবার খাচ্ছি।",
    past: "আমরা গতকাল দুপুরের খাবার খেয়েছিলাম।",
    fut: "আমরা আগামীকাল দুপুরের খাবার খাব।",
    pp: "আমরা ইতিমধ্যে দুপুরের খাবার খেয়ে ফেলেছি।",
    pastc: "গতকাল দুপুর ১টায় আমরা দুপুরের খাবার খাচ্ছিলাম।",
  }),
  A("Mitu", "send sends sent sent sending", "emails to clients", { pastc: ["at eleven yesterday morning", "গতকাল সকাল ১১টায়"] }, {
    ps: "মিতু প্রতিদিন ক্লায়েন্টদের ইমেইল পাঠায়।",
    pc: "মিতু এখন ক্লায়েন্টদের ইমেইল পাঠাচ্ছে।",
    past: "মিতু গতকাল ক্লায়েন্টদের ইমেইল পাঠিয়েছিল।",
    fut: "মিতু আগামীকাল ক্লায়েন্টদের ইমেইল পাঠাবে।",
    pp: "মিতু ইতিমধ্যে ক্লায়েন্টদের ইমেইল পাঠিয়ে ফেলেছে।",
    pastc: "গতকাল সকাল ১১টায় মিতু ক্লায়েন্টদের ইমেইল পাঠাচ্ছিল।",
  }),
  A(
    "I",
    "walk walks walked walked walking",
    "in the park",
    { ps: ["every morning", "প্রতিদিন সকালে"], past: ["yesterday morning", "গতকাল সকালে"], going: ["tomorrow morning", "আগামীকাল সকালে (আগে থেকে ঠিক করা)"], will: ["tomorrow morning", "আগামীকাল সকালে"], pastc: ["at six yesterday morning", "গতকাল সকাল ৬টায়"] },
    {
      ps: "আমি প্রতিদিন সকালে পার্কে হাঁটি।",
      pc: "আমি এখন পার্কে হাঁটছি।",
      past: "আমি গতকাল সকালে পার্কে হেঁটেছিলাম।",
      fut: "আমি আগামীকাল সকালে পার্কে হাঁটব।",
      pastc: "গতকাল সকাল ৬টায় আমি পার্কে হাঁটছিলাম।",
    }
  ),
  A(
    "My father",
    "wash washes washed washed washing",
    "the car",
    { ps: ["every Friday", "প্রতি শুক্রবার"], past: ["last Friday", "গত শুক্রবার"], going: ["next Friday", "আগামী শুক্রবার (আগে থেকে ঠিক করা)"], will: ["next Friday", "আগামী শুক্রবার"], pastc: ["at nine yesterday morning", "গতকাল সকাল ৯টায়"] },
    {
      ps: "আমার বাবা প্রতি শুক্রবার গাড়িটা ধোন।",
      pc: "আমার বাবা এখন গাড়িটা ধুচ্ছেন।",
      past: "আমার বাবা গত শুক্রবার গাড়িটা ধুয়েছিলেন।",
      fut: "আমার বাবা আগামী শুক্রবার গাড়িটা ধোবেন।",
      pp: "আমার বাবা ইতিমধ্যে গাড়িটা ধুয়ে ফেলেছেন।",
      pastc: "গতকাল সকাল ৯টায় আমার বাবা গাড়িটা ধুচ্ছিলেন।",
    }
  ),
];

// be-verb situations: subject, complement, [now cue, past cue], [Bangla now, Bangla past].
const B = (s, c, cues, bn) => ({ s, c, cues, bn });
const BES = [
  B("I", "busy", [["now", "এখন"], ["yesterday", "গতকাল"]], ["আমি এখন ব্যস্ত।", "আমি গতকাল ব্যস্ত ছিলাম।"]),
  B("She", "at home", [["now", "এখন"], ["yesterday", "গতকাল"]], ["সে (মেয়েটা) এখন বাসায়।", "সে (মেয়েটা) গতকাল বাসায় ছিল।"]),
  B("They", "tired", [["today", "আজ"], ["yesterday", "গতকাল"]], ["ওরা আজ ক্লান্ত।", "ওরা গতকাল ক্লান্ত ছিল।"]),
  B("My father", "in Dhaka", [["today", "আজ"], ["last week", "গত সপ্তাহে"]], ["আমার বাবা আজ ঢাকায়।", "আমার বাবা গত সপ্তাহে ঢাকায় ছিলেন।"]),
  B("We", "happy", [["today", "আজ"], ["yesterday", "গতকাল"]], ["আমরা আজ খুশি।", "আমরা গতকাল খুশি ছিলাম।"]),
  B("The shop", "open", [["now", "এখন"], ["yesterday", "গতকাল"]], ["দোকানটা এখন খোলা।", "দোকানটা গতকাল খোলা ছিল।"]),
  B("It", "hot", [["today", "আজ"], ["yesterday", "গতকাল"]], ["আজ গরম।", "গতকাল গরম ছিল।"]),
  B("Karim", "at the office", [["now", "এখন"], ["yesterday", "গতকাল"]], ["করিম এখন অফিসে।", "করিম গতকাল অফিসে ছিল।"]),
];

// ---------- Building English sentences ----------

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const join = (...parts) => parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
const low = (s) => (/^(My|The|It|They|She|He|We)\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function person(s) {
  const k = s.toLowerCase();
  if (k === "i") return { be: "am", beNeg: "'m not", was: "was", have: "have", third: false };
  if (["we", "they", "you"].includes(k)) return { be: "are", beNeg: "aren't", was: "were", have: "have", third: false };
  return { be: "is", beNeg: "isn't", was: "was", have: "has", third: true };
}
/** Questions are asked to the listener: I/we → you, my/our → your. */
function asked(s, o) {
  const toYou = /^(i|we)$/i.test(s);
  const subj = toYou ? "you" : s.replace(/^My /, "your ").replace(/^(The|It|They|She|He)\b/, (m) => m.toLowerCase());
  const obj = toYou ? o.replace(/\bmy\b/g, "your").replace(/\bour\b/g, "your") : o;
  return { subj, obj, toYou };
}
const cueOf = (sit, tense) => sit.cue?.[tense] ?? CUE[tense];

/** Affirmative, negative and question forms of an action situation in a tense. */
function actionForms(sit, tense) {
  const [base, third, past, v3, ing] = sit.v;
  const P = person(sit.s);
  const Q = asked(sit.s, sit.o);
  const QP = person(Q.subj);
  const S = sit.s;
  const o = sit.o;
  const [cue] = cueOf(sit, tense);
  const subjBe = (p, s) => (s === "I" ? "I'm" : `${s} ${p.be}`);
  switch (tense) {
    case "ps":
      return {
        aff: join(S, P.third ? third : base, o, cue),
        neg: join(S, P.third ? "doesn't" : "don't", base, o, cue),
        q: join(QP.third ? "Does" : "Do", Q.subj, base, Q.obj, cue),
      };
    case "pc":
      return {
        aff: join(subjBe(P, S), ing, o, cue),
        neg: join(S === "I" ? "I'm not" : `${S} ${P.beNeg}`, ing, o, cue),
        q: join(cap(QP.be), Q.subj, ing, Q.obj, cue),
      };
    case "past":
      return { aff: join(S, past, o, cue), neg: join(S, "didn't", base, o, cue), q: join("Did", Q.subj, base, Q.obj, cue) };
    case "going":
      return {
        aff: join(subjBe(P, S), "going to", base, o, cue),
        neg: join(S === "I" ? "I'm not" : `${S} ${P.beNeg}`, "going to", base, o, cue),
        q: join(cap(QP.be), Q.subj, "going to", base, Q.obj, cue),
      };
    case "will":
      return { aff: join(S, "will", base, o, cue), neg: join(S, "won't", base, o, cue), q: join("Will", Q.subj, base, Q.obj, cue) };
    case "pp":
      return {
        aff: join(S, P.have, "already", v3, o),
        neg: join(S, P.have === "has" ? "hasn't" : "haven't", v3, o, "yet"),
        q: join(cap(QP.have), Q.subj, v3, Q.obj, "yet"),
      };
    case "pastc":
      return {
        aff: join(S, P.was, ing, o, cue),
        neg: join(S, P.was === "was" ? "wasn't" : "weren't", ing, o, cue),
        q: join(cap(QP.was), Q.subj, ing, Q.obj, cue),
      };
    default:
      throw new Error("unknown tense " + tense);
  }
}

function beForms(sit, tense) {
  const P = person(sit.s);
  const Q = asked(sit.s, sit.c);
  const QP = person(Q.subj);
  const [[now], [then]] = sit.cues;
  if (tense === "be") {
    return {
      aff: join(sit.s === "I" ? "I'm" : `${sit.s} ${P.be}`, sit.c, now),
      neg: join(sit.s === "I" ? "I'm not" : `${sit.s} ${P.beNeg}`, sit.c, now),
      q: join(cap(QP.be), Q.subj, Q.obj, now),
    };
  }
  return {
    aff: join(sit.s, P.was, sit.c, then),
    neg: join(sit.s, P.was === "was" ? "wasn't" : "weren't", sit.c, then),
    q: join(cap(QP.was), Q.subj, Q.obj, then),
  };
}

const isBe = (t) => t === "be" || t === "was";
const supports = (sit, t) => (isBe(t) ? !!sit.c : !sit.c && !!sit.bn[t === "going" || t === "will" ? "fut" : t]);
const forms = (sit, t) => {
  const f = isBe(t) ? beForms(sit, t) : actionForms(sit, t);
  return { aff: cap(f.aff) + ".", neg: cap(f.neg) + ".", q: cap(f.q) + "?" };
};
const bnOf = (sit, t) => (isBe(t) ? sit.bn[t === "be" ? 0 : 1] : sit.bn[t === "going" || t === "will" ? "fut" : t]);
const cueBnOf = (sit, t) => (isBe(t) ? sit.cues[t === "be" ? 0 : 1][1] : cueOf(sit, t)[1]);
const hintOf = (sit) => (sit.c ? `${low(sit.s)} · ${sit.c}` : `${low(sit.s)} · ${sit.v[0]} · ${sit.o}`);

// ---------- Choosing a day's drill ----------

function rng(seed) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OPEN = {
  be: [
    ["নিজের সম্পর্কে ২–৩টা বাক্য বলুন: আপনি কে, কোথা থেকে, কী করেন।", "I am Karim. I am from Rangpur. I am a sales officer."],
    ["পরিবারের একজনকে বর্ণনা করুন: সে কে, কেমন।", "My sister is a nurse. She is very kind."],
  ],
  ps: [
    ["রোজ সকালে আপনি কী কী করেন?", "I wake up at six and I have breakfast at seven."],
    ["পরিবারের একজন রোজ কী করেন? (he/she দিয়ে, verb-এ s)", "My father goes to the market every morning."],
    ["এমন কী কাজ আছে যা আপনি কখনো করেন না? (never / don't)", "I never smoke, and I don't drink coffee at night."],
  ],
  pc: [
    ["এই মুহূর্তে আপনি কী করছেন?", "I am learning English on my phone now."],
    ["এখন আপনার বাসায় বা অফিসে কে কী করছে?", "My mother is cooking and my brother is watching TV."],
  ],
  was: [["গতকাল সন্ধ্যায় আপনি কোথায় ছিলেন, কেমন ছিলেন?", "I was at home yesterday evening. I was very tired."]],
  past: [
    ["গতকাল আপনি কী কী করেছেন?", "Yesterday I went to the office and then I visited my uncle."],
    ["শেষ ছুটির দিনে কী করেছিলেন?", "Last Friday I watched a movie with my family."],
    ["গত সপ্তাহে কোন কাজটা করা হয়নি? (didn't)", "I didn't go to the gym last week because I was busy."],
  ],
  going: [["আগামী শুক্রবারের পরিকল্পনা কী?", "Next Friday I am going to visit my parents."]],
  will: [
    ["৫ বছর পরে আপনার জীবন কেমন হবে বলে মনে করেন?", "In five years, I will have a better job and I will live in my own flat."],
    ["কাউকে একটা কথা দিন (promise)।", "Don't worry, I will call you tonight."],
  ],
  pp: [
    ["জীবনে কোথায় কোথায় গিয়েছেন? (have been to)", "I have been to Sylhet and Cox's Bazar, but I have never been abroad."],
    ["আজ ইতিমধ্যে কী কী করে ফেলেছেন?", "I have already had lunch and I have finished my report."],
  ],
  pastc: [
    ["গতকাল রাত ৯টায় আপনি কী করছিলেন?", "At nine last night I was watching TV with my family."],
    ["কোনো কাজ করার সময় হঠাৎ কিছু ঘটেছিল? (was …ing when …)", "I was cooking when the power went out."],
  ],
};

const info = (t) => {
  const { negDay: _n, ...rest } = TENSE.get(t);
  return rest;
};

/**
 * The tense drill for a plan day: the tenses known by then, the day's focus,
 * and the items. Deterministic per day, so the page shows the same drill.
 */
export function tenseDrillFor(d) {
  const day = d.day;
  const rand = rng(day);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const known = TENSES.filter((t) => t.day <= day).map((t) => t.id);
  const focus = d.type === "lesson" ? (FOCUS[day] ?? []).filter((t) => known.includes(t)) : [];
  const others = known.filter((t) => !focus.includes(t));
  // Mixed days lean on the newer tenses, which need the most practice.
  const weighted = known.flatMap((t, i) => Array(i + 1).fill(t));
  const fill = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      if (focus.length && (i < 3 || !others.length)) out.push(focus[i % focus.length]);
      else out.push(others.length && focus.length ? pick(others) : pick(weighted));
    }
    return out;
  };
  const used = new Set();
  const situation = (t) => {
    const pool = (isBe(t) ? BES : ACTIONS).filter((s) => supports(s, t));
    const fresh = pool.filter((s) => !used.has(s));
    const s = pick(fresh.length ? fresh : pool);
    used.add(s);
    return s;
  };
  const why = (sit, t) => `${cueBnOf(sit, t)} → ${TENSE.get(t).name} (${TENSE.get(t).formula})`;

  // 1. Bangla with a time word → English.
  const say = fill(5).map((t, i) => {
    const sit = situation(t);
    const f = forms(sit, t);
    const answers = [f.aff];
    // Bangla future (যাব) is both going to and will, once both are known.
    if ((t === "going" || t === "will") && known.includes("will")) answers.push(forms(sit, t === "going" ? "will" : "going").aff);
    return { id: `say-${i}`, tense: t, prompt: bnOf(sit, t), hint: hintOf(sit), answers, model: f.aff, whyBn: why(sit, t) };
  });

  // 2. Make it negative / a question.
  const formTenses = known.filter((t) => TENSE.get(t).negDay <= day);
  const formFocus = focus.filter((t) => formTenses.includes(t));
  const formItems = formTenses.length
    ? [0, 1, 2].map((i) => {
        const t = formFocus.length && i < 2 ? formFocus[i % formFocus.length] : pick(formTenses);
        const sit = situation(t);
        const f = forms(sit, t);
        const kind = i === 1 ? "q" : i === 0 ? "neg" : rand() < 0.5 ? "neg" : "q";
        const target = f[kind];
        const T = TENSE.get(t);
        const toYou = kind === "q" && /^(i|we)$/i.test(sit.s);
        return {
          id: `form-${i}`,
          tense: t,
          kind,
          prompt: f.aff,
          task: kind === "neg" ? "না-বাচক করুন" : toYou ? "প্রশ্ন করুন (you দিয়ে জিজ্ঞেস করুন)" : "প্রশ্ন করুন",
          answers: [target],
          model: target,
          whyBn: `${T.name}: ${kind === "neg" ? T.negBn : T.qBn}`,
        };
      })
    : [];

  // 3. One sentence through every action tense known so far.
  const actionTenses = known.filter((t) => !isBe(t));
  let ladder = null;
  if (actionTenses.length >= 2) {
    const best = Math.max(...ACTIONS.map((s) => actionTenses.filter((t) => supports(s, t)).length));
    const sit = pick(ACTIONS.filter((s) => actionTenses.filter((t) => supports(s, t)).length === best));
    const steps = actionTenses.filter((t) => supports(sit, t));
    const [first, ...rest] = steps;
    ladder = {
      start: forms(sit, first).aff,
      startBn: bnOf(sit, first),
      steps: rest.map((t, i) => {
        const f = forms(sit, t);
        const [cueEn, cueBn] = cueOf(sit, t);
        return { id: `ladder-${i}`, tense: t, cueEn: t === "pp" ? "already" : cueEn, cueBn, answers: [f.aff], model: f.aff, whyBn: why(sit, t) };
      }),
    };
  }

  // 4. About your own life.
  const openTenses = [...new Set([focus[0] ?? pick(weighted), others.length ? pick(others) : pick(known)])];
  const open = openTenses.map((t, i) => {
    const [promptBn, sample] = OPEN[t][(day + i) % OPEN[t].length];
    return { id: `open-${i}`, tense: t, promptBn, sample };
  });

  return {
    focus,
    known: known.map(info),
    upcoming: TENSES.filter((t) => t.day > day).map((t) => info(t.id)),
    say,
    forms: formItems,
    ladder,
    open,
  };
}

/** Startup check: every day builds a drill without gaps. */
export function checkTenseDrills(days) {
  const bad = [];
  for (const d of days) {
    const x = tenseDrillFor(d);
    const texts = [
      ...x.say.flatMap((i) => [i.prompt, i.model, ...i.answers]),
      ...x.forms.flatMap((i) => [i.prompt, i.model]),
      ...(x.ladder ? [x.ladder.start, ...x.ladder.steps.map((s) => s.model)] : []),
      ...x.open.flatMap((o) => [o.promptBn, o.sample]),
    ];
    if (texts.some((t) => !t || /undefined|null/.test(t))) bad.push(d.day);
  }
  if (bad.length) throw new Error("tenseDrills.js: broken drill on day " + bad.join(", "));
}

export const tenseById = TENSE;
