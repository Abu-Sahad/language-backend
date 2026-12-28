// Writing topics by chapter, and an automatic checker that catches the
// mistakes beginners make most (it is a helper, not a full grammar checker).

import { chapterOfLesson, chapters, firstChapterOf } from "./chapters.js";

/** More topics next to the chapters' own; `day` = the full lesson they go with. */
const basePrompts = [
  { day: 1, en: "Introduce yourself: name, home town, job.", bn: "নিজের পরিচয় দিন: নাম, কোথা থেকে, কী করেন।" },
  { day: 3, en: "Write about your family. Who do you have?", bn: "আপনার পরিবার নিয়ে লিখুন। কে কে আছে?" },
  { day: 4, en: "Describe your daily routine from morning to night.", bn: "সকাল থেকে রাত পর্যন্ত আপনার রুটিন লিখুন।" },
  { day: 6, en: "What do you always, sometimes and never do?", bn: "আপনি কী সবসময়, মাঝে মাঝে আর কখনো করেন না?" },
  { day: 8, en: "Describe your room or your office. What is there?", bn: "আপনার ঘর বা অফিসের বর্ণনা দিন। সেখানে কী কী আছে?" },
  { day: 10, en: "What are people around you doing right now?", bn: "এই মুহূর্তে আপনার আশেপাশের মানুষ কী করছে?" },
  { day: 12, en: "What can you do well? What can't you do yet?", bn: "আপনি কী ভালো পারেন? কী এখনো পারেন না?" },
  { day: 13, en: "Explain the way from your home to the nearest market.", bn: "বাসা থেকে সবচেয়ে কাছের বাজারে যাওয়ার রাস্তা বলুন।" },
  { day: 17, en: "What did you do yesterday?", bn: "গতকাল আপনি কী কী করেছিলেন?" },
  { day: 20, en: "Write about your best day last year.", bn: "গত বছরের আপনার সবচেয়ে ভালো দিনটা নিয়ে লিখুন।" },
  { day: 22, en: "What are you going to do this weekend?", bn: "এই সপ্তাহান্তে আপনি কী করতে যাচ্ছেন?" },
  { day: 24, en: "What do you like doing in your free time? Why?", bn: "অবসরে কী করতে ভালো লাগে? কেন?" },
  { day: 25, en: "Is social media good or bad? Give your opinion with reasons.", bn: "সোশ্যাল মিডিয়া ভালো না খারাপ? কারণসহ মতামত দিন।" },
  { day: 27, en: "Give advice to a friend who wants to learn English.", bn: "ইংরেজি শিখতে চাওয়া এক বন্ধুকে পরামর্শ দিন।" },
  { day: 29, en: "Compare village life and city life.", bn: "গ্রামের জীবন আর শহরের জীবনের তুলনা করুন।" },
  { day: 31, en: "Write about things you have done and never done in your life.", bn: "জীবনে যা করেছেন আর কখনো করেননি তা নিয়ে লিখুন।" },
  { day: 36, en: "If you get a bonus this month, what will you do?", bn: "এই মাসে বোনাস পেলে কী করবেন?" },
  { day: 39, en: "Write an email to your manager asking for one day of leave.", bn: "এক দিনের ছুটি চেয়ে ম্যানেজারকে ইমেইল লিখুন।" },
  { day: 41, en: "Answer: \"Tell me about yourself\" for a job interview.", bn: "ইন্টারভিউয়ের জন্য \"Tell me about yourself\"-এর উত্তর লিখুন।" },
  { day: 43, en: "Tell a story about a problem you solved.", bn: "এমন একটা সমস্যার গল্প বলুন যেটা আপনি সমাধান করেছিলেন।" },
  { day: 2, en: "Write five sentences about yourself with I am / I have / I like.", bn: "I am / I have / I like দিয়ে নিজের সম্পর্কে পাঁচটা বাক্য লিখুন।" },
  { day: 5, en: "What is in your bag right now? Write a list with a/an and some.", bn: "এই মুহূর্তে আপনার ব্যাগে কী আছে? a/an আর some দিয়ে তালিকা লিখুন।" },
  { day: 9, en: "Describe your best friend: looks, character, what you do together.", bn: "আপনার সবচেয়ে কাছের বন্ধুর বর্ণনা দিন: চেহারা, স্বভাব, একসাথে কী করেন।" },
  { day: 11, en: "Write about the weather today and what you usually do in this season.", bn: "আজকের আবহাওয়া আর এই ঋতুতে সাধারণত কী করেন, লিখুন।" },
  { day: 15, en: "Write a short message to a friend inviting them to your home for dinner.", bn: "বন্ধুকে বাসায় রাতের খাবারের দাওয়াত দিয়ে ছোট একটা মেসেজ লিখুন।" },
  { day: 16, en: "Where were you last Friday? What was it like?", bn: "গত শুক্রবার আপনি কোথায় ছিলেন? কেমন ছিল?" },
  { day: 18, en: "Write about your childhood: where did you live and what did you play?", bn: "আপনার ছোটবেলা নিয়ে লিখুন: কোথায় থাকতেন, কী খেলতেন?" },
  { day: 19, en: "Tell the story of a time you were sick. What happened?", bn: "একবার অসুস্থ হওয়ার গল্প বলুন। কী হয়েছিল?" },
  { day: 23, en: "Compare two places you know: which is bigger, cheaper, more beautiful?", bn: "আপনার চেনা দুটো জায়গার তুলনা করুন: কোনটা বড়, সস্তা, বেশি সুন্দর?" },
  { day: 26, en: "Write a phone message for a colleague who is out of the office.", bn: "অফিসের বাইরে থাকা সহকর্মীর জন্য একটা ফোন মেসেজ লিখে রাখুন।" },
  { day: 30, en: "Write a review of a restaurant or shop you visited recently.", bn: "সম্প্রতি গিয়েছেন এমন একটা রেস্টুরেন্ট বা দোকানের রিভিউ লিখুন।" },
  { day: 32, en: "How long have you lived in your home? What has changed in your area?", bn: "বর্তমান বাসায় কতদিন আছেন? আপনার এলাকায় কী কী বদলেছে?" },
  { day: 33, en: "Write a polite complaint email about a product that stopped working.", bn: "নষ্ট হয়ে যাওয়া একটা পণ্য নিয়ে ভদ্রভাবে অভিযোগের ইমেইল লিখুন।" },
  { day: 34, en: "What should young people do to find a good job? Give three tips.", bn: "ভালো চাকরি পেতে তরুণদের কী করা উচিত? তিনটা পরামর্শ দিন।" },
  { day: 37, en: "Describe a process: how to make your favourite food, step by step.", bn: "একটা প্রক্রিয়া বর্ণনা করুন: প্রিয় খাবারটা ধাপে ধাপে কীভাবে বানায়।" },
  { day: 38, en: "If you could change one thing in your city, what would it be? Why?", bn: "শহরের একটা জিনিস বদলাতে পারলে কী বদলাতেন? কেন?" },
  { day: 40, en: "Report what your manager or teacher told you last week (He said that …).", bn: "গত সপ্তাহে আপনার ম্যানেজার বা শিক্ষক কী বলেছিলেন, রিপোর্ট করুন (He said that …)।" },
  { day: 44, en: "Write a letter to yourself: what you have learnt so far and your next goal.", bn: "নিজেকে চিঠি লিখুন: এতদিনে কী শিখলেন আর পরের লক্ষ্য কী।" },
  // Longer pieces for levels 4–6.
  { level: "B1", en: "Describe a problem in your area and suggest two solutions.", bn: "আপনার এলাকার একটা সমস্যা বর্ণনা করুন আর দুটো সমাধান প্রস্তাব করুন।" },
  { level: "B1", en: "Write a cover letter for a job you would like.", bn: "পছন্দের একটা চাকরির জন্য কভার লেটার লিখুন।" },
  { level: "B1", en: "Tell the story of a decision that changed your life.", bn: "এমন একটা সিদ্ধান্তের গল্প বলুন যা আপনার জীবন বদলে দিয়েছিল।" },
  { level: "B2", en: "Should university education be free? Write a balanced argument.", bn: "বিশ্ববিদ্যালয়ের পড়াশোনা কি বিনামূল্যে হওয়া উচিত? দুই দিক দেখিয়ে যুক্তি লিখুন।" },
  { level: "B2", en: "Write a report on how people in your office or class use their phones.", bn: "আপনার অফিস বা ক্লাসের মানুষ কীভাবে ফোন ব্যবহার করে, একটা রিপোর্ট লিখুন।" },
  { level: "B2", en: "Write an email declining a job offer politely, keeping the door open.", bn: "ভদ্রভাবে চাকরির প্রস্তাব ফিরিয়ে দিয়ে ইমেইল লিখুন, ভবিষ্যতের পথ খোলা রেখে।" },
  { level: "C1", en: "Is economic growth always good for a country? Discuss with examples.", bn: "অর্থনৈতিক প্রবৃদ্ধি কি সবসময় দেশের জন্য ভালো? উদাহরণসহ আলোচনা করুন।" },
  { level: "C1", en: "Write a short opinion column about how AI will change jobs in Bangladesh.", bn: "AI কীভাবে বাংলাদেশে চাকরি বদলাবে, তা নিয়ে ছোট একটা মতামত কলাম লিখুন।" },
];

const ROADMAP = { B1: 4, B2: 5, C1: 6 };
/** Every topic in chapter order, each chapter's own writing task first. */
export const prompts = [
  ...chapters.map((c) => ({ chapter: c.n, en: c.write[0], bn: c.write[1] })),
  ...basePrompts.map(({ day, level, en, bn }) => ({ chapter: level ? firstChapterOf(ROADMAP[level]) : chapterOfLesson(day), en, bn })),
].toSorted((a, b) => a.chapter - b.chapter);

const MODALS = "does|did|do|can|could|will|would|should|must|may|might|let|make|help|to";
const BASE_VERBS =
  "go|do|have|work|live|like|want|need|eat|drink|play|study|watch|read|write|come|make|take|know|say|get|give|look|think|love|speak|teach|try|use|call|feel|see|buy|sleep|wake|cook|help|find";

const rules = [
  {
    re: new RegExp(`(?<!\\b(?:${MODALS})\\s)\\b(he|she|it)\\s+(${BASE_VERBS})\\b`, "gi"),
    tip: "He / She / It-এর পরে present tense-এ verb-এ s/es লাগে (he goes, she works)।",
  },
  { re: /\b(I|you|we|they)\s+is\b/gi, tip: "is শুধু he / she / it-এর সাথে। I am, you / we / they are।" },
  { re: /\b(he|she|it)\s+are\b/gi, tip: "he / she / it-এর সাথে is।" },
  { re: /\bI\s+(is|are)\b/g, tip: "I-এর সাথে am।" },
  { re: /\b(am|is|are)\s+agree\b/gi, tip: "agree নিজেই verb: I agree (am লাগবে না)।" },
  {
    re: /\bdid(?:n't|nt| not)?\s+(?:\w+\s+)?(went|ate|saw|came|bought|took|gave|made|wrote|spoke|told|found|got|had|did|was|were)\b/gi,
    tip: "did / didn't-এর পরে verb মূল রূপে: did go, didn't eat।",
  },
  {
    re: /\bmore\s+(taller|bigger|smaller|better|easier|harder|faster|cheaper|older|younger|longer|shorter|higher|larger|happier|worse)\b/gi,
    tip: "-er থাকলে more লাগে না: taller, bigger।",
  },
  { re: /\bdiscuss\s+about\b/gi, tip: "discuss-এর পরে about বসে না: discuss the plan।" },
  { re: /\breturn\s+back\b/gi, tip: "return মানেই ফেরত — back বাড়তি।" },
  { re: /(^|[.!?]\s+)myself\s+[A-Z]/g, tip: "পরিচয়ে \"Myself …\" না, বলুন \"I am …\" বা \"My name is …\"।" },
  { re: /\b(go|goes|going|went|come|came|coming)\s+to\s+home\b/gi, tip: "home-এর আগে to বসে না: go home, come home।" },
  { re: /\b(will|can|should|must|could)\s+to\s+\w+/gi, tip: "modal (will / can / should…)-এর পরে to বসে না: will go, can do।" },
  { re: /\bopen\s+the\s+(light|fan|tv|computer)\b/gi, tip: "লাইট/ফ্যান \"open\" না — turn on (বন্ধ করতে turn off)।" },
  { re: /\ba\s+(?!uni|use|usu|eu|one|once)[aeiou]\w*/gi, tip: "vowel ধ্বনির আগে an: an apple, an idea।" },
  { re: /\ban\s+(?!hour|honest|honou?r|heir)[bcdfgjklmnpqrstvwxyz]\w*/gi, tip: "consonant ধ্বনির আগে a: a book, a car।" },
  { re: /\bI\s+am\s+having\s+(a|an|two|three|one)\b/gi, tip: "মালিকানা বোঝাতে have: I have a car (having না)।" },
  { re: /\bthere\s+is\s+(two|three|four|five|six|seven|eight|nine|ten|many|several|\d+)\b/gi, tip: "একের বেশি হলে there are: There are five people." },
  { re: /\b(he|she|it)\s+don'?t\b/gi, tip: "he / she / it-এর সাথে doesn't: She doesn't like tea।" },
  { re: /\bpeople\s+is\b/gi, tip: "people বহুবচন, তাই people are।" },
  { re: /\b(informations|advices|furnitures|luggages|homeworks)\b/gi, tip: "এই শব্দগুলোর plural হয় না: information, advice, homework।" },
  { re: /\bcan\s+able\s+to\b/gi, tip: "can আর able to একসাথে না: I can do it / I am able to do it।" },
  { re: /\bmore\s+better\b/gi, tip: "better নিজেই তুলনা — more লাগে না।" },
  { re: /\blisten(?:s|ed|ing)?\s+(?:music|songs?|the radio|me|him|her)\b/gi, tip: "listen-এর পরে to: listen to music।" },
  { re: /\bexplain\s+me\b/gi, tip: "explain to me (explain me না)।" },
  { re: /\bmarried\s+with\b/gi, tip: "married to: She is married to Karim।" },
  { re: /\b(?:I|we|they|you)\s+(?:goes|works|likes|wants|lives|eats|plays|watches|studies)\b/gi, tip: "I / you / we / they-এর সাথে verb-এ s লাগে না: I work, they play।" },
  { re: /\bI\s+am\s+(?:go|eat|work|play|want|live|study|come|watch|read)\b/gi, tip: "am-এর পরে মূল verb বসে না: I go / I am going।" },
];

/** Returns feedback items and simple counts for a piece of writing. */
export function checkWriting(text, knownWords = []) {
  const feedback = [];
  const seen = new Set();
  const add = (kind, tip, excerpt) => {
    const key = `${tip}|${excerpt.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    feedback.push({ kind, tip, excerpt });
  };

  const trimmed = text.trim();
  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  for (const s of sentences) {
    if (/^[a-z]/.test(s)) add("capital", "বাক্যের প্রথম অক্ষর বড় হাতের হয়।", s.slice(0, 40));
  }
  if (/(^|[^\w.'])i(?=[\s',.!?]|$)/.test(trimmed)) add("capital", "\"I\" (আমি) সবসময় বড় হাতের।", "i → I");
  if (trimmed && !/[.!?"]$/.test(trimmed)) add("punctuation", "শেষে দাঁড়ি দিন: . বা ? বা !", trimmed.slice(-30));

  for (const { re, tip } of rules) {
    re.lastIndex = 0;
    for (const m of trimmed.matchAll(re)) add("grammar", tip, m[0].trim());
  }

  const tokens = (trimmed.toLowerCase().match(/[a-z']+/g) ?? []);
  const known = new Set(knownWords.map((w) => w.toLowerCase()));
  const usedWords = [...new Set(tokens.filter((t) => known.has(t)))];

  return {
    feedback,
    words: tokens.length,
    sentences: sentences.length,
    uniqueWords: new Set(tokens).size,
    usedWords,
  };
}
