// The books this course is arranged after. Only the ORDER and COVERAGE of
// topics follow them: every explanation, example and question on the site is
// written for the site.
//
// kind "syllabus": its contents page was compared with the chapters, so
// chapters cite its units. kind "further": recommended reading only, no units
// cited. `unitBn` is the word before the numbers.

const S = "syllabus";
const F = "further";

export const references = [
  { id: "et", kind: S, bd: true, title: "English Therapy", by: "Saiful Islam", unitBn: "অধ্যায়", whyBn: "বাংলায় বোঝানো grammar আর spoken: কোন বিষয়ের পরে কোনটা, তার মূল ধারণা।" },
  { id: "fantasy", kind: F, bd: true, title: "English Fantasy", by: "Asadul Islam Rajon", whyBn: "বাস্তব দৃশ্য, সংলাপের কাঠামো আর মনে রাখার কৌশল দিয়ে শেখানোর ধারণা। বইটার শুধু প্রচ্ছদ আর প্রকাশকের বিবরণ দেখা হয়েছে, ভেতরের কিছু নেওয়া হয়নি।" },
  { id: "ghore", kind: F, bd: true, title: "ঘরে বসে Spoken English", by: "Munzereen Shahid", whyBn: "রোজকার পরিস্থিতির ছোট ছোট spoken বাক্য।" },
  { id: "vocabbd", kind: F, bd: true, title: "সবার জন্য Vocabulary", by: "Munzereen Shahid", whyBn: "বিষয় ধরে শব্দ শেখা।" },
  { id: "passage", kind: F, bd: true, title: "A Passage to the English Language", by: "S. M. Zakir Hussain", whyBn: "যাঁরা grammar গভীরে বুঝতে চান তাঁদের জন্য।" },
  { id: "eft", kind: F, bd: true, title: "English For Today", by: "NCTB", whyBn: "স্কুলের বই; পড়ার অনুচ্ছেদ আর সাথের কাজগুলো এখনও কাজে লাগে।" },
  { id: "pcdas", kind: F, title: "Applied English Grammar & Composition", by: "P. C. Das", whyBn: "স্কুল-কলেজের grammar আর রচনার পরিচিত বই।" },

  { id: "egiu", kind: S, title: "Essential Grammar in Use (4th ed.)", by: "Raymond Murphy", unitBn: "Unit", whyBn: "শুরুর ধাপের grammar কোনটার পরে কোনটা।" },
  { id: "egu", kind: S, title: "English Grammar in Use (5th ed.)", by: "Raymond Murphy", unitBn: "Unit", whyBn: "মাঝারি ধাপের grammar।" },
  { id: "agu", kind: S, title: "Advanced Grammar in Use (3rd ed.)", by: "Martin Hewings", unitBn: "Unit", whyBn: "উন্নত ধাপের grammar।" },
  { id: "pronel", kind: S, title: "English Pronunciation in Use Elementary", by: "Jonathan Marks", unitBn: "Unit", whyBn: "শুরুর উচ্চারণ।" },
  { id: "pronint", kind: S, title: "English Pronunciation in Use Intermediate", by: "Mark Hancock", unitBn: "Unit", whyBn: "জোর, সুর আর শব্দ জোড়া।" },
  { id: "ship", kind: S, title: "Ship or Sheep?", by: "Ann Baker", unitBn: "Unit", whyBn: "কাছাকাছি শোনায় এমন ধ্বনির জোড়া।" },
  { id: "vocel", kind: S, title: "English Vocabulary in Use Elementary", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "প্রথম শব্দগুলো বিষয় ধরে।" },
  { id: "vocint", kind: S, title: "English Vocabulary in Use Pre-intermediate & Intermediate", by: "Stuart Redman", unitBn: "Unit", whyBn: "রোজকার ও কাজের শব্দ।" },
  { id: "vocup", kind: S, title: "English Vocabulary in Use Upper-intermediate", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "মত, কাজ আর সমাজের শব্দ।" },
  { id: "vocadv", kind: S, title: "English Vocabulary in Use Advanced (3rd ed.)", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "সূক্ষ্ম ও আনুষ্ঠানিক শব্দ।" },
  { id: "colint", kind: S, title: "English Collocations in Use Intermediate", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "কোন শব্দ কার সাথে বসে।" },
  { id: "pvint", kind: S, title: "English Phrasal Verbs in Use Intermediate", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "phrasal verb বিষয় ধরে।" },
  { id: "idint", kind: S, title: "English Idioms in Use Intermediate", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "প্রচলিত বাগধারা।" },
  { id: "acad", kind: S, title: "Academic Vocabulary in Use", by: "Michael McCarthy & Felicity O'Dell", unitBn: "Unit", whyBn: "পড়াশোনা ও গবেষণার ইংরেজি।" },

  { id: "swan", kind: F, title: "Practical English Usage", by: "Michael Swan", whyBn: "কোনো নিয়ম নিয়ে সন্দেহ হলে খুলে দেখার বই।" },
  { id: "learner", kind: F, title: "Learner English", by: "Michael Swan & Bernard Smith", whyBn: "বাংলাভাষীরা ইংরেজিতে সাধারণত কোথায় ভুল করেন।" },
  { id: "fitikides", kind: F, title: "Common Mistakes in English", by: "T. J. Fitikides", whyBn: "ছোট ছোট ভুল আর তার ঠিক রূপ।" },
  { id: "thomson", kind: F, title: "A Practical English Grammar", by: "A. J. Thomson & A. V. Martinet", whyBn: "পুরোনো কিন্তু পূর্ণাঙ্গ grammar।" },
  { id: "wren", kind: F, title: "High School English Grammar & Composition", by: "Wren & Martin", whyBn: "উপমহাদেশের চেনা grammar বই।" },
  { id: "collins", kind: F, title: "Practical Everyday English", by: "Steven Collins", whyBn: "স্বাভাবিক শোনানো রোজকার ইংরেজি।" },
  { id: "wpme", kind: F, title: "Word Power Made Easy", by: "Norman Lewis", whyBn: "শব্দের মূল ধরে শব্দ বাড়ানো।" },
  { id: "strunk", kind: F, title: "The Elements of Style", by: "William Strunk Jr. & E. B. White", whyBn: "কম কথায় পরিষ্কার লেখা।" },
  { id: "zinsser", kind: F, title: "On Writing Well", by: "William Zinsser", whyBn: "সহজ, মানুষের মতো গদ্য লেখা।" },
];

export const referenceById = new Map(references.map((r) => [r.id, r]));
