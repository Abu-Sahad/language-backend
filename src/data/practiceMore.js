// Practice questions for the topics in grammarMore.js and grammarWriting.js,
// for Smart Practice and the chapter tests. Each: [question, options, answer
// index, why (Bangla)]. Written for this site.

export const practiceMore = {
  // ---------- A1 ----------
  "self-introduction": [
    ["\"আমি একটা স্কুলে কাজ করি।\"", ["I'm work in a school.", "I work in a school.", "I working in a school."], 1, "work নিজেই verb, তাই am লাগে না।"],
    ["In my free time, I ___ cricket.", ["am play", "playing", "play"], 2, "অভ্যাসের কথা: I + verb (play)।"],
    ["নতুন কারও সাথে প্রথম পরিচয়ে বলি:", ["Nice to meet you.", "See you yesterday.", "You're welcome."], 0, "প্রথম পরিচয়ে: Nice to meet you।"],
    ["\"আমার বাড়ি রংপুর।\"", ["I'm in Rangpur.", "I from Rangpur.", "I'm from Rangpur."], 2, "আসল বাড়ি: I'm from …; am বাদ দেওয়া যায় না।"],
    ["There ___ five people in my family.", ["is", "are", "have"], 1, "five people অনেকজন, তাই there are।"],
  ],
  "capitals-punctuation": [
    ["কোন শব্দটা সবসময় বড় হাতের অক্ষরে শুরু হয়?", ["Friday", "morning", "week"], 0, "দিনের নাম: Friday।"],
    ["\"She and i work together.\" কোন শব্দটা ভুল লেখা?", ["She", "work", "i"], 2, "\"আমি\" সব জায়গায় বড় হাতের I।"],
    ["প্রশ্নের শেষে কোন চিহ্ন বসে?", ["full stop (.)", "question mark (?)", "comma (,)"], 1, "প্রশ্নের শেষে question mark।"],
    ["কোনটা ঠিক?", ["I like mangoes, bananas and lychees.", "I like mangoes bananas, and, lychees.", "I, like mangoes bananas and lychees."], 0, "জিনিসগুলোর মাঝে কমা, শেষটার আগে and।"],
    ["কোনটা ঠিক লেখা?", ["He speaks bangla and english.", "He speaks Bangla and English.", "he speaks Bangla and English."], 1, "ভাষার নাম আর বাক্যের শুরু, দুটোই বড় হাতের।"],
  ],
  "short-forms": [
    ["She ___ like coffee. (না)", ["don't", "doesn't", "isn't"], 1, "she-এর সাথে doesn't বসে, তারপর verb-এর মূল রূপ।"],
    ["\"They're late.\" এখানে They're মানে:", ["They are", "They were", "Their"], 0, "They're = They are; their মানে \"তাদের\"।"],
    ["\"I'd like some water.\" এখানে I'd মানে:", ["I did", "I had", "I would"], 2, "I'd like = I would like (আমি চাই, ভদ্রভাবে)।"],
    ["চাকরির দরখাস্তে কোনটা মানায়?", ["I'm gonna join on Sunday.", "I can join on Sunday.", "I wanna join on Sunday."], 1, "gonna, wanna কথায় শোনা যায়, আনুষ্ঠানিক লেখায় না।"],
    ["\"Is it raining?\" \"No, it ___.\"", ["isn't", "don't", "not"], 0, "is-এর না: it isn't।"],
  ],
  "word-order": [
    ["I ___ coffee. (কখনো না)", ["drink never", "never drink", "don't never drink"], 1, "never মূল verb-এর আগে, আর don't লাগে না।"],
    ["ঠিক বাক্য কোনটা?", ["He plays every day cricket.", "He every day plays cricket.", "He plays cricket every day."], 2, "verb + object + সময়: plays cricket every day।"],
    ["They ___ at home on Friday. (সাধারণত)", ["are usually", "usually", "do usually"], 0, "are-এর পরে usually: They are usually at home।"],
    ["\"সে ভালো ইংরেজি বলে।\"", ["She speaks well English.", "She speaks English well.", "She well speaks English."], 1, "object আগে (English), তারপর well।"],
    ["I ___ at six. (সাধারণত উঠি)", ["usually get up", "get up usual", "am usually get up"], 0, "get up মূল verb, তাই usually তার আগে।"],
  ],
  "how-questions": [
    ["\"___ is the station from here?\" \"About two kilometres.\"", ["How long", "How far", "How much"], 1, "দূরত্ব (kilometres): how far।"],
    ["How much ___ do you want?", ["water", "bottles", "glasses"], 0, "how much-এর পরে যা গোনা যায় না: water।"],
    ["\"___ does the class last?\" \"An hour.\"", ["How many", "How often", "How long"], 2, "কতক্ষণ: how long।"],
    ["\"তোমার কয়টা ভাই?\"", ["How many brothers do you have?", "How many do you have brothers?", "How much brothers do you have?"], 0, "How many + brothers একসাথে, তারপর do you have।"],
    ["\"এক কাপ চা হলে কেমন হয়?\"", ["How is a cup of tea?", "How about a cup of tea?", "How much a cup of tea?"], 1, "প্রস্তাব দিতে: How about …?"],
  ],
  "it-sentences": [
    ["\"What time is it?\" \"___ ten o'clock.\"", ["There's", "It's", "Is"], 1, "সময় বলতে it's।"],
    ["It's dangerous ___ here at night.", ["swim", "for swim", "to swim"], 2, "নিয়ম: It's + adjective + to + verb। to-এর আগে for বসে না।"],
    ["\"হেঁটে যেতে আমার দশ মিনিট লাগে।\"", ["It takes me ten minutes to walk.", "I take ten minutes for walk.", "Ten minutes takes me walking."], 0, "It takes + কার (me) + সময় + to + verb।"],
    ["I like this phone. ___ very light.", ["There's", "It's", "Is"], 1, "আগে বলা জিনিসের কথা: it's।"],
    ["___ cold in here. Can you close the window?", ["Is", "There's", "It's"], 2, "ঘরের ঠান্ডা বা আবহাওয়া: it's।"],
  ],

  // ---------- A2 ----------
  "myself-yourself": [
    ["Children, please wash your hands ___. (তোমরা নিজেরাই)", ["yourselves", "yourself", "themselves"], 0, "একাধিক \"তোমরা\": yourselves।"],
    ["He repaired the fan ___. (নিজেই)", ["hisself", "himself", "by him"], 1, "he → himself; hisself বলে কিছু নেই।"],
    ["We really enjoyed ___ at the picnic. (মজা করেছি)", ["us", "our", "ourselves"], 2, "enjoy ourselves = মজা করা।"],
    ["I need to ___ for an hour. (বিশ্রাম নেওয়া)", ["relax", "relax me", "relax to myself"], 0, "relax-এর পরে me বা myself লাগে না।"],
    ["My grandmother lives ___ in the village. (একা)", ["herself", "by herself", "by her"], 1, "একা: by herself।"],
  ],
  "verb-forms": [
    ["You should ___ more water.", ["drinking", "drink", "drank"], 1, "should-এর পরে মূল রূপ।"],
    ["I look forward to ___ you.", ["meeting", "meet", "met"], 0, "look forward to-এর পরে -ing।"],
    ["The children are ___ in the garden now.", ["play", "played", "playing"], 2, "are + -ing = এখন চলছে।"],
    ["She has never ___ a plane.", ["take", "taken", "took"], 1, "has-এর পরে V3: taken।"],
    ["Wash your hands before ___.", ["eat", "ate", "eating"], 2, "before-এর পরে -ing: before eating।"],
  ],
  "sentence-patterns": [
    ["Are you ready ___?", ["to order", "order", "for to order"], 0, "ready-এর পরে to + verb বসে; for to কখনো হয় না।"],
    ["I was ___ call you when you rang.", ["about", "about to", "to about"], 1, "be about to + verb = এক্ষুনি করতে যাচ্ছি।"],
    ["He wasn't able ___ the exam.", ["passing", "pass", "to pass"], 2, "be able to + মূল verb।"],
    ["\"কাল বৃষ্টি হওয়ার সম্ভাবনা বেশি।\"", ["It's likely to rain tomorrow.", "It likes to rain tomorrow.", "It's like raining tomorrow."], 0, "be likely to + verb = সম্ভবত হবে।"],
    ["The meeting ___ supposed to start at ten, but it started at eleven.", ["did", "was", "has"], 1, "অতীতের কথা: was supposed to = শুরু হওয়ার কথা ছিল।"],
  ],
  "movement-prepositions": [
    ["The ball went ___ the window and broke the glass.", ["along", "through", "out"], 1, "কাচের ভেতর দিয়ে: through।"],
    ["He came ___ the house and locked the door behind him.", ["out of", "across", "along"], 0, "বাড়ির ভেতর থেকে বেরিয়ে: out of।"],
    ["Go ___ the bank, and the post office is on your right. (পেরিয়ে)", ["into", "under", "past"], 2, "পাশ কাটিয়ে, পেরিয়ে: past।"],
    ["ঠিক বাক্য কোনটা?", ["Cross across the road here.", "Walk across the road here.", "Walk cross the road here."], 1, "walk across বা cross; দুটো একসাথে না।"],
    ["We ___ the car and sat down.", ["got into", "got at", "got through"], 0, "car-এ ওঠা: get into।"],
  ],
  "paragraph-writing": [
    ["অনুচ্ছেদের শেষ বাক্যের জন্য সবচেয়ে ভালো কোনটা?", ["First, I like the food.", "For example, we eat fish.", "That is why I love my town."], 2, "শেষ বাক্যে পুরো কথাটা গুটিয়ে আনা হয়।"],
    ["___, my father taught me to swim. (উদাহরণ দিতে)", ["For example", "In short", "That is why"], 0, "উদাহরণ: For example।"],
    ["এক অনুচ্ছেদে কয়টা মূল বিষয় থাকা উচিত?", ["যত বেশি তত ভালো", "একটা", "অন্তত তিনটা"], 1, "একটা অনুচ্ছেদ = একটাই মূল বিষয়।"],
    ["বিষয়: আমার প্রিয় খাবার। ভালো প্রথম বাক্য কোনটা?", ["Then my mother adds salt.", "Also, it is cheap.", "My favourite food is khichuri."], 2, "প্রথম বাক্যেই জানা গেল অনুচ্ছেদটা কী নিয়ে।"],
    ["ধাপগুলো ঠিক ক্রমে সাজায় কোন শব্দগুলো?", ["First, then, finally", "But, so, because", "Always, usually, never"], 0, "First, then, finally = প্রথমে, তারপর, শেষে।"],
  ],

  // ---------- B1 ----------
  "email-writing": [
    ["ইমেইলের সাথে ফাইল পাঠালে লিখবেন:", ["The file is come.", "Please find the file attached.", "Take my file."], 1, "Please find … attached = ফাইলটা সংযুক্ত করলাম।"],
    ["সবচেয়ে ভদ্র অনুরোধ কোনটা?", ["Send it today.", "You must send it today.", "Could you please send it today?"], 2, "Could you please …? সবচেয়ে ভদ্র।"],
    ["আনুষ্ঠানিক ইমেইলের শেষে:", ["Best regards,", "Bye bye,", "Love,"], 0, "Best regards বা Kind regards।"],
    ["\"Please reply by Monday.\" মানে:", ["শুধু সোমবারে উত্তর দিন", "সোমবারের মধ্যে উত্তর দিন", "সোমবারের পরে উত্তর দিন"], 1, "by + সময় = তার মধ্যে।"],
    ["বসকে লেখা ইমেইলে কোনটা মানায় না?", ["I'm sorry for the late reply.", "Thank you for your help.", "Gimme one day off."], 2, "Gimme বন্ধুদের সাথে কথার ভাষা; বসকে: Could I have one day off?"],
  ],
  "cv-cover-letter": [
    ["দোকানের হিসাব রাখেন, এখনো সেই চাকরিতেই আছেন। সিভিতে:", ["Managed the shop's accounts.", "Manage the shop's accounts.", "Managing did the shop's accounts."], 1, "এখনো করেন, তাই present: Manage।"],
    ["In my last job, I ___ reports every week.", ["wrote", "write", "have writing"], 0, "আগের চাকরি: past simple।"],
    ["সিভিতে কোন চাকরিটা আগে লিখবেন?", ["সবচেয়ে পুরোনোটা", "সবচেয়ে সহজটা", "সবচেয়ে নতুনটা"], 2, "নতুনটা আগে, পুরোনোটা পরে।"],
    ["\"I am hard-working.\"-এর চেয়ে ভালো কোনটা?", ["I am very very hard-working.", "I finished a diploma while working full time.", "Everybody says I am good."], 1, "দাবি না করে প্রমাণ দেখান।"],
    ["কভার লেটারের শেষে মানায়:", ["I would welcome the chance to discuss my application.", "Give me the job, please.", "Reply fast."], 0, "আগ্রহ দেখায়, আবার ভদ্র।"],
  ],
  "say-tell": [
    ["She ___ that she was busy.", ["told", "asked", "said"], 2, "কাকে বলল সেটা নেই, তাই said।"],
    ["Don't ___ lies.", ["tell", "say", "speak"], 0, "tell a lie / tell lies: বাঁধা জোড়া।"],
    ["I ___ him to lend me his umbrella. (অনুরোধ)", ["said", "asked", "spoke"], 1, "অনুরোধ: ask + কাকে + to + verb।"],
    ["How many languages do you ___?", ["talk", "tell", "speak"], 2, "ভাষার সাথে speak।"],
    ["\"সে আমাদের অপেক্ষা করতে মানা করল।\"", ["She told us not to wait.", "She told us to don't wait.", "She said us not wait."], 0, "মানা করা: told us not to + verb।"],
  ],
  "embedded-questions": [
    ["Do you know who ___?", ["that man is", "is that man", "that is man"], 0, "ভেতরে সাধারণ ক্রম: that man is।"],
    ["I don't know what ___.", ["does he want", "he wants", "he want"], 1, "does বাদ, verb-এ s: he wants।"],
    ["Is the museum open? → Could you tell me ___ the museum is open?", ["what", "that", "if"], 2, "হ্যাঁ/না প্রশ্ন: if।"],
    ["কোনটা সবচেয়ে ভদ্র?", ["Where's the toilet?", "Could you tell me where the toilet is?", "Tell me where the toilet is."], 1, "Could you tell me … সবচেয়ে ভদ্র।"],
    ["\"সে কোথায় থাকে আমি জানি না।\"", ["I don't know where he lives.", "I don't know where does he live.", "I don't know where he live."], 0, "does বাদ, verb-এ s: where he lives।"],
  ],
  "as-like-as-if": [
    ["\"শিক্ষক হিসেবে আমি এটা সমর্থন করি না।\" (তিনি সত্যিই শিক্ষক)", ["Like a teacher, I don't support this.", "As a teacher, I don't support this.", "As if a teacher, I don't support this."], 1, "সত্যিই শিক্ষক: As a teacher।"],
    ["My brother eats ___ a horse! (ঘোড়ার মতো)", ["as", "as if", "like"], 2, "মতো + noun: like। eat like a horse = অনেক খাওয়া।"],
    ["He spends money as if he ___ a millionaire. (আসলে না)", ["were", "be", "being"], 0, "সত্যি না: as if + অতীত রূপ (were)।"],
    ["We used an old door ___ a table. (টেবিল হিসেবে)", ["as if", "as", "than"], 1, "হিসেবে: as।"],
    ["It looks ___ the shop is closed.", ["as", "alike", "as if"], 2, "পুরো বাক্যের আগে: as if।"],
  ],
  "word-prepositions": [
    ["I'm waiting ___ my brother.", ["to", "for", "at"], 1, "কারও জন্য অপেক্ষা করা = wait for।"],
    ["Everything depends ___ the exam results.", ["on", "in", "from"], 0, "কিছুর উপর নির্ভর করা = depend on।"],
    ["He is afraid of ___ in front of people.", ["speak", "to speak", "speaking"], 2, "of-এর পরে -ing।"],
    ["What time did you ___ Dhaka?", ["reach", "reach to", "reach at"], 0, "reach-এর পরে preposition লাগে না।"],
    ["I don't agree ___ you.", ["to", "with", "on"], 1, "মানুষের সাথে একমত: agree with।"],
  ],
  "be-get-used-to": [
    ["We're not used to ___ dinner so late.", ["having", "have", "had"], 0, "অভ্যস্ত থাকা = be used to, এরপর verb-এর -ing রূপ।"],
    ["\"আমি আগে চট্টগ্রামে থাকতাম।\"", ["I'm used to live in Chattogram.", "I used to live in Chattogram.", "I used to living in Chattogram."], 1, "আগে করতাম: used to + মূল verb।"],
    ["After a month, she ___ the new city.", ["used to", "was use to", "got used to"], 2, "অভ্যস্ত হয়ে গেল: got used to।"],
    ["He's a nurse, so he's used ___ at night.", ["to work", "to working", "working"], 1, "অভ্যস্ত থাকা = be used to, এরপর verb-এর -ing রূপ।"],
    ["\"গরমে আমার অভ্যাস আছে।\"", ["I'm used to the heat.", "I used to the heat.", "I'm used the heat."], 0, "অভ্যস্ত থাকা = be used to + noun; am বাদ দেওয়া যায় না।"],
  ],

  // ---------- B2 ----------
  causatives: [
    ["That song always makes me ___ of home.", ["think", "to think", "thinking"], 0, "make + কাকে + মূল verb।"],
    ["I need to get my laptop ___.", ["repair", "to repair", "repaired"], 2, "নিজের জিনিস অন্যকে দিয়ে: get + জিনিস + V3।"],
    ["We weren't ___ to take photos inside.", ["let", "allowed", "letting"], 1, "passive-এ let বসে না: be allowed to।"],
    ["\"নাপিতের কাছে গিয়ে চুল কাটালাম।\"", ["I had my hair cut.", "I cut my hair.", "I had cut my hair."], 0, "have + জিনিস + V3; I cut my hair মানে নিজে কেটেছি।"],
    ["I'll have my assistant ___ you the file.", ["to send", "send", "sent"], 1, "have + মানুষ + মূল verb।"],
  ],
  "subject-verb-agreement": [
    ["The quality of these shoes ___ poor.", ["are", "is", "were"], 1, "আসল subject quality: is।"],
    ["A number of people ___ complained.", ["have", "has", "is"], 0, "a number of = বেশ কিছু: have।"],
    ["Everyone in the office ___ about it.", ["know", "are knowing", "knows"], 2, "everyone একবচন: knows।"],
    ["The news ___ very surprising.", ["were", "was", "are"], 1, "news একবচন।"],
    ["Neither the driver nor the passengers ___ hurt.", ["were", "was", "is"], 0, "কাছেরটা passengers, তাই were।"],
  ],
  "phrasal-verb-grammar": [
    ["Here's the form. Please ___.", ["fill in it", "fill it in", "fill it to in"], 1, "it থাকলে মাঝখানে: fill it in।"],
    ["I ___ an old friend at the station. (হঠাৎ দেখা)", ["ran into", "ran him into", "ran up"], 0, "run into = হঠাৎ দেখা হওয়া; এটা ভাঙে না।"],
    ["কোনটা ভুল?", ["Take your shoes off.", "Take off your shoes.", "Take off them."], 2, "them হলে মাঝখানে: Take them off।"],
    ["I don't know how you put up ___ him.", ["to", "with", "for"], 1, "put up with = সহ্য করা।"],
    ["I lost my keys. I've been looking ___ all morning.", ["for them", "them for", "after them"], 0, "look for ভাঙে না: looking for them।"],
  ],
  "advanced-articles": [
    ["He climbed ___ last year.", ["Mount Everest", "the Mount Everest", "a Mount Everest"], 0, "একটা পাহাড়ের নামে the নেই।"],
    ["___ I bought yesterday is already finished.", ["Rice", "The rice", "A rice"], 1, "নির্দিষ্ট (গতকাল কেনা) চাল: the।"],
    ["My brother works in ___.", ["Netherlands", "a Netherlands", "the Netherlands"], 2, "the Netherlands, the UK, the USA: the লাগে।"],
    ["প্রকৃতি নিয়ে সাধারণ কথা, কোনটা ঠিক?", ["Nature is beautiful.", "The nature is beautiful.", "A nature is beautiful."], 0, "সাধারণ কথায় the নেই।"],
    ["The rich ___ always happy.", ["isn't", "aren't", "doesn't"], 1, "the rich = ধনী মানুষেরা, বহুবচন।"],
  ],
  "describing-charts": [
    ["The number of users fell ___ 500 to 300.", ["by", "from", "in"], 1, "কত থেকে কত-তে নামল: fell from … to …।"],
    ["Sales ___ stable in 2018. (একই ছিল)", ["remained", "reached", "rose"], 0, "remain stable = একই রকম থাকা।"],
    ["In 2020 the figure was ___ as high as in 2010. (দ্বিগুণ)", ["two", "double time", "twice"], 2, "দ্বিগুণ = twice as + adjective + as।"],
    ["Task 1-এ কোনটা লিখবেন না?", ["Overall, bus use rose.", "I think buses are better than trains.", "Train use fell to 40 percent."], 1, "নিজের মতামত Task 1-এ চলে না।"],
    ["Bus use rose, ___ train use fell. (তুলনা)", ["while", "so", "because"], 0, "দুটো জিনিস পাশাপাশি তুলনায়: while।"],
  ],
  "essay-structure": [
    ["উপসংহারে কোনটা থাকা উচিত না?", ["মূল অবস্থানের সারকথা", "একেবারে নতুন একটা যুক্তি", "যুক্তিগুলোর মানে কী দাঁড়াল"], 1, "নতুন যুক্তি থাকলে সেটা মূল অংশে যাবে।"],
    ["আরেকটা সুবিধা যোগ করতে:", ["A further advantage is that …", "On the contrary, …", "In conclusion, …"], 0, "A further … = আরও একটা।"],
    ["উদাহরণ আনতে:", ["Nevertheless, …", "Overall, …", "For instance, …"], 2, "For instance = উদাহরণ হিসেবে।"],
    ["বিপক্ষের যুক্তি আংশিক মেনে জবাব দেওয়া কোনটা?", ["This is completely wrong.", "While this is partly true, it ignores the cost.", "Everybody knows this."], 1, "While this is partly true, … = আংশিক মেনে, তারপর জবাব।"],
    ["রচনায় মত প্রকাশের সবচেয়ে ভালো ভাষা:", ["I just feel like it's bad.", "It's bad, trust me.", "The evidence suggests that it does more harm than good."], 2, "প্রমাণের ওপর দাঁড়ানো, আনুষ্ঠানিক আর সতর্ক।"],
  ],

  // ---------- C1 ----------
  "ellipsis-substitution": [
    ["\"Has the parcel arrived?\" \"I ___.\" (মনে হয় না)", ["don't think so", "think not it", "don't think it"], 0, "“মনে হয় না” = I don't think so; so পুরো কথাটার বদলে বসে।"],
    ["He promised to call, but he ___.", ["didn't call it", "didn't", "not"], 1, "auxiliary (didn't) রেখে বাকিটা বাদ।"],
    ["These mangoes are sweeter than the ___ we bought last week.", ["one", "them", "ones"], 2, "mangoes বহুবচন: ones।"],
    ["If you wish to withdraw your application, please ___ by Friday. (আনুষ্ঠানিক)", ["so do", "do so", "do one"], 1, "আনুষ্ঠানিক লেখায় do so।"],
    ["\"Do you play chess?\" \"Not now, but I ___.\"", ["used to", "used", "used to it"], 0, "used to (play chess); to রেখে বাকিটা বাদ।"],
  ],
  "gradable-adjectives": [
    ["I'm ___ cold. সবচেয়ে স্বাভাবিক:", ["completely", "very", "utterly"], 1, "cold-এর কম-বেশি হয়: very cold।"],
    ["The report is ___ perfect. সবচেয়ে স্বাভাবিক:", ["absolutely", "very", "fairly"], 0, "perfect নিজেই চরম: absolutely perfect।"],
    ["We are ___ concerned about the delay. সবচেয়ে স্বাভাবিক:", ["widely", "bitterly", "deeply"], 2, "বাঁধা জোড়া: deeply concerned।"],
    ["কোন শব্দটা tired আর exhausted দুটোর আগেই চলে?", ["a bit", "really", "fairly"], 1, "really দুই দলের সাথেই চলে।"],
    ["This method is ___ used in schools.", ["widely", "deeply", "bitterly"], 0, "বাঁধা জোড়া: widely used।"],
  ],
  "plain-style": [
    ["\"at this point in time\" সোজা কথায়:", ["now", "soon", "on time"], 0, "চার শব্দের কাজ এক শব্দে: now।"],
    ["\"In order to save money, we cooked at home.\" কোনটুকু বাদ দিলেও মানে একই থাকে?", ["save money", "at home", "In order"], 2, "To save money, we cooked at home; মানে একই।"],
    ["কোন বাক্যে কে করল স্পষ্ট?", ["Mistakes were made.", "The finance team made two mistakes.", "There were some mistakes that were made."], 1, "কে করল (the finance team) সামনে আছে।"],
    ["\"The manager gave approval to the plan.\" আরও সোজা:", ["The plan had approval given.", "The manager approved the plan.", "Approval of the plan was by the manager."], 1, "noun (approval)-এর বদলে verb (approved)।"],
    ["লম্বা, জড়ানো একটা বাক্য ঠিক করার প্রথম উপায়:", ["দুটো বাক্যে ভাঙা", "আরও কমা দেওয়া", "কঠিন শব্দ বসানো"], 0, "এক বাক্যে এক কথা।"],
  ],
};
