// Starter Kit: the must-know basics a beginner learns in the first two weeks.

export const goldenRule = {
  bn: { sentence: "আমি ভাত খাই", pattern: "Subject + Object + Verb" },
  en: { sentence: "I eat rice", pattern: "Subject + Verb + Object" },
  tipBn:
    "ইংরেজিতে Verb সবসময় Subject-এর ঠিক পরে বসে। বাংলার মতো বাক্যের শেষে না।",
};

export const pronouns = [
  { subject: "I", subjectBn: "আমি", object: "me", objectBn: "আমাকে", possessive: "my", possessiveBn: "আমার", own: "mine", example: "This is my phone.", exampleBn: "এটা আমার ফোন।" },
  { subject: "you", subjectBn: "তুমি/আপনি", object: "you", objectBn: "তোমাকে", possessive: "your", possessiveBn: "তোমার", own: "yours", example: "I know you.", exampleBn: "আমি তোমাকে চিনি।" },
  { subject: "he", subjectBn: "সে (ছেলে)", object: "him", objectBn: "তাকে", possessive: "his", possessiveBn: "তার", own: "his", example: "He is my brother.", exampleBn: "সে আমার ভাই।" },
  { subject: "she", subjectBn: "সে (মেয়ে)", object: "her", objectBn: "তাকে", possessive: "her", possessiveBn: "তার", own: "hers", example: "I called her.", exampleBn: "আমি তাকে ফোন করেছিলাম।" },
  { subject: "it", subjectBn: "এটা", object: "it", objectBn: "এটাকে", possessive: "its", possessiveBn: "এটার", own: "—", example: "It is good.", exampleBn: "এটা ভালো।" },
  { subject: "we", subjectBn: "আমরা", object: "us", objectBn: "আমাদের", possessive: "our", possessiveBn: "আমাদের", own: "ours", example: "We work together.", exampleBn: "আমরা একসাথে কাজ করি।" },
  { subject: "they", subjectBn: "তারা", object: "them", objectBn: "তাদের", possessive: "their", possessiveBn: "তাদের", own: "theirs", example: "They are my friends.", exampleBn: "তারা আমার বন্ধু।" },
];

export const beHaveDo = [
  {
    verb: "Be",
    present: "I am · he/she/it is · you/we/they are",
    past: "was / were",
    meaningBn: "হওয়া, থাকা",
    examples: [
      { en: "I am tired.", bn: "আমি ক্লান্ত।" },
      { en: "She was at home.", bn: "সে বাসায় ছিল।" },
    ],
  },
  {
    verb: "Have",
    present: "I/you/we/they have · he/she/it has",
    past: "had",
    meaningBn: "আছে (মালিকানা)",
    examples: [
      { en: "I have a bike.", bn: "আমার একটা বাইক আছে।" },
      { en: "He has two sons.", bn: "তার দুই ছেলে আছে।" },
    ],
  },
  {
    verb: "Do",
    present: "I/you/we/they do · he/she/it does",
    past: "did",
    meaningBn: "করা + প্রশ্ন ও না-বাচক বানাতে",
    examples: [
      { en: "Do you work?", bn: "তুমি কি কাজ করো?" },
      { en: "I don't know.", bn: "আমি জানি না।" },
    ],
  },
];

export const questionWords = [
  { word: "What", bn: "কী", example: "What is your name?", exampleBn: "তোমার নাম কী?" },
  { word: "Where", bn: "কোথায়", example: "Where do you live?", exampleBn: "তুমি কোথায় থাকো?" },
  { word: "When", bn: "কখন", example: "When do you go to office?", exampleBn: "তুমি কখন অফিসে যাও?" },
  { word: "Why", bn: "কেন", example: "Why are you late?", exampleBn: "তুমি দেরি করলে কেন?" },
  { word: "Who", bn: "কে", example: "Who is he?", exampleBn: "সে কে?" },
  { word: "Which", bn: "কোনটা", example: "Which one do you want?", exampleBn: "তুমি কোনটা চাও?" },
  { word: "How", bn: "কীভাবে / কেমন", example: "How are you?", exampleBn: "তুমি কেমন আছো?" },
  { word: "How much", bn: "কত (দাম/পরিমাণ)", example: "How much is it?", exampleBn: "এটার দাম কত?" },
  { word: "How many", bn: "কতগুলো", example: "How many brothers do you have?", exampleBn: "তোমার কয়জন ভাই আছে?" },
  { word: "Whose", bn: "কার", example: "Whose bag is this?", exampleBn: "এটা কার ব্যাগ?" },
];

export const formulas = [
  { id: 1, formula: "Subject + am/is/are + noun/adjective", en: "I am a sales officer.", bn: "আমি একজন সেলস অফিসার।" },
  { id: 2, formula: "Subject + verb (s/es) + object", en: "She works in a bank.", bn: "সে একটা ব্যাংকে কাজ করে।" },
  { id: 3, formula: "Subject + don't/doesn't + verb", en: "I don't eat beef.", bn: "আমি গরুর মাংস খাই না।" },
  { id: 4, formula: "Do/Does + subject + verb ...?", en: "Do you speak English?", bn: "তুমি কি ইংরেজি বলো?" },
  { id: 5, formula: "Wh-word + do/does + subject + verb ...?", en: "Where do you work?", bn: "তুমি কোথায় কাজ করো?" },
  { id: 6, formula: "Subject + am/is/are + verb-ing", en: "I am learning English.", bn: "আমি ইংরেজি শিখছি।" },
  { id: 7, formula: "Subject + verb-ed / past form", en: "I went to Dhaka yesterday.", bn: "আমি গতকাল ঢাকা গিয়েছিলাম।" },
  { id: 8, formula: "Subject + will / can + verb", en: "I will call you. I can help.", bn: "আমি তোমাকে ফোন করব। আমি সাহায্য করতে পারি।" },
];

// [present, past, Bangla]
const verbRows = [
  ["go", "went", "যাওয়া"], ["come", "came", "আসা"], ["eat", "ate", "খাওয়া"], ["drink", "drank", "পান করা"],
  ["sleep", "slept", "ঘুমানো"], ["work", "worked", "কাজ করা"], ["do", "did", "করা"], ["make", "made", "বানানো"],
  ["take", "took", "নেওয়া"], ["give", "gave", "দেওয়া"], ["get", "got", "পাওয়া"], ["have", "had", "থাকা/খাওয়া"],
  ["know", "knew", "জানা/চেনা"], ["think", "thought", "ভাবা"], ["want", "wanted", "চাওয়া"], ["need", "needed", "প্রয়োজন হওয়া"],
  ["like", "liked", "পছন্দ করা"], ["love", "loved", "ভালোবাসা"], ["live", "lived", "বাস করা"], ["buy", "bought", "কেনা"],
  ["sell", "sold", "বিক্রি করা"], ["pay", "paid", "টাকা দেওয়া"], ["bring", "brought", "নিয়ে আসা"], ["send", "sent", "পাঠানো"],
  ["keep", "kept", "রাখা"], ["write", "wrote", "লেখা"], ["read", "read", "পড়া"], ["speak", "spoke", "বলা"],
  ["say", "said", "বলা"], ["tell", "told", "জানানো/বলা"], ["ask", "asked", "জিজ্ঞেস করা"], ["answer", "answered", "উত্তর দেওয়া"],
  ["call", "called", "ফোন করা/ডাকা"], ["listen", "listened", "শোনা"], ["hear", "heard", "শুনতে পাওয়া"], ["see", "saw", "দেখা"],
  ["look", "looked", "তাকানো"], ["watch", "watched", "দেখা (টিভি)"], ["open", "opened", "খোলা"], ["close", "closed", "বন্ধ করা"],
  ["start", "started", "শুরু করা"], ["finish", "finished", "শেষ করা"], ["stop", "stopped", "থামা"], ["wait", "waited", "অপেক্ষা করা"],
  ["help", "helped", "সাহায্য করা"], ["try", "tried", "চেষ্টা করা"], ["use", "used", "ব্যবহার করা"], ["find", "found", "খুঁজে পাওয়া"],
  ["lose", "lost", "হারানো"], ["learn", "learned", "শেখা"], ["teach", "taught", "শেখানো"], ["study", "studied", "পড়াশোনা করা"],
  ["meet", "met", "দেখা করা"], ["leave", "left", "ছেড়ে যাওয়া"], ["arrive", "arrived", "পৌঁছানো"], ["run", "ran", "দৌড়ানো"],
  ["walk", "walked", "হাঁটা"], ["sit", "sat", "বসা"], ["stand", "stood", "দাঁড়ানো"], ["wake", "woke", "জাগা"],
  ["wash", "washed", "ধোয়া"], ["cook", "cooked", "রান্না করা"], ["clean", "cleaned", "পরিষ্কার করা"], ["wear", "wore", "পরা"],
  ["drive", "drove", "চালানো"], ["ride", "rode", "চড়া"], ["carry", "carried", "বহন করা"], ["fall", "fell", "পড়ে যাওয়া"],
  ["break", "broke", "ভাঙা"], ["build", "built", "তৈরি করা"], ["cut", "cut", "কাটা"], ["choose", "chose", "বেছে নেওয়া"],
  ["decide", "decided", "সিদ্ধান্ত নেওয়া"], ["explain", "explained", "ব্যাখ্যা করা"], ["check", "checked", "যাচাই করা"], ["understand", "understood", "বোঝা"],
  ["remember", "remembered", "মনে রাখা"], ["forget", "forgot", "ভুলে যাওয়া"], ["believe", "believed", "বিশ্বাস করা"], ["feel", "felt", "অনুভব করা"],
  ["become", "became", "হওয়া"], ["change", "changed", "বদলানো"], ["move", "moved", "সরানো/চলা"], ["turn", "turned", "ঘোরা"],
  ["put", "put", "রাখা"], ["show", "showed", "দেখানো"], ["play", "played", "খেলা"], ["enjoy", "enjoyed", "উপভোগ করা"],
  ["travel", "traveled", "ভ্রমণ করা"], ["visit", "visited", "বেড়াতে যাওয়া"], ["spend", "spent", "খরচ/কাটানো"], ["save", "saved", "জমানো/বাঁচানো"],
  ["win", "won", "জেতা"], ["grow", "grew", "বেড়ে ওঠা"], ["begin", "began", "শুরু করা"], ["let", "let", "করতে দেওয়া"],
  ["allow", "allowed", "অনুমতি দেওয়া"], ["agree", "agreed", "রাজি হওয়া"], ["happen", "happened", "ঘটা"], ["seem", "seemed", "মনে হওয়া"],
];

export const verbs = verbRows.map(([present, past, bn], i) => ({
  n: i + 1,
  present,
  past,
  bn,
}));

export const glueWords = [
  {
    group: "Prepositions",
    groupBn: "অব্যয় (জায়গা ও সম্পর্ক)",
    items: [
      ["in", "ভিতরে"], ["on", "উপরে"], ["at", "এ/তে"], ["to", "দিকে"], ["from", "থেকে"],
      ["with", "সাথে"], ["without", "ছাড়া"], ["for", "জন্য"], ["of", "এর"], ["by", "দ্বারা/মধ্যে"],
      ["about", "সম্পর্কে"], ["after", "পরে"], ["before", "আগে"],
    ],
  },
  {
    group: "Connectors",
    groupBn: "সংযোগ শব্দ",
    items: [
      ["and", "এবং"], ["but", "কিন্তু"], ["or", "অথবা"], ["so", "তাই"],
      ["because", "কারণ"], ["if", "যদি"], ["when", "যখন"], ["then", "তারপর"],
    ],
  },
  {
    group: "Articles",
    groupBn: "a / an / the",
    items: [
      ["a", "একটি (ব্যঞ্জনধ্বনির আগে: a book)"],
      ["an", "একটি (a, e, i, o, u ধ্বনির আগে: an apple, an hour)"],
      ["the", "নির্দিষ্টটা"],
    ],
  },
  {
    group: "This / That",
    groupBn: "এটা / ওটা",
    items: [
      ["this", "এটা"], ["that", "ওটা"], ["these", "এগুলো"],
      ["those", "ওগুলো"], ["here", "এখানে"], ["there", "ওখানে"],
    ],
  },
];

export const survivalPhrases = [
  { en: "Sorry, I don't understand.", bn: "দুঃখিত, বুঝিনি।" },
  { en: "Can you say it again, please?", bn: "আবার বলবেন?" },
  { en: "Please speak slowly.", bn: "একটু আস্তে বলুন।" },
  { en: "What does this word mean?", bn: "এই শব্দের মানে কী?" },
  { en: "How do you say this in English?", bn: "এটা ইংরেজিতে কী বলে?" },
];
