// Practice questions for the core beginner topics (grammarCore.js), for Smart
// Practice. Each: [question, options, answer index, why (Bangla)]. Written for
// this site; the mistakes they target are the typical ones of Bengali speakers.

export const practiceCore = {
  "this-that": [
    ["___ is my office. (হাতের কাছে)", ["This", "These", "Those"], 0, "কাছে, একটা: this।"],
    ["Are ___ your keys over there?", ["this", "that", "those"], 2, "দূরে, অনেকগুলো (keys): those।"],
    ["These books ___ very old.", ["is", "are", "am"], 1, "these (অনেকগুলো) + are।"],
    ["\"এই শার্টটা কত?\"", ["How much is these shirt?", "How much is this shirt?", "How much is that shirts?"], 1, "একটা শার্ট, কাছে: this shirt।"],
    ["I bought a new phone. ___ is very fast.", ["This", "It", "That"], 1, "আগে বলা জিনিসের কথা আবার: it।"],
  ],
  possessives: [
    ["\"আমার বাবার নাম করিম।\"", ["My father name is Karim.", "My father's name is Karim.", "Name of my father is Karim."], 1, "মানুষের পরে 's: my father's name।"],
    ["Is this phone ___? (তোমার)", ["your", "yours", "you"], 1, "জিনিসের নাম পরে না থাকলে yours।"],
    ["The dog is eating ___ food.", ["it's", "its", "it"], 1, "এর = its (it's = it is)।"],
    ["___ idea was this?", ["Whose", "Who", "Who's"], 0, "কার: whose।"],
    ["My parents' house ___ in Rajshahi.", ["are", "is", "have"], 1, "house একটা: is। parents' মানে বাবা-মায়ের।"],
  ],
  "there-is-are": [
    ["There ___ a lot of traffic today.", ["are", "is", "have"], 1, "traffic uncountable, তাই there is।"],
    ["\"রুমে কেউ নেই।\"", ["There isn't anyone in the room.", "Have no one in the room.", "In the room has nobody."], 0, "কোথাও কিছু নেই: There isn't anyone…"],
    ["___ any shops near your house?", ["Is there", "Are there", "There are"], 1, "shops বহুবচন, প্রশ্ন: Are there…?"],
    ["Is there a lift in this building? — No, ___.", ["there isn't", "it hasn't", "there aren't"], 0, "প্রশ্ন Is there…? হলে ছোট উত্তর: No, there isn't।"],
    ["\"আমাদের গ্রামে একটা স্কুল আছে।\"", ["There is a school in our village.", "Have a school in our village.", "In our village have a school."], 0, "কোথাও কিছু আছে: There is …; \"Have a school…\" বাংলা থেকে আক্ষরিক অনুবাদ, ভুল।"],
  ],
  "adjectives-adverbs": [
    ["He is a ___ worker. He works ___.", ["hard / hard", "hardly / hard", "hard / hardly"], 0, "hard adjective আর adverb দুটোই। hardly মানে \"প্রায় না\"!"],
    ["I was ___ in the lecture.", ["interesting", "interested", "interest"], 1, "নিজের অনুভূতি: -ed (interested)।"],
    ["Please speak ___. I can't hear you.", ["loud", "loudly", "louder"], 1, "কীভাবে বলবেন (speak): adverb loudly।"],
    ["The news was really ___.", ["shocking", "shocked", "shock"], 0, "খবরটা অনুভূতি তৈরি করে: -ing (shocking)।"],
    ["She did ___ in the exam.", ["good", "well", "goodly"], 1, "কাজটা কেমন হলো (did): well।"],
  ],
  imperatives: [
    ["\"দেরি করো না।\"", ["Don't late.", "Don't be late.", "Not be late."], 1, "be-এর না-রূপ: Don't be …"],
    ["___ go to the park this evening.", ["Let's", "Let", "Lets to"], 0, "প্রস্তাব: Let's + verb।"],
    ["\"দয়া করে এখানে লিখুন।\"", ["Please you write here.", "Please write here.", "Please writing here."], 1, "নির্দেশে subject লাগে না: Please write here।"],
    ["Let's ___ a taxi.", ["take", "to take", "taking"], 0, "Let's-এর পরে verb-এর মূল রূপ।"],
    ["\"চলো এখন খাওয়া বাদ দিই।\"", ["Let's not eat now.", "Let's don't eat now.", "Don't let's eating now."], 0, "না করার প্রস্তাব: Let's not + verb।"],
  ],
  "something-anything": [
    ["There is ___ in my eye.", ["something", "anything", "nothing of"], 0, "হ্যাঁ-বাক্য: something।"],
    ["I looked everywhere, but I couldn't find it ___.", ["somewhere", "anywhere", "nowhere"], 1, "না-বাক্যে (couldn't) any-: anywhere।"],
    ["___ knows the answer. (কেউই না)", ["Anyone", "No one", "Someone doesn't"], 1, "কেউই না: no one (আলাদা not লাগে না)।"],
    ["\"তুমি কি কিছু শুনতে পাচ্ছ?\"", ["Can you hear anything?", "Can you hear nothing?", "Can you hear something nothing?"], 0, "প্রশ্নে any-: anything।"],
    ["\"আমি কাউকে চিনি না।\"", ["I don't know nobody.", "I don't know anybody.", "I know anybody."], 1, "একটাই না: don't + anybody।"],
  ],
  "subject-questions": [
    ["Who ___ the phone? — My mother answered it.", ["answered", "did answer", "did answered"], 0, "উত্তরে my mother কর্তা: Who answered…?"],
    ["Who ___ at the party? — I met Sumi.", ["met you", "did you meet", "you met"], 1, "Sumi কর্ম: Who did you meet?"],
    ["What ___ to your car?", ["did happen", "happened", "happens did"], 1, "What কর্তা: What happened…?"],
    ["Who ___ here? (কে এখানে থাকে?)", ["live", "lives", "does live"], 1, "কর্তা-প্রশ্ন, present: who + verb-s।"],
    ["What ___ you buy?", ["did", "do did", "bought"], 0, "What কর্ম: What did you buy?"],
  ],
  "would-like": [
    ["Would you like ___ coffee?", ["some", "any", "to some"], 0, "অফারে some: Would you like some …?"],
    ["I'd like ___ about the job.", ["ask", "to ask", "asking"], 1, "I'd like-এর পরে to + verb বসে।"],
    ["\"Do you like fish?\" মানে:", ["মাছ নেবেন?", "মাছ খেতে ভালোবাসেন?", "মাছ আছে?"], 1, "Do you like = সাধারণ পছন্দ। Would you like = এখন নেবেন?"],
    ["অফিসে ভদ্রভাবে:", ["I want leave tomorrow.", "I'd like to take leave tomorrow.", "Give me leave tomorrow."], 1, "ভদ্র চাওয়া: I'd like to …"],
    ["Would you like to come with us? — ___", ["Yes, I'd love to.", "Yes, I like.", "Yes, I would like come."], 0, "দাওয়াতের সুন্দর উত্তর: Yes, I'd love to।"],
  ],
  "so-neither": [
    ["Can you cook? — Yes, I ___.", ["do", "can", "am"], 1, "Can-প্রশ্ন → Yes, I can।"],
    ["I went to Cox's Bazar last year. — So ___ I.", ["do", "did", "was"], 1, "past (went), হ্যাঁ: So did I।"],
    ["Is she your sister? — No, she ___.", ["doesn't", "isn't", "not"], 1, "Is-প্রশ্ন → No, she isn't।"],
    ["I can't drive. — ___", ["Neither can I.", "So can I.", "Me too can't."], 0, "না-কথায়: Neither can I।"],
    ["Did you see the match? — No, I ___.", ["didn't", "don't", "wasn't"], 0, "Did-প্রশ্ন → No, I didn't।"],
  ],
  "all-every-each": [
    ["___ the children are playing outside.", ["Every", "All", "Each"], 1, "বহুবচন (children) + are: all।"],
    ["Every room ___ air conditioning.", ["have", "has", "are"], 1, "every + একবচন verb: has।"],
    ["He worked ___ day yesterday. (সারা দিন)", ["every", "all", "each"], 1, "সারা দিন = all day।"],
    ["The teacher talked to ___ student one by one.", ["each", "all", "both"], 0, "আলাদা আলাদা করে প্রত্যেককে: each।"],
    ["I have two jobs. ___ of them are hard.", ["All", "Both", "Every"], 1, "দুটো জিনিস: both।"],
  ],
  "time-prepositions": [
    ["The office is open ___ 5 pm.", ["until", "since", "for"], 0, "কখন পর্যন্ত: until।"],
    ["I met him three days ___.", ["before", "ago", "since"], 1, "এখন থেকে কত আগে: ago।"],
    ["We have been friends ___ childhood.", ["for", "since", "during"], 1, "শুরুর সময় (childhood): since।"],
    ["My phone rang ___ the meeting.", ["during", "for", "since"], 0, "ঘটনা চলাকালীন: during।"],
    ["\"আমি এক ঘণ্টা ধরে অপেক্ষা করছি।\"", ["I am waiting since one hour.", "I have been waiting for an hour.", "I wait before one hour."], 1, "কতক্ষণ ধরে: for an hour (present perfect continuous)।"],
  ],
  "make-do-take": [
    ["Can you ___ me a favour?", ["make", "do", "take"], 1, "উপকার করা: do someone a favour।"],
    ["Let's ___ a short break.", ["take", "make", "do"], 0, "বিরতি নেওয়া: take a break।"],
    ["Don't ___ so much noise!", ["do", "make", "have"], 1, "শব্দ করা: make noise।"],
    ["I ___ a shower every morning.", ["make", "have", "do"], 1, "গোসল করা: have/take a shower।"],
    ["\"আমি আগামী মাসে পরীক্ষা দেব।\"", ["I will give an exam next month.", "I will take an exam next month.", "I will make an exam next month."], 1, "পরীক্ষা দেওয়া = take (sit) an exam; give an exam মানে পরীক্ষা নেওয়া।"],
  ],
};
