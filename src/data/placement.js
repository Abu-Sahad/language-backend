// A 15-question placement test: five questions each on the very basics, A1
// grammar and A2–B1 grammar. The score picks the chapter to start from.

import { chapterOfLesson, firstChapterOf } from "./chapters.js";

export const placement = [
  // Basics
  { section: "basics", q: "\"বই\" ইংরেজিতে কী?", options: ["book", "door", "water", "pen"], answer: 0 },
  { section: "basics", q: "\"Thursday\" মানে কী?", options: ["মঙ্গলবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"], answer: 1 },
  { section: "basics", q: "15 ইংরেজিতে লিখলে?", options: ["fifty", "five", "fifteen", "fiveteen"], answer: 2 },
  { section: "basics", q: "\"Thank you\"-এর উত্তরে কী বলা যায়?", options: ["Sorry.", "You're welcome.", "Goodbye.", "Please."], answer: 1 },
  { section: "basics", q: "\"mother\" মানে কী?", options: ["বোন", "মা", "মেয়ে", "খালা"], answer: 1 },
  // A1 (lessons 1–15)
  { section: "phase1", q: "She ___ a doctor.", options: ["am", "is", "are", "be"], answer: 1 },
  { section: "phase1", q: "He ___ in a bank.", options: ["work", "works", "working", "is work"], answer: 1 },
  { section: "phase1", q: "___ you like tea?", options: ["Does", "Are", "Do", "Is"], answer: 2 },
  { section: "phase1", q: "I have ___ apple.", options: ["a", "an", "the", "—"], answer: 1 },
  { section: "phase1", q: "Look! It ___ now.", options: ["rains", "is raining", "rain", "rained"], answer: 1 },
  // A2 and up (lessons 16–45)
  { section: "phase2", q: "Yesterday I ___ to the market.", options: ["go", "goes", "went", "going"], answer: 2 },
  { section: "phase2", q: "Did you ___ the email?", options: ["send", "sent", "sends", "sending"], answer: 0 },
  { section: "phase2", q: "Dhaka is ___ than Rajshahi.", options: ["big", "biggest", "more big", "bigger"], answer: 3 },
  { section: "phase2", q: "I have worked here ___ 2020.", options: ["for", "since", "from", "in"], answer: 1 },
  { section: "phase2", q: "If it ___ tomorrow, we will stay home.", options: ["rains", "will rain", "rained", "raining"], answer: 0 },
];

const bn = (n) => n.toLocaleString("bn-BD");
const A1 = firstChapterOf(1);
const A2 = firstChapterOf(2);
const AFTER_TEST_1 = chapterOfLesson(8); // Test 1 closes lesson 7

/** Where to begin, from the number of correct answers (0–15). */
export function recommend(score) {
  if (score <= 4) {
    return {
      chapter: 1,
      basicsFirst: true,
      level: "শুরুর আগের ধাপ",
      adviceBn: `অধ্যায় ১ থেকে শুরু করুন: A–Z, সংখ্যা, দিন-মাস আর রোজকার শব্দ। অধ্যায় ১–${bn(A1 - 1)} শেষ হলেই A1 লেভেল।`,
    };
  }
  if (score <= 9) {
    return {
      chapter: A1,
      basicsFirst: false,
      level: "Beginner (A0–A1)",
      adviceBn: `অধ্যায় ${bn(A1)} থেকে শুরু করুন। ভিত্তি মজবুত হলে পরের সব ধাপ সহজ হবে।`,
    };
  }
  if (score <= 12) {
    return {
      chapter: AFTER_TEST_1,
      basicsFirst: false,
      level: "Elementary (A1)",
      adviceBn: `অধ্যায় ${bn(A1)}–${bn(AFTER_TEST_1 - 1)} দ্রুত দেখে নিন (Test 1 দিন), তারপর অধ্যায় ${bn(AFTER_TEST_1)} থেকে নিয়মিত শুরু করুন।`,
    };
  }
  return {
    chapter: A2,
    basicsFirst: false,
    level: "Elementary+ (A1–A2)",
    adviceBn: `Test 1 আর Test 2 দিন। ৮০% পেলে অধ্যায় ${bn(A2)} থেকে শুরু করুন, না পেলে অধ্যায় ${bn(AFTER_TEST_1)} থেকে।`,
  };
}
