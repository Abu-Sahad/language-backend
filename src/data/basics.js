// "Day 0": the absolute basics a learner needs before Day 1 — letters and
// their sounds, numbers, days, months, time, colours and everyday words.

export const alphabet = [
  { upper: "A", lower: "a", nameBn: "এ", soundBn: "অ্যা / এ", word: "apple", wordBn: "আপেল" },
  { upper: "B", lower: "b", nameBn: "বি", soundBn: "ব", word: "book", wordBn: "বই" },
  { upper: "C", lower: "c", nameBn: "সি", soundBn: "ক / স", word: "cat", wordBn: "বিড়াল" },
  { upper: "D", lower: "d", nameBn: "ডি", soundBn: "ড", word: "door", wordBn: "দরজা" },
  { upper: "E", lower: "e", nameBn: "ই", soundBn: "এ / ই", word: "egg", wordBn: "ডিম" },
  { upper: "F", lower: "f", nameBn: "এফ", soundBn: "ফ (দাঁত-ঠোঁট)", word: "fish", wordBn: "মাছ" },
  { upper: "G", lower: "g", nameBn: "জি", soundBn: "গ / জ", word: "girl", wordBn: "মেয়ে" },
  { upper: "H", lower: "h", nameBn: "এইচ", soundBn: "হ", word: "house", wordBn: "বাড়ি" },
  { upper: "I", lower: "i", nameBn: "আই", soundBn: "ই / আই", word: "ink", wordBn: "কালি" },
  { upper: "J", lower: "j", nameBn: "জে", soundBn: "জ", word: "juice", wordBn: "জুস" },
  { upper: "K", lower: "k", nameBn: "কে", soundBn: "ক", word: "key", wordBn: "চাবি" },
  { upper: "L", lower: "l", nameBn: "এল", soundBn: "ল", word: "lamp", wordBn: "বাতি" },
  { upper: "M", lower: "m", nameBn: "এম", soundBn: "ম", word: "milk", wordBn: "দুধ" },
  { upper: "N", lower: "n", nameBn: "এন", soundBn: "ন", word: "name", wordBn: "নাম" },
  { upper: "O", lower: "o", nameBn: "ও", soundBn: "অ / ও", word: "orange", wordBn: "কমলা" },
  { upper: "P", lower: "p", nameBn: "পি", soundBn: "প", word: "pen", wordBn: "কলম" },
  { upper: "Q", lower: "q", nameBn: "কিউ", soundBn: "কু (qu = কোয়)", word: "queen", wordBn: "রানি" },
  { upper: "R", lower: "r", nameBn: "আর", soundBn: "র", word: "rice", wordBn: "ভাত" },
  { upper: "S", lower: "s", nameBn: "এস", soundBn: "স", word: "sun", wordBn: "সূর্য" },
  { upper: "T", lower: "t", nameBn: "টি", soundBn: "ট", word: "table", wordBn: "টেবিল" },
  { upper: "U", lower: "u", nameBn: "ইউ", soundBn: "আ / উ", word: "umbrella", wordBn: "ছাতা" },
  { upper: "V", lower: "v", nameBn: "ভি", soundBn: "ভ (দাঁত-ঠোঁট)", word: "van", wordBn: "ভ্যান" },
  { upper: "W", lower: "w", nameBn: "ডাবলিউ", soundBn: "ওয় (ঠোঁট গোল করে)", word: "water", wordBn: "পানি" },
  { upper: "X", lower: "x", nameBn: "এক্স", soundBn: "ক্স", word: "box", wordBn: "বাক্স" },
  { upper: "Y", lower: "y", nameBn: "ওয়াই", soundBn: "ইয়", word: "yes", wordBn: "হ্যাঁ" },
  { upper: "Z", lower: "z", nameBn: "জেড", soundBn: "জ় (মৌমাছির শব্দ)", word: "zero", wordBn: "শূন্য" },
];

export const phonics = [
  { pattern: "sh", soundBn: "শ", examples: ["shop", "fish", "she"] },
  { pattern: "ch", soundBn: "চ", examples: ["chair", "lunch", "teacher"] },
  { pattern: "th", soundBn: "থ / দ (জিভ দাঁতের মাঝে)", examples: ["thank", "three", "this"] },
  { pattern: "ph", soundBn: "ফ", examples: ["phone", "photo"] },
  { pattern: "ee / ea", soundBn: "লম্বা ঈ", examples: ["see", "tea", "eat"] },
  { pattern: "oo", soundBn: "উ", examples: ["food", "school", "book"] },
  { pattern: "a_e (cake)", soundBn: "এই — শেষের e চুপ থাকে", examples: ["cake", "name", "late"] },
  { pattern: "i_e (time)", soundBn: "আই — শেষের e চুপ থাকে", examples: ["time", "five", "like"] },
  { pattern: "o_e (home)", soundBn: "ও — শেষের e চুপ থাকে", examples: ["home", "phone", "note"] },
  { pattern: "-tion", soundBn: "শন", examples: ["station", "question", "nation"] },
  { pattern: "kn- / wr-", soundBn: "k আর w চুপ থাকে", examples: ["know", "knife", "write"] },
  { pattern: "-ed (past)", soundBn: "ড / ট / ইড", examples: ["played", "worked", "wanted"] },
];

const numberWords = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];
const bnNumbers = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়", "দশ",
  "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ", "বিশ",
];

export const numbers = [
  ...numberWords.map((en, n) => ({ n: String(n), en, bn: bnNumbers[n] })),
  { n: "30", en: "thirty", bn: "ত্রিশ" },
  { n: "40", en: "forty", bn: "চল্লিশ" },
  { n: "50", en: "fifty", bn: "পঞ্চাশ" },
  { n: "60", en: "sixty", bn: "ষাট" },
  { n: "70", en: "seventy", bn: "সত্তর" },
  { n: "80", en: "eighty", bn: "আশি" },
  { n: "90", en: "ninety", bn: "নব্বই" },
  { n: "100", en: "one hundred", bn: "একশো" },
  { n: "25", en: "twenty-five", bn: "পঁচিশ" },
  { n: "1,000", en: "one thousand", bn: "এক হাজার" },
  { n: "1,00,000", en: "one hundred thousand (one lakh)", bn: "এক লাখ" },
  { n: "10,00,000", en: "one million (ten lakh)", bn: "দশ লাখ" },
];

export const numberTipsBn = [
  "13–19 শেষে -teen (থার্টিন), আর 30, 40… শেষে -ty (থার্টি)। ভুল এড়াতে teen-এ জোর দিন: thir-TEEN, কিন্তু THIR-ty।",
  "২১ থেকে ৯৯: দশকের পরে একক — twenty-one, forty-seven, ninety-nine।",
  "ইংরেজিতে লাখ নেই: ১ লাখ = one hundred thousand, ১০ লাখ = one million, ১ কোটি = ten million।",
];

export const ordinals = [
  ["1st", "first", "প্রথম"], ["2nd", "second", "দ্বিতীয়"], ["3rd", "third", "তৃতীয়"], ["4th", "fourth", "চতুর্থ"],
  ["5th", "fifth", "পঞ্চম"], ["6th", "sixth", "ষষ্ঠ"], ["7th", "seventh", "সপ্তম"], ["8th", "eighth", "অষ্টম"],
  ["9th", "ninth", "নবম"], ["10th", "tenth", "দশম"], ["20th", "twentieth", "বিংশ"], ["21st", "twenty-first", "একুশতম"],
];

export const days = [
  ["Saturday", "শনিবার"], ["Sunday", "রবিবার"], ["Monday", "সোমবার"], ["Tuesday", "মঙ্গলবার"],
  ["Wednesday", "বুধবার"], ["Thursday", "বৃহস্পতিবার"], ["Friday", "শুক্রবার"],
];

export const months = [
  ["January", "জানুয়ারি"], ["February", "ফেব্রুয়ারি"], ["March", "মার্চ"], ["April", "এপ্রিল"],
  ["May", "মে"], ["June", "জুন"], ["July", "জুলাই"], ["August", "আগস্ট"],
  ["September", "সেপ্টেম্বর"], ["October", "অক্টোবর"], ["November", "নভেম্বর"], ["December", "ডিসেম্বর"],
];

export const time = [
  ["What time is it?", "কয়টা বাজে?"],
  ["It's seven o'clock.", "সাতটা বাজে।"],
  ["It's half past seven. (7:30)", "সাড়ে সাতটা।"],
  ["It's quarter past nine. (9:15)", "সোয়া নয়টা।"],
  ["It's quarter to ten. (9:45)", "পৌনে দশটা।"],
  ["It's ten fifteen. (10:15)", "দশটা পনেরো।"],
  ["in the morning / afternoon / evening", "সকালে / দুপুরে-বিকেলে / সন্ধ্যায়"],
  ["at night", "রাতে"],
  ["today / tomorrow / yesterday", "আজ / আগামীকাল / গতকাল"],
  ["this week / next week / last week", "এই সপ্তাহ / আগামী সপ্তাহ / গত সপ্তাহ"],
  ["The meeting is on Monday at 10 a.m.", "মিটিং সোমবার সকাল ১০টায়।"],
  ["I was born on 5th March 1995.", "আমি ১৯৯৫ সালের ৫ মার্চ জন্মেছি।"],
];

export const groups = [
  {
    id: "greetings",
    icon: "👋",
    title: "শুভেচ্ছা ও ভদ্রতা",
    words: [
      ["Hello / Hi", "হ্যালো"], ["Good morning", "শুভ সকাল"], ["Good night", "শুভ রাত্রি"], ["Goodbye / Bye", "বিদায়"],
      ["Please", "দয়া করে"], ["Thank you", "ধন্যবাদ"], ["Sorry", "দুঃখিত"], ["Excuse me", "শুনছেন / মাফ করবেন"],
      ["Welcome", "স্বাগতম"], ["How are you?", "কেমন আছেন?"], ["I'm fine, thanks.", "ভালো আছি, ধন্যবাদ।"], ["See you later.", "পরে দেখা হবে।"],
    ],
  },
  {
    id: "colors",
    icon: "🎨",
    title: "রং",
    words: [
      ["red", "লাল"], ["blue", "নীল"], ["green", "সবুজ"], ["yellow", "হলুদ"], ["black", "কালো"], ["white", "সাদা"],
      ["orange", "কমলা"], ["pink", "গোলাপি"], ["purple", "বেগুনি"], ["brown", "বাদামি"], ["grey", "ধূসর"], ["golden", "সোনালি"],
    ],
  },
  {
    id: "family",
    icon: "👨‍👩‍👧",
    title: "পরিবার",
    words: [
      ["father", "বাবা"], ["mother", "মা"], ["brother", "ভাই"], ["sister", "বোন"], ["son", "ছেলে"], ["daughter", "মেয়ে"],
      ["husband", "স্বামী"], ["wife", "স্ত্রী"], ["grandfather", "দাদা / নানা"], ["grandmother", "দাদি / নানি"], ["uncle", "চাচা / মামা"], ["aunt", "চাচি / খালা"],
    ],
  },
  {
    id: "body",
    icon: "🧍",
    title: "শরীর",
    words: [
      ["head", "মাথা"], ["eye", "চোখ"], ["ear", "কান"], ["nose", "নাক"], ["mouth", "মুখ (হাঁ)"], ["tooth / teeth", "দাঁত"],
      ["hand", "হাত"], ["finger", "আঙুল"], ["leg", "পা"], ["foot / feet", "পায়ের পাতা"], ["stomach", "পেট"], ["back", "পিঠ"],
    ],
  },
  {
    id: "home",
    icon: "🏠",
    title: "ঘরের জিনিস",
    words: [
      ["room", "ঘর"], ["kitchen", "রান্নাঘর"], ["bed", "বিছানা"], ["chair", "চেয়ার"], ["table", "টেবিল"], ["door", "দরজা"],
      ["window", "জানালা"], ["fan", "ফ্যান"], ["light", "লাইট"], ["glass", "গ্লাস"], ["plate", "প্লেট"], ["phone", "ফোন"],
    ],
  },
  {
    id: "food",
    icon: "🍚",
    title: "খাবার",
    words: [
      ["rice", "ভাত"], ["bread", "রুটি"], ["fish", "মাছ"], ["meat", "মাংস"], ["egg", "ডিম"], ["vegetables", "সবজি"],
      ["fruit", "ফল"], ["water", "পানি"], ["tea", "চা"], ["milk", "দুধ"], ["sugar", "চিনি"], ["salt", "লবণ"],
    ],
  },
  {
    id: "places",
    icon: "🏙️",
    title: "জায়গা",
    words: [
      ["home", "বাসা"], ["office", "অফিস"], ["school", "স্কুল"], ["hospital", "হাসপাতাল"], ["market", "বাজার"], ["shop", "দোকান"],
      ["bank", "ব্যাংক"], ["mosque", "মসজিদ"], ["road", "রাস্তা"], ["bus stand", "বাসস্ট্যান্ড"], ["station", "স্টেশন"], ["airport", "বিমানবন্দর"],
    ],
  },
  {
    id: "adjectives",
    icon: "↔️",
    title: "বিপরীত শব্দ",
    words: [
      ["big / small", "বড় / ছোট"], ["hot / cold", "গরম / ঠান্ডা"], ["good / bad", "ভালো / খারাপ"], ["new / old", "নতুন / পুরোনো"],
      ["fast / slow", "দ্রুত / ধীর"], ["easy / difficult", "সহজ / কঠিন"], ["happy / sad", "খুশি / দুঃখী"], ["open / closed", "খোলা / বন্ধ"],
      ["cheap / expensive", "সস্তা / দামি"], ["early / late", "আগে / দেরি"], ["full / empty", "ভরা / খালি"], ["near / far", "কাছে / দূরে"],
    ],
  },
  {
    id: "survival",
    icon: "🆘",
    title: "কাজ চালানোর বাক্য",
    words: [
      ["I don't understand.", "আমি বুঝতে পারছি না।"], ["Please say it again.", "দয়া করে আবার বলুন।"], ["Please speak slowly.", "দয়া করে ধীরে বলুন।"], ["What does this mean?", "এর মানে কী?"],
      ["How do you say … in English?", "ইংরেজিতে … কীভাবে বলে?"], ["Can you help me?", "আমাকে একটু সাহায্য করবেন?"], ["Where is the toilet?", "টয়লেট কোথায়?"], ["I am lost.", "আমি পথ হারিয়েছি।"],
      ["I need a doctor.", "আমার ডাক্তার লাগবে।"], ["Call the police!", "পুলিশ ডাকুন!"], ["One moment, please.", "এক মিনিট, দয়া করে।"], ["No problem.", "কোনো সমস্যা নেই।"],
    ],
  },
  {
    id: "shopping",
    icon: "🛒",
    title: "কেনাকাটা ও টাকা",
    words: [
      ["How much is this?", "এটার দাম কত?"], ["It is 50 taka.", "এটা ৫০ টাকা।"], ["Too expensive!", "অনেক দাম!"], ["Can you give a discount?", "একটু কম রাখবেন?"],
      ["I want this one.", "আমি এটা চাই।"], ["Do you have a bigger size?", "এর চেয়ে বড় সাইজ আছে?"], ["money", "টাকা"], ["change", "ভাংতি / ফেরত টাকা"],
      ["receipt", "রসিদ"], ["shop / market", "দোকান / বাজার"], ["kilo / litre", "কেজি / লিটার"], ["Thank you, here you are.", "ধন্যবাদ, এই নিন।"],
    ],
  },
  {
    id: "jobs",
    icon: "👷",
    title: "পেশা",
    words: [
      ["teacher", "শিক্ষক"], ["student", "ছাত্র / ছাত্রী"], ["doctor", "ডাক্তার"], ["nurse", "নার্স"],
      ["driver", "চালক"], ["farmer", "কৃষক"], ["shopkeeper", "দোকানদার"], ["engineer", "প্রকৌশলী"],
      ["homemaker", "গৃহিণী"], ["police officer", "পুলিশ কর্মকর্তা"], ["cook", "রাঁধুনি"], ["businessman / businesswoman", "ব্যবসায়ী"],
    ],
  },
  {
    id: "actions",
    icon: "🏃",
    title: "রোজকার ক্রিয়া",
    words: [
      ["go / come", "যাওয়া / আসা"], ["eat / drink", "খাওয়া / পান করা"], ["sleep / wake up", "ঘুমানো / ঘুম থেকে ওঠা"], ["read / write", "পড়া / লেখা"],
      ["speak / listen", "বলা / শোনা"], ["buy / sell", "কেনা / বেচা"], ["open / close", "খোলা / বন্ধ করা"], ["give / take", "দেওয়া / নেওয়া"],
      ["sit / stand", "বসা / দাঁড়ানো"], ["work / rest", "কাজ করা / বিশ্রাম নেওয়া"], ["cook / wash", "রান্না করা / ধোয়া"], ["call / wait", "ফোন করা / অপেক্ষা করা"],
    ],
  },
];
