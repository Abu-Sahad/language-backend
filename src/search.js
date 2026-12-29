// Site-wide search: lessons, library pages, words and ready-made phrases,
// in English or Bangla. GET /api/search?q=...

import express from "express";
import { chapters } from "./data/chapters.js";
import { chatTopics } from "./data/chatTopics.js";
import { conversations } from "./data/conversations.js";
import { placeOf } from "./data/course.js";
import { days } from "./data/curriculum.js";
import { grammar } from "./data/grammar.js";
import { phraseGroups } from "./data/phrases.js";
import { stories } from "./data/reading.js";
import { listening } from "./data/listening.js";
import { sounds } from "./data/sounds.js";
import { wordPacks } from "./data/wordPacks.js";
import { dictionary, verbPast } from "./library.js";

export const search = express.Router();

/** Pages of the site that are worth finding by name. */
const PAGES = [
  ["🏠", "Home", "হোম", "/"],
  ["▶", "Today's session", "আজকের সেশন: এক বোতামে পুরো দিনের পড়া", "/session"],
  ["📖", "Course · contents", "কোর্সের সূচিপত্র: সব অধ্যায়, শূন্য থেকে C1", "/levels"],
  ["🎯", "Level test", "লেভেল টেস্ট: কোথা থেকে শুরু করবেন", "/level-test"],
  ["📗", "Books: Essential Grammar in Use, Vocabulary in Use, Pronunciation in Use", "বই ধরে পড়ুন: কোন Unit এখানে কোন পাঠে, আর এর পরে কোন বই", "/books"],
  ["🧭", "Placement test", "ছোট টেস্ট: কোন অধ্যায় থেকে শুরু", "/placement"],
  ["🔁", "Review words", "শব্দ রিভিশন", "/review"],
  ["🎯", "Practice", "অনুশীলন: সব টুল: কথা বলা, রিভিশন, বাক্য সাজাও, শুনে লেখো", "/practice"],
  ["🆕", "Daily words", "আজকের শব্দ: পাঠের নতুন শব্দ, মনে করে বলা পর্যন্ত", "/daily-words"],
  ["🎯", "Smart practice", "স্মার্ট grammar অনুশীলন", "/smart-practice"],
  ["🧩", "Skills map", "দক্ষতার মানচিত্র", "/skills"],
  ["👩‍🏫", "AI teacher class", "AI শিক্ষকের লাইভ ক্লাস: বাংলায় বুঝিয়ে মুখে অনুশীলন", "/teacher"],
  ["📞", "AI speaking partner", "AI স্পিকিং পার্টনার: মুখে কথা বলা", "/partner"],
  ["💬", "Chatbot", "চ্যাটবট", "/chat"],
  ["🎭", "Role-play", "বাস্তব পরিস্থিতি অনুশীলন (AI)", "/chat"],
  ["✍️", "Journal", "ইংরেজি ডায়েরি: লেখা", "/journal"],
  ["📕", "Mistakes notebook", "ভুলের খাতা: আমার ভুল ও সংশোধন", "/mistakes"],
  ["🔤", "Basics A–Z", "শুরুর পাঠ: বর্ণমালা, phonics, সংখ্যা, সময়", "/chapter/1"],
  ["🧠", "Grammar library", "Grammar লাইব্রেরি", "/grammar"],
  ["📖", "Stories", "ছোট গল্প: পড়া", "/reading"],
  ["🎧", "Listening", "শুনে বোঝা: listening", "/listening"],
  ["🎭", "Conversations", "কথোপকথন", "/conversations"],
  ["🗣️", "Phrasebook", "দরকারি বাক্য", "/phrases"],
  ["📕", "Dictionary", "শব্দভান্ডার (ডিকশনারি)", "/words"],
  ["🗂️", "Word packs", "শব্দের প্যাক", "/vocab"],
  ["🎙️", "Pronunciation", "উচ্চারণ অনুশীলন", "/sounds"],
  ["🧰", "Starter Kit", "Starter Kit: ১০০ verb", "/starter"],
  ["💡", "Tips & common mistakes", "শেখার টিপস ও সাধারণ ভুল", "/learn"],
  ["❓", "Guide · how to use the site", "গাইড: সাইট কীভাবে ব্যবহার করবেন, রোজকার রুটিন", "/guide"],
  ["📊", "Dashboard", "ড্যাশবোর্ড: আমার অগ্রগতি", "/dashboard"],
  ["🏆", "Certificate", "সার্টিফিকেট", "/certificate"],
].map(([icon, title, titleBn, href]) => ({ kind: "page", icon, title, titleBn, href }));

const LESSONS = [
  ...chapters.map((c) => ({ kind: "chapter", icon: c.icon, title: `Chapter ${c.n}: ${c.title}`, titleBn: `অধ্যায় ${c.n.toLocaleString("bn-BD")}: ${c.titleBn}`, href: `/chapter/${c.n}` })),
  ...days.map((d) => ({ kind: "day", icon: "📘", title: `Lesson ${d.day}: ${d.title}`, titleBn: `পাঠ ${d.day.toLocaleString("bn-BD")}: ${d.titleBn}`, href: placeOf("plan", d.day).href })),
  ...grammar.map((g) => ({ kind: "grammar", icon: "🧠", title: g.title, titleBn: g.titleBn, href: placeOf("grammar", g.slug).href })),
  ...stories.map((s) => ({ kind: "story", icon: s.icon ?? "📖", title: s.title, titleBn: s.titleBn, href: placeOf("reading", s.slug).href })),
  ...listening.map((x) => ({ kind: "listening", icon: x.icon ?? "🎧", title: x.title, titleBn: `${x.titleBn} (${x.level})`, href: placeOf("listening", x.id).href })),
  ...conversations.map((c) => ({ kind: "conversation", icon: c.icon ?? "🎭", title: c.title, titleBn: c.titleBn, href: placeOf("conversation", c.slug).href })),
  ...sounds.map((s) => ({ kind: "sound", icon: s.icon ?? "🎙️", title: s.title, titleBn: s.titleBn, href: placeOf("sounds", s.id).href })),
  ...wordPacks.map((p) => ({ kind: "pack", icon: p.icon ?? "🗂️", title: p.title, titleBn: `${p.titleBn} (${p.level})`, href: placeOf("words", p.id).href })),
  ...phraseGroups.map((g) => ({ kind: "phrases", icon: g.icon ?? "🗨️", title: g.title, titleBn: g.titleBn, href: `/phrases#pg-${g.id}` })),
  ...chatTopics.map((t) => ({ kind: "chat", icon: t.icon ?? "💬", title: `Chat: ${t.title}`, titleBn: t.titleBn, href: `/chat?topic=${t.id}` })),
  ...PAGES,
];

const PHRASES = phraseGroups.flatMap((g) => g.phrases.map(([en, bn]) => ({ en, bn, group: g.titleBn, href: `/phrases#pg-${g.id}` })));

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFC").trim();

/** 3 = exact, 2 = starts with, 1 = a word starts with, 0.5 = contains, 0 = no match. */
function score(text, q) {
  const t = norm(text);
  if (!t || !q) return 0;
  if (t === q) return 3;
  if (t.startsWith(q)) return 2;
  if (t.split(/[\s:—()/,.-]+/).some((w) => w.startsWith(q))) return 1;
  return t.includes(q) ? 0.5 : 0;
}

function top(list, scoreOf, n) {
  return list
    .map((x) => [x, scoreOf(x)])
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([x]) => x);
}

/** An English word without its ending, so "freelance" also finds "Freelancing". */
const stem = (q) => (/^[a-z ]{6,}$/.test(q) ? q.replace(/(ings?|ers?|ed|es|e|s)$/, "") : q);

function find(q) {
  const short = q.length < 3; // one or two letters: only matches at the start
  const near = stem(q);
  /** Words with the same beginning count too, but always after the word itself. */
  const rate = (text) => {
    const s = score(text, q);
    if (s) return short && s < 1 ? 0 : s;
    const n = near === q ? 0 : score(text, near);
    return n < 1 ? 0 : n * 0.1;
  };
  const lessons = top(LESSONS, (l) => Math.max(rate(l.title), rate(l.titleBn)), 8);
  const words = top(dictionary, (w) => Math.max(rate(w.en) * 1.2, rate(w.bn)), 8).map((w) => ({
    en: w.en,
    bn: w.bn,
    tags: w.tags,
    day: w.day,
    past: verbPast.get(w.en.toLowerCase()) ?? null,
  }));
  const phrases = short ? [] : top(PHRASES, (p) => Math.max(rate(p.en), rate(p.bn)), 6);
  return { lessons, words, phrases };
}

search.get("/search", (req, res) => {
  const q = norm(req.query.q).slice(0, 60);
  if (!q) return res.json({ q, lessons: [], words: [], phrases: [] });
  res.json({ q, ...find(q) });
});
