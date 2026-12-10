// What each lesson day adds on top of its grammar and words, in the order a
// good coursebook unit teaches (Headway, English File, Interchange):
//   canDo     the day's goal, as a "you will be able to…" line (CEFR can-do)
//   dialogue  a short model conversation that uses the day's grammar and
//             words in a Bangladeshi setting: listen first, then speak
//   phrases   4 ready-made "Everyday English" chunks for the situation
//   plus      (some days) a second small grammar point that belongs here in
//             the A1–A2 order (British Council / EAQUALS Core Inventory,
//             Murphy's Essential Grammar in Use)
//   mistake   the error Bangla speakers typically make with this point
//             (Swan & Smith, Learner English: Bengali speakers)
//   pron      one pronunciation focus (Ship or Sheep / English Pronunciation
//             in Use), linked to the sound lesson when there is one
//
// Compact form, expanded by lessonFor():
//   mistake: [wrong, right, whyBn]
//   pron:    [sound id or null, tipBn, [examples]]
//   phrases: [[en, bn] × 4]
//   dialogue:[titleBn, [[who, en, bn], …]]

const L = {
  1: {
    canDo: "নিজের নাম, জেলা আর কাজ বলে পরিচয় দিতে আর অন্যের পরিচয় জানতে পারবেন।",
    dialogue: [
      "অফিসে নতুন সহকর্মীর সাথে পরিচয়",
      [
        ["Rafi", "Hi, I'm Rafi. What's your name?", "হাই, আমি রাফি। আপনার নাম কী?"],
        ["Nadia", "Hello, I'm Nadia. Nice to meet you.", "হ্যালো, আমি নাদিয়া। পরিচিত হয়ে ভালো লাগলো।"],
        ["Rafi", "Nice to meet you too. Where are you from?", "আপনার সাথেও। আপনি কোথা থেকে?"],
        ["Nadia", "I'm from Cumilla. And you?", "আমি কুমিল্লা থেকে। আর আপনি?"],
        ["Rafi", "I'm from Rajshahi. I'm an accountant here.", "আমি রাজশাহী থেকে। আমি এখানে হিসাবরক্ষক।"],
        ["Nadia", "Great! I'm the new sales officer.", "দারুণ! আমি নতুন সেলস অফিসার।"],
      ],
    ],
    phrases: [
      ["Nice to meet you.", "পরিচিত হয়ে ভালো লাগলো।"],
      ["What's your name?", "আপনার নাম কী?"],
      ["Where are you from?", "আপনি কোথা থেকে এসেছেন?"],
      ["What do you do?", "আপনি কী করেন?"],
    ],
    mistake: ["I Karim. I from Cumilla.", "I am Karim. I am from Cumilla.", "বাংলায় “আমি করিম” — মাঝে কোনো ক্রিয়া নেই। ইংরেজিতে am/is/are বাদ দেওয়া যায় না।"],
    pron: [null, "কথায় ছোট রূপটাই স্বাভাবিক: I am → I'm, she is → she's, they are → they're। প্রথম দিন থেকেই এভাবে বলুন।", ["I'm Karim.", "She's a teacher.", "They're busy."]],
  },
  2: {
    canDo: "কেউ কেমন আছে, ব্যস্ত বা তৈরি কিনা জিজ্ঞেস করতে আর Yes/No দিয়ে ছোট উত্তর দিতে পারবেন।",
    dialogue: [
      "বন্ধুর সাথে ফোনে",
      [
        ["Sumi", "Hi Tanvir! How are you?", "হাই তানভীর! কেমন আছ?"],
        ["Tanvir", "I'm fine, thanks. And you?", "ভালো আছি, ধন্যবাদ। তুমি?"],
        ["Sumi", "Not bad. Are you free now?", "খারাপ না। তুমি কি এখন ফাঁকা?"],
        ["Tanvir", "No, I'm not. I'm at the office.", "না। আমি অফিসে।"],
        ["Sumi", "Oh, sorry. Are you free in the evening?", "ও, দুঃখিত। সন্ধ্যায় ফাঁকা আছ?"],
        ["Tanvir", "Yes, I am. Call me at seven.", "হ্যাঁ। সাতটায় ফোন দিও।"],
      ],
    ],
    phrases: [
      ["How are you?", "কেমন আছেন?"],
      ["I'm fine, thanks. And you?", "ভালো আছি, ধন্যবাদ। আপনি?"],
      ["Not bad.", "খারাপ না।"],
      ["Sorry, I'm busy right now.", "দুঃখিত, আমি এখন ব্যস্ত।"],
    ],
    mistake: ["You are ready?", "Are you ready?", "বাংলায় শুধু সুর বদলালেই প্রশ্ন হয়। ইংরেজিতে am/is/are-কে subject-এর আগে আনতে হয়।"],
    pron: [null, "Yes/No প্রশ্নের শেষে সুর ওপরে ওঠে ↗ (Are you ready↗?), উত্তরে সুর নামে ↘ (Yes, I am↘)।", ["Are you busy?", "Is he your brother?", "No, I'm not."]],
  },
  3: {
    canDo: "পরিবারের সদস্যদের পরিচয় দিতে আর কার কী আছে বলতে পারবেন।",
    plus: {
      titleBn: "my / his / her আর 's (কার জিনিস)",
      formula: "my · your · his · her · our · their + noun  ·  Karim's car",
      explainBn:
        "“আমার, তোমার, তার” বোঝাতে noun-এর আগে my, your, his (ছেলে), her (মেয়ে), our, their। কারো নামের পরে 's দিলে “…এর”: Karim's car = করিমের গাড়ি।",
      examples: [
        ["My sister is a nurse.", "আমার বোন একজন নার্স।"],
        ["Her husband is a driver.", "তার (মেয়েটার) স্বামী একজন চালক।"],
        ["This is Rafi's bag.", "এটা রাফির ব্যাগ।"],
      ],
    },
    dialogue: [
      "পরিবারের ছবি দেখানো",
      [
        ["Nadia", "Is this your family?", "এটা কি তোমার পরিবার?"],
        ["Rafi", "Yes. This is my father, and this is my mother.", "হ্যাঁ। ইনি আমার বাবা, আর ইনি আমার মা।"],
        ["Nadia", "Do you have any brothers or sisters?", "তোমার কি ভাইবোন আছে?"],
        ["Rafi", "I have one sister. Her name is Ruma. She has two children.", "আমার এক বোন আছে। ওর নাম রুমা। ওর দুটো বাচ্চা আছে।"],
        ["Nadia", "And who is this?", "আর এ কে?"],
        ["Rafi", "That's my brother's son. He's five.", "ও আমার ভাইয়ের ছেলে। ওর বয়স পাঁচ।"],
      ],
    ],
    phrases: [
      ["This is my wife, Mitu.", "এ আমার স্ত্রী, মিতু।"],
      ["Do you have any brothers or sisters?", "আপনার কি ভাইবোন আছে?"],
      ["I'm the youngest.", "আমি সবার ছোট।"],
      ["How old is your son?", "আপনার ছেলের বয়স কত?"],
    ],
    mistake: [
      "My sister is a doctor. He works in a hospital.",
      "My sister is a doctor. She works in a hospital.",
      "বাংলায় “সে” ছেলে-মেয়ে দুজনের জন্যই। ইংরেজিতে ছেলে হলে he/his, মেয়ে হলে she/her।",
    ],
    pron: ["th-this", "father, mother, brother-এর th: জিভের ডগা দাঁতের মাঝে হালকা রেখে নরম আওয়াজ। “ফাদার” বা “মাদার”-এর দ নয়।", ["father", "mother", "brother", "They are my brothers."]],
  },
  4: {
    canDo: "নিজের আর পরিবারের রোজকার কাজ বলতে আর সময়, দিন, মাস ঠিকভাবে বলতে পারবেন।",
    plus: {
      titleBn: "at / on / in (সময়)",
      formula: "at + ঘড়ির সময় · on + দিন/তারিখ · in + মাস/বছর/সকাল",
      explainBn:
        "at 9 o'clock, at night · on Friday, on 5 May · in June, in 2024, in the morning। বাংলায় সবখানে “-এ” বা “-তে”, কিন্তু ইংরেজিতে তিনটা আলাদা শব্দ।",
      examples: [
        ["I start work at 9.", "আমি ৯টায় কাজ শুরু করি।"],
        ["The shop is closed on Friday.", "দোকানটা শুক্রবার বন্ধ থাকে।"],
        ["I go for a walk in the morning.", "আমি সকালে হাঁটতে যাই।"],
      ],
    },
    dialogue: [
      "অফিসে সকালবেলা",
      [
        ["Karim", "Good morning! You're early today.", "সুপ্রভাত! আজ তো আপনি তাড়াতাড়ি।"],
        ["Mitu", "Yes. My bus comes at seven on Sunday.", "হ্যাঁ। রবিবার আমার বাস সাতটায় আসে।"],
        ["Karim", "My brother takes the same bus. He works in Motijheel.", "আমার ভাইও একই বাসে যায়। সে মতিঝিলে কাজ করে।"],
        ["Mitu", "Oh nice. The office opens at nine, right?", "ও আচ্ছা। অফিস নয়টায় খোলে, তাই না?"],
        ["Karim", "Yes, and it closes at five. See you at lunch!", "হ্যাঁ, আর পাঁচটায় বন্ধ হয়। দুপুরে দেখা হবে!"],
      ],
    ],
    phrases: [
      ["What time is it?", "কয়টা বাজে?"],
      ["It's half past nine.", "সাড়ে নয়টা বাজে।"],
      ["See you tomorrow.", "কাল দেখা হবে।"],
      ["I'm a bit late today.", "আজ একটু দেরি হয়ে গেছে।"],
    ],
    mistake: ["He work in a bank.", "He works in a bank.", "he/she/it-এর পরে verb-এ s ভুলে যাওয়া সবচেয়ে সাধারণ ভুল। বাংলায় “করি/করে” আলাদা বলেই মনে রাখি, ইংরেজিতে s-টাই সেই কাজ করে।"],
    pron: ["s-endings", "works, goes, watches — শেষের s/es স্পষ্ট শোনা যেতে হবে: works (স), goes (জ), watches (ইজ)।", ["He works.", "She goes to school.", "He watches TV."]],
  },
  5: {
    canDo: "সকাল থেকে রাত পর্যন্ত নিজের রুটিন বলতে আর অন্যের রুটিন জিজ্ঞেস করতে পারবেন।",
    dialogue: [
      "সহকর্মীর সাথে রুটিন নিয়ে",
      [
        ["Tanvir", "What time do you wake up?", "তুমি কয়টায় ঘুম থেকে ওঠো?"],
        ["Sumi", "At six. I take a shower and have breakfast.", "ছয়টায়। গোসল করে নাস্তা করি।"],
        ["Tanvir", "That's early! I don't have breakfast at home.", "এ তো সকাল সকাল! আমি বাসায় নাস্তা করি না।"],
        ["Sumi", "Does your office have a canteen?", "তোমার অফিসে কি ক্যান্টিন আছে?"],
        ["Tanvir", "Yes, it does. I eat there.", "হ্যাঁ, আছে। আমি সেখানে খাই।"],
        ["Sumi", "And do you come back late?", "আর তুমি কি দেরিতে ফেরো?"],
        ["Tanvir", "Yes. I reach home at nine.", "হ্যাঁ। নয়টায় বাসায় পৌঁছাই।"],
      ],
    ],
    phrases: [
      ["What time do you get up?", "আপনি কয়টায় ওঠেন?"],
      ["I leave home at eight.", "আমি আটটায় বাসা থেকে বের হই।"],
      ["That's early!", "এ তো অনেক সকাল!"],
      ["What about you?", "আর আপনার?"],
    ],
    mistake: ["She doesn't works on Friday.", "She doesn't work on Friday.", "doesn't-এর ভেতরেই s আছে (does), তাই পরের verb-এ আর s বসে না। প্রশ্নেও একই: Does she work…?"],
    pron: [null, "Do you…? প্রশ্নে do দুর্বল, প্রায় “ডিউ” শোনায়; জোর পড়ে মূল verb-এ: Do you DRINK tea?", ["Do you drink tea?", "Does she work here?", "I don't smoke."]],
  },
  6: {
    canDo: "কোন কাজ কতবার করেন (always, usually, never) বলতে আর How often…? দিয়ে জিজ্ঞেস করতে পারবেন।",
    dialogue: [
      "ছুটির দিনের অভ্যাস",
      [
        ["Nadia", "What do you do on the weekend?", "ছুটির দিনে কী করো?"],
        ["Karim", "I usually visit my parents on Friday.", "আমি সাধারণত শুক্রবার বাবা-মায়ের কাছে যাই।"],
        ["Nadia", "How often do you play cricket?", "কতদিন পরপর ক্রিকেট খেলো?"],
        ["Karim", "Sometimes. Maybe twice a month.", "মাঝে মাঝে। হয়তো মাসে দুইবার।"],
        ["Nadia", "Do you cook?", "তুমি কি রান্না করো?"],
        ["Karim", "Never! My mother always cooks.", "কখনো না! মা সবসময় রান্না করেন।"],
      ],
    ],
    phrases: [
      ["How often do you…?", "আপনি কতবার…?"],
      ["Once a week.", "সপ্তাহে একবার।"],
      ["Hardly ever.", "প্রায় কখনোই না।"],
      ["Every Friday, after Jumma.", "প্রতি শুক্রবার, জুমার পরে।"],
    ],
    mistake: ["I go always to the gym.", "I always go to the gym.", "always, usually, never বসে মূল verb-এর ঠিক আগে; শুধু be verb থাকলে পরে: I am always late।"],
    pron: ["silent-letters", "often-এর t সাধারণত চুপ: “অফেন”। once = “ওয়ান্স”, twice = “টোয়াইস”।", ["often", "once", "twice", "I often walk to work."]],
  },
  8: {
    canDo: "নিজের বাসা আর রুমে কী কী আছে বর্ণনা করতে পারবেন।",
    dialogue: [
      "বাসা ভাড়া নিতে",
      [
        ["Rafi", "Is there a flat for rent?", "ভাড়ার জন্য কোনো ফ্ল্যাট আছে?"],
        ["Owner", "Yes, there is. It has two bedrooms.", "হ্যাঁ, আছে। দুটো বেডরুম।"],
        ["Rafi", "Is there a balcony?", "বারান্দা আছে কি?"],
        ["Owner", "Yes, and there are big windows in every room.", "হ্যাঁ, আর প্রতিটা রুমে বড় জানালা।"],
        ["Rafi", "Is the kitchen big?", "রান্নাঘর কি বড়?"],
        ["Owner", "It's small, but there is a gas line.", "ছোট, তবে গ্যাসের লাইন আছে।"],
      ],
    ],
    phrases: [
      ["It's a two-bedroom flat.", "এটা দুই বেডরুমের ফ্ল্যাট।"],
      ["Is there a lift?", "লিফট আছে কি?"],
      ["The rent is fifteen thousand taka.", "ভাড়া পনেরো হাজার টাকা।"],
      ["Make yourself at home.", "নিজের বাসার মতো থাকুন।"],
    ],
    mistake: ["In my room have a fan.", "There is a fan in my room.", "বাংলার “আছে” দেখে have বসিয়ে ফেলি। কোথাও কিছু আছে বোঝাতে There is (একটা) / There are (অনেক)।"],
    pron: ["w-v", "window, welcome-এর w: ঠোঁট গোল করে “উ” থেকে শুরু — উইন্ডো। দাঁত ঠোঁটে লাগবে না (সেটা v)।", ["window", "welcome", "There is a window."]],
  },
  9: {
    canDo: "What, Where, When দিয়ে প্রশ্ন করতে আর রেস্টুরেন্টে ভদ্রভাবে খাবার চাইতে পারবেন।",
    plus: {
      titleBn: "would like (ভদ্রভাবে চাওয়া)",
      formula: "I'd like + noun / to + verb  ·  Would you like…?",
      explainBn:
        "“আমি চাই” বলতে I want দোকান বা রেস্টুরেন্টে একটু রূঢ় শোনায়। বলুন I'd like (= I would like)। কাউকে কিছু দিতে: Would you like some tea?",
      examples: [
        ["I'd like a cup of tea, please.", "আমাকে এক কাপ চা দিন, প্লিজ।"],
        ["Would you like some rice?", "আপনি কি একটু ভাত নেবেন?"],
        ["I'd like to order now.", "আমি এখন অর্ডার দিতে চাই।"],
      ],
    },
    dialogue: [
      "রেস্টুরেন্টে",
      [
        ["Waiter", "Good evening. What would you like?", "শুভ সন্ধ্যা। কী নেবেন?"],
        ["Mitu", "Can I see the menu, please?", "মেনুটা দেখতে পারি?"],
        ["Waiter", "Here you are.", "এই যে।"],
        ["Mitu", "I'd like rice and fish curry. Not too spicy, please.", "ভাত আর মাছের তরকারি নেব। বেশি ঝাল না, প্লিজ।"],
        ["Waiter", "Would you like something to drink?", "কিছু পান করবেন?"],
        ["Mitu", "Just water, please. Thank you.", "শুধু পানি, প্লিজ। ধন্যবাদ।"],
      ],
    ],
    phrases: [
      ["Can I see the menu, please?", "মেনুটা দেখতে পারি?"],
      ["I'd like the chicken curry.", "আমি চিকেন কারি নেব।"],
      ["Not too spicy, please.", "বেশি ঝাল না, প্লিজ।"],
      ["The bill, please.", "বিলটা দিন, প্লিজ।"],
    ],
    mistake: ["Where you live?", "Where do you live?", "Wh-প্রশ্নে do/does বাদ পড়ে যায়। ক্রম মনে রাখুন: Wh-word + do/does + subject + verb।"],
    pron: ["v-b", "vegetables-এর v: ওপরের দাঁত নিচের ঠোঁটে ছুঁয়ে আওয়াজ — বাংলার ভ নয়, ব-ও নয়।", ["vegetables", "very", "I'd like some vegetables."]],
  },
  10: {
    canDo: "অফিসে এই মুহূর্তে কে কী করছে বলতে আর জিজ্ঞেস করতে পারবেন।",
    dialogue: [
      "বসের ফোন",
      [
        ["Boss", "Hello Karim, what are you doing?", "হ্যালো করিম, কী করছ?"],
        ["Karim", "I'm writing the sales report, sir.", "স্যার, সেলস রিপোর্ট লিখছি।"],
        ["Boss", "Where is Nadia? She isn't answering her phone.", "নাদিয়া কোথায়? সে ফোন ধরছে না।"],
        ["Karim", "She's talking to a customer.", "সে একজন গ্রাহকের সাথে কথা বলছে।"],
        ["Boss", "OK. The deadline is today.", "ঠিক আছে। আজই শেষ সময়।"],
        ["Karim", "Don't worry, sir. I'm almost done.", "চিন্তা করবেন না, স্যার। প্রায় শেষ।"],
      ],
    ],
    phrases: [
      ["What are you doing?", "কী করছেন?"],
      ["I'm in a meeting right now.", "আমি এখন মিটিংয়ে আছি।"],
      ["Can I call you back?", "আমি কি পরে ফোন দিতে পারি?"],
      ["I'm almost done.", "প্রায় শেষ করে এনেছি।"],
    ],
    mistake: ["Now I write an email.", "I am writing an email now.", "এই মুহূর্তে চলছে এমন কাজে am/is/are + -ing লাগে। শুধু verb দিলে মানে হয় “রোজ লিখি”।"],
    pron: [null, "-ing-এর ng নাক দিয়ে বের হয়, শেষে আলাদা “গ” নেই: working = ওয়ার্কিঙ, “ওয়ার্কিংগ” নয়।", ["working", "writing", "They're having a meeting."]],
  },
  11: {
    canDo: "কেমন লাগছে আর কেন বলতে পারবেন; সাধারণ অভ্যাস আর এই মুহূর্তের কাজ আলাদা করে বলতে পারবেন।",
    dialogue: [
      "মন খারাপ বন্ধু",
      [
        ["Sumi", "You look upset. What's wrong?", "তোমাকে মনমরা লাগছে। কী হয়েছে?"],
        ["Tanvir", "I'm worried about my mother. She's sick.", "মাকে নিয়ে চিন্তায় আছি। উনি অসুস্থ।"],
        ["Sumi", "Oh no. Is she at home?", "আহা। উনি কি বাসায়?"],
        ["Tanvir", "Yes. She usually works, but today she is resting.", "হ্যাঁ। উনি সাধারণত কাজ করেন, কিন্তু আজ বিশ্রাম নিচ্ছেন।"],
        ["Sumi", "I hope she feels better soon.", "আশা করি উনি তাড়াতাড়ি সুস্থ হবেন।"],
        ["Tanvir", "Thanks. I feel calm now.", "ধন্যবাদ। এখন একটু শান্ত লাগছে।"],
      ],
    ],
    phrases: [
      ["What's wrong?", "কী হয়েছে?"],
      ["You look tired.", "আপনাকে ক্লান্ত দেখাচ্ছে।"],
      ["Don't worry, it's OK.", "চিন্তা করবেন না, ঠিক আছে।"],
      ["I feel much better now.", "এখন অনেক ভালো লাগছে।"],
    ],
    mistake: [
      "I am feeling boring.",
      "I am feeling bored.",
      "-ed = আপনার নিজের অনুভূতি (bored, excited)। -ing = যা অনুভূতি তৈরি করে (The movie is boring)। “I am boring” মানে “আমি একঘেয়ে মানুষ”!",
    ],
    pron: ["a-e", "sad (মুখ বড় করে অ্যা) আর said (এ) আলাদা। angry, sad, bad-এ অ্যা।", ["sad", "said", "angry", "I feel sad."]],
  },
  12: {
    canDo: "কী পারেন আর পারেন না বলতে আর ডাক্তারকে শরীরের সমস্যা বুঝিয়ে বলতে পারবেন।",
    dialogue: [
      "ডাক্তারের চেম্বারে",
      [
        ["Doctor", "What's the problem?", "সমস্যা কী?"],
        ["Rafi", "I have a fever and a bad cough. I can't sleep at night.", "জ্বর আর খুব কাশি। রাতে ঘুমাতে পারি না।"],
        ["Doctor", "Since when?", "কবে থেকে?"],
        ["Rafi", "Since Monday. My head hurts too.", "সোমবার থেকে। মাথাও ব্যথা করছে।"],
        ["Doctor", "Take this medicine twice a day, after food.", "এই ওষুধটা দিনে দুইবার খাবারের পরে খাবেন।"],
        ["Rafi", "Can I go to the office?", "অফিসে যেতে পারব?"],
        ["Doctor", "No, you can't. Rest for two days.", "না, পারবেন না। দুই দিন বিশ্রাম নিন।"],
      ],
    ],
    phrases: [
      ["I don't feel well.", "শরীরটা ভালো লাগছে না।"],
      ["I have a headache.", "আমার মাথাব্যথা।"],
      ["Take this twice a day.", "এটা দিনে দুইবার খাবেন।"],
      ["Get well soon!", "তাড়াতাড়ি সুস্থ হয়ে উঠুন!"],
    ],
    mistake: ["I can't to sleep.", "I can't sleep.", "can/can't-এর পরে to বসে না, verb-এর মূল রূপ বসে। আর জ্বর, কাশির আগে a: I have a fever, a cough।"],
    pron: [null, "can আর can't গুলিয়ে গেলে মানে উল্টে যায়। can দুর্বল ও ছোট (“কেন্”), can't জোরে ও লম্বা (“কান্ট”)।", ["I can drive.", "I can't swim.", "Can you help me?"]],
  },
  13: {
    canDo: "কোনো জায়গা কোথায় জিজ্ঞেস করতে আর কাউকে রাস্তা বুঝিয়ে দিতে পারবেন।",
    dialogue: [
      "রাস্তা জিজ্ঞেস করা",
      [
        ["Mitu", "Excuse me, where is the nearest hospital?", "মাফ করবেন, সবচেয়ে কাছের হাসপাতাল কোথায়?"],
        ["Man", "Go straight and turn left at the market.", "সোজা গিয়ে বাজারের কাছে বামে ঘুরুন।"],
        ["Mitu", "Is it far from here?", "এখান থেকে কি দূরে?"],
        ["Man", "No, it's a five-minute walk. It's next to a big bank.", "না, হেঁটে পাঁচ মিনিট। একটা বড় ব্যাংকের পাশে।"],
        ["Mitu", "Thank you so much.", "অনেক ধন্যবাদ।"],
        ["Man", "You're welcome. You can't miss it.", "স্বাগতম। চোখে পড়বেই।"],
      ],
    ],
    phrases: [
      ["Excuse me, where is the nearest bank?", "মাফ করবেন, সবচেয়ে কাছের ব্যাংক কোথায়?"],
      ["Is it far from here?", "এখান থেকে কি দূরে?"],
      ["It's a five-minute walk.", "হেঁটে পাঁচ মিনিট।"],
      ["You can't miss it.", "চোখে পড়বেই।"],
    ],
    mistake: ["The bank is beside of the market.", "The bank is next to the market.", "বাংলার “…এর পাশে” থেকে of চলে আসে। next to, near, beside-এর পরে of বসে না (in front of-এ বসে)।"],
    pron: ["f-p", "front, left, far-এর f: ওপরের দাঁত নিচের ঠোঁটে রেখে বাতাস ছাড়ুন। দুই ঠোঁট জুড়ে “ফ” বললে p-এর মতো শোনায়।", ["front", "left", "far", "Turn left."]],
  },
  15: {
    canDo: "দোকানে দাম, মাপ, রং জিজ্ঞেস করে দরদাম করে কিনতে পারবেন।",
    plus: {
      titleBn: "this / that / these / those",
      formula: "this (একটা, কাছে) · that (একটা, দূরে) · these (অনেক, কাছে) · those (অনেক, দূরে)",
      explainBn: "দোকানে দেখিয়ে বলতে: হাতের কাছে একটা হলে this, দূরে একটা হলে that। অনেকগুলো হলে these (কাছে), those (দূরে)। these/those-এর পরে noun বহুবচন।",
      examples: [
        ["How much is this shirt?", "এই শার্টটার দাম কত?"],
        ["I like that blue one.", "ওই নীলটা আমার পছন্দ।"],
        ["Are these shoes leather?", "এই জুতাগুলো কি চামড়ার?"],
        ["Those mangoes look fresh.", "ওই আমগুলো তাজা দেখাচ্ছে।"],
      ],
    },
    dialogue: [
      "দোকানে শার্ট কেনা",
      [
        ["Karim", "Excuse me, how much is this shirt?", "মাফ করবেন, এই শার্টটার দাম কত?"],
        ["Seller", "That one is 900 taka.", "ওটা ৯০০ টাকা।"],
        ["Karim", "It's a bit expensive. Can you give me a discount?", "একটু দামি। একটু কম রাখা যায়?"],
        ["Seller", "OK, 800 taka. What size do you need?", "আচ্ছা, ৮০০ টাকা। কোন মাপ লাগবে?"],
        ["Karim", "Large. Do you have it in blue?", "লার্জ। নীল রঙে আছে?"],
        ["Seller", "Yes. These blue ones are all large.", "হ্যাঁ। এই নীলগুলো সবই লার্জ।"],
        ["Karim", "Great, I'll take it. Can I pay by bKash?", "দারুণ, এটাই নেব। বিকাশে দেওয়া যাবে?"],
      ],
    ],
    phrases: [
      ["How much is it?", "এটার দাম কত?"],
      ["Can you give me a discount?", "একটু কম রাখা যায়?"],
      ["Do you have a bigger size?", "আরও বড় মাপ আছে?"],
      ["I'll take it.", "এটাই নেব।"],
    ],
    mistake: [
      "How much price of this shirt?",
      "How much is this shirt? (বা What is the price of this shirt?)",
      "How much নিজেই “দাম কত” — সাথে price লাগে না। price বলতে চাইলে What is the price of…?",
    ],
    pron: ["i-ee", "this (ছোট ই) আর these (লম্বা ঈ) আলাদা। ভুল ই বললে একটা না অনেকগুলো — বোঝা যায় না।", ["this", "these", "this shirt, these shirts"]],
  },
  16: {
    canDo: "গতকাল কোথায় ছিলেন আর আবহাওয়া কেমন ছিল বলতে পারবেন।",
    dialogue: [
      "ঝড়ের পরদিন",
      [
        ["Nadia", "Where were you yesterday? You weren't at the office.", "গতকাল কোথায় ছিলে? অফিসে ছিলে না।"],
        ["Rafi", "I was at home. There was a big storm in Mirpur.", "আমি বাসায় ছিলাম। মিরপুরে বড় ঝড় হয়েছিল।"],
        ["Nadia", "Yes, the wind was very strong.", "হ্যাঁ, বাতাস খুব জোরে ছিল।"],
        ["Rafi", "The roads were full of water.", "রাস্তায় পানি জমে ছিল।"],
        ["Nadia", "Well, it's sunny today.", "যাক, আজ রোদ।"],
        ["Rafi", "Yes, but it was really cold last night.", "হ্যাঁ, কিন্তু কাল রাতে সত্যিই ঠান্ডা ছিল।"],
      ],
    ],
    phrases: [
      ["What's the weather like?", "আবহাওয়া কেমন?"],
      ["It's really hot today.", "আজ সত্যিই গরম।"],
      ["It looks like rain.", "মনে হচ্ছে বৃষ্টি হবে।"],
      ["Where were you yesterday?", "গতকাল কোথায় ছিলে?"],
    ],
    mistake: [
      "Yesterday I was go to the office.",
      "Yesterday I was at the office.",
      "was/were হলো “ছিলাম/ছিল” — am/is/are-এর অতীত, তাই এর পরে জায়গা বা অবস্থা বসে (at the office, tired), verb (go) না। “অফিসে গিয়েছিলাম” বলতে লাগে verb-এর past form: I went to the office। সেটা কাল (Day 17–18) শিখবেন।",
    ],
    pron: ["z-s", "was, is, has, his — শেষে z (মৌমাছির ভনভন), s নয়: “ওয়াজ”, “ওয়াস” নয়।", ["was", "is", "It was cold."]],
  },
  17: {
    canDo: "কীভাবে যাতায়াত করেছেন আর পথে কী হয়েছিল অতীত কালে বলতে পারবেন।",
    dialogue: [
      "দেরিতে অফিসে",
      [
        ["Mitu", "You're late! What happened?", "দেরি হলো! কী হয়েছে?"],
        ["Tanvir", "I missed the bus, so I waited for the next one.", "বাস মিস করেছি, তাই পরেরটার জন্য অপেক্ষা করলাম।"],
        ["Mitu", "Was it crowded?", "ভিড় ছিল?"],
        ["Tanvir", "Very! And there was a long traffic jam in Farmgate.", "খুব! আর ফার্মগেটে লম্বা যানজট ছিল।"],
        ["Mitu", "Why didn't you take a rickshaw?", "রিকশা নিলে না কেন?"],
        ["Tanvir", "I tried, but the fare was too high. Finally, I walked.", "চেষ্টা করেছি, কিন্তু ভাড়া অনেক বেশি চাইল। শেষে হেঁটেই এলাম।"],
      ],
    ],
    phrases: [
      ["How did you get here?", "কীভাবে এলেন?"],
      ["I came by bus.", "বাসে এসেছি।"],
      ["The traffic was terrible.", "যানজট ভয়াবহ ছিল।"],
      ["How much is the fare?", "ভাড়া কত?"],
    ],
    mistake: ["Yesterday I walk to the office.", "Yesterday I walked to the office.", "“গতকাল” বললেই বাংলায় অতীত বোঝা যায়, তাই অনেকে verb বদলায় না। ইংরেজিতে yesterday থাকলেও verb-এর past form লাগবেই।"],
    pron: ["ed-endings", "-ed তিনভাবে: walked (ট), arrived (ড), waited (ইড)। সব ক্ষেত্রে “ইড” বললে ভুল শোনায়।", ["walked", "arrived", "waited", "I waited for the bus."]],
  },
  18: {
    canDo: "বিয়ে, ঈদ বা কোনো অনুষ্ঠানে কী হয়েছিল অনিয়মিত past verb দিয়ে বলতে পারবেন।",
    dialogue: [
      "বিয়ের দাওয়াতের গল্প",
      [
        ["Sumi", "How was your cousin's wedding?", "তোমার কাজিনের বিয়ে কেমন হলো?"],
        ["Tanvir", "It was great! We had a great time.", "দারুণ! খুব ভালো সময় কাটিয়েছি।"],
        ["Sumi", "Were there many guests?", "অনেক অতিথি ছিল?"],
        ["Tanvir", "Yes, about five hundred. All my relatives came.", "হ্যাঁ, প্রায় পাঁচশো। সব আত্মীয় এসেছিল।"],
        ["Sumi", "Was the food good?", "খাবার ভালো ছিল?"],
        ["Tanvir", "The kacchi was delicious. I ate too much!", "কাচ্চি দারুণ ছিল। বেশি খেয়ে ফেলেছি!"],
      ],
    ],
    phrases: [
      ["Congratulations!", "অভিনন্দন!"],
      ["Eid Mubarak!", "ঈদ মোবারক!"],
      ["Thank you for inviting me.", "দাওয়াত দেওয়ার জন্য ধন্যবাদ।"],
      ["We had a great time.", "খুব ভালো সময় কাটিয়েছি।"],
    ],
    mistake: ["We enjoyed very much.", "We enjoyed it very much. (বা We had a great time.)", "enjoy-এর পরে কী উপভোগ করলেন তা বলতে হয়: enjoyed it, enjoyed the party। শুধু “We enjoyed” অসম্পূর্ণ।"],
    pron: ["silent-letters", "bought, thought, brought-এর gh উচ্চারিত হয় না: “বট”, “থট”। ate = “এইট”।", ["bought", "thought", "I bought a gift."]],
  },
  19: {
    canDo: "অতীতে কী করেননি বলতে আর Did you…? দিয়ে ফোন, মেসেজ বা কাজের খবর জিজ্ঞেস করতে পারবেন।",
    dialogue: [
      "ধরা হয়নি এমন কল",
      [
        ["Nadia", "I called you last night. Why didn't you answer?", "কাল রাতে ফোন দিলাম। ধরলে না কেন?"],
        ["Karim", "Sorry, I missed your call. My battery was dead.", "দুঃখিত, ধরতে পারিনি। ব্যাটারি শেষ ছিল।"],
        ["Nadia", "Did you get my message?", "আমার মেসেজ পেয়েছ?"],
        ["Karim", "No, I didn't. The internet was off.", "না, পাইনি। ইন্টারনেট বন্ধ ছিল।"],
        ["Nadia", "Did you send the file to the boss?", "বসকে ফাইলটা পাঠিয়েছ?"],
        ["Karim", "Yes, I did. I sent it this morning.", "হ্যাঁ, পাঠিয়েছি। আজ সকালে।"],
      ],
    ],
    phrases: [
      ["Sorry, I missed your call.", "দুঃখিত, তোমার কল ধরতে পারিনি।"],
      ["Did you get my message?", "আমার মেসেজ পেয়েছ?"],
      ["My phone is out of charge.", "ফোনে চার্জ নেই।"],
      ["The internet is very slow.", "ইন্টারনেট খুব ধীর।"],
    ],
    mistake: ["I didn't went there.", "I didn't go there.", "didn't-এর মধ্যেই অতীত আছে, তাই পরের verb মূল রূপে ফেরে। প্রশ্নেও: Did you go…? (went নয়)।"],
    pron: [null, "Did you দ্রুত বললে জুড়ে “ডিজু” শোনায়। didn't-এর t প্রায় শোনা যায় না, কিন্তু n স্পষ্ট।", ["Did you call?", "I didn't call.", "Did you get it?"]],
  },
  20: {
    canDo: "গতকাল বা ছুটির দিনের ঘটনা ক্রম মেনে (first, then, after that, finally) গল্পের মতো বলতে পারবেন।",
    dialogue: [
      "গতকালের দিন",
      [
        ["Mitu", "How was your day yesterday?", "গতকাল দিন কেমন গেল?"],
        ["Rafi", "Very busy! First I went to the bank.", "খুব ব্যস্ত! প্রথমে ব্যাংকে গেলাম।"],
        ["Mitu", "And then?", "তারপর?"],
        ["Rafi", "Then I had a meeting. After that, I visited a client in Gulshan.", "তারপর মিটিং করলাম। এরপর গুলশানে এক ক্লায়েন্টের কাছে গেলাম।"],
        ["Mitu", "Wow. When did you get home?", "বাহ। বাসায় ফিরলে কখন?"],
        ["Rafi", "Finally I got home at ten and went to bed.", "শেষে দশটায় বাসায় ফিরে ঘুমিয়ে পড়লাম।"],
      ],
    ],
    phrases: [
      ["How was your day?", "দিন কেমন গেল?"],
      ["Guess what happened!", "কী হয়েছে জানো!"],
      ["And then?", "তারপর?"],
      ["What a long day!", "কী লম্বা একটা দিন!"],
    ],
    mistake: ["Before two days I went to Sylhet.", "Two days ago I went to Sylhet.", "বাংলার “দুই দিন আগে” থেকে before two days চলে আসে। সময়ের পরে ago বসে: two days ago, a week ago।"],
    pron: [null, "গল্প বলার সময় First, Then, After that-এর পরে এক মুহূর্ত থামুন। শ্রোতা ধাপগুলো সহজে ধরতে পারবে।", ["First, I went to the bank.", "Then, I had a meeting.", "Finally, I went home."]],
  },
  22: {
    canDo: "আগে থেকে ঠিক করা পরিকল্পনা going to দিয়ে বলতে আর অন্যের পরিকল্পনা জিজ্ঞেস করতে পারবেন।",
    dialogue: [
      "ঈদের ছুটির পরিকল্পনা",
      [
        ["Karim", "What are your plans for the Eid holiday?", "ঈদের ছুটিতে কী পরিকল্পনা?"],
        ["Sumi", "I'm going to visit my village in Bogura.", "বগুড়ায় গ্রামের বাড়ি যাব।"],
        ["Karim", "Sounds nice! How are you going to go?", "ভালো তো! কীভাবে যাবে?"],
        ["Sumi", "By bus. I'm going to buy the ticket tomorrow.", "বাসে। কাল টিকিট কাটব।"],
        ["Karim", "Buy it soon. Tickets sell out fast.", "তাড়াতাড়ি কেটে ফেলো। টিকিট দ্রুত শেষ হয়ে যায়।"],
        ["Sumi", "Thanks! What about you?", "ধন্যবাদ! আর তুমি?"],
        ["Karim", "Nothing special. I'm going to stay in Dhaka and rest.", "বিশেষ কিছু না। ঢাকায় থেকে বিশ্রাম নেব।"],
      ],
    ],
    phrases: [
      ["What are your plans for the weekend?", "ছুটির দিনে কী পরিকল্পনা?"],
      ["Nothing special.", "বিশেষ কিছু না।"],
      ["Sounds fun!", "মজা হবে মনে হচ্ছে!"],
      ["Have a good trip!", "ভালোভাবে যেও!"],
    ],
    mistake: ["Next week I going to visit my village.", "Next week I am going to visit my village.", "going to-এর আগে am/is/are বাদ পড়ে যায়। ছোট রূপে বলুন: I'm going to, she's going to।"],
    pron: [null, "দ্রুত কথায় going to প্রায় “গনা” শোনায় (gonna)। শুনে বোঝার জন্য জেনে রাখুন; নিজে স্পষ্ট করে going to বলাই ভালো।", ["I'm going to visit my village.", "What are you going to do?"]],
  },
  23: {
    canDo: "তাৎক্ষণিক সিদ্ধান্ত, প্রতিশ্রুতি আর ভবিষ্যতের স্বপ্ন will দিয়ে বলতে পারবেন।",
    dialogue: [
      "পাঁচ বছর পরের স্বপ্ন",
      [
        ["Nadia", "Where do you see yourself in five years?", "পাঁচ বছর পরে নিজেকে কোথায় দেখো?"],
        ["Tanvir", "I think I'll have my own business.", "মনে হয় আমার নিজের ব্যবসা থাকবে।"],
        ["Nadia", "Really? What kind of business?", "সত্যি? কী ধরনের ব্যবসা?"],
        ["Tanvir", "Maybe an online shop. I'll start small.", "হয়তো একটা অনলাইন দোকান। ছোট করে শুরু করব।"],
        ["Nadia", "That's a great dream. I'm sure you'll achieve it.", "দারুণ স্বপ্ন। আমি নিশ্চিত তুমি পারবে।"],
        ["Tanvir", "Thanks! I promise I'll work hard.", "ধন্যবাদ! কথা দিচ্ছি, পরিশ্রম করব।"],
      ],
    ],
    phrases: [
      ["I promise.", "কথা দিচ্ছি।"],
      ["I'll do it right now.", "এখনই করে দিচ্ছি।"],
      ["Maybe next year.", "হয়তো আগামী বছর।"],
      ["I hope so!", "আশা করি তাই!"],
    ],
    mistake: ["I will going to Chattogram tomorrow.", "I will go to Chattogram tomorrow.", "will-এর পরে verb-এর মূল রূপ বসে — will going, will goes হয় না।"],
    pron: [null, "কথায় I will → I'll (“আইল”), you will → you'll, it will → it'll। ছোট রূপ বেশি স্বাভাবিক শোনায়।", ["I'll call you later.", "It'll rain today.", "You'll be fine."]],
  },
  24: {
    canDo: "শখ, পছন্দ-অপছন্দ আর ভবিষ্যতে কী করতে চান বলতে পারবেন।",
    plus: {
      titleBn: "want to / would like to + verb",
      formula: "like / enjoy + verb-ing  ·  want to / would like to + verb",
      explainBn:
        "সাধারণ পছন্দ বা শখ: enjoy + -ing (I enjoy cooking)। কিছু করতে চাওয়া: want to + verb (I want to learn guitar), ভদ্রভাবে would like to। enjoy-এর পরে to বসে না, want-এর পরে -ing বসে না।",
      examples: [
        ["I want to learn the guitar.", "আমি গিটার শিখতে চাই।"],
        ["I'd like to visit Sajek.", "আমি সাজেক যেতে চাই।"],
        ["I enjoy playing football.", "আমি ফুটবল খেলতে ভালোবাসি।"],
      ],
    },
    dialogue: [
      "শখ নিয়ে গল্প",
      [
        ["Rafi", "What do you do in your free time?", "অবসরে কী করো?"],
        ["Mitu", "I enjoy reading and watching movies. What about you?", "পড়তে আর সিনেমা দেখতে ভালোবাসি। তুমি?"],
        ["Rafi", "I'm really into cricket. I play every Friday.", "আমি ক্রিকেটের দারুণ ভক্ত। প্রতি শুক্রবার খেলি।"],
        ["Mitu", "Nice! Do you like football too?", "বাহ! ফুটবলও ভালো লাগে?"],
        ["Rafi", "Not really. But I want to learn swimming.", "তেমন না। তবে সাঁতার শিখতে চাই।"],
        ["Mitu", "Me too! Let's find a class.", "আমিও! চলো একটা ক্লাস খুঁজি।"],
      ],
    ],
    phrases: [
      ["What do you do in your free time?", "অবসরে কী করেন?"],
      ["I'm really into cricket.", "আমি ক্রিকেটের দারুণ ভক্ত।"],
      ["Me too!", "আমারও!"],
      ["Not really.", "তেমন না।"],
    ],
    mistake: ["I enjoy to watch cricket.", "I enjoy watching cricket.", "enjoy, finish, mind-এর পরে সবসময় -ing। বাংলার “দেখতে ভালোবাসি” থেকে to বসিয়ে ফেলা খুব সাধারণ ভুল।"],
    pron: ["u-a", "fun, love, much, Sunday-এর u (cup-এর মতো): ছোট খোলা “আ”, বাংলার “অ” নয় — “ফান”, “লাভ”।", ["fun", "love", "much", "It's fun."]],
  },
  25: {
    canDo: "কোনো বিষয়ে কারণসহ নিজের মতামত দিতে আর একমত বা দ্বিমত জানাতে পারবেন।",
    dialogue: [
      "অনলাইন কেনাকাটা নিয়ে তর্ক",
      [
        ["Sumi", "Do you buy things online?", "তুমি কি অনলাইনে কেনাকাটা করো?"],
        ["Karim", "Yes. I think it's easy and useful.", "হ্যাঁ। আমার মনে হয় এটা সহজ আর কাজের।"],
        ["Sumi", "I disagree. Sometimes the product is bad.", "আমি একমত না। মাঝে মাঝে জিনিস খারাপ আসে।"],
        ["Karim", "That's a good point. But you can return it.", "ভালো কথা বলেছ। কিন্তু ফেরত দেওয়া যায়।"],
        ["Sumi", "Maybe. But I like shops because I can see the product.", "হয়তো। তবে আমার দোকান ভালো লাগে কারণ জিনিসটা দেখতে পারি।"],
        ["Karim", "I see what you mean.", "তোমার কথা বুঝলাম।"],
      ],
    ],
    phrases: [
      ["In my opinion,…", "আমার মতে…"],
      ["I'm not sure.", "আমি নিশ্চিত না।"],
      ["That's a good point.", "ভালো কথা বলেছেন।"],
      ["I see what you mean, but…", "আপনার কথা বুঝলাম, তবে…"],
    ],
    mistake: ["I am agree with you.", "I agree with you.", "agree নিজেই verb (একমত হওয়া), তাই am লাগে না। না-বাচকে: I don't agree (I am not agree নয়)।"],
    pron: ["word-stress", "জোর ভুল জায়গায় পড়লে শব্দ চেনা যায় না: imPORtant, DIFficult, oPINion, aGREE।", ["important", "difficult", "opinion", "I agree."]],
  },
  26: {
    canDo: "অফিসে বা অপরিচিত কাউকে ভদ্রভাবে অনুরোধ করতে, অনুমতি চাইতে আর ধার চাইতে পারবেন।",
    dialogue: [
      "বসের কাছে ছুটি চাওয়া",
      [
        ["Tanvir", "Excuse me, sir. May I come in?", "মাফ করবেন, স্যার। ভেতরে আসতে পারি?"],
        ["Boss", "Of course. How can I help you?", "অবশ্যই। বলো, কী দরকার?"],
        ["Tanvir", "Could I take leave on Thursday? My sister is getting married.", "বৃহস্পতিবার কি ছুটি পেতে পারি? আমার বোনের বিয়ে।"],
        ["Boss", "Hmm. Could you finish the report before that?", "হুম। তার আগে রিপোর্টটা শেষ করতে পারবে?"],
        ["Tanvir", "Yes, sir. I'll send it on Wednesday.", "জি স্যার। বুধবার পাঠিয়ে দেব।"],
        ["Boss", "Then no problem. Enjoy the wedding!", "তাহলে সমস্যা নেই। বিয়েতে আনন্দ করো!"],
      ],
    ],
    phrases: [
      ["Could you do me a favour?", "একটা উপকার করবেন?"],
      ["Sure, go ahead.", "অবশ্যই, বলুন।"],
      ["Sorry, I'm afraid I can't.", "দুঃখিত, মনে হয় পারব না।"],
      ["Thanks a lot, I really appreciate it.", "অনেক ধন্যবাদ, সত্যিই কৃতজ্ঞ।"],
    ],
    mistake: [
      "Can you borrow me your pen?",
      "Can you lend me your pen? (বা Can I borrow your pen?)",
      "borrow = নিজে ধার নেওয়া, lend = কাউকে ধার দেওয়া। বাংলায় দুটোই “ধার”, তাই উল্টে যায়। আর “Give me the file” না বলে Could you give me the file, please?",
    ],
    pron: [null, "অনুরোধে সুর নরম, শেষে একটু ওপরে: Could you help me, please↗? সমতল সুরে বললে আদেশের মতো শোনায়।", ["Could you help me, please?", "May I come in?", "Could I borrow your pen?"]],
  },
  27: {
    canDo: "কাউকে পরামর্শ দিতে আর কোন কাজ করতেই হবে বা করা নিষেধ বলতে পারবেন।",
    dialogue: [
      "স্বাস্থ্য নিয়ে পরামর্শ",
      [
        ["Mitu", "You look tired. Are you OK?", "তোমাকে ক্লান্ত লাগছে। ঠিক আছ?"],
        ["Rafi", "I sleep only five hours. I have to work late every day.", "মাত্র পাঁচ ঘণ্টা ঘুমাই। রোজ দেরি পর্যন্ত কাজ করতে হয়।"],
        ["Mitu", "You should sleep more. And you must eat healthy food.", "তোমার আরও ঘুমানো উচিত। আর অবশ্যই স্বাস্থ্যকর খাবার খেতে হবে।"],
        ["Rafi", "I know. I eat a lot of fast food.", "জানি। আমি অনেক ফাস্ট ফুড খাই।"],
        ["Mitu", "Why don't you walk regularly? It's a good habit.", "নিয়মিত হাঁটো না কেন? ভালো অভ্যাস।"],
        ["Rafi", "That's a good idea. I'll start tomorrow.", "ভালো বুদ্ধি। কাল থেকে শুরু করব।"],
      ],
    ],
    phrases: [
      ["Why don't you…?", "…করছেন না কেন?"],
      ["That's a good idea.", "ভালো বুদ্ধি।"],
      ["You'd better see a doctor.", "ডাক্তার দেখানোই ভালো।"],
      ["Take care of yourself.", "নিজের যত্ন নিও।"],
    ],
    mistake: ["You should to rest.", "You should rest.", "should, must, can-এর পরে to বসে না। কিন্তু have to-তে to থাকে: You have to rest।"],
    pron: ["silent-letters", "should, could, would-এর l উচ্চারিত হয় না: “শুড”, “কুড”, “উড”।", ["should", "could", "You should rest."]],
  },
  29: {
    canDo: "দুটো জায়গা, জিনিস বা মানুষের তুলনা করতে আর কোনটা বেশি পছন্দ বলতে পারবেন।",
    dialogue: [
      "শহর না গ্রাম",
      [
        ["Nadia", "Which do you prefer, the city or the village?", "কোনটা বেশি পছন্দ, শহর না গ্রাম?"],
        ["Karim", "The village. It's quieter and the air is cleaner.", "গ্রাম। বেশি নিরিবিলি আর বাতাস পরিষ্কার।"],
        ["Nadia", "But life in the city is easier. Hospitals are closer.", "কিন্তু শহরে জীবন সহজ। হাসপাতাল কাছে।"],
        ["Karim", "True, but Dhaka is noisier and more expensive.", "ঠিক, কিন্তু ঢাকা বেশি কোলাহলপূর্ণ আর বেশি খরচের।"],
        ["Nadia", "The pollution is worse here too.", "দূষণও এখানে বেশি খারাপ।"],
        ["Karim", "Exactly. For me, the village is the best place.", "একদম। আমার কাছে গ্রামই সবচেয়ে ভালো জায়গা।"],
      ],
    ],
    phrases: [
      ["Which do you prefer?", "কোনটা বেশি পছন্দ?"],
      ["It's much cheaper.", "এটা অনেক সস্তা।"],
      ["Both are good.", "দুটোই ভালো।"],
      ["It's not as good as…", "এটা …এর মতো ভালো না।"],
    ],
    mistake: ["Dhaka is more bigger than Sylhet.", "Dhaka is bigger than Sylhet.", "-er আর more একসাথে বসে না। ছোট শব্দে -er (bigger), বড় শব্দে more (more expensive)।"],
    pron: ["th-this", "than দুর্বলভাবে বলা হয় — “দ্‌ন”: bigger than = “বিগার দ্‌ন”। জোর পড়ে তুলনার শব্দে: BIGger than।", ["bigger than", "quieter than", "more expensive than"]],
  },
  30: {
    canDo: "এতদিনের সব grammar মিলিয়ে ২ মিনিট গুছিয়ে নিজের পরিচয় দিতে পারবেন।",
    dialogue: [
      "ট্রেনিংয়ে নতুনদের পরিচয়",
      [
        ["Trainer", "Please introduce yourself.", "নিজের পরিচয় দিন।"],
        ["Sumi", "Sure. Hello everyone, I'm Sumi. I'm originally from Barishal, but currently I live in Dhaka.", "অবশ্যই। সবাইকে হ্যালো, আমি সুমি। আমি মূলত বরিশালের, তবে এখন ঢাকায় থাকি।"],
        ["Trainer", "What do you do?", "আপনি কী করেন?"],
        ["Sumi", "I'm an HR officer. I'm responsible for hiring.", "আমি এইচআর অফিসার। নিয়োগের দায়িত্বে আছি।"],
        ["Trainer", "What do you do in your free time?", "অবসরে কী করেন?"],
        ["Sumi", "I enjoy cooking and reading. Nice to meet you all!", "রান্না আর পড়তে ভালোবাসি। সবার সাথে পরিচিত হয়ে ভালো লাগলো!"],
      ],
    ],
    phrases: [
      ["A little about me:", "আমার সম্পর্কে একটু বলি:"],
      ["That's all about me.", "আমার সম্পর্কে এটুকুই।"],
      ["Any questions?", "কোনো প্রশ্ন আছে?"],
      ["Thank you for listening.", "শোনার জন্য ধন্যবাদ।"],
    ],
    mistake: ["Myself Karim.", "My name is Karim. (বা I'm Karim.)", "“Myself Karim” এই অঞ্চলে খুব শোনা যায়, কিন্তু ইংরেজিতে ভুল। Let me introduce myself. I'm Karim. — এভাবে বলুন।"],
    pron: [null, "পরিচয়ের মূল তথ্যে (নাম, জেলা, কাজ) জোর দিন আর প্রতিটা বাক্যের পরে একটু থামুন। তাড়াহুড়ো করলে নার্ভাস শোনায়।", ["I'm originally from Rangpur.", "I'm responsible for sales."]],
  },
  31: {
    canDo: "জীবনে কোথায় কোথায় গেছেন আর কী কী করেছেন (অভিজ্ঞতা) বলতে আর Have you ever…? জিজ্ঞেস করতে পারবেন।",
    dialogue: [
      "ভ্রমণের অভিজ্ঞতা",
      [
        ["Rafi", "Have you ever been abroad?", "তুমি কি কখনো বিদেশে গিয়েছ?"],
        ["Nadia", "Yes, I've been to India and Nepal.", "হ্যাঁ, ভারত আর নেপাল গিয়েছি।"],
        ["Rafi", "Wow! I've never been on a plane.", "বাহ! আমি কখনো বিমানে চড়িনি।"],
        ["Nadia", "Really? Have you been to Sajek?", "সত্যি? সাজেক গিয়েছ?"],
        ["Rafi", "Not yet, but it's on my list. I've seen photos — it's amazing.", "এখনো না, তবে তালিকায় আছে। ছবি দেখেছি — অসাধারণ।"],
        ["Nadia", "You should go. The hills are beautiful.", "যাওয়া উচিত। পাহাড়গুলো খুব সুন্দর।"],
      ],
    ],
    phrases: [
      ["Have you ever been to…?", "কখনো …গিয়েছেন?"],
      ["Not yet, but I'd love to.", "এখনো না, তবে খুব যেতে চাই।"],
      ["It's on my list.", "এটা আমার তালিকায় আছে।"],
      ["What was it like?", "কেমন লেগেছিল?"],
    ],
    mistake: ["I have went to India.", "I have been to India.", "have/has-এর পরে V3 (past participle) বসে, V2 নয়: have been, have eaten, have seen। গিয়ে ফিরে এসেছেন বোঝাতে been to।"],
    pron: [null, "কথায় I have → I've, she has → she's: I've been to Sylhet. ছোট উত্তরে কিন্তু পুরোটা জোরে: Yes, I HAVE.", ["I've been to Sylhet.", "She's never been abroad.", "Yes, I have."]],
  },
  32: {
    canDo: "জীবনের মাইলফলক কবে ঘটেছে (past simple) আর কতদিন ধরে চলছে (for/since) ঠিক tense-এ বলতে পারবেন।",
    dialogue: [
      "পুরোনো বন্ধুর সাথে দেখা",
      [
        ["Karim", "Tanvir! I haven't seen you for years. How are you?", "তানভীর! কত বছর দেখা নেই। কেমন আছ?"],
        ["Tanvir", "I'm good! I moved to Chattogram in 2019.", "ভালো! আমি ২০১৯-এ চট্টগ্রামে চলে গিয়েছিলাম।"],
        ["Karim", "Oh! Have you changed your job?", "ও! চাকরি বদলেছ?"],
        ["Tanvir", "Yes. I joined a new company last year, and I got a promotion in May.", "হ্যাঁ। গত বছর নতুন কোম্পানিতে যোগ দিয়েছি, আর মে মাসে পদোন্নতি পেয়েছি।"],
        ["Karim", "Congratulations! How long have you lived there?", "অভিনন্দন! ওখানে কতদিন ধরে আছ?"],
        ["Tanvir", "Since 2019 — about five years now. Time flies!", "২০১৯ থেকে — প্রায় পাঁচ বছর হলো। সময় কত দ্রুত যায়!"],
      ],
    ],
    phrases: [
      ["How long have you been here?", "এখানে কতদিন হলো?"],
      ["Since 2019.", "২০১৯ থেকে।"],
      ["For about five years.", "প্রায় পাঁচ বছর ধরে।"],
      ["Time flies!", "সময় কত তাড়াতাড়ি যায়!"],
    ],
    mistake: [
      "I have joined this company in 2020.",
      "I joined this company in 2020.",
      "in 2020, last year, yesterday — কখন তা বললে past simple। আর since 5 years নয়: for 5 years (সময়কাল), since 2019 (শুরুর সময়)।",
    ],
    pron: [null, "have/has সাধারণত দুর্বল: I've lived here since 2018 (“আইভ লিভড…”)। জোর পড়ে মূল তথ্যে: since TWENTY-EIGHTEEN।", ["I've lived here since 2018.", "How long have you worked here?"]],
  },
  33: {
    canDo: "কোনো কাজ চলার সময় কী ঘটেছিল বলতে আর দোকানে বা সার্ভিস সেন্টারে সমস্যার কথা জানাতে পারবেন।",
    dialogue: [
      "সার্ভিস সেন্টারে নষ্ট ফোন",
      [
        ["Staff", "Hello, how can I help you?", "হ্যালো, কী সাহায্য করতে পারি?"],
        ["Mitu", "My phone is broken. I was talking on it when it turned off.", "আমার ফোন নষ্ট। কথা বলছিলাম, তখন বন্ধ হয়ে গেল।"],
        ["Staff", "Was it charging at that time?", "তখন কি চার্জ হচ্ছিল?"],
        ["Mitu", "Yes, it was. And now it's not working at all.", "হ্যাঁ। আর এখন একদমই কাজ করছে না।"],
        ["Staff", "We can repair it, but it will take two days.", "মেরামত করা যাবে, তবে দুই দিন লাগবে।"],
        ["Mitu", "It's urgent. Can you replace it? I bought it last week.", "জরুরি। বদলে দিতে পারবেন? গত সপ্তাহে কিনেছি।"],
      ],
    ],
    phrases: [
      ["It's not working.", "এটা কাজ করছে না।"],
      ["Can you fix it today?", "আজকে ঠিক করতে পারবেন?"],
      ["I'd like a refund, please.", "টাকা ফেরত চাই, প্লিজ।"],
      ["It's urgent.", "জরুরি।"],
    ],
    mistake: ["I was work when he called.", "I was working when he called.", "was/were-এর পরে verb-ing লাগে। লম্বা চলমান কাজ: was + -ing; হঠাৎ ঘটা ছোট ঘটনা: past simple।"],
    pron: [null, "was/were দুর্বল (“ওয়জ”), জোর পড়ে কাজে আর ঘটনায়: I was WORKING when the power WENT OUT।", ["I was working when he called.", "We were watching TV."]],
  },
  34: {
    canDo: "however, so, because, although দিয়ে ছোট বাক্য জুড়ে গুছিয়ে লম্বা করে বলতে পারবেন।",
    dialogue: [
      "দেরিতে আসার কারণ",
      [
        ["Boss", "You're late again. What happened?", "আবার দেরি। কী হয়েছে?"],
        ["Rafi", "I'm sorry, sir. I left home early; however, there was a huge traffic jam.", "দুঃখিত, স্যার। তাড়াতাড়ি বের হয়েছিলাম; তবে বিশাল যানজট ছিল।"],
        ["Boss", "You should take the metro instead.", "বরং মেট্রোতে আসা উচিত।"],
        ["Rafi", "You're right. Although it's a bit expensive, it's faster.", "ঠিক বলেছেন। একটু খরচ বেশি হলেও দ্রুত।"],
        ["Boss", "Exactly. Also, it's always on time.", "একদম। তাছাড়া সবসময় সময়মতো চলে।"],
        ["Rafi", "So from tomorrow, I'll take the metro.", "তাই কাল থেকে মেট্রোতেই আসব।"],
      ],
    ],
    phrases: [
      ["First of all,…", "প্রথমত…"],
      ["On the other hand,…", "অন্যদিকে…"],
      ["To be honest,…", "সত্যি বলতে…"],
      ["Anyway,…", "যাই হোক…"],
    ],
    mistake: ["Although it was raining, but I went to the office.", "Although it was raining, I went to the office.", "বাংলায় “যদিও… তবুও” জোড়ায় বলি, কিন্তু ইংরেজিতে although আর but একসাথে বসে না — যেকোনো একটা।"],
    pron: [null, "connector-এর পরে একটু থামুন আর সুর বদলান: I was tired; however, ‖ I finished the work।", ["I was tired; however, I finished it.", "Although it was late, I called him."]],
  },
  36: {
    canDo: "If… will… দিয়ে সম্ভাব্য শর্ত আর তার ফলাফল বলতে পারবেন।",
    dialogue: [
      "শুক্রবারের পিকনিক",
      [
        ["Sumi", "Are we going on the picnic on Friday?", "শুক্রবার কি পিকনিকে যাচ্ছি?"],
        ["Karim", "If the weather is good, we will go.", "আবহাওয়া ভালো থাকলে যাব।"],
        ["Sumi", "And if it rains?", "আর বৃষ্টি হলে?"],
        ["Karim", "Then we'll stay at home and watch a movie.", "তাহলে বাসায় থেকে সিনেমা দেখব।"],
        ["Sumi", "OK. I'll bring some food, just in case.", "আচ্ছা। আমি কিছু খাবার নিয়ে আসব, যদি লাগে।"],
        ["Karim", "Great. If you come early, we'll leave at eight.", "দারুণ। তুমি তাড়াতাড়ি এলে আটটায় রওনা দেব।"],
      ],
    ],
    phrases: [
      ["What if…?", "যদি… হয়, তাহলে?"],
      ["Just in case.", "দরকার হতে পারে ভেবে।"],
      ["Let's see.", "দেখা যাক।"],
      ["That's fine with me.", "আমার আপত্তি নেই।"],
    ],
    mistake: ["If it will rain, I will stay home.", "If it rains, I will stay home.", "if-এর অংশে ভবিষ্যতের কথা হলেও will বসে না — present simple বসে। will বসে ফলাফলের অংশে।"],
    pron: [null, "If-অংশের শেষে সুর একটু ওপরে রেখে থামুন, তারপর ফলাফল: If it rains↗, ‖ I'll stay home↘।", ["If it rains, I'll stay home.", "If you need help, call me."]],
  },
  37: {
    canDo: "বাসার রোজকার কাজের phrasal verb (turn on, look for, pick up…) স্বাভাবিকভাবে ব্যবহার করতে পারবেন।",
    dialogue: [
      "সকালে বাসায়",
      [
        ["Rafi", "Have you seen my keys? I'm looking for them.", "আমার চাবি দেখেছ? খুঁজছি।"],
        ["Mitu", "Look on the table. And please turn off the fan.", "টেবিলে দেখো। আর ফ্যানটা বন্ধ করো, প্লিজ।"],
        ["Rafi", "Found them! Oh, and we've run out of milk.", "পেয়েছি! ও হ্যাঁ, দুধ শেষ হয়ে গেছে।"],
        ["Mitu", "I'll pick some up on my way home.", "বাসায় ফেরার পথে নিয়ে আসব।"],
        ["Rafi", "Thanks. Can you pick up Riya from school too?", "ধন্যবাদ। রিয়াকেও স্কুল থেকে আনতে পারবে?"],
        ["Mitu", "Sure. I'll call you back after my meeting.", "অবশ্যই। মিটিংয়ের পরে তোমাকে ফোন দেব।"],
      ],
    ],
    phrases: [
      ["Hang on a second.", "এক সেকেন্ড দাঁড়াও।"],
      ["I'll pick you up at six.", "ছয়টায় তোমাকে নিতে আসব।"],
      ["Don't give up!", "হাল ছেড়ো না!"],
      ["Calm down.", "শান্ত হও।"],
    ],
    mistake: ["Please open the fan.", "Please turn on the fan.", "বাংলায় “ফ্যান/লাইট ছাড়ো, খোলো” — তাই open the fan বলে ফেলি। যন্ত্র চালু বা বন্ধ: turn on / turn off (বা switch on / off)।"],
    pron: [null, "phrasal verb-এ জোর পড়ে ছোট শব্দটায় আর দুটো জুড়ে যায়: turn ON (“টার্নন”), pick UP (“পিকাপ”), give UP।", ["Turn it on.", "Pick it up.", "Don't give up."]],
  },
  38: {
    canDo: "অফিসের phrasal verb আর passive (was sent, was checked) দিয়ে বসকে কাজের আপডেট দিতে পারবেন।",
    plus: {
      titleBn: "Passive: কাজটা হয়েছে (কে করেছে জরুরি না)",
      formula: "object + is/are + V3 (এখন, নিয়মিত)  ·  was/were + V3 (অতীতে)",
      explainBn:
        "অফিসের আপডেটে প্রায়ই কে করেছে তার চেয়ে কাজটা হয়েছে কিনা জরুরি। তখন কাজটাকে শুরুতে রাখুন: The report was sent. (রিপোর্টটা পাঠানো হয়েছে)। নিয়মিত ঘটনায় is/are: The meeting is held every Monday।",
      examples: [
        ["The report was sent yesterday.", "রিপোর্টটা গতকাল পাঠানো হয়েছে।"],
        ["The files were checked.", "ফাইলগুলো দেখা হয়েছে।"],
        ["Salaries are paid on the first day of the month.", "মাসের প্রথম দিনে বেতন দেওয়া হয়।"],
      ],
    },
    dialogue: [
      "বসকে কাজের আপডেট",
      [
        ["Boss", "Karim, any update on the client order?", "করিম, ক্লায়েন্টের অর্ডারের কোনো খবর?"],
        ["Karim", "Yes, sir. The invoice was sent this morning.", "জি স্যার। ইনভয়েস আজ সকালে পাঠানো হয়েছে।"],
        ["Boss", "Good. And the delivery problem?", "ভালো। আর ডেলিভারির সমস্যা?"],
        ["Karim", "It was sorted out yesterday. I followed up with the warehouse.", "গতকাল সমাধান হয়ে গেছে। আমি গুদামের সাথে খোঁজ নিয়েছিলাম।"],
        ["Boss", "Great. Can you hand over the files to Nadia before you leave?", "দারুণ। যাওয়ার আগে ফাইলগুলো নাদিয়াকে বুঝিয়ে দিতে পারবে?"],
        ["Karim", "Sure. I'll keep you posted.", "অবশ্যই। আপনাকে জানাতে থাকব।"],
      ],
    ],
    phrases: [
      ["Just a quick update:", "ছোট একটা আপডেট:"],
      ["It's been taken care of.", "ওটার ব্যবস্থা হয়ে গেছে।"],
      ["I'll keep you posted.", "আপনাকে জানাতে থাকব।"],
      ["Any questions so far?", "এ পর্যন্ত কোনো প্রশ্ন?"],
    ],
    mistake: ["The report is send.", "The report was sent.", "passive-এ verb-এর V3 লাগে (sent, done, checked), মূল রূপ নয়। কাজটা আগেই হয়ে গেলে was/were।"],
    pron: ["ed-endings", "passive-এর V3-এর শেষটা স্পষ্ট বলুন: checked (“চেক্‌ট”), sorted (“সর্টিড”), signed (“সাইন্‌ড”)।", ["It was checked.", "It was sorted out.", "The form was signed."]],
  },
  39: {
    canDo: "ছুটির আবেদন, রিপোর্ট পাঠানো বা দেরির জন্য ক্ষমা চেয়ে ছোট, ভদ্র অফিস ইমেইল লিখতে পারবেন।",
    dialogue: [
      "নমুনা ইমেইল: ছুটির আবেদন",
      [
        ["Email", "Dear Mr. Rahman,", "প্রিয় জনাব রহমান,"],
        ["Email", "I hope you are well.", "আশা করি ভালো আছেন।"],
        ["Email", "I am writing to request leave on 12 March, as I have a family wedding.", "পারিবারিক বিয়ের কারণে ১২ মার্চ ছুটির আবেদন জানাতে লিখছি।"],
        ["Email", "I will finish the sales report before that, and Nadia will handle urgent calls.", "তার আগেই সেলস রিপোর্ট শেষ করব, আর জরুরি কল নাদিয়া সামলাবে।"],
        ["Email", "Please let me know if this is possible.", "সম্ভব কিনা জানাবেন।"],
        ["Email", "Best regards, Karim", "শুভেচ্ছাসহ, করিম"],
      ],
    ],
    phrases: [
      ["I hope you are well.", "আশা করি ভালো আছেন।"],
      ["Thank you for your quick reply.", "দ্রুত উত্তরের জন্য ধন্যবাদ।"],
      ["Please let me know if you have any questions.", "কোনো প্রশ্ন থাকলে জানাবেন।"],
      ["I look forward to hearing from you.", "আপনার উত্তরের অপেক্ষায় রইলাম।"],
    ],
    mistake: [
      "Kindly do the needful.",
      "Could you please send me the report by Monday?",
      "“do the needful” এই অঞ্চলের অফিসে চলে, কিন্তু বাইরের মানুষ বুঝতে পারে না। কী চান আর কবের মধ্যে, তা সোজাসুজি ও ভদ্রভাবে লিখুন।",
    ],
    pron: ["word-stress", "ইমেইল জোরে পড়ার সময় জোর: reGARDing, atTACHED (শেষে ট), SCHEDule, inFORM।", ["regarding", "attached", "schedule", "inform"]],
  },
  40: {
    canDo: "অফিসের ফোন ধরতে, না বুঝলে আবার বলতে বলতে আর মিটিংয়ে আপডেট দিতে পারবেন।",
    dialogue: [
      "ক্লায়েন্টের ফোন",
      [
        ["Client", "Hello, can I speak to Mr. Karim?", "হ্যালো, করিম সাহেবের সাথে কথা বলতে পারি?"],
        ["Karim", "Karim speaking. May I know who's calling?", "করিম বলছি। কে বলছেন জানতে পারি?"],
        ["Client", "This is Anika from Star Traders. When will our order arrive?", "স্টার ট্রেডার্স থেকে আনিকা। আমাদের অর্ডার কবে পৌঁছাবে?"],
        ["Karim", "Sorry, the line is bad. Could you repeat that, please?", "দুঃখিত, লাইন খারাপ। আবার বলবেন, প্লিজ?"],
        ["Client", "When will our order arrive?", "আমাদের অর্ডার কবে পৌঁছাবে?"],
        ["Karim", "Let me check and get back to you in ten minutes.", "দেখে নিয়ে দশ মিনিটের মধ্যে জানাচ্ছি।"],
      ],
    ],
    phrases: [
      ["Hello, this is Karim from Star Traders.", "হ্যালো, স্টার ট্রেডার্স থেকে করিম বলছি।"],
      ["Could you speak a bit slower, please?", "একটু ধীরে বলবেন, প্লিজ?"],
      ["Can I leave a message?", "একটা মেসেজ রেখে যেতে পারি?"],
      ["Let's move on to the next point.", "চলুন পরের বিষয়ে যাই।"],
    ],
    mistake: ["Who are you?", "May I know who's calling, please?", "ফোনে “Who are you?” খুব রূঢ় শোনায়। ভদ্রভাবে: May I know who's calling? বা Who's calling, please?"],
    pron: ["word-stress", "ফোনে সংখ্যা ভুল বোঝা খুব সাধারণ: fifTEEN (জোর শেষে) আর FIFty (জোর শুরুতে)। thirTEEN / THIRty-ও তাই।", ["fifteen", "fifty", "thirteen", "thirty"]],
  },
  41: {
    canDo: "ইন্টারভিউর মূল প্রশ্নগুলোর (নিজের পরিচয়, শক্তি, কেন এই চাকরি) গুছিয়ে উত্তর দিতে পারবেন।",
    dialogue: [
      "চাকরির ইন্টারভিউ",
      [
        ["Interviewer", "Tell me about yourself.", "নিজের সম্পর্কে বলুন।"],
        ["Nadia", "I graduated from Rajshahi University in 2020. Since then, I've worked in sales.", "২০২০ সালে রাজশাহী বিশ্ববিদ্যালয় থেকে পাস করেছি। তখন থেকে সেলসে কাজ করছি।"],
        ["Interviewer", "What is your biggest strength?", "আপনার সবচেয়ে বড় শক্তি কী?"],
        ["Nadia", "I'm reliable. For example, I have never missed a deadline.", "আমি নির্ভরযোগ্য। যেমন, কখনো কোনো ডেডলাইন মিস করিনি।"],
        ["Interviewer", "Why do you want this position?", "এই পদটা কেন চান?"],
        ["Nadia", "Because it's a great opportunity to grow, and I can use my skills here.", "কারণ এটা উন্নতির দারুণ সুযোগ, আর এখানে আমার দক্ষতা কাজে লাগাতে পারব।"],
      ],
    ],
    phrases: [
      ["That's a good question.", "ভালো প্রশ্ন।"],
      ["Let me give you an example.", "একটা উদাহরণ দিই।"],
      ["I'm a fast learner.", "আমি দ্রুত শিখি।"],
      ["Do you have any questions for us?", "আমাদের কাছে আপনার কোনো প্রশ্ন আছে?"],
    ],
    mistake: [
      "I have completed my graduation in 2020.",
      "I graduated in 2020.",
      "“complete my graduation” এই অঞ্চলে চলে, কিন্তু স্বাভাবিক ইংরেজি: I graduated from … in 2020। আর নির্দিষ্ট সাল থাকায় past simple (have নয়)।",
    ],
    pron: ["th-think", "strength, think, thank you-এর th: জিভ দাঁতের মাঝে রেখে বাতাস ছাড়ুন — “ত” বা “থ” নয়।", ["strength", "think", "Thank you for your time."]],
  },
  43: {
    canDo: "জীবনের একটা ঘটনা শুরু-মাঝ-শেষ মেনে গল্পের মতো বলতে আর ছোটবেলার অভ্যাস used to দিয়ে বলতে পারবেন।",
    plus: {
      titleBn: "used to (আগে করতাম, এখন আর না)",
      formula: "Subject + used to + verb  ·  didn't use to + verb",
      explainBn:
        "আগে নিয়মিত করতেন কিন্তু এখন আর করেন না — এটা বলতে used to: I used to play cricket every afternoon। না-বাচকে didn't use to (d ছাড়া)। গল্পের শুরুতে পটভূমি দিতে খুব কাজে লাগে।",
      examples: [
        ["I used to live in a village.", "আমি আগে গ্রামে থাকতাম।"],
        ["We used to swim in the river.", "আমরা নদীতে সাঁতার কাটতাম।"],
        ["I didn't use to like vegetables.", "আগে আমার সবজি ভালো লাগত না।"],
      ],
    },
    dialogue: [
      "ছোটবেলার একটা ঘটনা",
      [
        ["Tanvir", "When I was a child, I used to swim in the river every day.", "ছোটবেলায় আমি রোজ নদীতে সাঁতার কাটতাম।"],
        ["Sumi", "Really? Weren't you afraid?", "সত্যি? ভয় লাগত না?"],
        ["Tanvir", "Never. But one day, suddenly, the water became very strong.", "কখনো না। কিন্তু একদিন হঠাৎ স্রোত খুব বেড়ে গেল।"],
        ["Sumi", "Oh no! What happened next?", "আহা! তারপর কী হলো?"],
        ["Tanvir", "At first, I couldn't swim back. Luckily, my uncle saw me and pulled me out.", "প্রথমে ফিরে আসতে পারছিলাম না। ভাগ্যিস চাচা দেখে আমাকে টেনে তুললেন।"],
        ["Sumi", "What a story! I'm glad you're safe.", "কী গল্প! ভালো যে তুমি নিরাপদ।"],
      ],
    ],
    phrases: [
      ["You won't believe what happened!", "কী হয়েছে বিশ্বাস করবে না!"],
      ["It was so scary.", "খুব ভয়ের ছিল।"],
      ["What happened next?", "তারপর কী হলো?"],
      ["I'll never forget that day.", "সেই দিনটা কখনো ভুলব না।"],
    ],
    mistake: ["I am used to play cricket in my childhood.", "I used to play cricket when I was a child.", "অতীতের অভ্যাস: used to + verb (am লাগে না)। “in my childhood”-এর চেয়ে when I was a child বেশি স্বাভাবিক।"],
    pron: [null, "used to-এর উচ্চারণ “ইউস্‌টু” — s, z নয়; দুটো শব্দ জুড়ে বলুন।", ["I used to live there.", "We used to play cricket."]],
  },
  44: {
    canDo: "ভাবার সময় Well…, Let me think… বলে আটকে না গিয়ে স্বাভাবিক সুরে কথা চালিয়ে যেতে পারবেন।",
    dialogue: [
      "চায়ের আড্ডা",
      [
        ["Nadia", "So, how's your new job?", "তো, নতুন চাকরি কেমন?"],
        ["Rafi", "Well… it's kind of busy, but I like it.", "আচ্ছা… একটু ব্যস্ত, তবে ভালো লাগছে।"],
        ["Nadia", "Do you like your boss?", "বসকে পছন্দ হয়েছে?"],
        ["Rafi", "Let me think… Actually, yes! She's very helpful.", "একটু ভাবি… আসলে, হ্যাঁ! উনি খুব সাহায্য করেন।"],
        ["Nadia", "That's nice. By the way, are you coming to Mitu's party?", "ভালো তো। ভালো কথা, মিতুর পার্টিতে আসছ?"],
        ["Rafi", "Oh, I almost forgot! I mean, yes, I'll try.", "ও, প্রায় ভুলেই গিয়েছিলাম! মানে, হ্যাঁ, চেষ্টা করব।"],
      ],
    ],
    phrases: [
      ["You know what?", "জানো কী?"],
      ["I mean,…", "মানে…"],
      ["Kind of.", "কিছুটা।"],
      ["Anyway, where was I?", "যাই হোক, কোথায় ছিলাম?"],
    ],
    mistake: [
      "Actually I live in Dhaka. Actually I work in a bank.",
      "Well, I live in Dhaka, and I work in a bank.",
      "actually মানে “আসলে (আপনি যা ভাবছেন তা নয়)”। প্রতিটা বাক্যের শুরুতে বসালে অদ্ভুত লাগে; ভাবার সময় Well… বা Let me think… বলুন।",
    ],
    pron: [null, "ইংরেজিতে শব্দ জুড়ে যায়: an apple = “আনাপল”, turn off = “টার্নঅফ”, What are you…? = “হোয়াটারিউ”। জুড়ে বললে কথা সাবলীল শোনায়।", ["an apple", "turn it off", "What are you doing?"]],
  },
};

const pair = ([en, bn]) => ({ en, bn });

/** The extra lesson parts for a plan day, or null (review days have none). */
export function lessonFor(day) {
  const x = L[day];
  if (!x) return null;
  const [wrong, right, whyBn] = x.mistake;
  const [sound, tipBn, examples] = x.pron;
  const [titleBn, lines] = x.dialogue;
  return {
    canDo: x.canDo,
    plus: x.plus ? { ...x.plus, examples: x.plus.examples.map(pair) } : null,
    mistake: { wrong, right, whyBn },
    pron: { sound, tipBn, examples },
    phrases: x.phrases.map(pair),
    dialogue: { titleBn, lines: lines.map(([who, en, bn]) => ({ who, en, bn })) },
  };
}

/** Startup check: every lesson day has its parts, and sound ids exist. */
export function checkDayLessons(days, soundIds) {
  const problems = [];
  for (const d of days) {
    const x = L[d.day];
    if (d.type !== "lesson") {
      if (x) problems.push(`Day ${d.day}: not a lesson day`);
      continue;
    }
    if (!x) {
      problems.push(`Day ${d.day}: missing`);
      continue;
    }
    if (!x.canDo) problems.push(`Day ${d.day}: no canDo`);
    if (x.phrases?.length !== 4) problems.push(`Day ${d.day}: needs 4 phrases`);
    if (x.mistake?.length !== 3) problems.push(`Day ${d.day}: mistake needs [wrong, right, why]`);
    if (x.pron?.length !== 3 || (x.pron[0] && !soundIds.has(x.pron[0]))) problems.push(`Day ${d.day}: bad pron`);
    const lines = x.dialogue?.[1] ?? [];
    if (lines.length < 4 || lines.some((l) => l.length !== 3)) problems.push(`Day ${d.day}: dialogue needs 4+ [who, en, bn] lines`);
    if (x.plus && !(x.plus.titleBn && x.plus.formula && x.plus.explainBn && x.plus.examples?.length)) problems.push(`Day ${d.day}: incomplete plus`);
  }
  if (problems.length) throw new Error("dayLessons.js: " + problems.join("; "));
}
