// The 45 main lessons (Zero -> Medium). `day` is the lesson number; the
// chapters (chapters.js) decide where each lesson comes in the course.
// Words are written as "english=বাংলা; english=বাংলা" and parsed below.

function w(list) {
  return list
    .split(";")
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const [en, bn] = pair.split("=").map((s) => s.trim());
      return { en, bn };
    });
}

function ex(...pairs) {
  return pairs.map(([en, bn]) => ({ en, bn }));
}

export const phases = [
  {
    id: 1,
    title: "Foundation",
    titleBn: "ভিত্তি: Sentence বানাতে শেখা",
    days: [1, 15],
    goalBn: "Present tense-এ সহজ sentence বানাতে পারা, প্রশ্ন করতে পারা, নিজের সম্পর্কে ১ মিনিট বলতে পারা।",
  },
  {
    id: 2,
    title: "Past, Future & Conversation",
    titleBn: "Past, Future ও কথোপকথন",
    days: [16, 30],
    goalBn: "গতকাল কী করেছেন আর আগামীকাল কী করবেন বলতে পারা; মতামত দেওয়া; অফিসে ভদ্রভাবে অনুরোধ করা।",
  },
  {
    id: 3,
    title: "Natural & Office English",
    titleBn: "স্বাভাবিক ইংরেজি ও অফিস ইংরেজি",
    days: [31, 45],
    goalBn: "অফিস, ফোন, email ও interview-এ ইংরেজি ব্যবহার করা; শেষে ৩ মিনিট টানা কথা বলা।",
  },
];

// Weekly units, like the units of a coursebook: one theme, one can-do goal,
// the week's grammar, and a review day at the end (Day 7, 14 … 42).
// Grammar order follows the A1–B1 inventories (British Council / EAQUALS
// Core Inventory for General English, Murphy's Essential Grammar in Use);
// topic order follows elementary coursebooks (Headway, English File):
// me → my world → shopping and the past → plans and opinions → experience →
// work → fluency.
export const weeks = [
  {
    n: 1,
    days: [1, 7],
    level: "A1",
    title: "Me and my day",
    titleBn: "আমি ও আমার দিন",
    goalBn: "নিজের, পরিবারের আর রোজকার রুটিনের কথা সহজ বাক্যে বলতে ও জিজ্ঞেস করতে পারবেন।",
    grammarBn: "am/is/are · my/his/her · have/has · present simple · at/on/in · how often",
    canDo: [
      "নিজের নাম, জেলা, কাজ আর পরিবারের পরিচয় দিতে পারি।",
      "Are you…? / Do you…? দিয়ে প্রশ্ন করে উত্তর দিতে পারি।",
      "নিজের রোজকার রুটিন সময়সহ বলতে পারি।",
      "কোন কাজ কতবার করি (always, usually, never) বলতে পারি।",
    ],
  },
  {
    n: 2,
    days: [8, 14],
    level: "A1",
    title: "My world",
    titleBn: "আমার চারপাশ",
    goalBn: "বাসা, খাবার, অফিস, অনুভূতি, শরীর আর রাস্তার কথা বলতে পারবেন; এই মুহূর্তে কী হচ্ছে বলতে পারবেন।",
    grammarBn: "there is/are · Wh-প্রশ্ন · would like · present continuous · can · directions",
    canDo: [
      "নিজের বাসা বর্ণনা করতে পারি (There is / There are)।",
      "রেস্টুরেন্টে ভদ্রভাবে খাবার চাইতে পারি (I'd like…)।",
      "এই মুহূর্তে কে কী করছে বলতে পারি।",
      "শরীর খারাপ হলে ডাক্তারকে বলতে আর কাউকে রাস্তা বুঝিয়ে দিতে পারি।",
    ],
  },
  {
    n: 3,
    days: [15, 21],
    level: "A1–A2",
    title: "Shopping and the past",
    titleBn: "কেনাকাটা ও গতকালের গল্প",
    goalBn: "দোকানে দাম জিজ্ঞেস করে কিনতে পারবেন; গতকাল বা গত সপ্তাহে কী হয়েছিল ক্রম মেনে বলতে পারবেন।",
    grammarBn: "how much/many · this/these · was/were · past simple · did/didn't",
    canDo: [
      "দোকানে দাম, মাপ, রং জিজ্ঞেস করে কিনতে পারি।",
      "গতকাল কোথায় ছিলাম, আবহাওয়া কেমন ছিল বলতে পারি।",
      "গত ছুটির দিনে কী করেছি ক্রম মেনে (first, then, finally) বলতে পারি।",
      "Did you…? দিয়ে অতীতের প্রশ্ন করতে পারি।",
    ],
  },
  {
    n: 4,
    days: [22, 28],
    level: "A2",
    title: "Plans, likes and opinions",
    titleBn: "পরিকল্পনা, পছন্দ ও মতামত",
    goalBn: "পরিকল্পনা ও স্বপ্নের কথা বলতে, পছন্দ-অপছন্দ আর মতামত কারণসহ জানাতে, ভদ্রভাবে অনুরোধ আর পরামর্শ দিতে পারবেন।",
    grammarBn: "going to · will · like + -ing / want to · I think… because · could/may · should/must",
    canDo: [
      "আগামী সপ্তাহের পরিকল্পনা আর ৫ বছরের স্বপ্নের কথা বলতে পারি।",
      "শখ আর পছন্দ-অপছন্দের কথা বলতে পারি।",
      "কারণসহ নিজের মতামত দিতে পারি।",
      "ভদ্রভাবে অনুরোধ করতে, অনুমতি চাইতে আর পরামর্শ দিতে পারি।",
    ],
  },
  {
    n: 5,
    days: [29, 35],
    level: "A2",
    title: "Comparing and experience",
    titleBn: "তুলনা ও জীবনের অভিজ্ঞতা",
    goalBn: "তুলনা করতে, নিজের পরিচয় গুছিয়ে দিতে, জীবনের অভিজ্ঞতা আর কোনো ঘটনা কীভাবে ঘটল বলতে পারবেন।",
    grammarBn: "comparatives · present perfect · present perfect vs past · past continuous · connectors",
    canDo: [
      "দুটো জায়গা বা জিনিসের তুলনা করতে পারি।",
      "জীবনের অভিজ্ঞতা বলতে পারি (I have been to…), আর কখন ঘটেছিল বলতে past simple ব্যবহার করতে পারি।",
      "একটা সমস্যার ঘটনা বলতে পারি (I was… when…)।",
      "connector দিয়ে ছোট বাক্য জুড়ে লম্বা করে বলতে পারি।",
    ],
  },
  {
    n: 6,
    days: [36, 42],
    level: "A2–B1",
    title: "English at work",
    titleBn: "অফিসের ইংরেজি",
    goalBn: "অফিসে আপডেট দিতে, ইমেইল লিখতে, ফোন ধরতে, মিটিংয়ে কথা বলতে আর ইন্টারভিউ দিতে পারবেন।",
    grammarBn: "if + will · phrasal verbs · passive (was sent) · email ও ফোনের ভাষা",
    canDo: [
      "If… will… দিয়ে শর্ত আর ফলাফল বলতে পারি।",
      "বসকে কাজের আপডেট দিতে পারি (The report was sent…)।",
      "ছুটি বা রিপোর্ট নিয়ে ছোট অফিস ইমেইল লিখতে পারি।",
      "ফোনে না বুঝলে আবার বলতে বলতে আর ইন্টারভিউর মূল প্রশ্নের উত্তর দিতে পারি।",
    ],
  },
  {
    n: 7,
    days: [43, 45],
    level: "B1−",
    title: "Speaking with confidence",
    titleBn: "আত্মবিশ্বাসে কথা বলা",
    goalBn: "গল্প জমিয়ে বলতে, স্বাভাবিক সুরে আটকে না গিয়ে কথা বলতে আর ৩ মিনিট টানা নিজের জীবন ও লক্ষ্য নিয়ে বলতে পারবেন।",
    grammarBn: "storytelling · used to · natural speech",
    canDo: [
      "জীবনের একটা ঘটনা শুরু-মাঝ-শেষ মেনে গল্পের মতো বলতে পারি।",
      "ছোটবেলার অভ্যাস used to দিয়ে বলতে পারি।",
      "ভাবার সময় Well…, Actually… বলে কথা চালিয়ে যেতে পারি।",
      "৩ মিনিট টানা নিজের জীবন আর লক্ষ্য নিয়ে বলতে পারি।",
    ],
  },
];

/** The week unit a plan day belongs to. */
export const weekOf = (day) => weeks.find((w) => day >= w.days[0] && day <= w.days[1]);

// Tests: 1-6 are the weekly review days, 7 is the final test on Day 45.
export const tests = [
  { id: 1, day: 7, title: "Test 1", coversDays: [1, 6] },
  { id: 2, day: 14, title: "Test 2", coversDays: [8, 13] },
  { id: 3, day: 21, title: "Test 3", coversDays: [15, 20] },
  { id: 4, day: 28, title: "Test 4", coversDays: [22, 27] },
  { id: 5, day: 35, title: "Test 5", coversDays: [29, 34] },
  { id: 6, day: 42, title: "Test 6", coversDays: [36, 41] },
  { id: 7, day: 45, title: "Final Test", coversDays: [1, 44] },
];

const bn = (n) => n.toLocaleString("bn-BD");

function review(day, testId, reviewDays, speak) {
  return {
    day,
    type: "review",
    testId,
    title: `Review + Catch-up + Test ${testId}`,
    titleBn: "রিভিশন, পিছিয়ে থাকা কাজ শেষ করা ও টেস্ট",
    reviewDays,
    words: [],
    verbs: null,
    write: `পাঠ ${bn(reviewDays[0])}–${bn(reviewDays[1])}-এর সব শব্দ রিভিশন করুন। আগের পাঠগুলোর বাকি কাজ শেষ করুন।`,
    speak,
  };
}

export const days = [
  // ---------------- Phase 1 ----------------
  {
    day: 1,
    type: "lesson",
    title: "am / is / are",
    titleBn: "নিজের পরিচয়",
    grammar: {
      formula: "Subject + am / is / are + ...",
      explainBn:
        "I-এর সাথে am, he/she/it ও একজনের নামের সাথে is, আর you/we/they-এর সাথে are বসে। বাংলায় \"আমি করিম\" বলি, কিন্তু ইংরেজিতে মাঝে am লাগে: I am Karim.",
      examples: ex(
        ["I am Karim.", "আমি করিম।"],
        ["She is a teacher.", "সে একজন শিক্ষক।"],
        ["They are busy.", "তারা ব্যস্ত।"],
        ["I am from Cumilla.", "আমি কুমিল্লা থেকে।"]
      ),
    },
    words: w("name=নাম; from=থেকে; live=বাস করা; job=চাকরি; office=অফিস; family=পরিবার; friend=বন্ধু; meet=দেখা হওয়া; morning=সকাল; evening=সন্ধ্যা"),
    verbs: [1, 10],
    starter: "Pronouns",
    write: "নিজের নাম, জেলা, চাকরি নিয়ে ১০টা sentence লিখুন: \"My name is… I am from… I am a…\"",
    speak: "১ মিনিট নিজের পরিচয় বলুন ও মোবাইলে রেকর্ড করে রেখে দিন — এটাই আপনার প্রথম রেকর্ডিং।",
  },
  {
    day: 2,
    type: "lesson",
    title: "am not / Are you…?",
    titleBn: "না-বাচক ও প্রশ্ন (be verb)",
    grammar: {
      formula: "Subject + am/is/are + not  ·  Am/Is/Are + subject + …?",
      explainBn:
        "না বলতে am/is/are-এর পরে not বসান। প্রশ্ন করতে am/is/are-কে subject-এর আগে নিয়ে আসুন। ছোট উত্তর: Yes, I am. / No, I am not.",
      examples: ex(
        ["I am not busy.", "আমি ব্যস্ত না।"],
        ["Are you ready?", "তুমি কি তৈরি?"],
        ["Is he your brother?", "সে কি তোমার ভাই?"],
        ["Yes, I am. / No, I am not.", "হ্যাঁ। / না।"]
      ),
    },
    words: w("thanks=ধন্যবাদ; sorry=দুঃখিত; please=দয়া করে; welcome=স্বাগতম; fine=ভালো; busy=ব্যস্ত; free=ফাঁকা; ready=তৈরি; happy=খুশি; tired=ক্লান্ত"),
    verbs: [11, 20],
    starter: "Be / Have / Do",
    write: "৫টা \"Are you…?\" প্রশ্ন লিখুন, প্রতিটার উত্তর দিন: \"Yes, I am. / No, I am not.\"",
    speak: "প্রশ্ন আর উত্তরগুলো জোরে ৩ বার বলুন।",
  },
  {
    day: 3,
    type: "lesson",
    title: "have / has",
    titleBn: "পরিবার",
    grammar: {
      formula: "I/you/we/they + have  ·  he/she/it + has",
      explainBn:
        "\"আমার … আছে\" বলতে have ব্যবহার করুন। He, she, it বা একজনের নাম হলে has হয়।",
      examples: ex(
        ["I have two brothers.", "আমার দুই ভাই আছে।"],
        ["He has a car.", "তার একটা গাড়ি আছে।"],
        ["We have a small house.", "আমাদের একটা ছোট বাড়ি আছে।"]
      ),
    },
    words: w("father=বাবা; mother=মা; brother=ভাই; sister=বোন; husband=স্বামী; wife=স্ত্রী; son=ছেলে; daughter=মেয়ে; parents=বাবা-মা; children=বাচ্চারা"),
    verbs: [21, 30],
    starter: "Question words",
    write: "পরিবার নিয়ে ১০টা sentence লিখুন: \"My father is… He has…\"",
    speak: "পরিবারের পরিচয় ১ মিনিট বলুন।",
  },
  {
    day: 4,
    type: "lesson",
    title: "Present simple",
    titleBn: "সময় ও দিন",
    grammar: {
      formula: "Subject + verb  ·  he/she/it + verb + s/es",
      explainBn:
        "প্রতিদিন যা ঘটে বা সবসময় সত্য, তা বলতে present simple। He/she/it হলে verb-এর শেষে s বা es যোগ হয়: work → works, go → goes।",
      examples: ex(
        ["I work in an office.", "আমি একটা অফিসে কাজ করি।"],
        ["He works in a shop.", "সে একটা দোকানে কাজ করে।"],
        ["My brother goes to school.", "আমার ভাই স্কুলে যায়।"]
      ),
    },
    words: w("today=আজ; tomorrow=আগামীকাল; yesterday=গতকাল; week=সপ্তাহ; month=মাস; year=বছর; hour=ঘণ্টা; minute=মিনিট; early=তাড়াতাড়ি; late=দেরি"),
    extraBn: "সপ্তাহের ৭ দিন: Saturday, Sunday, Monday, Tuesday, Wednesday, Thursday, Friday",
    verbs: [31, 40],
    write: "\"I go to the office at 9. My brother goes to school.\" — এভাবে ১০টা sentence লিখুন।",
    speak: "নিজের ও পরিবারের একজনের দৈনিক কাজ ১ মিনিট বলুন।",
  },
  {
    day: 5,
    type: "lesson",
    title: "don't / doesn't + Do / Does…?",
    titleBn: "দৈনিক রুটিন",
    grammar: {
      formula: "Subject + don't/doesn't + verb  ·  Do/Does + subject + verb…?",
      explainBn:
        "Present simple-এ না বলতে don't (he/she/it হলে doesn't) বসান। প্রশ্ন করতে Do/Does দিয়ে শুরু করুন। doesn't/Does থাকলে verb-এ আর s লাগে না।",
      examples: ex(
        ["I don't smoke.", "আমি ধূমপান করি না।"],
        ["She doesn't work on Friday.", "সে শুক্রবার কাজ করে না।"],
        ["Does she work here?", "সে কি এখানে কাজ করে?"],
        ["Do you drink tea?", "তুমি কি চা খাও?"]
      ),
    },
    words: w("wake up=ঘুম থেকে ওঠা; take a shower=গোসল করা; get dressed=জামা পরা; have breakfast=নাস্তা করা; leave=বের হওয়া; reach=পৌঁছানো; come back=ফিরে আসা; lunch=দুপুরের খাবার; dinner=রাতের খাবার; routine=রুটিন"),
    verbs: [41, 50],
    write: "নিজের দৈনিক রুটিন ১০ লাইনে লিখুন + ৫টা \"Do you…?\" প্রশ্ন বানান।",
    speak: "রুটিনটা জোরে বলুন, তারপর বই বন্ধ করে আবার বলুন।",
  },
  {
    day: 6,
    type: "lesson",
    title: "always / usually / never",
    titleBn: "কতবার করেন (present simple অনুশীলন)",
    grammar: {
      formula: "Subject + always/usually/sometimes/never + verb",
      explainBn:
        "কাজটা কতবার করেন বোঝাতে এই শব্দগুলো verb-এর ঠিক আগে বসে। কিন্তু be verb থাকলে পরে বসে: I am always late.",
      examples: ex(
        ["I always wake up at 6.", "আমি সবসময় ৬টায় উঠি।"],
        ["I never eat late.", "আমি কখনো দেরিতে খাই না।"],
        ["How often do you cook?", "তুমি কতবার রান্না করো?"]
      ),
    },
    words: w("always=সবসময়; usually=সাধারণত; often=প্রায়ই; sometimes=মাঝে মাঝে; rarely=কদাচিৎ; never=কখনো না; every day=প্রতিদিন; once=একবার; twice=দুইবার; weekend=সাপ্তাহিক ছুটি"),
    verbs: [51, 60],
    write: "\"How often do you…?\" — ৫টা প্রশ্ন ও নিজের উত্তর লিখুন।",
    speak: "সপ্তাহে কোন কাজ কতবার করেন, ১ মিনিট বলুন।",
  },
  review(7, 1, [1, 6], "\"My Daily Life\" ৮–১০ লাইন লিখে ২ মিনিট বলুন ও রেকর্ড করুন।"),
  {
    day: 8,
    type: "lesson",
    title: "There is / There are + a / an / the",
    titleBn: "বাসা",
    grammar: {
      formula: "There is + a/an + one thing  ·  There are + many things",
      explainBn:
        "কোথাও কিছু আছে বোঝাতে There is (একটা) বা There are (অনেকগুলো)। a ব্যঞ্জনধ্বনির আগে, an স্বরধ্বনির আগে (an apple), আর the নির্দিষ্ট জিনিসের জন্য।",
      examples: ex(
        ["There is a fan in my room.", "আমার রুমে একটা ফ্যান আছে।"],
        ["There are four chairs.", "চারটা চেয়ার আছে।"],
        ["The kitchen is small.", "রান্নাঘরটা ছোট।"]
      ),
    },
    words: w("house=বাড়ি; room=রুম; kitchen=রান্নাঘর; bathroom=বাথরুম; bed=খাট; table=টেবিল; chair=চেয়ার; door=দরজা; window=জানালা; fan=ফ্যান"),
    verbs: [61, 70],
    write: "নিজের বাসা বর্ণনা করুন — ১০ লাইন: \"There is… There are…\"",
    speak: "চোখ বন্ধ করে নিজের রুমের বর্ণনা ১ মিনিট বলুন।",
  },
  {
    day: 9,
    type: "lesson",
    title: "Wh-questions",
    titleBn: "খাবার",
    grammar: {
      formula: "Wh-word + do/does + subject + verb…?",
      explainBn:
        "What, Where, When ইত্যাদি দিয়ে প্রশ্ন: প্রথমে Wh-word, তারপর do/does, তারপর subject আর verb।",
      examples: ex(
        ["What do you eat for lunch?", "তুমি দুপুরে কী খাও?"],
        ["Where do you live?", "তুমি কোথায় থাকো?"],
        ["What is your favourite food?", "তোমার প্রিয় খাবার কী?"]
      ),
    },
    words: w("rice=ভাত; fish=মাছ; meat=মাংস; vegetables=সবজি; egg=ডিম; bread=রুটি; tea=চা; water=পানি; fruit=ফল; favourite=প্রিয়"),
    verbs: [71, 80],
    write: "১০টা Wh-প্রশ্ন লিখুন, প্রতিটার নিজের উত্তর দিন।",
    speak: "প্রশ্ন-উত্তরগুলো দুই চরিত্রে জোরে বলুন।",
  },
  {
    day: 10,
    type: "lesson",
    title: "Present continuous",
    titleBn: "অফিস",
    grammar: {
      formula: "Subject + am/is/are + verb-ing",
      explainBn: "এই মুহূর্তে যে কাজ চলছে, তা বলতে am/is/are + verb-ing।",
      examples: ex(
        ["I am writing an email.", "আমি একটা ইমেইল লিখছি।"],
        ["They are having a meeting.", "তারা মিটিং করছে।"],
        ["My boss is talking to a customer.", "আমার বস একজন গ্রাহকের সাথে কথা বলছেন।"]
      ),
    },
    words: w("boss=বস; colleague=সহকর্মী; manager=ম্যানেজার; team=টিম; meeting=মিটিং; salary=বেতন; task=কাজ; deadline=শেষ সময়; report=রিপোর্ট; customer=গ্রাহক"),
    verbs: [81, 90],
    write: "অফিসে এখন কে কী করছে — ১০টা sentence লিখুন।",
    speak: "অফিসে মনে মনে বলুন আপনি এখন কী করছেন।",
  },
  {
    day: 11,
    type: "lesson",
    title: "Simple vs continuous",
    titleBn: "অনুভূতি (দুই tense-এর অনুশীলন)",
    grammar: {
      formula: "usually + present simple  ·  now + present continuous",
      explainBn:
        "সাধারণত যা করেন → present simple। এই মুহূর্তে যা করছেন → present continuous। অনুভূতি বলতে: I feel + adjective + because…",
      examples: ex(
        ["I usually drink tea, but now I am drinking coffee.", "আমি সাধারণত চা খাই, কিন্তু এখন কফি খাচ্ছি।"],
        ["I feel tired because I have a lot of work today.", "আজ অনেক কাজ, তাই আমি ক্লান্ত।"]
      ),
    },
    words: w("sad=দুঃখী; angry=রাগান্বিত; sick=অসুস্থ; worried=চিন্তিত; excited=উত্তেজিত; bored=বিরক্ত; nervous=নার্ভাস; afraid=ভীত; calm=শান্ত; upset=মন খারাপ"),
    verbs: [91, 100],
    write: "\"I feel… because…\" ৫টা; usually/now জোড়া ৫টা।",
    speak: "আজ কেমন লাগছে আর কেন, ১ মিনিট বলুন।",
  },
  {
    day: 12,
    type: "lesson",
    title: "can / can't",
    titleBn: "শরীর ও স্বাস্থ্য",
    grammar: {
      formula: "Subject + can/can't + verb  ·  Can + subject + verb…?",
      explainBn: "পারা বা না-পারা বোঝাতে can / can't। can-এর পরে verb-এ কখনো s বা -ing বসে না।",
      examples: ex(
        ["I can drive.", "আমি গাড়ি চালাতে পারি।"],
        ["I can't swim.", "আমি সাঁতার কাটতে পারি না।"],
        ["Can you help me?", "আপনি কি আমাকে সাহায্য করতে পারবেন?"],
        ["I have a fever.", "আমার জ্বর।"]
      ),
    },
    words: w("head=মাথা; eye=চোখ; hand=হাত; leg=পা; stomach=পেট; pain=ব্যথা; fever=জ্বর; cough=কাশি; medicine=ওষুধ; doctor=ডাক্তার"),
    verbs: null,
    write: "ডাক্তারের সাথে একটা কথোপকথন লিখুন: \"I have a fever. I can't sleep.\"",
    speak: "কথোপকথনটা দুই চরিত্রে জোরে বলুন।",
  },
  {
    day: 13,
    type: "lesson",
    title: "Prepositions + Directions",
    titleBn: "রাস্তা ও জায়গা",
    grammar: {
      formula: "Go straight · Turn left/right · X is next to / near / in front of Y",
      explainBn:
        "রাস্তা বলতে আদেশের রূপ (Go, Turn, Take) ব্যবহার করুন — subject লাগে না। জায়গা বোঝাতে next to, near, in front of।",
      examples: ex(
        ["Go straight. Turn left.", "সোজা যান। বামে ঘুরুন।"],
        ["The bank is next to the market.", "ব্যাংকটা বাজারের পাশে।"],
        ["The hospital is near my house.", "হাসপাতালটা আমার বাসার কাছে।"]
      ),
    },
    words: w("market=বাজার; hospital=হাসপাতাল; bank=ব্যাংক; shop=দোকান; near=কাছে; far=দূরে; left=বাম; right=ডান; next to=পাশে; in front of=সামনে"),
    verbs: null,
    write: "বাসা থেকে অফিসের পথ লিখুন: \"First go straight, then turn right…\"",
    speak: "পথটা কাউকে বুঝিয়ে দিচ্ছেন এমনভাবে বলুন।",
  },
  review(14, 2, [8, 13], "\"My Office\" নিয়ে ২ মিনিট বলুন ও রেকর্ড করুন।"),
  {
    day: 15,
    type: "lesson",
    title: "How much / How many + some / any",
    titleBn: "কেনাকাটা",
    grammar: {
      formula: "How much + (টাকা/গোনা যায় না)  ·  How many + (গোনা যায়)",
      explainBn:
        "দাম জানতে How much। গুনে বলা যায় এমন জিনিসের সংখ্যা জানতে How many। হ্যাঁ-বাচকে some, প্রশ্ন ও না-বাচকে any।",
      examples: ex(
        ["How much is this shirt?", "এই শার্টটার দাম কত?"],
        ["How many bags do you have?", "তোমার কয়টা ব্যাগ আছে?"],
        ["Do you have any small sizes?", "আপনার কাছে কি ছোট মাপ আছে?"],
        ["I want some fruit.", "আমি কিছু ফল চাই।"]
      ),
    },
    words: w("price=দাম; cheap=সস্তা; expensive=দামি; pay=টাকা দেওয়া; cash=নগদ; change=খুচরা; discount=ছাড়; size=মাপ; colour=রং; receipt=রসিদ"),
    verbs: null,
    write: "দোকানে কেনাকাটার কথোপকথন ১০ লাইনে লিখুন।",
    speak: "বিক্রেতা ও ক্রেতা — দুই চরিত্রে জোরে বলুন।",
  },

  // ---------------- Phase 2 ----------------
  {
    day: 16,
    type: "lesson",
    title: "was / were",
    titleBn: "আবহাওয়া (be verb-এর অতীত)",
    grammar: {
      formula: "I/he/she/it + was  ·  you/we/they + were",
      explainBn: "am/is-এর অতীত was, are-এর অতীত were। না বলতে wasn't / weren't।",
      examples: ex(
        ["It was hot yesterday.", "গতকাল গরম ছিল।"],
        ["We were at home.", "আমরা বাসায় ছিলাম।"],
        ["I wasn't at the office.", "আমি অফিসে ছিলাম না।"]
      ),
    },
    words: w("weather=আবহাওয়া; hot=গরম; cold=ঠান্ডা; rain=বৃষ্টি; sunny=রোদেলা; cloudy=মেঘলা; wind=বাতাস; winter=শীত; summer=গ্রীষ্ম; storm=ঝড়"),
    verbs: null,
    write: "গতকাল কোথায় ছিলেন, আবহাওয়া কেমন ছিল — ১০টা sentence লিখুন।",
    speak: "গতকালের আবহাওয়া ও আপনার দিন ১ মিনিট বলুন।",
  },
  {
    day: 17,
    type: "lesson",
    title: "Past simple (-ed)",
    titleBn: "যাতায়াত",
    grammar: {
      formula: "Subject + verb-ed",
      explainBn: "অতীতে শেষ হয়ে যাওয়া কাজ বলতে বেশিরভাগ verb-এর শেষে -ed যোগ হয়: work → worked, watch → watched।",
      examples: ex(
        ["I worked late.", "আমি দেরি পর্যন্ত কাজ করেছি।"],
        ["We watched a movie.", "আমরা একটা সিনেমা দেখেছি।"],
        ["The bus arrived on time.", "বাস সময়মতো পৌঁছেছিল।"]
      ),
    },
    words: w("bus=বাস; train=ট্রেন; rickshaw=রিকশা; ticket=টিকিট; traffic jam=যানজট; driver=চালক; fare=ভাড়া; seat=আসন; on time=সময়মতো; crowded=ভিড়"),
    verbs: null,
    write: "আজ অফিসে কীভাবে গেলেন — ১০ লাইন past tense-এ লিখুন।",
    speak: "আজকের যাতায়াত ১ মিনিট বলুন।",
  },
  {
    day: 18,
    type: "lesson",
    title: "Irregular past verbs",
    titleBn: "উৎসব ও অনুষ্ঠান (অনিয়মিত verb)",
    grammar: {
      formula: "go → went · eat → ate · see → saw · buy → bought",
      explainBn:
        "কিছু verb-এর অতীত রূপ -ed দিয়ে হয় না, আলাদা করে মুখস্থ করতে হয়। আজ Starter Kit-এর Verb 1–50-এর past form দেখুন।",
      examples: ex(
        ["I went to the market.", "আমি বাজারে গিয়েছিলাম।"],
        ["I saw my friend.", "আমি আমার বন্ধুকে দেখলাম।"],
        ["We ate biryani.", "আমরা বিরিয়ানি খেলাম।"]
      ),
    },
    words: w("wedding=বিয়ের অনুষ্ঠান; guest=অতিথি; relative=আত্মীয়; invite=দাওয়াত দেওয়া; celebrate=উদযাপন করা; gift=উপহার; festival=উৎসব; decorate=সাজানো; photo=ছবি; delicious=সুস্বাদু"),
    verbs: [1, 50],
    verbsShowPast: true,
    write: "শেষ যে বিয়ে বা ঈদে গিয়েছিলেন, তার গল্প ১০ লাইনে লিখুন: \"I went… I saw… We ate…\"",
    speak: "গল্পটা বই না দেখে বলুন।",
  },
  {
    day: 19,
    type: "lesson",
    title: "didn't + Did you…?",
    titleBn: "ফোন ও টেক (অতীতের না-বাচক ও প্রশ্ন)",
    grammar: {
      formula: "Subject + didn't + verb  ·  Did + subject + verb…?",
      explainBn:
        "অতীতে না বলতে didn't, প্রশ্ন করতে Did। didn't/Did থাকলে verb আবার সাধারণ রূপে ফেরে: I didn't go (went না)।",
      examples: ex(
        ["I didn't call him.", "আমি তাকে ফোন করিনি।"],
        ["Did you send the file?", "তুমি কি ফাইলটা পাঠিয়েছ?"],
        ["Yes, I did. / No, I didn't.", "হ্যাঁ। / না।"]
      ),
    },
    words: w("call=কল; message=মেসেজ; charge=চার্জ; battery=ব্যাটারি; internet=ইন্টারনেট; password=পাসওয়ার্ড; send=পাঠানো; receive=পাওয়া; reply=উত্তর দেওয়া; check=চেক করা"),
    verbs: [51, 100],
    verbsShowPast: true,
    write: "১০টা \"Did you…?\" প্রশ্ন লিখুন ও উত্তর দিন।",
    speak: "প্রশ্ন-উত্তর জোরে বলুন।",
  },
  {
    day: 20,
    type: "lesson",
    title: "Past practice: story order",
    titleBn: "গল্পের ক্রম",
    grammar: {
      formula: "First I…, then I…, after that I…, finally I…",
      explainBn: "ঘটনা ক্রম অনুযায়ী বলতে এই শব্দগুলো ব্যবহার করুন। পুরো গল্প past tense-এ থাকবে।",
      examples: ex(
        ["First I woke up at 7.", "প্রথমে আমি ৭টায় উঠলাম।"],
        ["Then I had breakfast.", "তারপর নাস্তা করলাম।"],
        ["Finally I went to bed at 11.", "অবশেষে ১১টায় ঘুমাতে গেলাম।"]
      ),
    },
    words: w("first=প্রথমে; then=তারপর; after that=তারপরে; finally=অবশেষে; before=আগে; after=পরে; later=পরে; last night=গত রাতে; last week=গত সপ্তাহে; ago=আগে"),
    verbs: null,
    write: "\"Yesterday\" — গতকালের পুরো দিন ধাপে ধাপে লিখুন।",
    speak: "গতকালের দিন ২ মিনিট বলুন ও রেকর্ড করুন।",
  },
  review(21, 3, [15, 20], "\"My Last Weekend\" ২ মিনিট বলুন ও রেকর্ড করুন।"),
  {
    day: 22,
    type: "lesson",
    title: "going to",
    titleBn: "পরিকল্পনা",
    grammar: {
      formula: "Subject + am/is/are + going to + verb",
      explainBn: "আগে থেকে ঠিক করা পরিকল্পনা বলতে going to।",
      examples: ex(
        ["I am going to visit my village next week.", "আমি আগামী সপ্তাহে গ্রামে যাব।"],
        ["We are going to buy a fridge.", "আমরা একটা ফ্রিজ কিনব।"]
      ),
    },
    words: w("plan=পরিকল্পনা; next week=আগামী সপ্তাহ; soon=শীঘ্রই; holiday=ছুটি; visit=বেড়াতে যাওয়া; village=গ্রাম; trip=ভ্রমণ; prepare=প্রস্তুতি নেওয়া; goal=লক্ষ্য; save=জমানো"),
    verbs: null,
    write: "আগামী সপ্তাহের পরিকল্পনা — ১০টা sentence।",
    speak: "পরিকল্পনাগুলো ১ মিনিট বলুন।",
  },
  {
    day: 23,
    type: "lesson",
    title: "will",
    titleBn: "ভবিষ্যৎ ও স্বপ্ন",
    grammar: {
      formula: "Subject + will + verb",
      explainBn: "তাৎক্ষণিক সিদ্ধান্ত, প্রতিশ্রুতি বা ভবিষ্যতের অনুমান বলতে will। সব subject-এর সাথে will একই থাকে।",
      examples: ex(
        ["I will call you later.", "আমি তোমাকে পরে ফোন করব।"],
        ["It will rain today.", "আজ বৃষ্টি হবে।"],
        ["In 5 years, I will have my own business.", "৫ বছরে আমার নিজের ব্যবসা হবে।"]
      ),
    },
    words: w("hope=আশা করা; decide=সিদ্ধান্ত নেওয়া; maybe=হয়তো; probably=সম্ভবত; definitely=অবশ্যই; promise=প্রতিজ্ঞা করা; future=ভবিষ্যৎ; dream=স্বপ্ন; achieve=অর্জন করা; career=ক্যারিয়ার"),
    verbs: null,
    write: "\"In 5 years, I will…\" — ভবিষ্যৎ স্বপ্ন ১০ লাইনে।",
    speak: "স্বপ্নের কথা ১ মিনিট বলুন।",
  },
  {
    day: 24,
    type: "lesson",
    title: "like / enjoy + -ing",
    titleBn: "শখ",
    grammar: {
      formula: "like / love / enjoy + verb-ing",
      explainBn: "শখ বা পছন্দের কাজ বলতে like/love/enjoy-এর পরে verb-ing।",
      examples: ex(
        ["I enjoy watching cricket.", "আমি ক্রিকেট দেখতে ভালোবাসি।"],
        ["She loves cooking.", "সে রান্না করতে খুব পছন্দ করে।"],
        ["In my free time, I like reading.", "অবসরে আমি পড়তে পছন্দ করি।"]
      ),
    },
    words: w("hobby=শখ; movie=সিনেমা; music=গান; cricket=ক্রিকেট; football=ফুটবল; book=বই; free time=অবসর; interested in=আগ্রহী; fun=মজা; boring=বিরক্তিকর"),
    verbs: null,
    write: "নিজের শখ নিয়ে ১০ লাইন লিখুন।",
    speak: "\"In my free time, I…\" — ১ মিনিট বলুন।",
  },
  {
    day: 25,
    type: "lesson",
    title: "I think… because…",
    titleBn: "মতামত",
    grammar: {
      formula: "I think + sentence + because + reason",
      explainBn: "মতামত দিতে I think দিয়ে শুরু করুন, কারণ বলতে because, ফল বলতে so, উল্টো কথা বলতে but।",
      examples: ex(
        ["I think English is important because it helps my career.", "আমি মনে করি ইংরেজি গুরুত্বপূর্ণ কারণ এটা আমার ক্যারিয়ারে সাহায্য করে।"],
        ["Dhaka is busy, but I like it.", "ঢাকা ব্যস্ত, কিন্তু আমার ভালো লাগে।"]
      ),
    },
    words: w("think=মনে করা; agree=একমত; disagree=দ্বিমত; opinion=মতামত; important=গুরুত্বপূর্ণ; useful=দরকারি; difficult=কঠিন; easy=সহজ; reason=কারণ; example=উদাহরণ"),
    verbs: null,
    write: "৫টা বিষয়ে মতামত লিখুন (মোবাইল, ঢাকা শহর, অনলাইন কেনাকাটা…)।",
    speak: "প্রতিটা মতামত কারণসহ জোরে বলুন।",
  },
  {
    day: 26,
    type: "lesson",
    title: "Could you / May I",
    titleBn: "ভদ্র অনুরোধ",
    grammar: {
      formula: "Could you + verb…, please?  ·  May I + verb…?",
      explainBn: "অফিসে বা অপরিচিত কাউকে অনুরোধ করতে Could you… please? অনুমতি চাইতে May I…?",
      examples: ex(
        ["Could you send me the file, please?", "আপনি কি আমাকে ফাইলটা পাঠাতে পারবেন?"],
        ["May I come in?", "আমি কি ভিতরে আসতে পারি?"],
        ["Of course. No problem.", "অবশ্যই। কোনো সমস্যা নেই।"]
      ),
    },
    words: w("borrow=ধার নেওয়া; lend=ধার দেওয়া; favour=উপকার; request=অনুরোধ; permission=অনুমতি; available=ফাঁকা/পাওয়া যাবে; of course=নিশ্চয়ই; excuse me=মাফ করবেন; no problem=সমস্যা নেই; appreciate=কৃতজ্ঞ হওয়া"),
    verbs: null,
    write: "বসের কাছে ছুটি চাওয়ার কথোপকথন লিখুন।",
    speak: "কথোপকথনটা দুই চরিত্রে বলুন।",
  },
  {
    day: 27,
    type: "lesson",
    title: "should / have to / must",
    titleBn: "পরামর্শ ও বাধ্যবাধকতা",
    grammar: {
      formula: "Subject + should / have to / must + verb",
      explainBn: "পরামর্শ দিতে should। বাধ্যতামূলক কাজ বলতে have to (he/she হলে has to) বা must।",
      examples: ex(
        ["You should rest.", "তোমার বিশ্রাম নেওয়া উচিত।"],
        ["I have to go now.", "আমাকে এখন যেতেই হবে।"],
        ["We must wear ID cards.", "আমাদের অবশ্যই আইডি কার্ড পরতে হবে।"]
      ),
    },
    words: w("healthy=স্বাস্থ্যকর; regularly=নিয়মিত; rest=বিশ্রাম; advice=পরামর্শ; suggest=প্রস্তাব করা; careful=সাবধান; avoid=এড়িয়ে চলা; habit=অভ্যাস; improve=উন্নতি করা; exercise=ব্যায়াম"),
    verbs: null,
    write: "বন্ধুকে ইংরেজি শেখার ১০টা পরামর্শ লিখুন: \"You should…\"",
    speak: "পরামর্শগুলো জোরে বলুন।",
  },
  review(28, 4, [22, 27], "বন্ধু বা সহকর্মীর সাথে ৫ মিনিট শুধু ইংরেজিতে কথা বলুন।"),
  {
    day: 29,
    type: "lesson",
    title: "Comparatives",
    titleBn: "তুলনা",
    grammar: {
      formula: "adjective-er + than  ·  more + adjective + than  ·  the + adjective-est",
      explainBn:
        "ছোট শব্দে -er (big → bigger), বড় শব্দে more (more expensive)। সবচেয়ে বোঝাতে the -est বা the most। good → better → the best।",
      examples: ex(
        ["Dhaka is bigger than Khulna.", "ঢাকা খুলনার চেয়ে বড়।"],
        ["This phone is more expensive.", "এই ফোনটা বেশি দামি।"],
        ["This is the best phone.", "এটাই সবচেয়ে ভালো ফোন।"]
      ),
    },
    words: w("city=শহর; town=ছোট শহর/মফস্বল; quiet=নিরিবিলি; noisy=কোলাহলপূর্ণ; safe=নিরাপদ; pollution=দূষণ; similar=একই রকম; different=ভিন্ন; same=একই; prefer=বেশি পছন্দ করা"),
    verbs: null,
    write: "গ্রাম বনাম শহর তুলনা — ১০ লাইন।",
    speak: "তুলনাটা ১ মিনিট বলুন।",
  },
  {
    day: 30,
    type: "lesson",
    title: "Mid-point: self-introduction",
    titleBn: "মাঝপথের পরীক্ষা: নিজের পরিচয়",
    grammar: {
      formula: "সব formula একসাথে",
      explainBn: "আজ নতুন grammar নেই। এতদিন যা শিখেছেন, সব দিয়ে একটা ২ মিনিটের পরিচয় বানান।",
      examples: ex(
        ["Let me introduce myself.", "নিজের পরিচয় দিই।"],
        ["I am originally from Rangpur, but currently I live in Dhaka.", "আমি মূলত রংপুরের, কিন্তু বর্তমানে ঢাকায় থাকি।"],
        ["I am responsible for sales reports.", "আমি সেলস রিপোর্টের দায়িত্বে আছি।"]
      ),
    },
    words: w("let me introduce myself=নিজের পরিচয় দিই; originally from=মূলত… থেকে; currently=বর্তমানে; graduated from=… থেকে পাস করেছি; responsible for=দায়িত্বে আছি; good at=দক্ষ; in my free time=অবসরে; nice to meet you=পরিচিত হয়ে ভালো লাগলো; looking forward to=অপেক্ষায় আছি; experience=অভিজ্ঞতা"),
    verbs: null,
    write: "২ মিনিটের self-introduction লিখুন।",
    speak: "রেকর্ড করুন, তারপর পাঠ ১-এর রেকর্ডিংয়ের সাথে তুলনা করুন।",
  },

  // ---------------- Phase 3 ----------------
  {
    day: 31,
    type: "lesson",
    title: "Present perfect",
    titleBn: "ভ্রমণ ও অভিজ্ঞতা",
    grammar: {
      formula: "Subject + have/has + V3 (past participle)",
      explainBn:
        "জীবনে কখনো করেছেন কিনা (অভিজ্ঞতা), বা মাত্র/ইতিমধ্যে করা কাজ বলতে have/has + V3 — কখন করেছেন সেটা বলা হয় না। সাথে আসে ever (কখনো?), never (কখনো না), already (ইতিমধ্যে), just (মাত্র), yet (এখনো, প্রশ্ন ও না-বাচকে)।",
      examples: ex(
        ["I have finished the report.", "আমি রিপোর্টটা শেষ করেছি।"],
        ["Have you ever been to Cox's Bazar?", "তুমি কি কখনো কক্সবাজার গিয়েছ?"],
        ["I have never been abroad.", "আমি কখনো বিদেশে যাইনি।"]
      ),
    },
    words: w("abroad=বিদেশে; country=দেশ; airport=বিমানবন্দর; plane=বিমান; passport=পাসপোর্ট; foreign=বিদেশি; beach=সমুদ্রসৈকত; hill=পাহাড়; culture=সংস্কৃতি; amazing=অসাধারণ"),
    verbs: null,
    write: "নিজের অভিজ্ঞতা নিয়ে ১০টা sentence: \"I have…\"",
    speak: "১ মিনিট বলুন: কোথায় কোথায় গিয়েছেন, কী কী করেছেন।",
  },
  {
    day: 32,
    type: "lesson",
    title: "Present perfect vs past simple",
    titleBn: "জীবনের মাইলফলক (কখন? কতদিন?)",
    grammar: {
      formula: "Have you ever + V3? → When did you + verb? · How long have you + V3? (for / since)",
      explainBn:
        "কখন ঘটেছে বললে (yesterday, last year, in 2019, When…?) সবসময় past simple: I went there last year. কখন তা না বলে শুধু অভিজ্ঞতা বা এখনো চলছে এমন কিছু বললে present perfect: I have been to Sylhet. এখনো চলছে কতদিন ধরে: How long have you…? → for + সময়কাল (5 years), since + শুরুর সময় (2019)।",
      examples: ex(
        ["Have you ever been to Sylhet?", "তুমি কি কখনো সিলেট গিয়েছ?"],
        ["Yes, I have. I went there last year.", "হ্যাঁ, গিয়েছি। গত বছর গিয়েছিলাম।"],
        ["How long have you lived in Dhaka?", "তুমি কতদিন ধরে ঢাকায় থাকো?"],
        ["I have lived here since 2018.", "আমি ২০১৮ থেকে এখানে থাকি।"]
      ),
    },
    words: w("so far=এখন পর্যন্ত; lately=ইদানীং; join=যোগ দেওয়া; move=বাসা বদলানো; degree=ডিগ্রি; promotion=পদোন্নতি; company=কোম্পানি; get married=বিয়ে করা; course=কোর্স; certificate=সনদ"),
    verbs: null,
    write: "জীবনের ৫টা মাইলফলক লিখুন, কখন ঘটেছে সহ (I joined… in 2020), আর ৩টা \"How long have you…?\" প্রশ্নের উত্তর (for / since)।",
    speak: "নিজের জীবনের গল্প ১ মিনিট বলুন: কী কী করেছেন আর কবে।",
  },
  {
    day: 33,
    type: "lesson",
    title: "Past continuous",
    titleBn: "সমস্যা ও ঘটনা",
    grammar: {
      formula: "Subject + was/were + verb-ing + when + past simple",
      explainBn: "অতীতে কোনো কাজ চলছিল, তখন আরেকটা ঘটনা ঘটল — এটা বলতে was/were + verb-ing।",
      examples: ex(
        ["I was working when the power went out.", "আমি কাজ করছিলাম, তখন বিদ্যুৎ চলে গেল।"],
        ["We were watching TV when he called.", "আমরা টিভি দেখছিলাম যখন সে ফোন করল।"]
      ),
    },
    words: w("problem=সমস্যা; broken=ভাঙা; not working=কাজ করছে না; fix=ঠিক করা; repair=মেরামত; mistake=ভুল; urgent=জরুরি; refund=টাকা ফেরত; replace=বদলে দেওয়া; accident=দুর্ঘটনা"),
    verbs: null,
    write: "একটা সমস্যার গল্প লিখুন: \"I was… when…\"",
    speak: "গল্পটা ১ মিনিট বলুন।",
  },
  {
    day: 34,
    type: "lesson",
    title: "Connectors",
    titleBn: "বাক্য জোড়া লাগানো",
    grammar: {
      formula: "sentence + however / so / because / although + sentence",
      explainBn: "ছোট ছোট বাক্য জুড়ে লম্বা ও সুন্দর কথা বলতে connectors। এতে কথা স্বাভাবিক শোনায়।",
      examples: ex(
        ["I was tired; however, I finished the work.", "আমি ক্লান্ত ছিলাম; তবে কাজটা শেষ করেছি।"],
        ["Although it was raining, I went to the office.", "বৃষ্টি হলেও আমি অফিসে গিয়েছিলাম।"],
        ["I missed the bus, so I took a rickshaw.", "বাস মিস করেছি, তাই রিকশা নিলাম।"]
      ),
    },
    words: w("however=তবে; also=এছাড়াও; so=তাই; because=কারণ; although=যদিও; for example=যেমন; as a result=ফলে; in addition=তাছাড়া; instead=বরং; while=যখন"),
    verbs: null,
    write: "\"How I go to work\" — connector দিয়ে ধাপে ধাপে ১০ লাইন।",
    speak: "লেখাটা বই না দেখে বলুন।",
  },
  review(35, 5, [29, 34], "৫ মিনিটের একটা ইংরেজি YouTube ভিডিও দেখে মূল কথা বলুন।"),
  {
    day: 36,
    type: "lesson",
    title: "If (simple condition)",
    titleBn: "শর্ত",
    grammar: {
      formula: "If + present simple, … will + verb",
      explainBn: "ভবিষ্যতে সম্ভব এমন শর্ত: If অংশে present simple, ফলাফল অংশে will। If অংশে will বসে না।",
      examples: ex(
        ["If it rains, I will stay home.", "বৃষ্টি হলে আমি বাসায় থাকব।"],
        ["If you need help, call me.", "সাহায্য লাগলে আমাকে ফোন করো।"],
        ["If I learn English, I will get a better job.", "ইংরেজি শিখলে আমি ভালো চাকরি পাব।"]
      ),
    },
    words: w("risk=ঝুঁকি; unless=যদি না; in case=যদি… হয়; otherwise=নাহলে; possible=সম্ভব; chance=সুযোগ; result=ফলাফল; depend=নির্ভর করা; condition=শর্ত; as long as=যতক্ষণ"),
    verbs: null,
    write: "\"If I learn English, I will…\" — ১০টা।",
    speak: "বাক্যগুলো জোরে বলুন।",
  },
  {
    day: 37,
    type: "lesson",
    title: "Phrasal verbs (daily)",
    titleBn: "দৈনন্দিন phrasal verb",
    grammar: {
      formula: "verb + small word (up / off / out / for …) = নতুন অর্থ",
      explainBn: "verb-এর সাথে ছোট শব্দ জুড়ে নতুন অর্থ হয়: look = তাকানো, কিন্তু look for = খোঁজা। এগুলো পুরো phrase হিসেবে মুখস্থ করুন।",
      examples: ex(
        ["I am looking for my keys.", "আমি চাবি খুঁজছি।"],
        ["Please turn off the light.", "দয়া করে বাতিটা বন্ধ করো।"],
        ["We ran out of milk.", "আমাদের দুধ ফুরিয়ে গেছে।"]
      ),
    },
    words: w("look for=খোঁজা; find out=জানতে পারা; give up=ছেড়ে দেওয়া; turn on=চালু করা; turn off=বন্ধ করা; pick up=তোলা/আনতে যাওয়া; call back=পরে ফোন করা; take care of=যত্ন নেওয়া; get along=মিলেমিশে চলা; run out of=ফুরিয়ে যাওয়া"),
    verbs: null,
    write: "প্রতিটা phrasal verb দিয়ে নিজের জীবনের ১টা sentence লিখুন।",
    speak: "sentenceগুলো জোরে বলুন।",
  },
  {
    day: 38,
    type: "lesson",
    title: "Office phrasal verbs + passive",
    titleBn: "অফিসের phrasal verb ও কাজের আপডেট",
    grammar: {
      formula: "follow up · work on · deal with · wrap up …",
      explainBn: "অফিসে সবচেয়ে বেশি শোনা phrasal verb। মিটিং ও ইমেইলে এগুলো খুব কাজে লাগে।",
      examples: ex(
        ["I will follow up with the client.", "আমি ক্লায়েন্টের সাথে খোঁজ নেব।"],
        ["I am working on the report.", "আমি রিপোর্টটা নিয়ে কাজ করছি।"],
        ["Let's wrap up the meeting.", "চলুন মিটিং শেষ করি।"]
      ),
    },
    words: w("follow up=খোঁজ নেওয়া; work on=কাজ করা; deal with=সামলানো; hand over=হস্তান্তর করা; go through=দেখে নেওয়া; sort out=সমাধান করা; fill out=ফর্ম পূরণ; hold on=একটু অপেক্ষা; catch up=আপডেট হওয়া; wrap up=শেষ করা"),
    verbs: null,
    write: "আজকের অফিসের কাজের রিপোর্ট লিখুন: \"Today I worked on…\"",
    speak: "রিপোর্টটা বসকে বলছেন এমনভাবে বলুন।",
  },
  {
    day: 39,
    type: "lesson",
    title: "Office email",
    titleBn: "অফিস ইমেইল",
    grammar: {
      formula: "Dear … → I am writing to … → Please … → Best regards, Name",
      explainBn: "সহজ ইমেইলের কাঠামো: সম্বোধন, কেন লিখছেন, কী চান, শেষে শুভেচ্ছা। ছোট ও পরিষ্কার রাখুন।",
      examples: ex(
        ["Dear Sir,", "জনাব,"],
        ["I am writing to inform you that I will be late tomorrow.", "আপনাকে জানাতে লিখছি যে আমি আগামীকাল দেরিতে আসব।"],
        ["Please find the report attached.", "রিপোর্টটি সংযুক্ত করা হলো।"],
        ["Best regards,", "শুভেচ্ছাসহ,"]
      ),
    },
    words: w("regarding=সম্পর্কে; attached=সংযুক্ত; please find=অনুগ্রহ করে দেখুন; confirm=নিশ্চিত করা; schedule=সময়সূচি; inform=জানানো; apologize=ক্ষমা চাওয়া; reminder=স্মরণ করিয়ে দেওয়া; feedback=মতামত; best regards=শুভেচ্ছাসহ"),
    verbs: null,
    write: "৩টা email লিখুন: ছুটির আবেদন, রিপোর্ট পাঠানো, দেরির জন্য ক্ষমা।",
    speak: "একটা email জোরে পড়ুন।",
  },
  {
    day: 40,
    type: "lesson",
    title: "Phone call & meeting",
    titleBn: "ফোনকল ও মিটিং",
    grammar: {
      formula: "Could you repeat that? · Let me check · I'll get back to you",
      explainBn: "না বুঝলে চুপ না থেকে আবার বলতে বলুন। উত্তর জানা না থাকলে \"Let me check and get back to you\" বলুন।",
      examples: ex(
        ["Could you repeat that, please?", "আবার বলবেন, প্লিজ?"],
        ["Let me check and get back to you.", "দেখে নিয়ে আপনাকে জানাচ্ছি।"],
        ["Hello, Karim speaking.", "হ্যালো, করিম বলছি।"]
      ),
    },
    words: w("could you repeat=আবার বলবেন; let me check=দেখে নিই; get back to you=পরে জানাচ্ছি; speaking=বলছি (ফোনে); agenda=আলোচ্যসূচি; update=হালনাগাদ খবর; point=বিষয়; next step=পরের ধাপ; on track=ঠিকঠাক চলছে; clear=পরিষ্কার"),
    verbs: null,
    write: "অফিসের একটা ফোনকল লিখুন (দুই চরিত্র)।",
    speak: "ফোনকলটা role-play করুন — নিজে দুই চরিত্রে।",
  },
  {
    day: 41,
    type: "lesson",
    title: "Job interview",
    titleBn: "চাকরির ইন্টারভিউ",
    grammar: {
      formula: "Tell me about yourself · What are your strengths? · Why this job?",
      explainBn: "ইন্টারভিউয়ের উত্তর আগে থেকে লিখে মুখস্থ করুন। প্রতিটা উত্তর ৩–৪ বাক্যে রাখুন।",
      examples: ex(
        ["I am hardworking and reliable.", "আমি পরিশ্রমী ও বিশ্বস্ত।"],
        ["My biggest achievement was increasing sales by 20%.", "আমার সবচেয়ে বড় অর্জন ছিল বিক্রি ২০% বাড়ানো।"],
        ["I want this position because I can grow here.", "আমি এই পদটা চাই কারণ এখানে আমি উন্নতি করতে পারব।"]
      ),
    },
    words: w("strength=শক্তি; weakness=দুর্বলতা; skill=দক্ষতা; responsibility=দায়িত্ব; achievement=অর্জন; challenge=চ্যালেঞ্জ; hardworking=পরিশ্রমী; reliable=বিশ্বস্ত; opportunity=সুযোগ; position=পদ"),
    verbs: null,
    write: "৫টা interview প্রশ্নের উত্তর লিখুন।",
    speak: "আয়নার সামনে উত্তরগুলো বলুন।",
  },
  review(42, 6, [36, 41], "বন্ধুকে দিয়ে একটা mock interview নিন।"),
  {
    day: 43,
    type: "lesson",
    title: "Storytelling + used to",
    titleBn: "গল্প বলা ও ছোটবেলা",
    grammar: {
      formula: "At first… → Suddenly… → Luckily… → In the end…",
      explainBn: "গল্পকে জীবন্ত করতে এই শব্দগুলো দিয়ে ঘটনার মোড় বোঝান। পুরো গল্প past tense-এ।",
      examples: ex(
        ["At first, everything was fine.", "প্রথমে সব ঠিক ছিল।"],
        ["Suddenly, the bus stopped.", "হঠাৎ বাসটা থেমে গেল।"],
        ["Luckily, I reached on time.", "সৌভাগ্যক্রমে আমি সময়মতো পৌঁছালাম।"]
      ),
    },
    words: w("suddenly=হঠাৎ; at first=প্রথমে; luckily=সৌভাগ্যক্রমে; unfortunately=দুর্ভাগ্যবশত; in the end=অবশেষে; meanwhile=ইতিমধ্যে; as soon as=যেই মাত্র; until=পর্যন্ত; during=চলাকালে; remember=মনে পড়া"),
    verbs: null,
    write: "জীবনের একটা স্মরণীয় ঘটনা লিখুন।",
    speak: "ঘটনাটা ২ মিনিট বলুন ও রেকর্ড করুন।",
  },
  {
    day: 44,
    type: "lesson",
    title: "Natural speech",
    titleBn: "স্বাভাবিক কথা (filler)",
    grammar: {
      formula: "Well… · Actually… · Let me think… · By the way…",
      explainBn: "ভাবার সময় চুপ থাকা বা \"আমমম\" না বলে এই শব্দগুলো বলুন। কথা স্বাভাবিক শোনাবে আর ভাবার সময় পাবেন।",
      examples: ex(
        ["Well, actually, I think it's a good idea.", "আচ্ছা, আসলে আমার মনে হয় এটা ভালো বুদ্ধি।"],
        ["Let me think… maybe next week.", "একটু ভাবি… হয়তো আগামী সপ্তাহে।"],
        ["By the way, how is your mother?", "ভালো কথা, তোমার মা কেমন আছেন?"]
      ),
    },
    words: w("actually=আসলে; basically=মূলত; honestly=সত্যি বলতে; I mean=মানে; well=আচ্ছা; anyway=যাই হোক; by the way=ভালো কথা; let me think=একটু ভাবি; sounds good=ভালো শোনাচ্ছে; no worries=সমস্যা নেই"),
    verbs: null,
    write: "বন্ধুর সাথে ফোনের একটা কথোপকথন লিখুন।",
    speak: "কথোপকথনটা বলুন, ৪–৫টা filler ব্যবহার করে।",
  },
  {
    day: 45,
    type: "final",
    testId: 7,
    title: "Final Test + 3-minute speech",
    titleBn: "চূড়ান্ত টেস্ট ও ৩ মিনিটের speech",
    reviewDays: [1, 44],
    words: [],
    verbs: null,
    write: "\"My Life and My Goals\" — ৩ মিনিটের speech লিখুন।",
    speak: "speechটা রেকর্ড করুন; পাঠ ১ ও পাঠ ৩০-এর রেকর্ডিংয়ের সাথে তুলনা করুন।",
  },
];

// One tick per part of the Day page, top to bottom. Keep it at 8 items:
// saved progress stores one true/false per item.
export const dailyChecklist = [
  "কথোপকথনটা শুনেছি আর বাংলা মিলিয়ে বুঝেছি",
  "আজকের grammar বুঝেছি, উদাহরণগুলো জোরে বলেছি",
  "আজকের ১০টা শব্দ আর কাজের বাক্য শিখেছি (বাংলা দেখে ইংরেজি বলতে পারি)",
  "অনুশীলনের exercise-গুলো করেছি",
  "Tense অংশে নিজে বাক্য বলেছি",
  "খাতায় লিখেছি আর জোরে বলেছি (বলুন ও লিখুন)",
  "শিক্ষক বা AI পার্টনারের সাথে আজকের বিষয়ে কথা বলেছি",
  "পুরনো শব্দ রিভিশন করেছি",
];

export const resources = [
  { name: "Anki (flashcard app)", useBn: "প্রতিদিনের ১০টা শব্দ মুখস্থ ও রিভিশন", startDay: 1 },
  { name: "VOA Learning English", useBn: "ধীর গতির খবর, transcript সহ — beginner listening", startDay: 1 },
  { name: "YouTube: \"English conversation for beginners\"", useBn: "দৈনন্দিন কথোপকথন shadowing", startDay: 8 },
  { name: "BBC Learning English — 6 Minute English", useBn: "৬ মিনিটের আলোচনা, transcript সহ", startDay: 15 },
  { name: "ইংরেজি কার্টুন/মুভি (প্রথমে বাংলা, পরে English subtitle)", useBn: "মজা করে কান অভ্যস্ত করা", startDay: 22 },
  { name: "HelloTalk / বন্ধু / সহকর্মী", useBn: "মানুষের সাথে আসল কথা বলা", startDay: 28 },
];
