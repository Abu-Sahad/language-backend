// Topic word packs, grouped by level (A1 -> A2 -> B1 -> B2 -> C1). Each word is
// written "english=বাংলা" and parsed into { en, bn }; its example sentence comes
// from the packExamples files, by pack: a word can mean something else in another.

function w(list) {
  return list
    .split(";")
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const [en, bn] = pair.split("=").map((s) => s.trim());
      return { en, bn };
    });
}

import { byLevel } from "./levelOrder.js";
import { packExamplesA1 } from "./packExamplesA1.js";
import { packExamplesA2 } from "./packExamplesA2.js";
import { packExamplesB1 } from "./packExamplesB1.js";
import { packExamplesB2 } from "./packExamplesB2.js";
import { extraPackSources } from "./wordPacksExtra.js";
import { morePackSources } from "./wordPacksMore.js";
import { startPackSources } from "./wordPacksStart.js";

const basePacks = [
  // ---------------- A1 ----------------
  {
    id: "daily-actions", level: "A1", icon: "🏃", title: "Daily actions", titleBn: "রোজকার কাজ",
    words: w("wake up=ঘুম থেকে ওঠা; brush=ব্রাশ করা; wash=ধোয়া; cook=রান্না করা; eat=খাওয়া; drink=পান করা; go=যাওয়া; come=আসা; sleep=ঘুমানো; read=পড়া; write=লেখা; walk=হাঁটা; sit=বসা; stand=দাঁড়ানো; open=খোলা; close=বন্ধ করা"),
  },
  {
    id: "kitchen", level: "A1", icon: "🍳", title: "In the kitchen", titleBn: "রান্নাঘরে",
    words: w("plate=প্লেট; bowl=বাটি; glass=গ্লাস; spoon=চামচ; knife=ছুরি; pot=হাঁড়ি; stove=চুলা; fridge=ফ্রিজ; salt=লবণ; sugar=চিনি; oil=তেল; onion=পেঁয়াজ; garlic=রসুন; potato=আলু; flour=আটা / ময়দা"),
  },
  {
    id: "clothes", level: "A1", icon: "👕", title: "Clothes", titleBn: "পোশাক",
    words: w("shirt=শার্ট; trousers=প্যান্ট; dress=জামা; saree=শাড়ি; shoes=জুতা; sandals=স্যান্ডেল; socks=মোজা; jacket=জ্যাকেট; cap=টুপি; belt=বেল্ট; scarf=ওড়না / স্কার্ফ; pocket=পকেট; button=বোতাম; wear=পরা; take off=খোলা (কাপড়)"),
  },
  {
    id: "weather", level: "A1", icon: "🌦️", title: "Weather", titleBn: "আবহাওয়া",
    words: w("sun=সূর্য; rain=বৃষ্টি; cloud=মেঘ; wind=বাতাস; storm=ঝড়; hot=গরম; cold=ঠান্ডা; warm=উষ্ণ; cool=ঠান্ডা ঠান্ডা; sunny=রোদেলা; rainy=বৃষ্টির; cloudy=মেঘলা; foggy=কুয়াশাচ্ছন্ন; summer=গ্রীষ্ম; winter=শীত"),
  },
  {
    id: "transport", level: "A1", icon: "🚌", title: "Transport", titleBn: "যানবাহন",
    words: w("bus=বাস; train=ট্রেন; car=গাড়ি; rickshaw=রিকশা; bicycle=সাইকেল; motorbike=মোটরসাইকেল; boat=নৌকা; plane=বিমান; ticket=টিকিট; station=স্টেশন; driver=চালক; road=রাস্তা; bridge=সেতু; traffic jam=যানজট; fare=ভাড়া"),
  },
  {
    id: "money-shopping", level: "A1", icon: "💵", title: "Money & shopping", titleBn: "টাকা ও কেনাকাটা",
    words: w("money=টাকা; price=দাম; cheap=সস্তা; expensive=দামি; buy=কেনা; sell=বিক্রি করা; pay=টাকা দেওয়া; change=ভাংতি; discount=ছাড়; receipt=রসিদ; customer=ক্রেতা; shopkeeper=দোকানদার; market=বাজার; size=মাপ; cash=নগদ"),
  },
  {
    id: "jobs", level: "A1", icon: "👩‍⚕️", title: "Jobs", titleBn: "পেশা",
    words: w("teacher=শিক্ষক; doctor=ডাক্তার; nurse=নার্স; farmer=কৃষক; driver=চালক; engineer=প্রকৌশলী; police officer=পুলিশ কর্মকর্তা; shopkeeper=দোকানদার; cook=রাঁধুনি; tailor=দর্জি; student=ছাত্র/ছাত্রী; businessman=ব্যবসায়ী; housewife=গৃহিণী; lawyer=আইনজীবী; worker=শ্রমিক"),
  },
  {
    id: "feelings", level: "A1", icon: "😊", title: "Feelings", titleBn: "অনুভূতি",
    words: w("happy=খুশি; sad=দুঃখী; angry=রাগান্বিত; tired=ক্লান্ত; hungry=ক্ষুধার্ত; thirsty=তৃষ্ণার্ত; afraid=ভীত; bored=বিরক্ত (একঘেয়েমিতে); excited=উত্তেজিত; worried=চিন্তিত; sick=অসুস্থ; fine=ভালো; sleepy=ঘুমঘুম; surprised=অবাক; nervous=নার্ভাস"),
  },
  // ---------------- A2 ----------------
  {
    id: "health", level: "A2", icon: "🩺", title: "Health", titleBn: "স্বাস্থ্য",
    words: w("fever=জ্বর; cough=কাশি; cold=সর্দি; headache=মাথাব্যথা; stomachache=পেটব্যথা; medicine=ওষুধ; tablet=বড়ি; prescription=ব্যবস্থাপত্র; hospital=হাসপাতাল; pharmacy=ফার্মেসি; injury=আঘাত; pain=ব্যথা; rest=বিশ্রাম; appointment=সাক্ষাতের সময়; allergic=অ্যালার্জি আছে এমন"),
  },
  {
    id: "travel", level: "A2", icon: "🧳", title: "Travel", titleBn: "ভ্রমণ",
    words: w("journey=যাত্রা; trip=ভ্রমণ; luggage=মালপত্র; passport=পাসপোর্ট; visa=ভিসা; booking=বুকিং; arrive=পৌঁছানো; depart=ছেড়ে যাওয়া; delay=দেরি; map=মানচিত্র; tourist=পর্যটক; guide=গাইড; hotel=হোটেল; beach=সমুদ্রসৈকত; souvenir=স্মারক"),
  },
  {
    id: "house-chores", level: "A2", icon: "🧹", title: "House chores", titleBn: "ঘরের কাজ",
    words: w("sweep=ঝাড়ু দেওয়া; mop=মোছা; dust=ধুলো মোছা; do the dishes=থালাবাসন ধোয়া; do the laundry=কাপড় ধোয়া; iron=ইস্ত্রি করা; fold=ভাঁজ করা; tidy=গোছানো; make the bed=বিছানা গোছানো; take out the rubbish=ময়লা ফেলা; water the plants=গাছে পানি দেওয়া; repair=মেরামত করা; bucket=বালতি; broom=ঝাড়ু; dirty=নোংরা"),
  },
  {
    id: "in-the-city", level: "A2", icon: "🏙️", title: "In the city", titleBn: "শহরে",
    words: w("building=ভবন; street=রাস্তা; corner=মোড়; crossing=পারাপারের জায়গা; footpath=ফুটপাত; traffic light=ট্রাফিক সিগন্যাল; mall=শপিং মল; park=পার্ক; mosque=মসজিদ; temple=মন্দির; post office=ডাকঘর; police station=থানা; neighbourhood=এলাকা; crowded=ভিড়; noisy=কোলাহলপূর্ণ"),
  },
  {
    id: "nature", level: "A2", icon: "🌳", title: "Nature", titleBn: "প্রকৃতি",
    words: w("river=নদী; sea=সমুদ্র; hill=পাহাড়; forest=বন; field=মাঠ; sky=আকাশ; moon=চাঁদ; star=তারা; flower=ফুল; tree=গাছ; grass=ঘাস; bird=পাখি; pond=পুকুর; island=দ্বীপ; sunset=সূর্যাস্ত"),
  },
  {
    id: "technology", level: "A2", icon: "💻", title: "Computers & email", titleBn: "কম্পিউটার ও ইমেইল",
    words: w("computer=কম্পিউটার; laptop=ল্যাপটপ; keyboard=কিবোর্ড; printer=প্রিন্টার; print=ছাপানো, প্রিন্ট করা; file=ফাইল; folder=ফোল্ডার; memory stick=পেনড্রাইভ; save=সংরক্ষণ করা; copy=কপি করা; install=ইনস্টল করা; restart=আবার চালু করা; network=নেটওয়ার্ক; email address=ইমেইল ঠিকানা; attach=ইমেইলের সাথে ফাইল জুড়ে দেওয়া; link=লিংক"),
  },
  {
    id: "describing-people", level: "A2", icon: "🧑", title: "Describing people", titleBn: "মানুষের বর্ণনা",
    words: w("tall=লম্বা; short=খাটো; fat=মোটা; slim=পাতলা; young=তরুণ; old=বৃদ্ধ; handsome=সুদর্শন; pretty=সুন্দরী; curly hair=কোঁকড়া চুল; straight hair=সোজা চুল; beard=দাড়ি; glasses=চশমা; friendly=মিশুক; quiet=চুপচাপ; funny=মজার"),
  },
  {
    id: "sports-hobbies", level: "A2", icon: "🏏", title: "Sports & hobbies", titleBn: "খেলা ও শখ",
    words: w("cricket=ক্রিকেট; football=ফুটবল; badminton=ব্যাডমিন্টন; swimming=সাঁতার; fishing=মাছ ধরা; gardening=বাগান করা; painting=ছবি আঁকা; singing=গান গাওয়া; team=দল; match=ম্যাচ; win=জেতা; lose=হারা; score=স্কোর; player=খেলোয়াড়; practice=অনুশীলন"),
  },
  // ---------------- B1 ----------------
  {
    id: "work-office", level: "B1", icon: "💼", title: "At work", titleBn: "অফিসে",
    words: w("colleague=সহকর্মী; manager=ব্যবস্থাপক; deadline=শেষ সময়; task=কাজ; report=প্রতিবেদন; meeting=সভা; schedule=সময়সূচি; salary=বেতন; promotion=পদোন্নতি; leave=ছুটি; experience=অভিজ্ঞতা; responsible=দায়িত্বশীল; apply=আবেদন করা; hire=নিয়োগ দেওয়া; resign=পদত্যাগ করা"),
  },
  {
    id: "business-money", level: "B1", icon: "📈", title: "Business & money", titleBn: "ব্যবসা ও অর্থ",
    words: w("profit=লাভ; loss=লোকসান; loan=ঋণ; interest=সুদ; invest=বিনিয়োগ করা; budget=বাজেট; income=আয়; expense=খরচ; savings=সঞ্চয়; customer=গ্রাহক; supplier=সরবরাহকারী; contract=চুক্তি; invoice=বিল; tax=কর; afford=সামর্থ্য থাকা"),
  },
  {
    id: "education", level: "B1", icon: "🎓", title: "Education", titleBn: "শিক্ষা",
    words: w("subject=বিষয়; exam=পরীক্ষা; result=ফলাফল; degree=ডিগ্রি; scholarship=বৃত্তি; assignment=অ্যাসাইনমেন্ট; lecture=লেকচার; knowledge=জ্ঞান; skill=দক্ষতা; improve=উন্নতি করা; pass=পাস করা; fail=ফেল করা; revise=রিভিশন দেওয়া; graduate=স্নাতক হওয়া; certificate=সনদ"),
  },
  {
    id: "news-society", level: "B1", icon: "📰", title: "News & society", titleBn: "খবর ও সমাজ",
    words: w("government=সরকার; election=নির্বাচন; law=আইন; crime=অপরাধ; accident=দুর্ঘটনা; problem=সমস্যা; solution=সমাধান; population=জনসংখ্যা; poverty=দারিদ্র্য; rights=অধিকার; announce=ঘোষণা করা; protest=প্রতিবাদ; increase=বৃদ্ধি পাওয়া; decrease=কমে যাওয়া; community=সম্প্রদায় / সমাজ; war=যুদ্ধ; strike=ধর্মঘট"),
  },
  {
    id: "environment", level: "B1", icon: "🌍", title: "Environment", titleBn: "পরিবেশ",
    words: w("pollution=দূষণ; climate=জলবায়ু; flood=বন্যা; drought=খরা; cyclone=ঘূর্ণিঝড়; plastic=প্লাস্টিক; recycle=পুনর্ব্যবহার করা; waste=বর্জ্য; protect=রক্ষা করা; destroy=ধ্বংস করা; energy=শক্তি; solar=সৌর; temperature=তাপমাত্রা; damage=ক্ষতি; environment=পরিবেশ"),
  },
  {
    id: "character", level: "B1", icon: "🧠", title: "Personality", titleBn: "স্বভাব",
    words: w("honest=সৎ; patient=ধৈর্যশীল; generous=উদার; selfish=স্বার্থপর; confident=আত্মবিশ্বাসী; shy=লাজুক; hardworking=পরিশ্রমী; lazy=অলস; polite=ভদ্র; rude=অভদ্র; reliable=ভরসাযোগ্য; creative=সৃজনশীল; careful=সাবধানী; calm=শান্ত; stubborn=জেদি"),
  },
  {
    id: "opinions", level: "B1", icon: "💭", title: "Giving opinions", titleBn: "মতামত দেওয়ার শব্দ",
    words: w("agree=একমত হওয়া; disagree=দ্বিমত করা; opinion=মতামত; believe=বিশ্বাস করা; suggest=পরামর্শ দেওয়া; prefer=বেশি পছন্দ করা; advantage=সুবিধা; disadvantage=অসুবিধা; however=তবে; although=যদিও; therefore=তাই; probably=সম্ভবত; definitely=অবশ্যই; in my view=আমার মতে; on the other hand=অন্যদিকে"),
  },
  {
    id: "relationships", level: "B1", icon: "🤝", title: "Relationships", titleBn: "সম্পর্ক",
    words: w("relative=আত্মীয়; neighbour=প্রতিবেশী; get along=মিলেমিশে চলা; argue=তর্ক করা; apologise=ক্ষমা চাওয়া; forgive=ক্ষমা করা; trust=বিশ্বাস করা; support=সমর্থন করা; respect=সম্মান করা; marry=বিয়ে করা; divorce=বিবাহবিচ্ছেদ; engaged=বাগদত্ত; guest=অতিথি; invite=দাওয়াত দেওয়া; miss=মনে পড়া"),
  },
  // ---------------- B2 ----------------
  {
    id: "phrasal-verbs", level: "B2", icon: "🔗", title: "Everyday phrasal verbs", titleBn: "রোজকার phrasal verb",
    words: w("carry on=চালিয়ে যাওয়া; put off=পিছিয়ে দেওয়া; turn down=প্রত্যাখ্যান করা; come up with=(বুদ্ধি) বের করা; look forward to=অপেক্ষায় থাকা; run out of=ফুরিয়ে যাওয়া; get over=কাটিয়ে ওঠা; set up=শুরু বা প্রতিষ্ঠা করা; figure out=বুঝে বের করা; deal with=সামলানো; take over=দায়িত্ব নেওয়া; bring up=(প্রসঙ্গ) তোলা; point out=দেখিয়ে দেওয়া; break down=বিকল হওয়া; catch up with=সমান তালে ধরা"),
  },
  {
    id: "collocations", level: "B2", icon: "🧲", title: "Natural word partners", titleBn: "স্বাভাবিক শব্দজোড় (collocation)",
    words: w("make a decision=সিদ্ধান্ত নেওয়া; take responsibility=দায়িত্ব নেওয়া; pay attention=মনোযোগ দেওয়া; do research=গবেষণা করা; raise a question=প্রশ্ন তোলা; meet a deadline=সময়মতো কাজ শেষ করা; gain experience=অভিজ্ঞতা অর্জন করা; reach an agreement=সমঝোতায় পৌঁছানো; heavy traffic=ভারী যানজট; strong coffee=কড়া কফি; take advantage of=সুযোগ নেওয়া; keep in touch=যোগাযোগ রাখা; make progress=এগোনো; face a problem=সমস্যার মুখোমুখি হওয়া; draw a conclusion=সিদ্ধান্তে পৌঁছানো"),
  },
  {
    id: "career", level: "B2", icon: "📈", title: "Career and workplace", titleBn: "ক্যারিয়ার ও কর্মক্ষেত্র",
    words: w("promotion=পদোন্নতি; resign=পদত্যাগ করা; colleague=সহকর্মী; negotiate=দরকষাকষি করা; workload=কাজের চাপ; appraisal=কাজের মূল্যায়ন; qualification=যোগ্যতা; reliable=নির্ভরযোগ্য; overtime=নির্ধারিত সময়ের বাইরে কাজ; flexible hours=নমনীয় কাজের সময়; benefits=সুবিধাদি; recruit=নিয়োগ দেওয়া; productive=কর্মক্ষম; feedback=মতামত; teamwork=দলগত কাজ"),
  },
  {
    id: "health-lifestyle", level: "B2", icon: "🩺", title: "Health and lifestyle", titleBn: "স্বাস্থ্য ও জীবনযাপন",
    words: w("diet=খাদ্যাভ্যাস; symptom=উপসর্গ; recover=সেরে ওঠা; prescription=প্রেসক্রিপশন; stress=মানসিক চাপ; exhausted=একদম ক্লান্ত; balanced=সুষম; harmful=ক্ষতিকর; prevent=প্রতিরোধ করা; check-up=স্বাস্থ্য পরীক্ষা; habit=অভ্যাস; sedentary=বসে বসে কাটানো; nutrition=পুষ্টি; mental health=মানসিক স্বাস্থ্য; side effect=পার্শ্বপ্রতিক্রিয়া"),
  },
  // ---------------- C1 ----------------
  {
    id: "academic-words", level: "C1", icon: "🎓", title: "Academic and formal words", titleBn: "আনুষ্ঠানিক ও একাডেমিক শব্দ",
    words: w("significant=উল্লেখযোগ্য; consequently=ফলস্বরূপ; furthermore=তাছাড়া; nevertheless=তবুও; approach=পদ্ধতি; assess=মূল্যায়ন করা; evidence=প্রমাণ; factor=কারণ বা উপাদান; implement=বাস্তবায়ন করা; indicate=ইঙ্গিত দেওয়া; substantial=যথেষ্ট বড়; whereby=যার মাধ্যমে; notion=ধারণা; inevitable=অনিবার্য; comprehensive=বিস্তৃত বা পূর্ণাঙ্গ"),
  },
  {
    id: "idioms", level: "C1", icon: "🎭", title: "Common idioms", titleBn: "প্রচলিত বাগধারা (idiom)",
    words: w("a piece of cake=খুব সহজ; break the ice=জড়তা কাটানো; hit the nail on the head=একদম ঠিক কথা বলা; on the same page=একই ভাবনায়; cut corners=ফাঁকি দিয়ে কাজ সারা; the last straw=সহ্যের শেষ সীমা; in the long run=দীর্ঘমেয়াদে; get the hang of=রপ্ত করা; up in the air=অনিশ্চিত; a blessing in disguise=আড়ালে আশীর্বাদ; call it a day=আজকের মতো শেষ করা; keep an eye on=নজর রাখা; once in a blue moon=কালেভদ্রে; beat around the bush=ঘুরিয়ে কথা বলা; touch base=যোগাযোগ করা"),
  },
  {
    id: "debate", level: "C1", icon: "⚖️", title: "Discussion and debate", titleBn: "আলোচনা ও বিতর্ক",
    words: w("argue=যুক্তি দেখানো; counterargument=পাল্টা যুক্তি; valid point=যৌক্তিক কথা; drawback=অসুবিধা; outweigh=বেশি গুরুত্বপূর্ণ হওয়া; controversial=বিতর্কিত; justify=ন্যায্যতা দেখানো; perspective=দৃষ্টিকোণ; concede=মেনে নেওয়া; bias=পক্ষপাত; compelling=জোরালো; assumption=অনুমান; nuance=সূক্ষ্ম পার্থক্য; consensus=সর্বসম্মতি; it could be argued=বলা যেতে পারে"),
  },
  {
    id: "society-technology", level: "C1", icon: "🌐", title: "Society and technology", titleBn: "সমাজ ও প্রযুক্তি",
    words: w("inequality=বৈষম্য; urbanisation=নগরায়ণ; sustainable=টেকসই; automation=স্বয়ংক্রিয়তা; privacy=গোপনীয়তা; misinformation=ভুল তথ্য; regulation=নিয়ন্ত্রণ বা বিধি; workforce=কর্মশক্তি; accessible=সহজলভ্য; digital divide=ডিজিটাল বৈষম্য; innovation=উদ্ভাবন; ethical=নৈতিক; infrastructure=অবকাঠামো; remittance=প্রবাসী আয়; welfare=কল্যাণ"),
  },
];

/** Pack id → word → example sentence, as written. */
export const packExamples = new Map(
  Object.entries({ ...packExamplesA1, ...packExamplesA2, ...packExamplesB1, ...packExamplesB2 }).map(([id, lines]) => [
    id,
    new Map(lines.trim().split("\n").map((line) => line.split("|").map((s) => s.trim()))),
  ])
);

export const wordPacks = byLevel([...basePacks, ...[...morePackSources, ...extraPackSources, ...startPackSources].map((p) => ({ ...p, words: w(p.words) }))]).map((p) => ({
  ...p,
  words: p.words.map((x) => ({ ...x, example: packExamples.get(p.id)?.get(x.en) })),
}));
