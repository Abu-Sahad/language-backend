// More pronunciation lessons: warm-up, puff of air, "the", R, tongue twisters
// and how words behave inside a sentence. Same format as sounds.js; `askBn`
// is the question shown above each drill item.

const where = ["দুই ঠোঁটে", "জিভের ডগায়", "জিভের পেছনে"];
const puff = ["ধাক্কা আছে", "ধাক্কা নেই"];
const the = ["দ্য (হালকা)", "দি"];
const heard = ["শোনা যায়", "শোনা যায় না"];
const tune = ["ওপরে ↗", "নিচে ↘"];

export const moreSounds = [
  {
    id: "mouth-warm-up",
    icon: "👄",
    title: "Mouth warm-up",
    titleBn: "মুখের ব্যায়াম: ঠোঁট, জিভ, চোয়াল",
    level: "A1",
    askBn: "শুরুর শব্দটা মুখের কোথায় তৈরি হয়?",
    howBn: [
      "শ্বাস: চার গুনতে গুনতে নাক দিয়ে শ্বাস নিন, চার গুনতে গুনতে ছাড়ুন। তিনবার।",
      "ঠোঁট: \"ঈ\" বলে ঠোঁট দুপাশে টানুন, তারপর \"ঊ\" বলে গোল করুন। দশবার।",
      "জিভ: la-la-la (ডগা), ka-ka-ka (পেছন), ga-ga-ga (পেছন)। আস্তে শুরু করে গতি বাড়ান।",
      "চোয়াল: ধীরে মুখ খুলুন, বন্ধ করুন। ব্যথা লাগলে থামুন। ইংরেজিতে মুখ বাংলার চেয়ে একটু বেশি খোলে।",
    ],
    drill: [
      ["book", where, 0], ["tea", where, 1], ["cat", where, 2], ["mother", where, 0], ["door", where, 1],
      ["good", where, 2], ["pen", where, 0], ["lamp", where, 1], ["king", where, 2], ["nose", where, 1],
    ],
    practice: [
      ["Big blue balloons.", "বড় বড় নীল বেলুন। (ঠোঁট)"],
      ["Two teachers took ten tickets.", "দুজন শিক্ষক দশটা টিকিট নিলেন। (জিভের ডগা)"],
      ["Kamal keeps his keys in the kitchen.", "কামাল তার চাবি রান্নাঘরে রাখে। (জিভের পেছন)"],
    ],
  },
  {
    id: "puff-ptk",
    icon: "🌬️",
    title: "P, T, K with a puff of air",
    titleBn: "P, T, K: বাতাসের ধাক্কা",
    level: "A1",
    askBn: "প্রথম p, t বা k শব্দটায় বাতাসের ধাক্কা আছে?",
    howBn: [
      "শব্দের শুরুতে p, t, k বললে মুখ থেকে ছোট একটা বাতাসের ধাক্কা বেরোয়: pen, tea, cup।",
      "পরীক্ষা: ঠোঁটের সামনে এক টুকরো কাগজ ধরুন। pen বললে কাগজ নড়বে।",
      "t আর k-এর ধাক্কা বাংলার ঠ আর খ-এর কাছাকাছি, তবে হালকা। কিন্তু p যেন f না হয়ে যায়: দুই ঠোঁট অবশ্যই মিলবে।",
      "আগে s থাকলে ধাক্কা থাকে না: spin, stop, school। ধাক্কা না দিলে pen শুনতে Ben-এর মতো লাগে।",
    ],
    drill: [
      ["pin", puff, 0], ["spin", puff, 1], ["stop", puff, 1], ["top", puff, 0], ["school", puff, 1],
      ["cool", puff, 0], ["spark", puff, 1], ["team", puff, 0], ["steam", puff, 1], ["park", puff, 0],
    ],
    practice: [
      ["Please take two cups of tea.", "দয়া করে দুই কাপ চা নিন।"],
      ["Stand still and speak slowly.", "স্থির হয়ে দাঁড়ান, আস্তে বলুন।"],
      ["Put ten spoons on the table.", "টেবিলে দশটা চামচ রাখো।"],
    ],
  },
  {
    id: "the-two-ways",
    icon: "🔀",
    title: "Two ways to say 'the'",
    titleBn: "the: কখন দ্য, কখন দি",
    level: "A1",
    askBn: "এই শব্দের আগে the কীভাবে বলবেন?",
    howBn: [
      "ব্যঞ্জনধ্বনির আগে হালকা \"দ্য\": the book, the market।",
      "স্বরধ্বনির আগে \"দি\": the apple, the office।",
      "বানান নয়, শব্দটা শুনুন: university শুরু হয় \"ইউ\" (y) দিয়ে, তাই দ্য। hour-এর h চুপ, তাই দি।",
      "a / an-এর নিয়মও এটাই: a university, an hour।",
    ],
    drill: [
      ["book", the, 0], ["apple", the, 1], ["office", the, 1], ["university", the, 0], ["hour", the, 1],
      ["one", the, 0], ["hospital", the, 0], ["umbrella", the, 1], ["end", the, 1], ["market", the, 0],
    ],
    practice: [
      ["The apple is on the table.", "আপেলটা টেবিলের ওপর।"],
      ["The office is next to the university.", "অফিসটা বিশ্ববিদ্যালয়ের পাশে।"],
    ],
  },
  {
    id: "r-sound",
    icon: "🐯",
    title: "The English R",
    titleBn: "ইংরেজি R (র নয়)",
    level: "A2",
    askBn: "ব্রিটিশ উচ্চারণে এই শব্দের R শোনা যায়?",
    howBn: [
      "বাংলার \"র\" বলতে জিভের ডগা ওপরে টোকা দেয়। ইংরেজি R-এ জিভ কোথাও ছোঁয় না: ডগা একটু ওপরে তুলে পেছনে টানুন, ঠোঁট সামান্য গোল।",
      "red, right, around: শুরুতে লম্বা করে \"রররর\" বলে অভ্যাস করুন, টোকা ছাড়া।",
      "ব্রিটিশ উচ্চারণে R শোনা যায় শুধু স্বরধ্বনির আগে: red, very। car, door, work-এ শোনা যায় না, আগের স্বরটা লম্বা হয়।",
      "আমেরিকান উচ্চারণে সব জায়গায় R শোনা যায়। আপনার ফোনের কণ্ঠ আমেরিকান হলে car-এও R শুনবেন। দুটোই ঠিক, একটা বেছে নিন।",
      "L-এ উল্টো, জিভের ডগা ওপরের দাঁতের পেছনে ঠেকেই থাকে। শব্দের শেষে (feel, milk, school) L একটু ভারী শোনায়: ডগা ঠেকিয়ে রেখে টানুন।",
    ],
    drill: [
      ["red", heard, 0], ["car", heard, 1], ["door", heard, 1], ["carry", heard, 0], ["work", heard, 1],
      ["bread", heard, 0], ["around", heard, 0], ["girl", heard, 1], ["park", heard, 1], ["very", heard, 0],
    ],
    practice: [
      ["The red car is parked around the corner.", "লাল গাড়িটা মোড়ের ওপাশে রাখা।"],
      ["Rina reads the report every morning.", "রিনা রোজ সকালে রিপোর্টটা পড়ে।"],
      ["I feel well after a glass of cold milk.", "এক গ্লাস ঠান্ডা দুধ খেলে আমার ভালো লাগে।"],
    ],
  },
  {
    id: "tongue-twisters",
    icon: "🌀",
    title: "Tongue twisters",
    titleBn: "জিভ জড়ানো বাক্য",
    level: "A2",
    askBn: "কোন দুটো শব্দ (sound) জিভে জড়িয়ে যায়?",
    howBn: [
      "আগে একদম আস্তে, প্রতিটা শব্দ আলাদা করে তিনবার।",
      "তারপর একটু জোরে, একটু দ্রুত। আটকে গেলে আবার আস্তে।",
      "গতি আসল কথা নয়, স্পষ্ট শোনানোটাই লক্ষ্য। নিজের গলা রেকর্ড করে মিলিয়ে দেখুন।",
    ],
    drill: [
      ["She sells seashells by the seashore.", ["s / sh", "p / f", "r / l"], 0],
      ["Red lorry, yellow lorry.", ["t / th", "r / l", "b / v"], 1],
      ["Three free throws.", ["s / sh", "p / k", "th / f"], 2],
      ["Vera's wet vest went west.", ["v / w", "r / l", "s / sh"], 0],
      ["Ten thin things.", ["b / v", "t / th", "p / f"], 1],
      ["Peter fed four fat puppies.", ["p / f", "t / th", "v / w"], 0],
      ["Big vans bring very big boxes.", ["s / sh", "th / f", "b / v"], 2],
      ["A proper copper coffee pot.", ["r / l", "p / k", "v / w"], 1],
    ],
    practice: [
      ["She sells seashells by the seashore.", "সে সাগরপাড়ে ঝিনুক বেচে।"],
      ["How much wood would a woodchuck chuck if a woodchuck could chuck wood?", "উডচাক কাঠ ছুড়তে পারলে কতটা কাঠ ছুড়ত?"],
      ["I scream, you scream, we all scream for ice cream.", "আমি চেঁচাই, তুমি চেঁচাও, আইসক্রিমের জন্য সবাই চেঁচাই।"],
    ],
  },
  {
    id: "linking",
    icon: "🔗",
    title: "Linking words together",
    titleBn: "শব্দ জুড়ে বলা (linking)",
    level: "B1",
    askBn: "জুড়ে বললে কেমন শোনায়?",
    howBn: [
      "ব্যঞ্জনধ্বনিতে শেষ আর স্বরধ্বনিতে শুরু হলে জুড়ে যায়: pick it up → pi-ki-tup।",
      "একই ধ্বনি পাশাপাশি এলে একবারই বলা হয়: bus stop → bu-stop।",
      "t + you দ্রুত বললে \"চু\", d + you দ্রুত বললে \"জু\": meet you → mee-choo, did you → di-joo।",
      "এই জন্যই ইংরেজরা \"দ্রুত\" বলে মনে হয়। আসলে তারা শব্দের মাঝে থামে না।",
    ],
    drill: [
      ["an apple", ["an-yapple", "a-napple", "a-apple"], 1],
      ["pick it up", ["pi-ki-tup", "pick-hit-up", "pi-kit-yup"], 0],
      ["turn off", ["tur-off", "turn-hoff", "tur-noff"], 2],
      ["meet you", ["mee-choo", "mee-you", "mee-shoo"], 0],
      ["did you", ["di-you", "di-joo", "di-choo"], 1],
      ["bus stop", ["bu-stop", "bus-e-stop", "bu-top"], 0],
      ["not at all", ["not-hat-all", "no-ta-tall", "no-at-all"], 1],
      ["an hour", ["an-hower", "a-hower", "a-nower"], 2],
      ["far away", ["fa-way", "fa-ra-way", "far-haway"], 1],
      ["half an hour", ["ha-fa-nower", "half-an-hower", "hal-fan-hour"], 0],
    ],
    practice: [
      ["Pick it up and turn it off.", "ওটা তোলো আর বন্ধ করো।"],
      ["I'll be there in half an hour.", "আধ ঘণ্টার মধ্যে পৌঁছাব।"],
      ["Not at all. It's an honour.", "মোটেই না। এটা তো সম্মানের ব্যাপার।"],
    ],
  },
  {
    id: "weak-forms",
    icon: "🪶",
    title: "Weak forms",
    titleBn: "হালকা শব্দ: to, of, and, can",
    level: "B1",
    askBn: "কোন শব্দটা হালকা করে বলা হয়?",
    howBn: [
      "ইংরেজিতে অর্থের শব্দ (tea, dinner, swim) জোরে, আর জোড়া লাগানোর শব্দ (of, to, and, can) হালকা ও ছোট।",
      "হালকা হলে স্বরটা \"অ্যা\"-এর মতো নরম হয়ে যায়: a cup of tea → a cuppa tea।",
      "can হালকা (\"ক্যন\"), কিন্তু can't সবসময় জোরে ও লম্বা। এই তফাতেই শ্রোতা হ্যাঁ-না বোঝে।",
      "বাক্যের শেষে এলে হালকা হয় না: Yes, I can.",
    ],
    drill: [
      ["a cup of tea", ["cup", "of", "tea"], 1],
      ["bread and butter", ["bread", "butter", "and"], 2],
      ["Come to dinner.", ["to", "Come", "dinner"], 0],
      ["Nadia can swim.", ["Nadia", "can", "swim"], 1],
      ["time for lunch", ["for", "time", "lunch"], 0],
      ["Look at Karim.", ["Look", "Karim", "at"], 2],
      ["fish and chips", ["fish", "and", "chips"], 1],
      ["bigger than Dhaka", ["than", "bigger", "Dhaka"], 0],
      ["letters from home", ["letters", "home", "from"], 2],
      ["a kilo of rice", ["kilo", "of", "rice"], 1],
    ],
    practice: [
      ["I'd like a cup of tea and a slice of cake.", "আমি এক কাপ চা আর এক টুকরো কেক নেব।"],
      ["I can swim, but I can't dive.", "আমি সাঁতার পারি, কিন্তু ডুব দিতে পারি না।"],
    ],
  },
  {
    id: "intonation",
    icon: "🎵",
    title: "Rising and falling tone",
    titleBn: "গলার সুর ওঠা-নামা",
    level: "B1",
    askBn: "শেষে সুর সাধারণত কোন দিকে যায়?",
    howBn: [
      "হ্যাঁ/না প্রশ্নে শেষে সুর ওপরে ওঠে ↗: Are you ready?",
      "What, Where, How দিয়ে প্রশ্নে সুর সাধারণত নামে ↘: Where do you live?",
      "সাধারণ কথা শেষ হলে সুর নামে ↘। না নামালে শ্রোতা ভাবেন আপনার কথা শেষ হয়নি।",
      "তালিকায় প্রতিটায় ওঠে, শেষটায় নামে: rice ↗, eggs ↗ and milk ↘।",
    ],
    drill: [
      ["Are you ready?", tune, 0], ["Where do you live?", tune, 1], ["I live in Dhaka.", tune, 1], ["Is it raining?", tune, 0],
      ["What's your name?", tune, 1], ["Do you like tea?", tune, 0], ["Nice to meet you.", tune, 1], ["Can I help you?", tune, 0],
      ["How old are you?", tune, 1], ["Have you eaten?", tune, 0],
    ],
    practice: [
      ["Are you coming? Where are you now?", "তুমি আসছ? এখন কোথায়?"],
      ["I need rice, eggs and milk.", "আমার চাল, ডিম আর দুধ লাগবে।"],
    ],
  },
];
