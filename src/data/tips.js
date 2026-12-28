// Reference content for the "শিখুন" (Learn) page: how learning works,
// mistakes Bangla speakers often make, pronunciation, tenses, ready
// phrases for real situations and common questions.

import { lastChapterOf } from "./chapters.js";

const bn = (n) => n.toLocaleString("bn-BD");

export const principles = [
  {
    icon: "🔁",
    title: "ভুলে যাওয়ার আগেই রিভিশন",
    en: "Spaced repetition",
    bodyBn:
      "নতুন শব্দ ১ দিনের মধ্যে প্রায় অর্ধেক ভুলে যাই। কিন্তু ১ দিন, ২ দিন, ৪ দিন, ৭ দিন পর পর একবার করে দেখলে শব্দটা স্থায়ী হয়ে যায়। এই সাইটের \"রিভিশন\" পাতা ঠিক এই হিসাবেই শব্দ দেখায়।",
  },
  {
    icon: "🗣️",
    title: "জোরে বলুন, মনে মনে না",
    en: "Speak out loud",
    bodyBn:
      "মুখ, কান আর মাথা একসাথে কাজ করলে শব্দ তাড়াতাড়ি মনে থাকে। প্রতিটা বাক্য অন্তত ৩ বার জোরে বলুন — ভুল উচ্চারণ হলেও।",
  },
  {
    icon: "🧩",
    title: "শব্দ না, পুরো বাক্য শিখুন",
    en: "Learn chunks",
    bodyBn:
      "\"apply\" একা মুখস্থ না করে \"I want to apply for this job\" পুরোটা শিখুন। কথা বলার সময় মাথায় তৈরি বাক্য থাকলে আর অনুবাদ করতে হয় না।",
  },
  {
    icon: "👂",
    title: "বোঝা যায় এমন জিনিস শুনুন",
    en: "Comprehensible input",
    bodyBn:
      "যা শুনছেন তার ৭০–৮০% বুঝলে সবচেয়ে বেশি শেখা হয়। শুরুতে ধীরে বলা ভিডিও, পরে সাবটাইটেলসহ ছোট নাটক বা খবর।",
  },
  {
    icon: "✍️",
    title: "নিজের জীবন নিয়ে লিখুন",
    en: "Make it personal",
    bodyBn:
      "\"The cat is on the table\" না লিখে \"I go to the office at 9\" লিখুন। নিজের জীবনের বাক্য সহজে মনে থাকে, আর কাজেও লাগে।",
  },
  {
    icon: "📅",
    title: "প্রতিদিন অল্প, কখনো শূন্য না",
    en: "Consistency beats intensity",
    bodyBn:
      "সপ্তাহে একদিন ৮ ঘণ্টার চেয়ে প্রতিদিন ১ ঘণ্টা অনেক ভালো। খুব ব্যস্ত দিনে শুধু ১৫ মিনিট রিভিশন করুন — streak যেন না ভাঙে।",
  },
];

export const mistakes = [
  { wrong: "I am agree.", right: "I agree.", whyBn: "agree নিজেই verb, তাই am লাগে না।" },
  { wrong: "He go to the office.", right: "He goes to the office.", whyBn: "He / She / It-এর পরে present tense-এ verb-এর সাথে s/es বসে।" },
  { wrong: "Yesterday I go to the market.", right: "Yesterday I went to the market.", whyBn: "Yesterday মানেই অতীত — verb-এর past form লাগবে।" },
  { wrong: "Myself Rahim.", right: "I am Rahim. / My name is Rahim.", whyBn: "পরিচয় দিতে myself দিয়ে শুরু করা ভুল।" },
  { wrong: "What is your good name?", right: "What is your name? / May I know your name?", whyBn: "\"good name\" ইংরেজিতে ব্যবহার হয় না।" },
  { wrong: "I am having a car.", right: "I have a car.", whyBn: "মালিকানা বোঝাতে have — continuous (having) না।" },
  { wrong: "Did you went?", right: "Did you go?", whyBn: "did থাকলে verb সবসময় present form-এ থাকে।" },
  { wrong: "He don't know.", right: "He doesn't know.", whyBn: "He / She / It-এর সাথে doesn't।" },
  { wrong: "I am working here since 2020.", right: "I have been working here since 2020.", whyBn: "অতীত থেকে এখন পর্যন্ত চলছে — have been + ing।" },
  { wrong: "Discuss about the plan.", right: "Discuss the plan.", whyBn: "discuss-এর পরে about বসে না।" },
  { wrong: "Return back the money.", right: "Return the money.", whyBn: "return মানেই ফেরত দেওয়া — back বাড়তি।" },
  { wrong: "I am going to home.", right: "I am going home.", whyBn: "home-এর আগে to বসে না (go home, come home)।" },
  { wrong: "He told me that he is coming.", right: "He told me that he was coming.", whyBn: "told (অতীত) হলে পরের অংশও সাধারণত অতীতে যায়।" },
  { wrong: "Open the light.", right: "Turn on the light.", whyBn: "লাইট/ফ্যান \"খোলা\" হয় না — turn on / turn off।" },
  { wrong: "I have a headache since morning.", right: "I have had a headache since morning.", whyBn: "since থাকলে সাধারণত present perfect।" },
  { wrong: "Please do the needful.", right: "Please do what is needed. / Please take care of it.", whyBn: "পুরোনো অফিস-ভাষা; এখন বেশিরভাগ দেশে অস্বাভাবিক শোনায়।" },
  { wrong: "Where you are going?", right: "Where are you going?", whyBn: "প্রশ্নে helping verb (are) আগে, subject (you) পরে।" },
  { wrong: "I didn't saw him.", right: "I didn't see him.", whyBn: "didn't-এর পরে verb-এর present form।" },
  { wrong: "One of my friend is a doctor.", right: "One of my friends is a doctor.", whyBn: "One of-এর পরে বহুবচন (friends)।" },
  { wrong: "She is more taller than me.", right: "She is taller than me.", whyBn: "taller-এর মধ্যেই \"আরও\" আছে — more লাগবে না।" },
];

export const pronunciation = [
  { sound: "V আর B/BH", tipBn: "V বলতে ওপরের দাঁত নিচের ঠোঁটে হালকা ছোঁয়াবেন। দুই ঠোঁট মিলিয়ে (ভ) বলবেন না।", examples: ["very", "voice", "visit", "seven"] },
  { sound: "W", tipBn: "ঠোঁট গোল করে \"উ\" দিয়ে শুরু — দাঁত লাগবে না। \"ওয়\"-এর কাছাকাছি।", examples: ["water", "work", "we", "window"] },
  { sound: "Z আর J", tipBn: "Z হলো মৌমাছির \"জ্‌জ্‌জ্‌\" শব্দ — জিভ দাঁতের পেছনে, কোনো ধাক্কা নেই। J (জ)-এ জিভ তালুতে ধাক্কা খায়।", examples: ["zoo", "zero", "easy", "jam"] },
  { sound: "TH (think)", tipBn: "জিভের ডগা দুই দাঁতের মাঝে হালকা রেখে বাতাস ছাড়ুন — \"থ\" এর মতো, কিন্তু নরম।", examples: ["think", "three", "thank you", "month"] },
  { sound: "TH (this)", tipBn: "একই জিভের জায়গা, কিন্তু গলায় কম্পন — \"দ\"-এর নরম রূপ।", examples: ["this", "that", "mother", "they"] },
  { sound: "S আর SH", tipBn: "S হলো সাপের \"স্‌স্‌\" — দাঁত কাছাকাছি। SH হলো \"শ্‌শ্‌\" — ঠোঁট একটু সামনে গোল।", examples: ["see / she", "sell / shell", "sip / ship"] },
  { sound: "F আর PH", tipBn: "F বলতে ওপরের দাঁত নিচের ঠোঁটে — \"ফ\" এর মতো দুই ঠোঁট না। PH বানানেও F উচ্চারণ।", examples: ["fan", "phone", "coffee", "photo"] },
  { sound: "শব্দের শেষের ব্যঞ্জন", tipBn: "বাংলায় শব্দের শেষে স্বর যোগ করার অভ্যাস আছে (\"desk-o\")। শেষের অক্ষর পরিষ্কার কিন্তু ছোট করে বলুন।", examples: ["desk", "asked", "months", "texts"] },
];

export const tenses = [
  {
    name: "Present Simple",
    nameBn: "সাধারণ বর্তমান",
    useBn: "অভ্যাস, রুটিন, সবসময় সত্য",
    positive: "I work. / He works.",
    negative: "I don't work. / He doesn't work.",
    question: "Do you work? / Does he work?",
    exampleBn: "আমি প্রতিদিন কাজ করি।",
  },
  {
    name: "Present Continuous",
    nameBn: "চলমান বর্তমান",
    useBn: "এই মুহূর্তে চলছে",
    positive: "I am working.",
    negative: "I am not working.",
    question: "Are you working?",
    exampleBn: "আমি এখন কাজ করছি।",
  },
  {
    name: "Past Simple",
    nameBn: "সাধারণ অতীত",
    useBn: "অতীতে হয়ে শেষ হয়ে গেছে",
    positive: "I worked. / I went.",
    negative: "I didn't work.",
    question: "Did you work?",
    exampleBn: "আমি গতকাল কাজ করেছিলাম।",
  },
  {
    name: "Future (will)",
    nameBn: "ভবিষ্যৎ",
    useBn: "পরে হবে / এখনই সিদ্ধান্ত",
    positive: "I will work.",
    negative: "I won't work.",
    question: "Will you work?",
    exampleBn: "আমি কাল কাজ করব।",
  },
  {
    name: "Going to",
    nameBn: "পরিকল্পিত ভবিষ্যৎ",
    useBn: "আগে থেকে ঠিক করা পরিকল্পনা",
    positive: "I am going to work.",
    negative: "I am not going to work.",
    question: "Are you going to work?",
    exampleBn: "আমি কাজ করতে যাচ্ছি (পরিকল্পনা আছে)।",
  },
  {
    name: "Present Perfect",
    nameBn: "পুরাঘটিত বর্তমান",
    useBn: "অতীতে হয়েছে, ফল এখনো আছে / অভিজ্ঞতা",
    positive: "I have worked. / I have seen.",
    negative: "I haven't worked.",
    question: "Have you worked?",
    exampleBn: "আমি কাজটা করেছি (শেষ, ফল আছে)।",
  },
];

export const situations = [
  {
    icon: "👋",
    title: "পরিচয়",
    phrases: [
      ["Hi, I'm Rahim. Nice to meet you.", "হাই, আমি রহিম। দেখা হয়ে ভালো লাগল।"],
      ["I'm from Dhaka.", "আমি ঢাকা থেকে।"],
      ["I work at a bank.", "আমি একটা ব্যাংকে কাজ করি।"],
      ["What do you do?", "আপনি কী করেন?"],
      ["How long have you been here?", "আপনি কতদিন ধরে এখানে?"],
    ],
  },
  {
    icon: "💼",
    title: "অফিস",
    phrases: [
      ["Could you help me with this?", "এটায় একটু সাহায্য করবেন?"],
      ["I'll send it by 5 pm.", "আমি বিকেল ৫টার মধ্যে পাঠাব।"],
      ["Sorry, I didn't get that. Could you repeat?", "দুঃখিত, বুঝিনি। আবার বলবেন?"],
      ["Let me check and get back to you.", "দেখে আপনাকে জানাচ্ছি।"],
      ["I'm working on it.", "আমি কাজটা করছি।"],
    ],
  },
  {
    icon: "📞",
    title: "ফোনে",
    phrases: [
      ["Hello, this is Rahim speaking.", "হ্যালো, আমি রহিম বলছি।"],
      ["May I speak to Mr. Karim?", "করিম সাহেবের সাথে কথা বলতে পারি?"],
      ["Can you hear me?", "আমার কথা শুনতে পাচ্ছেন?"],
      ["Can I call you back later?", "পরে কল করি?"],
      ["Please speak a little slowly.", "একটু আস্তে বলবেন, প্লিজ।"],
    ],
  },
  {
    icon: "🛒",
    title: "দোকান ও বাজার",
    phrases: [
      ["How much is this?", "এটার দাম কত?"],
      ["Do you have a smaller size?", "ছোট সাইজ আছে?"],
      ["Can I pay by card?", "কার্ডে দিতে পারি?"],
      ["It's too expensive.", "অনেক দাম।"],
      ["I'll take this one.", "আমি এটা নেব।"],
    ],
  },
  {
    icon: "🧭",
    title: "রাস্তা জানতে",
    phrases: [
      ["Excuse me, where is the bus stand?", "শুনছেন, বাসস্ট্যান্ড কোথায়?"],
      ["Is it far from here?", "এখান থেকে কি দূরে?"],
      ["Go straight and turn left.", "সোজা গিয়ে বাঁয়ে ঘুরুন।"],
      ["How long does it take?", "কতক্ষণ লাগে?"],
      ["Thank you for your help.", "সাহায্যের জন্য ধন্যবাদ।"],
    ],
  },
  {
    icon: "🏥",
    title: "ডাক্তারের কাছে",
    phrases: [
      ["I have a fever and a headache.", "আমার জ্বর আর মাথাব্যথা।"],
      ["It started two days ago.", "দুই দিন আগে শুরু হয়েছে।"],
      ["How many times a day should I take it?", "দিনে কতবার খাব?"],
      ["Is it serious?", "এটা কি গুরুতর?"],
      ["I feel better now.", "এখন একটু ভালো লাগছে।"],
    ],
  },
];

export const faq = [
  {
    q: "শব্দ মুখস্থ করি, কিন্তু পরদিন ভুলে যাই। কী করব?",
    a: "এটা স্বাভাবিক — সবার হয়। সমাধান হলো সময় মেনে রিভিশন। প্রতিদিন \"রিভিশন\" পাতায় যে শব্দগুলো আসে, শুধু সেগুলো দেখুন। যেটা পারবেন সেটা কয়েকদিন পর আবার আসবে, যেটা পারবেন না সেটা কালই আসবে।",
  },
  {
    q: "ইংরেজি বলতে লজ্জা লাগে, ভুল হলে মানুষ হাসবে।",
    a: "প্রথমে একা বলুন — আয়নার সামনে বা ফোনে রেকর্ড করে। তারপর পরিবারের কারো সাথে। মনে রাখবেন: ভুলসহ বলা মানুষ, চুপ থাকা মানুষের চেয়ে অনেক দ্রুত শেখে।",
  },
  {
    q: "একদিন পড়তে পারিনি। সব শেষ?",
    a: "না। এখানে দিন গোনার কিছু নেই: যেখানে ছিলেন, সেখান থেকেই আবার শুরু করুন। কয়েকটা পাঠ পরপর একটা রিভিশন পাঠ আছে, বাদ পড়া কাজ তখন শেষ করা যায়। শুধু পরপর দুই দিন বাদ দেবেন না।",
  },
  {
    q: "রোজ বেশি সময় পাই না। কম সময়ে হবে?",
    a: "হবে। রোজ ৩০ মিনিটও কাজে লাগে; শুধু একেকটা অধ্যায় শেষ হতে বেশি দিন লাগবে, তাতে ক্ষতি নেই। সময় কম থাকলে আগে পুরোনো শব্দের রিভিশন আর মুখে বলা, তারপর নতুন পাঠ, সবশেষে লেখা।",
  },
  {
    q: "Grammar কতটা জানতে হবে?",
    a: "কথা বলার জন্য খুব বেশি না। ৬–৭টা tense আর প্রশ্ন বানানোর নিয়ম জানলেই বেশিরভাগ কথা বলা যায়। নিয়ম মুখস্থের চেয়ে উদাহরণ বাক্য মুখস্থ বেশি কাজে দেয়।",
  },
  {
    q: "ইংরেজি সিনেমা দেখি, কিছুই বুঝি না।",
    a: "শুরুতে সিনেমা খুব কঠিন। আগে ধীরে বলা শেখার ভিডিও দেখুন, তারপর ইংরেজি সাবটাইটেলসহ ছোট ক্লিপ। একই ক্লিপ ৩–৪ বার দেখুন — প্রতিবার আরও বেশি বুঝবেন।",
  },
  {
    q: "সব অধ্যায় শেষ করলে কি ফ্লুয়েন্ট হব?",
    a: `সৎ উত্তর: নির্ভর করে কতটা মুখে বলছেন তার ওপর। A2 পর্যন্ত (অধ্যায় ${bn(lastChapterOf(2))}) শেষ করলে নিজের বিষয়ে সহজ বাক্যে কাজ চালাতে পারবেন, B1 শেষে (অধ্যায় ${bn(lastChapterOf(4))}) চেনা বিষয়ে স্বচ্ছন্দে কথা হবে। তাড়া নেই: অধ্যায় শেষ করাটা বড় কথা নয়, অধ্যায়ের বাক্যগুলো নিজের জীবনে বলাটাই বড়।`,
  },
  {
    q: "কার সাথে প্র্যাকটিস করব?",
    a: "প্রথমে এই সাইটের mic দিয়ে উচ্চারণ যাচাই আর শুনে লেখা। তারপর একজন \"English buddy\" খুঁজুন — অফিসের সহকর্মী বা বন্ধু — দিনে ১০ মিনিট শুধু ইংরেজিতে কথা।",
  },
];
