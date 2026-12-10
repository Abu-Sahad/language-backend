// A 15-question placement test: five questions each on the very basics,
// Phase-1 grammar and Phase-2 grammar. The score picks a starting point.

export const placement = [
  // Basics
  { section: "basics", q: "\"বই\" ইংরেজিতে কী?", options: ["book", "door", "water", "pen"], answer: 0 },
  { section: "basics", q: "\"Thursday\" মানে কী?", options: ["মঙ্গলবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"], answer: 1 },
  { section: "basics", q: "15 ইংরেজিতে লিখলে?", options: ["fifty", "five", "fifteen", "fiveteen"], answer: 2 },
  { section: "basics", q: "\"Thank you\"-এর উত্তরে কী বলা যায়?", options: ["Sorry.", "You're welcome.", "Goodbye.", "Please."], answer: 1 },
  { section: "basics", q: "\"mother\" মানে কী?", options: ["বোন", "মা", "মেয়ে", "খালা"], answer: 1 },
  // Phase 1 (Days 1–15)
  { section: "phase1", q: "She ___ a doctor.", options: ["am", "is", "are", "be"], answer: 1 },
  { section: "phase1", q: "He ___ in a bank.", options: ["work", "works", "working", "is work"], answer: 1 },
  { section: "phase1", q: "___ you like tea?", options: ["Does", "Are", "Do", "Is"], answer: 2 },
  { section: "phase1", q: "I have ___ apple.", options: ["a", "an", "the", "—"], answer: 1 },
  { section: "phase1", q: "Look! It ___ now.", options: ["rains", "is raining", "rain", "rained"], answer: 1 },
  // Phase 2+ (Days 16–45)
  { section: "phase2", q: "Yesterday I ___ to the market.", options: ["go", "goes", "went", "going"], answer: 2 },
  { section: "phase2", q: "Did you ___ the email?", options: ["send", "sent", "sends", "sending"], answer: 0 },
  { section: "phase2", q: "Dhaka is ___ than Rajshahi.", options: ["big", "biggest", "more big", "bigger"], answer: 3 },
  { section: "phase2", q: "I have worked here ___ 2020.", options: ["for", "since", "from", "in"], answer: 1 },
  { section: "phase2", q: "If it ___ tomorrow, we will stay home.", options: ["rains", "will rain", "rained", "raining"], answer: 0 },
];

/** Where to begin, from the number of correct answers (0–15). */
export function recommend(score) {
  if (score <= 4) {
    return {
      startDay: 1,
      basicsFirst: true,
      level: "শুরুর আগের ধাপ",
      adviceBn:
        "আগে \"শুরুর পাঠ\" (Basics) পাতায় ২–৩ দিন দিন: A–Z, সংখ্যা, দিন-মাস আর রোজকার শব্দ। তারপর Day 1 থেকে শুরু করুন।",
    };
  }
  if (score <= 9) {
    return {
      startDay: 1,
      basicsFirst: false,
      level: "Beginner (A0–A1)",
      adviceBn: "Day 1 থেকে শুরু করুন। ভিত্তি মজবুত হলে পরের সব ধাপ সহজ হবে।",
    };
  }
  if (score <= 12) {
    return {
      startDay: 8,
      basicsFirst: false,
      level: "Elementary (A1)",
      adviceBn: "Day 1–7 এক দিনে দ্রুত দেখে নিন (Test 1 দিন), তারপর Day 8 থেকে নিয়মিত শুরু করুন।",
    };
  }
  return {
    startDay: 16,
    basicsFirst: false,
    level: "Elementary+ (A1–A2)",
    adviceBn: "Test 1 আর Test 2 দিন — ৮০% পেলে Day 16 থেকে শুরু করুন। না পেলে Day 8 থেকে।",
  };
}
