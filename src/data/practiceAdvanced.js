// Extra practice questions for the B1, B2 and C1 grammar topics, for Smart
// Practice (skills.js). Each: [question, options, answer index, why (Bangla)].
// Written for this site, following the order and typical exercises of
// Murphy's "English Grammar in Use" and Hewings' "Advanced Grammar in Use"; none is copied.

export const practiceAdvanced = {
  // ---------- B1 ----------
  "present-perfect-continuous": [
    ["I ___ for you for an hour!", ["have been waiting", "am waiting", "waited"], 0, "অতীত থেকে এখনো চলছে, কতক্ষণ ধরে — have been + -ing।"],
    ["She's tired because she ___ all day.", ["has been working", "is working", "works"], 0, "এখনকার ফলের কারণ, অনেকক্ষণ ধরে চলা কাজ — has been working।"],
    ["How long ___ you been learning English?", ["have", "did", "are"], 0, "প্রশ্ন: How long have you been + -ing?"],
    ["It ___ since morning.", ["has been raining", "is raining", "rains"], 0, "since morning — শুরু থেকে এখন পর্যন্ত চলমান।"],
    ["কোনটা ঠিক?", ["I have been knowing her for years.", "I have known her for years.", "I am knowing her for years."], 1, "know সাধারণত continuous হয় না: have known।"],
  ],
  "reported-speech": [
    ["He said, “I am busy.” → He said that he ___ busy.", ["is", "was", "were"], 1, "reported speech-এ এক ধাপ অতীতে: am → was।"],
    ["She said, “I will call you.” → She said she ___ call me.", ["will", "would", "can"], 1, "বলা কথা রিপোর্ট করলে will হয়ে যায় would।"],
    ["He asked me where I ___.", ["lived", "did I live", "do I live"], 0, "রিপোর্ট করা প্রশ্নে সাধারণ ক্রম, do/did নেই: where I lived।"],
    ["She ___ me that she was leaving.", ["said", "told", "says"], 1, "কাউকে বললে told + ব্যক্তি: told me। said-এর পরে সরাসরি ব্যক্তি বসে না।"],
    ["He asked me ___ I liked the film.", ["if", "that", "what if"], 0, "হ্যাঁ/না প্রশ্ন রিপোর্ট করতে — if / whether।"],
  ],
  "second-conditional": [
    ["If we ___ more time, we would visit Sajek.", ["have", "had", "will have"], 1, "কাল্পনিক বর্তমান: If + past, would + মূল রূপ।"],
    ["If she knew the answer, she ___ tell us.", ["will", "would", "is"], 1, "কল্পনার ফল — would।"],
    ["If I ___ you, I would take the job.", ["am", "were", "will be"], 1, "পরামর্শে If I were you (were — সব কর্তার সাথে চলে)।"],
    ["What would you do if you ___ the lottery?", ["win", "won", "will win"], 1, "কাল্পনিক — If + past: won।"],
    ["কোনটা ঠিক?", ["If I would have time, I would help.", "If I had time, I would help.", "If I have time, I would help."], 1, "if অংশে would বসে না: If I had time, I would help।"],
  ],
  "relative-clauses": [
    ["The woman ___ lives next door is a doctor.", ["which", "who", "where"], 1, "মানুষ — who।"],
    ["This is the phone ___ I bought last week.", ["who", "which", "where"], 1, "জিনিস — which / that।"],
    ["That's the hotel ___ we stayed.", ["which", "where", "who"], 1, "জায়গা (সেখানে) — where।"],
    ["I have a friend ___ father is a pilot.", ["who", "whose", "which"], 1, "মালিকানা (যার বাবা) — whose।"],
    ["কোনটা ঠিক?", ["The book that I read it was good.", "The book that I read was good.", "The book I read it was good."], 1, "relative clause-এ আবার it বসে না: The book (that) I read was good।"],
  ],
  "gerund-infinitive": [
    ["I enjoy ___ to music.", ["listen", "to listen", "listening"], 2, "enjoy-এর পরে -ing।"],
    ["My parents hope ___ Saudi Arabia next year.", ["visiting", "to visit", "visit"], 1, "hope-এর পরে to + মূল রূপ।"],
    ["He finished ___ the report.", ["writing", "to write", "write"], 0, "finish-এর পরে -ing।"],
    ["We decided ___ by train.", ["going", "to go", "go"], 1, "decide-এর পরে to + মূল রূপ।"],
    ["I'm interested in ___ a new language.", ["learn", "to learn", "learning"], 2, "preposition (in)-এর পরে -ing।"],
  ],
  "question-tags": [
    ["They are coming tonight, ___?", ["aren't they", "are they", "don't they"], 0, "হ্যাঁ-বাচক বাক্য, তাই না-বাচক tag: aren't they?"],
    ["She doesn't eat meat, ___?", ["doesn't she", "does she", "is she"], 1, "না-বাচক বাক্য → হ্যাঁ-বাচক tag: does she?"],
    ["They went home, ___?", ["didn't they", "don't they", "weren't they"], 0, "বাক্যটা past simple (went), তাই tag-এ didn't they?"],
    ["He can swim, ___?", ["can he", "can't he", "doesn't he"], 1, "হ্যাঁ-বাচক can, তাই tag-এ না-বাচক: can't he?"],
    ["I'm late, ___?", ["don't I", "aren't I", "isn't I"], 1, "I am-এর tag — aren't I?"],
    ["\"I work at night.\" \"___? That must be hard.\"", ["Are you", "Did you", "Do you"], 2, "শুনে আগ্রহ দেখানো: work (present simple), তাই Do you?"],
  ],
  "modals-of-possibility": [
    ["He's been working all day. He ___ be tired.", ["must", "can't", "might not"], 0, "প্রায় নিশ্চিত হ্যাঁ — must।"],
    ["That ___ be Rahim — he's in London now.", ["must", "can't", "may"], 1, "প্রায় নিশ্চিত না — can't।"],
    ["Take an umbrella. It ___ rain later.", ["might", "must", "can't"], 0, "হতে পারে (নিশ্চিত না) — might।"],
    ["She isn't answering. She ___ be asleep.", ["may", "can't", "mustn't"], 0, "সম্ভাবনা — may / might।"],
    ["কোনটা ঠিক?", ["He might comes.", "He might come.", "He might to come."], 1, "modal-এর পরে মূল রূপ: might come।"],
  ],
  "too-enough-so-such": [
    ["The tea is ___ hot to drink.", ["too", "enough", "so"], 0, "এত বেশি যে করা যায় না — too + adjective + to।"],
    ["He isn't old ___ to drive.", ["too", "enough", "such"], 1, "adjective-এর পরে enough: old enough।"],
    ["It was ___ a good film that I watched it twice.", ["so", "such", "too"], 1, "a + adjective + noun-এর আগে — such।"],
    ["She was ___ tired that she fell asleep.", ["such", "so", "enough"], 1, "শুধু adjective-এর আগে — so … that।"],
    ["We don't have ___ chairs for everyone.", ["enough", "too", "so"], 0, "noun-এর আগে enough: enough chairs।"],
  ],

  // ---------- B2 ----------
  "third-mixed-conditionals": [
    ["If I had known, I ___ you.", ["would tell", "would have told", "will tell"], 1, "অতীতের কল্পনা: If + had + V3, would have + V3।"],
    ["If she ___ the bus, she wouldn't have been late.", ["didn't miss", "hadn't missed", "wouldn't miss"], 1, "third conditional-এর if অংশ — had (not) + V3।"],
    ["If I had studied medicine, I ___ a doctor now.", ["would be", "would have been", "will be"], 0, "mixed: অতীতের কারণ, এখনকার ফল — would be (now)।"],
    ["If he weren't so shy, he ___ to her at the party yesterday.", ["would speak", "would have spoken", "had spoken"], 1, "mixed: এখনকার স্বভাব, অতীতের ফল — would have spoken।"],
    ["কোনটা ঠিক?", ["If I would have seen him, I would have said hello.", "If I had seen him, I would have said hello.", "If I saw him, I would have said hello."], 1, "if অংশে would have বসে না: If I had seen …"],
  ],
  "past-perfect": [
    ["When I arrived, the train ___. (আমি পৌঁছানোর আগেই চলে গিয়েছিল)", ["left", "had left", "has left"], 1, "আমি পৌঁছানোর আগেই ঘটে গেছে — had + V3।"],
    ["She ___ never ___ snow before she went to Nepal.", ["had / seen", "has / seen", "was / seeing"], 0, "অতীতের এক সময়ের আগের অভিজ্ঞতা — had seen।"],
    ["After he ___ dinner, he went for a walk.", ["had eaten", "has eaten", "was eating"], 0, "প্রথম কাজ — past perfect; পরের কাজ — past simple।"],
    ["I couldn't get in because I ___ my keys.", ["lost", "had lost", "have lost"], 1, "ঢুকতে না পারার আগে চাবি হারিয়েছিল — had lost।"],
    ["By the time we got there, the film ___.", ["already started", "had already started", "has already started"], 1, "by the time + past → আগেই হয়ে গেছে: had already started।"],
  ],
  "future-continuous-perfect": [
    ["This time tomorrow, I ___ on the beach.", ["will lie", "will be lying", "will have lain"], 1, "ভবিষ্যতের নির্দিষ্ট সময়ে চলতে থাকবে — will be + -ing।"],
    ["By 2030, they ___ the new bridge.", ["will build", "will have built", "will be building"], 1, "by + ভবিষ্যৎ সময়ের আগেই শেষ — will have + V3।"],
    ["Don't call at 8 — we ___ dinner then.", ["will be having", "have had", "had"], 0, "তখন চলমান থাকবে — will be having।"],
    ["By the end of this month, I ___ here for five years.", ["will work", "will have worked", "will be work"], 1, "ভবিষ্যতের একটা সময় পর্যন্ত মোট সময় — will have worked।"],
    ["___ you be using the car tonight? I need it.", ["Will", "Are", "Have"], 0, "ভদ্রভাবে কারও পরিকল্পনা জানতে — Will you be + -ing?"],
  ],
  "modal-perfects": [
    ["You ___ told me earlier! Now it's too late.", ["should have", "must have", "can't have"], 0, "অতীতে করা উচিত ছিল, করোনি — should have + V3।"],
    ["The ground is wet. It ___ rained last night.", ["should have", "must have", "can't have"], 1, "অতীত সম্পর্কে প্রায় নিশ্চিত — must have।"],
    ["He ___ stolen it — he was with me all day.", ["must have", "can't have", "should have"], 1, "অতীতে অসম্ভব — can't have।"],
    ["She's late. She ___ missed the bus.", ["might have", "should have", "can have"], 0, "অতীতে হয়তো হয়েছে — might have।"],
    ["কোনটা ঠিক?", ["I should of called you.", "I should have called you.", "I should had called you."], 1, "should have + V3 (should’ve শুনতে “should of”-এর মতো, কিন্তু লেখায় have)।"],
  ],
  "wish-if-only": [
    ["I wish I ___ taller. (এখন)", ["am", "were", "will be"], 1, "এখনকার অবাস্তব ইচ্ছা: wish + past (were)।"],
    ["I wish I ___ harder at school. (অতীতের আফসোস)", ["studied", "had studied", "would study"], 1, "অতীত নিয়ে আফসোস: wish + had + V3।"],
    ["If only it ___ raining! (বিরক্তি, বদল চাই)", ["stops", "would stop", "had stopped"], 1, "অন্যের/পরিস্থিতির বদল চাওয়া — wish/if only + would।"],
    ["I wish I ___ speak French.", ["can", "could", "will"], 1, "ক্ষমতা নিয়ে ইচ্ছা — could।"],
    ["She wishes she ___ to the party last night.", ["went", "had gone", "would go"], 1, "last night — অতীতের আফসোস: had gone।"],
  ],
  "advanced-passive": [
    ["I'm going to ___ my hair cut tomorrow.", ["have", "make", "do"], 0, "অন্যকে দিয়ে করানো — have + জিনিস + V3।"],
    ["The road ___ repaired at the moment.", ["is being", "is been", "has being"], 0, "এখন চলছে (passive) — is being + V3।"],
    ["The new road is expected ___ next month.", ["to open", "opening", "open"], 0, "be expected / be said-এর পরে to + মূল রূপ।"],
    ["The report needs to ___ by Friday.", ["finish", "be finished", "finished"], 1, "to-এর পরে passive — to be + V3।"],
    ["It ___ that the prices will rise.", ["expects", "is expected", "is expecting"], 1, "ব্যক্তিহীন passive: It is expected that …"],
  ],
  "non-defining-relatives": [
    ["My brother, ___ lives in Sylhet, is a teacher.", ["that", "who", "which"], 1, "কমার মধ্যে (non-defining) that বসে না; মানুষ — who।"],
    ["Dhaka, ___ is the capital, is very crowded.", ["that", "which", "where"], 1, "non-defining, জিনিস/জায়গা — which।"],
    ["The manager, ___ office is upstairs, will see you now.", ["who", "whose", "which"], 1, "যার অফিস — whose।"],
    ["He passed the exam, ___ surprised everyone.", ["which", "that", "what"], 0, "পুরো আগের কথাকে বোঝাতে — , which।"],
    ["কোনটা ঠিক?", ["My mother who is 60 still works.", "My mother, who is 60, still works.", "My mother, that is 60, still works."], 1, "একজনই মা, বাড়তি তথ্য — কমা আর who।"],
  ],
  "linkers-contrast-purpose": [
    ["___ the rain, we went out.", ["Although", "Despite", "However"], 1, "noun-এর আগে — despite / in spite of।"],
    ["She saved money ___ she could buy a laptop.", ["so that", "despite", "whereas"], 0, "উদ্দেশ্য + কর্তা + could — so that।"],
    ["I like tea, ___ my wife prefers coffee.", ["whereas", "so that", "in order to"], 0, "দুটো বিপরীত তুলনা — whereas।"],
    ["He studied hard ___ pass the exam.", ["so that", "in order to", "despite"], 1, "উদ্দেশ্য + মূল ক্রিয়া — in order to।"],
    ["The plan was good. ___, it failed.", ["Although", "However", "Despite"], 1, "নতুন বাক্যের শুরুতে বিপরীত কথা — However, …"],
  ],

  // ---------- C1 ----------
  inversion: [
    ["Never ___ such a beautiful place.", ["I have seen", "have I seen", "I saw"], 1, "Never শুরুতে থাকলে প্রশ্নের মতো ক্রম: have I seen।"],
    ["Not only ___ late, but he also forgot the report.", ["he was", "was he", "did he was"], 1, "Not only শুরুতে — was he।"],
    ["Hardly ___ arrived when it started to rain.", ["we had", "had we", "did we"], 1, "Hardly শুরুতে থাকলে প্রশ্নের মতো ক্রম: Hardly had we arrived when …"],
    ["___ I known, I would have helped. (= If I had known)", ["Had", "Did", "Have"], 0, "if বাদ দিয়ে inversion: Had I known …"],
    ["Only later ___ the truth.", ["did she realise", "she realised", "she did realise"], 0, "Only later শুরুতে — did + কর্তা + মূল রূপ।"],
  ],
  "cleft-sentences": [
    ["___ I need is a long holiday.", ["That", "What", "Which"], 1, "যেটা আমার দরকার — What I need is …"],
    ["It was Rahim ___ broke the window.", ["what", "who", "which"], 1, "It was + মানুষ + who …"],
    ["What she did ___ call the police.", ["was", "were", "did"], 0, "What + কর্তা + did + was + (to) মূল ক্রিয়া: What she did was (to) call …"],
    ["It's not the money ___ worries me, it's the time.", ["what", "that", "who"], 1, "It is/was + জিনিস + that …"],
    ["The reason ___ I called is to apologise.", ["why", "what", "because"], 0, "কারণ বোঝাতে The reason why … is …; why-এর জায়গায় what বা because বসে না।"],
  ],
  "participle-clauses": [
    ["___ the door, she saw a stranger.", ["Opened", "Opening", "To open"], 1, "একই সময়ে করা কাজ (সক্রিয়) — -ing clause।"],
    ["___ in 1971, the country has grown fast.", ["Founding", "Founded", "Having founding"], 1, "অর্থ passive (প্রতিষ্ঠিত হয়ে) — V3: Founded।"],
    ["___ finished the work, he went home.", ["Having", "Had", "Being"], 0, "আগে শেষ করে তারপর — Having + V3।"],
    ["The man ___ next to me was very friendly.", ["sat", "sitting", "who sitting"], 1, "relative clause ছোট করে: who was sitting → sitting।"],
    ["কোনটা ঠিক?", ["Walking home, the rain started.", "Walking home, I got caught in the rain.", "Walked home, I got wet."], 1, "participle-এর কর্তা আর মূল বাক্যের কর্তা একই হতে হবে (I walked … I got caught)।"],
  ],
  "reporting-verbs": [
    ["He denied ___ the money.", ["to take", "taking", "take"], 1, "deny (অস্বীকার করা)-এর পরে verb-এর -ing রূপ।"],
    ["She accused him ___ lying.", ["for", "of", "about"], 1, "কাউকে দোষ দিতে accuse someone of + -ing।"],
    ["They refused ___ the contract.", ["signing", "to sign", "sign"], 1, "refuse + to + মূল রূপ।"],
    ["My friend suggested ___ a taxi.", ["to take", "taking", "us to take"], 1, "suggest + -ing (বা suggest that we take)।"],
    ["The teacher warned us ___ late again.", ["not to be", "not being", "to not being"], 0, "warn someone (not) to + মূল রূপ।"],
  ],
  hedging: [
    ["কোনটা বেশি সতর্ক (hedged)?", ["This is the reason.", "This may be one of the reasons.", "This is definitely the reason."], 1, "may, one of — দাবি নরম করে।"],
    ["It ___ that the plan needs more time.", ["seems", "is sure", "proves"], 0, "It seems that … — নিশ্চিত না, সতর্ক দাবি।"],
    ["কোনটা সবচেয়ে সতর্ক? The results ___ suggest a small improvement.", ["would seem to", "certainly", "must"], 0, "would seem to — খুব সতর্ক, আনুষ্ঠানিক।"],
    ["কোনটা ভদ্র ও নরম আপত্তি?", ["You're wrong.", "I'm not sure that's entirely right.", "That's stupid."], 1, "I'm not sure … entirely — নরম করে দ্বিমত।"],
    ["There is ___ evidence that sleep affects memory.", ["some", "all", "every"], 0, "some evidence — পুরো প্রমাণের দাবি না করে।"],
  ],
  "unreal-past-formal": [
    ["It's high time the government ___ something about traffic.", ["does", "did", "will do"], 1, "It's (high) time + past = এখনই করা উচিত ছিল।"],
    ["I'd rather you ___ smoke here.", ["don't", "didn't", "won't"], 1, "I'd rather + অন্য কর্তা + past।"],
    ["I'd rather ___ at home tonight.", ["stay", "stayed", "to stay"], 0, "নিজের পছন্দ — I'd rather + মূল রূপ।"],
    ["It is essential that every student ___ on time.", ["arrives", "arrive", "arrived"], 1, "আনুষ্ঠানিক that-clause (subjunctive) — মূল রূপ: arrive।"],
    ["The doctor recommended that he ___ more water.", ["drink", "drinks", "drank"], 0, "recommend that + কর্তা + মূল রূপ।"],
  ],
  nominalisation: [
    ["“Prices increased sharply.” → There was a sharp ___ in prices.", ["increase", "increased", "increasing"], 0, "ক্রিয়া increased হয়ে যায় noun increase, আর adverb sharply হয়ে যায় adjective sharp।"],
    ["“They decided quickly.” → Their ___ was quick.", ["decide", "decision", "deciding"], 1, "decide-এর noun — decision।"],
    ["“The company failed.” → The ___ of the company surprised everyone.", ["fail", "failure", "failing"], 1, "fail-এর noun — failure।"],
    ["কোনটা বেশি আনুষ্ঠানিক?", ["Because it rained a lot, the match was cancelled.", "Due to heavy rain, the match was cancelled.", "It rained a lot so they cancelled the match."], 1, "Due to + noun phrase — লিখিত, আনুষ্ঠানিক ধরন।"],
    ["“We need to improve the system.” → The system needs ___.", ["improving", "improvement", "improve"], 1, "noun হিসেবে: needs improvement।"],
  ],
  "discourse-markers": [
    ["___, I don't really like spicy food. (সত্যি বলতে)", ["To be honest", "In addition", "As a result"], 0, "নিজের সৎ মত শুরু করতে — To be honest।"],
    ["___, where was I? Oh yes, the meeting.", ["Anyway", "Therefore", "Moreover"], 0, "কথা আবার মূল বিষয়ে ফেরাতে — Anyway।"],
    ["___, have you heard about Karim's new job? (প্রসঙ্গ বদল)", ["By the way", "In conclusion", "Consequently"], 0, "হঠাৎ নতুন প্রসঙ্গ — By the way।"],
    ["It's expensive. ___, it's very good quality.", ["Mind you", "So", "Because"], 0, "আগের কথার বিপরীতে একটা কথা যোগ — Mind you (কথ্য)।"],
    ["“Did you like it?” — “___, it was OK, but not great.”", ["Well", "Therefore", "Firstly"], 0, "ভেবে উত্তর শুরু করতে — Well, …"],
  ],
};
