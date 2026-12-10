// Extra content for plan days 1–15 (lesson days only).
//   ex:   one example sentence for each of the day's 10 words, in order
//   q:    grammar exercises [question, options, answer index, why (Bangla)]
//   tr:   [Bangla sentence, accepted English answers] — typed by the learner
//   more: matching practice elsewhere on the site (sound lesson, word pack, chat topic)

export default {
  1: {
    ex: [
      "My name is Rina.", "I am from Sylhet.", "I live in Dhaka.", "I have a good job.", "My office is in Motijheel.",
      "My family is very kind.", "Rafi is my best friend.", "Nice to meet you.", "Good morning, sir.", "I am at home in the evening.",
    ],
    q: [
      ["She ___ a nurse.", ["am", "is", "are"], 1, "she-এর সাথে is।"],
      ["We ___ from Rajshahi.", ["is", "am", "are"], 2, "we-এর সাথে are।"],
      ["I ___ a student.", ["am", "is", "are"], 0, "I-এর সাথে সবসময় am।"],
      ["Rahim and Karim ___ friends.", ["is", "are", "am"], 1, "দুজন মানে they, তাই are।"],
    ],
    tr: ["আমি একজন শিক্ষক।", ["I am a teacher.", "I'm a teacher."]],
    more: { sound: "v-b", pack: "jobs", chat: "about-you" },
  },
  2: {
    ex: [
      "Thanks for your help.", "Sorry, I am late.", "Please sit down.", "You are welcome.", "I am fine, thank you.",
      "I am busy today.", "Are you free now?", "Are you ready?", "She is very happy.", "I am tired after work.",
    ],
    q: [
      ["He ___ not at home.", ["am", "is", "are"], 1, "he + is + not।"],
      ["___ you busy now?", ["Is", "Am", "Are"], 2, "you-এর প্রশ্নে Are আগে বসে।"],
      ["\"Is she your sister?\" — \"Yes, she ___.\"", ["is", "are", "does"], 0, "ছোট উত্তর: Yes, she is।"],
      ["কোনটা ঠিক?", ["I not am tired.", "I am not tired.", "I am tired not."], 1, "not বসে am-এর পরে।"],
    ],
    tr: ["আপনি কি ব্যস্ত?", ["Are you busy?"]],
    more: { sound: "f-p", pack: "feelings", chat: "about-you" },
  },
  3: {
    ex: [
      "My father is a farmer.", "My mother cooks very well.", "I have one brother.", "My sister is a doctor.", "Her husband works in a bank.",
      "His wife is a teacher.", "Their son is five years old.", "I have a daughter.", "My parents live in a village.", "The children are at school.",
    ],
    q: [
      ["She ___ two sons.", ["have", "has", "is"], 1, "she-এর সাথে has।"],
      ["They ___ a big house.", ["has", "have", "are"], 1, "they-এর সাথে have।"],
      ["My brother ___ a motorbike.", ["have", "has", "having"], 1, "একজন মানুষ (he) → has।"],
      ["\"আমার দুই বোন আছে\" — কোনটা?", ["I have two sisters.", "I has two sisters.", "My two sisters have."], 0, "I + have।"],
    ],
    tr: ["তার একটা গাড়ি আছে।", ["He has a car.", "She has a car."]],
    more: { sound: "w-v", pack: "daily-actions", chat: "about-you" },
  },
  4: {
    ex: [
      "Today is Monday.", "Tomorrow is a holiday.", "Yesterday was Friday.", "I work six days a week.", "My salary comes every month.",
      "This year is very busy for me.", "I study for one hour.", "Please wait a minute.", "I get up early.", "He is often late.",
    ],
    q: [
      ["She ___ in a bank.", ["work", "works", "working"], 1, "she + verb-এর সাথে s।"],
      ["I ___ tea every morning.", ["drink", "drinks", "drinking"], 0, "I-এর সাথে verb-এ s নেই।"],
      ["He ___ TV at night.", ["watch", "watchs", "watches"], 2, "ch দিয়ে শেষ হলে es: watches।"],
      ["My mother ___ dinner.", ["cook", "cooks", "is cook"], 1, "my mother = she → cooks।"],
    ],
    tr: ["সে প্রতিদিন অফিসে যায়।", ["He goes to the office every day.", "She goes to the office every day.", "He goes to office every day.", "She goes to office every day."]],
    more: { sound: "z-s", pack: "daily-actions", chat: "daily-routine" },
  },
  5: {
    ex: [
      "I wake up at six.", "I take a shower every morning.", "I get dressed quickly.", "We have breakfast together.", "I leave home at eight.",
      "I reach the office at nine.", "I come back at seven.", "I have lunch at one.", "We eat dinner at ten.", "My routine is very busy.",
    ],
    q: [
      ["He ___ eat beef.", ["don't", "doesn't", "not"], 1, "he-এর সাথে doesn't।"],
      ["___ you drink tea?", ["Does", "Do", "Are"], 1, "you-এর প্রশ্নে Do।"],
      ["Does she ___ in Dhaka?", ["live", "lives", "living"], 0, "does থাকলে verb-এ s বসে না।"],
      ["I ___ like coffee.", ["doesn't", "don't", "am not"], 1, "I-এর সাথে don't।"],
    ],
    tr: ["আমি সকালের নাস্তা খাই না।", ["I don't have breakfast.", "I do not have breakfast.", "I don't eat breakfast.", "I do not eat breakfast."]],
    more: { sound: "s-sh", pack: "kitchen", chat: "daily-routine" },
  },
  6: {
    ex: [
      "I always brush my teeth at night.", "She usually takes the bus.", "We often eat fish.", "I sometimes watch a movie.", "He rarely gets angry.",
      "I never smoke.", "I read the news every day.", "I go to the market once a week.", "I call my mother twice a day.", "We visit my village on the weekend.",
    ],
    q: [
      ["কোনটা ঠিক?", ["I go always to work by bus.", "I always go to work by bus.", "Always I go to work by bus."], 1, "always বসে verb-এর আগে।"],
      ["She is ___ late.", ["never", "nevers", "not never"], 0, "be-verb-এর পরে: is never।"],
      ["\"কখনো কখনো\" মানে:", ["always", "sometimes", "never"], 1, "sometimes = কখনো কখনো।"],
      ["He ___ plays cricket on Friday.", ["usually", "usual", "use"], 0, "usually = সাধারণত।"],
    ],
    tr: ["আমি কখনো দেরি করি না।", ["I am never late.", "I'm never late.", "I never come late."]],
    more: { sound: "i-ee", pack: "sports-hobbies", chat: "daily-routine" },
  },
  8: {
    ex: [
      "My house is near the river.", "There are three rooms in my flat.", "The kitchen is small.", "There is a bathroom next to my room.", "My bed is very comfortable.",
      "There is a table in the room.", "Please take a chair.", "Close the door, please.", "Open the window.", "The fan doesn't work.",
    ],
    q: [
      ["There ___ a bank near my house.", ["is", "are", "am"], 0, "একটা জিনিস → There is।"],
      ["There ___ two chairs in the room.", ["is", "are", "has"], 1, "একাধিক → There are।"],
      ["I have ___ umbrella.", ["a", "an", "the"], 1, "স্বরধ্বনির আগে an।"],
      ["Please close ___ door.", ["a", "an", "the"], 2, "নির্দিষ্ট দরজা → the।"],
    ],
    tr: ["আমার ঘরে একটা পাখা আছে।", ["There is a fan in my room.", "My room has a fan.", "I have a fan in my room."]],
    more: { sound: "a-e", pack: "house-chores", chat: "hometown" },
  },
  9: {
    ex: [
      "We eat rice every day.", "I like river fish.", "He doesn't eat meat.", "Vegetables are good for health.", "I eat an egg for breakfast.",
      "She buys bread from the shop.", "Would you like some tea?", "Please drink more water.", "I eat fruit in the evening.", "Biryani is my favourite food.",
    ],
    q: [
      ["___ do you live?", ["What", "Where", "Who"], 1, "কোথায় = Where।"],
      ["___ does she work?", ["Where", "Who", "Whose"], 0, "Where does she work? = সে কোথায় কাজ করে?"],
      ["What ___ you eat for lunch?", ["do", "does", "are"], 0, "you → do।"],
      ["___ is your favourite food?", ["What", "When", "Where"], 0, "কী = What।"],
    ],
    tr: ["তুমি কখন রাতের খাবার খাও?", ["When do you have dinner?", "When do you eat dinner?", "What time do you have dinner?", "What time do you eat dinner?"]],
    more: { sound: "u-a", pack: "kitchen", chat: "food" },
  },
  10: {
    ex: [
      "My boss is very kind.", "My colleague is helping me.", "The manager is in a meeting.", "Our team is working hard.", "The meeting is at ten.",
      "My salary is not very high.", "I am doing an important task.", "The deadline is tomorrow.", "She is writing a report.", "The customer is waiting.",
    ],
    q: [
      ["I ___ working now.", ["am", "is", "are"], 0, "I am + verb-ing।"],
      ["They are ___ a meeting.", ["have", "having", "has"], 1, "are + verb-ing → having।"],
      ["She ___ a report now.", ["writes", "is writing", "writing"], 1, "এখন চলছে → is writing।"],
      ["Look! It ___.", ["rains", "is raining", "rain"], 1, "এই মুহূর্তে → is raining।"],
    ],
    tr: ["আমি এখন একটা রিপোর্ট লিখছি।", ["I am writing a report now.", "I'm writing a report now.", "I am writing a report.", "I'm writing a report."]],
    more: { sound: "th-think", pack: "jobs", chat: "daily-routine" },
  },
  11: {
    ex: [
      "I feel sad today.", "My boss is angry.", "She is sick, so she is at home.", "I am worried about my exam.", "The children are excited.",
      "I am bored at home.", "I feel nervous before an interview.", "He is afraid of dogs.", "Please stay calm.", "She is upset with me.",
    ],
    q: [
      ["I usually ___ tea, but now I am drinking coffee.", ["drink", "am drinking", "drinks"], 0, "usually → present simple।"],
      ["Listen! The baby ___.", ["cries", "is crying", "cry"], 1, "এখন ঘটছে → continuous।"],
      ["He ___ to the gym every day.", ["goes", "is going", "go"], 0, "every day → present simple।"],
      ["Right now, we ___ lunch.", ["have", "are having", "has"], 1, "right now → continuous।"],
    ],
    tr: ["সে আজ খুব চিন্তিত।", ["He is very worried today.", "She is very worried today.", "He's very worried today.", "She's very worried today."]],
    more: { sound: "th-this", pack: "feelings", chat: "hobbies" },
  },
  12: {
    ex: [
      "My head hurts.", "Something is in my eye.", "Wash your hands.", "My leg is very sore.", "My stomach hurts.",
      "I have a pain in my back.", "He has a high fever.", "I have a bad cough.", "Take this medicine after food.", "I need a doctor.",
    ],
    q: [
      ["She ___ speak English.", ["can", "cans", "can to"], 0, "can-এর পরে verb-এর মূল রূপ, s বা to নয়।"],
      ["___ you help me?", ["Can", "Do can", "Are"], 0, "প্রশ্নে Can আগে বসে।"],
      ["I can't ___ today.", ["come", "comes", "coming"], 0, "can't + verb-এর মূল রূপ।"],
      ["\"আমি সাঁতার কাটতে পারি না\":", ["I can't swim.", "I don't can swim.", "I not can swim."], 0, "না-বাচক: can't।"],
    ],
    tr: ["আমি গাড়ি চালাতে পারি।", ["I can drive.", "I can drive a car."]],
    more: { sound: "s-endings", pack: "health", chat: "doctor" },
  },
  13: {
    ex: [
      "The market is near my house.", "The hospital is on the main road.", "Is there a bank near here?", "The shop is closed today.", "The station is near the bridge.",
      "My office is far from home.", "Turn left at the corner.", "Turn right after the mosque.", "The pharmacy is next to the bank.", "The bus stops in front of the school.",
    ],
    q: [
      ["The book is ___ the table.", ["on", "at", "in"], 0, "উপরে → on।"],
      ["I live ___ Dhaka.", ["at", "in", "on"], 1, "শহর/দেশ → in।"],
      ["The shop is ___ to the bank.", ["near", "next", "front"], 1, "next to = পাশে।"],
      ["\"সোজা যান\":", ["Go straight.", "Go right.", "Turn straight."], 0, "Go straight = সোজা যান।"],
    ],
    tr: ["ব্যাংকটা হাসপাতালের পাশে।", ["The bank is next to the hospital."]],
    more: { sound: "a-e", pack: "in-the-city", chat: "shop" },
  },
  15: {
    ex: [
      "What is the price of this shirt?", "This phone is very cheap.", "That bag is too expensive.", "Can I pay by card?", "I only have cash.",
      "Here is your change.", "Is there a discount?", "Do you have a bigger size?", "I don't like this colour.", "Please give me the receipt.",
    ],
    q: [
      ["How ___ is this bag?", ["many", "much", "more"], 1, "দাম জিজ্ঞেস → How much।"],
      ["How ___ brothers do you have?", ["much", "many", "any"], 1, "গোনা যায় → How many।"],
      ["I want ___ eggs.", ["some", "any", "a"], 0, "হ্যাঁ-বাচক বাক্যে some।"],
      ["Do you have ___ milk?", ["some", "any", "many"], 1, "প্রশ্নে any।"],
    ],
    tr: ["এটার দাম কত?", ["How much is this?", "How much is it?", "What is the price of this?", "What's the price of this?"]],
    more: { sound: "s-endings", pack: "money-shopping", chat: "shop" },
  },
};
