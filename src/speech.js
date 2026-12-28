// Speech recognition and pronunciation checking with Whisper (on Groq).
//
// POST /api/speech/transcribe  raw audio body → what was said, with word times.
//   Used where the browser has no speech recognition (Firefox, the Facebook
//   in-app browser…) or when the learner picks "AI listening", which copes
//   better with a Bangladeshi accent than the browser's recognizer.
// POST /api/speech/assess      raw audio body + ?target=sentence → scores:
//   accuracy (which words came through), fluency (speed and pauses) and
//   clarity (how sure the model was), each word marked, with Bangla tips.
//
// POST /api/speech/event       { userId, src, text, seconds } → logs what the
//   browser's own recognizer heard (no audio), for the speaking analysis.
//
// Every English answer heard here is stored as a speech event (text, speed,
// pauses, fillers, clarity) for the speaking report (speaking.js).
// Audio never touches the disk; it goes straight to the API.

import express from "express";
import { env } from "node:process";
import { addSpeechEvent, recordSounds, soundStats } from "./db.js";
import { hardWords, learnerSounds, maybeRefitSounds, soundModelInfo } from "./soundModel.js";
import { HttpError, requireUser } from "./http.js";

export const speechRouter = express.Router();

const URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const MODEL = env.WHISPER_MODEL || "whisper-large-v3-turbo";
const MAX_BYTES = 4 * 1024 * 1024; // ≈ 2–4 minutes of compressed speech
const TYPES = /^audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|wave|aac|m4a|x-m4a|flac)\b/;

export const whisperEnabled = () => env.CHAT_AI !== "off" && env.SPEECH_AI !== "off" && Boolean(env.GROQ_API_KEY);

// The free Groq tier allows 20 requests a minute for the whole key, so each
// learner gets a share, and a busy minute answers 429 (the page then falls
// back to the browser's recognizer or asks to try again).
const PER_USER_MINUTE = 12;
const recent = new Map(); // userId → request times (ms)
function allow(userId) {
  const now = Date.now();
  const times = (recent.get(userId) ?? []).filter((t) => now - t < 60_000);
  if (times.length >= PER_USER_MINUTE) return false;
  times.push(now);
  recent.set(userId, times);
  return true;
}

const ext = (type) =>
  ({ webm: "webm", ogg: "ogg", mp4: "mp4", mpeg: "mp3", mp3: "mp3", wav: "wav", "x-wav": "wav", wave: "wav", aac: "aac", m4a: "m4a", "x-m4a": "m4a", flac: "flac" })[
    type.match(TYPES)?.[1]
  ] ?? "webm";

async function whisper(audio, type, { lang, prompt }) {
  const form = new FormData();
  form.append("file", new Blob([audio], { type }), `speech.${ext(type)}`);
  form.append("model", MODEL);
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "word");
  form.append("timestamp_granularities[]", "segment");
  form.append("temperature", "0");
  if (lang) form.append("language", lang);
  if (prompt) form.append("prompt", prompt.slice(0, 400));

  let res;
  try {
    res = await fetch(URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new HttpError(503, "AI শোনার সার্ভারে পৌঁছানো গেল না। আবার চেষ্টা করুন।");
  }
  if (res.status === 429) throw new HttpError(429, "এই মুহূর্তে AI অনেক ব্যস্ত। কয়েক সেকেন্ড পর আবার বলুন।");
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.warn(`whisper ${res.status}: ${body.slice(0, 200)}`);
    throw new HttpError(res.status === 400 ? 400 : 502, "রেকর্ডিংটা বোঝা গেল না। আরেকবার একটু জোরে বলুন।");
  }
  return res.json();
}

// Whisper "hears" these on silence or noise.
const HALLUCINATIONS = /^(thank you\.?|thanks for watching!?|you|bye\.?|\.+|subtitles by .*|ধন্যবাদ।?)$/i;

function shape(raw) {
  const segments = (raw.segments ?? []).filter((s) => s.no_speech_prob < 0.8);
  let text = segments.length || !raw.segments ? String(raw.text ?? "").trim() : "";
  if (HALLUCINATIONS.test(text)) text = "";
  const words = text
    ? (raw.words ?? []).map((w) => ({ word: String(w.word).trim(), start: round(w.start), end: round(w.end) })).filter((w) => w.word)
    : [];
  // avg_logprob ≈ -0.1 when the model is sure, around -1 when it guessed.
  const logprob = segments.length ? segments.reduce((a, s) => a + s.avg_logprob * (s.end - s.start || 1), 0) / segments.reduce((a, s) => a + (s.end - s.start || 1), 0) : -2;
  const confidence = clamp01((Math.exp(logprob) - 0.35) / (0.88 - 0.35));
  return { text, words, duration: round(raw.duration ?? 0), confidence: round(confidence) };
}

const round = (n) => Math.round(Number(n) * 100) / 100;
const clamp01 = (n) => Math.max(0, Math.min(1, n));

function readAudio(req) {
  const type = String(req.headers["content-type"] ?? "").toLowerCase();
  if (!TYPES.test(type)) throw new HttpError(415, "এই ধরনের অডিও চলে না (audio/webm, ogg, mp4 বা wav দিন)");
  if (!Buffer.isBuffer(req.body) || req.body.length < 1200) throw new HttpError(400, "রেকর্ডিং খুব ছোট। একটু সময় নিয়ে বলুন।");
  return { audio: req.body, type: type.split(";")[0] };
}

function guard(req) {
  if (!whisperEnabled()) throw new HttpError(503, "AI দিয়ে শোনা এখন বন্ধ আছে");
  const userId = requireUser(req.query.userId);
  if (!allow(userId)) throw new HttpError(429, "এক মিনিটে অনেকবার বলা হয়ে গেছে। একটু থেমে আবার বলুন।");
  return userId;
}

const raw = express.raw({ type: () => true, limit: MAX_BYTES });

speechRouter.get("/speech/status", (_req, res) => {
  res.json({ whisper: whisperEnabled(), model: whisperEnabled() ? MODEL : null });
});

speechRouter.post("/speech/transcribe", raw, async (req, res) => {
  const userId = guard(req);
  const { audio, type } = readAudio(req);
  const lang = req.query.lang === "bn" ? "bn" : "en";
  // A short hint about the conversation helps with names and topic words.
  const hint = typeof req.query.hint === "string" ? req.query.hint : "";
  const prompt = lang === "en" ? `An English learner from Bangladesh is speaking. ${hint}`.trim() : hint;
  const heard = shape(await whisper(audio, type, { lang, prompt }));
  if (lang === "en") logTalk(userId, srcOf(req.query.src), heard);
  res.json(heard);
});

// What the browser's recognizer heard; it gives no word timings, so the speed
// is a rough one from the time between speech start and the result.
speechRouter.post("/speech/event", (req, res) => {
  const body = req.body ?? {};
  const userId = requireUser(body.userId);
  const text = typeof body.text === "string" ? body.text.replace(/s+/g, " ").trim().slice(0, 600) : "";
  const seconds = Number(body.seconds);
  const n = tokens(text).length;
  if (n && !BANGLA_LETTERS.test(text)) {
    const ok = Number.isFinite(seconds) && seconds > 0.4 && seconds < 120;
    const wpm = ok && n >= 3 ? Math.round((n / seconds) * 60) : null;
    addSpeechEvent(userId, {
      src: srcOf(body.src),
      kind: "talk",
      engine: "browser",
      text,
      words: n,
      seconds: ok ? round(seconds) : 0,
      wpm: wpm && wpm >= 20 && wpm <= 260 ? wpm : null,
      ...talkCounts(text),
    });
  }
  res.status(204).end();
});

speechRouter.post("/speech/assess", raw, async (req, res) => {
  const userId = guard(req);
  const target = typeof req.query.target === "string" ? req.query.target.trim().slice(0, 300) : "";
  if (!tokens(target).length) throw new HttpError(400, "কোন বাক্যটা বলবেন সেটা দিন (target)");
  const { audio, type } = readAudio(req);
  // No prompt here: a hint with the sentence would make Whisper "hear" it
  // even when it was not said clearly.
  const heard = shape(await whisper(audio, type, { lang: "en" }));
  const result = assess(target, heard);
  if (heard.text) {
    recordSounds(userId, soundResults(result.words));
    maybeRefitSounds();
    const m = voiceMeasures(heard);
    addSpeechEvent(userId, {
      src: srcOf(req.query.src ?? "pron"),
      kind: "assess",
      engine: "ai",
      ...m,
      accuracy: result.scores.accuracy,
      fluency: result.scores.fluency,
      detail: {
        target,
        pausesAfter: m.detail.pausesAfter,
        wrong: result.words.filter((w) => w.status !== "ok").map((w) => w.word).slice(0, 8),
      },
    });
  }
  res.json(result);
});

// The learner's hard sounds, weakest first (by the pronunciation model, soundModel.js),
// with the words that went wrong and the words everyone finds hard for practice.
export function soundsFor(id) {
  const byId = new Map(SOUND_TAGS.map((t) => [t.sound, t]));
  const model = learnerSounds(id).sounds;
  const rows = soundStats(id)
    .filter((r) => byId.has(r.sound))
    .map((r) => {
      const t = byId.get(r.sound);
      const m = model.get(r.sound);
      const mastery = m ? Math.round(m.mastery * 100) : null;
      return {
        sound: r.sound,
        label: t.label,
        lesson: t.lesson,
        tries: r.tries,
        misses: r.misses,
        rate: r.tries ? Math.round((r.misses / r.tries) * 100) : 0,
        words: r.words,
        at: r.updatedAt,
        mastery,
        everyone: m ? Math.round(m.everyone * 100) : null,
        sure: !m ? "low" : m.sd < 0.45 ? "high" : m.sd < 0.7 ? "medium" : "low",
        practice: hardWords(r.sound, 5, r.words.map((w) => w.toLowerCase())),
      };
    })
    // The model's mastery, lowest first (it already weighs how many tries and how recent).
    .sort((a, b) => (a.mastery ?? 100) - (b.mastery ?? 100) || b.misses - a.misses);
  return { sounds: rows, attempts: rows.reduce((a, r) => a + r.tries, 0) };
}

speechRouter.get("/users/:id/sounds", (req, res) => {
  res.json(soundsFor(requireUser(req.params.id)));
});

speechRouter.get("/pronunciation/model", (_req, res) => {
  res.json(soundModelInfo());
});

// ---------- Voice measures for the speaking analysis ----------

const SOURCES = new Set(["partner", "teacher", "chat", "drill", "words", "shadow", "mistakes", "ask", "pron", "check"]);
const srcOf = (v) => (typeof v === "string" && SOURCES.has(v) ? v : "other");
const BANGLA_LETTERS = /[ঀ-৿]/;
const FILLER = /^(um+|uh+|uhm+|er+|erm+|ah+|hmm+|mm+|eh+)$/;

/** Fillers and repeated words ("I I went") in a transcript. */
function talkCounts(text) {
  const t = tokens(text);
  let fillers = 0;
  let repeats = 0;
  for (let i = 0; i < t.length; i++) {
    if (FILLER.test(t[i])) fillers++;
    else if (i > 0 && t[i] === t[i - 1] && !["very", "no", "bye", "ha"].includes(t[i])) repeats++;
  }
  return { fillers, repeats };
}

/** Speed, pauses, fillers and clarity from Whisper's word timings. */
function voiceMeasures(heard) {
  const timed = heard.words.filter((w) => norm(w.word));
  const span = timed.length > 1 ? timed.at(-1).end - timed[0].start : heard.duration;
  const n = timed.length || tokens(heard.text).length;
  let pauses = 0;
  let longPauses = 0;
  const pausesAfter = [];
  for (let k = 1; k < timed.length; k++) {
    const gap = timed[k].start - timed[k - 1].end;
    const stretched = timed[k - 1].end - timed[k - 1].start - 0.75;
    const pause = Math.max(gap, stretched);
    if (pause >= 0.6) {
      pauses++;
      if (pause >= 1.5) longPauses++;
      if (pausesAfter.length < 6) pausesAfter.push({ after: timed[k - 1].word.replace(/[^w']/g, ""), seconds: round(pause) });
    }
  }
  const wpm = span > 0.8 && n >= 3 ? Math.round((n / span) * 60) : null;
  return {
    text: heard.text.slice(0, 600),
    words: n,
    seconds: round(Math.max(0, span)),
    wpm: wpm && wpm <= 260 ? wpm : null,
    pauses,
    longPauses,
    ...talkCounts(heard.text),
    clarity: Math.round(heard.confidence * 100),
    detail: { pausesAfter },
  };
}

function logTalk(userId, src, heard) {
  if (!heard.text || BANGLA_LETTERS.test(heard.text) || !tokens(heard.text).length) return;
  try {
    addSpeechEvent(userId, { src, kind: "talk", engine: "ai", ...voiceMeasures(heard) });
  } catch (err) {
    console.warn("speech event not saved:", err?.message ?? err);
  }
}

// ---------- Scoring ----------

const NUMBERS = { 0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 12: "twelve" };
export const norm = (w) => {
  const s = w
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9']/g, "")
    .replace(/^'+|'+$/g, "");
  return NUMBERS[s] ?? s;
};
export const tokens = (text) => text.split(/[\s\-–—/]+/).map(norm).filter(Boolean);

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

/**
 * A rough "how it sounds" key, so spellings of one sound match:
 * Karim / Kareem, colour / color, phone / fone.
 */
const soundKey = (w) =>
  w
    .replace(/ph/g, "f")
    .replace(/ck|q/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/our$/, "or")
    .replace(/ee|ea|ie|ey/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/y$/, "i")
    .replace(/(.)\1+/g, "$1")
    .replace(/(?<=..)e$/, "");

/** 1 = same word (or spelt differently but sounding the same), 0 = nothing alike. Ignores apostrophes. */
function likeness(a, b) {
  const x = a.replace(/'/g, "");
  const y = b.replace(/'/g, "");
  if (x === y || soundKey(x) === soundKey(y)) return 1;
  return 1 - editDistance(x, y) / Math.max(x.length, y.length);
}

/**
 * Lines the target words up with the heard words (a weighted edit alignment)
 * and marks each target word ok, close (heard as something similar), missed
 * (heard as a different word) or skipped (not heard at all).
 */
export function align(target, heard) {
  const n = target.length;
  const m = heard.length;
  const cost = (i, j) => {
    const l = likeness(target[i], heard[j]);
    return l === 1 ? 0 : l >= 0.5 ? 0.6 : 1.4;
  };
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) d[i][0] = i;
  for (let j = 1; j <= m; j++) d[0][j] = j * 0.8;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 0.8, d[i - 1][j - 1] + cost(i - 1, j - 1));

  const marks = new Array(n);
  const extra = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + cost(i - 1, j - 1)) {
      const l = likeness(target[i - 1], heard[j - 1]);
      marks[i - 1] = l === 1 ? { status: "ok", heard: heard[j - 1], at: j - 1 } : l >= 0.5 ? { status: "close", heard: heard[j - 1], at: j - 1 } : { status: "missed", heard: heard[j - 1], at: j - 1 };
      i--;
      j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      marks[i - 1] = { status: "skipped", heard: null, at: -1 };
      i--;
    } else {
      extra.unshift(heard[j - 1]);
      j--;
    }
  }
  return { marks, extra };
}

// Sounds Bangla speakers often find hard, matched against the word's spelling.
const SOUND_TIPS = [
  { test: /th/, sound: "th", tip: "“th”: জিভের ডগা দুই দাঁতের মাঝে হালকা রেখে বাতাস ছাড়ুন (থ/দ নয়)। think, this, three." },
  { test: /v/, sound: "v", tip: "“v”: ওপরের দাঁত নিচের ঠোঁটে ছুঁইয়ে গলা কাঁপিয়ে বলুন, “ভ” নয়। very, voice." },
  { test: /^w|[^a]w/, sound: "w", tip: "“w”: ঠোঁট গোল করে শুরু করুন, “ও-অ্যা”-র মতো, “ভ” নয়। water, work." },
  { test: /z|s$/, sound: "z", tip: "“z”: “স”-এর মতো কিন্তু গলা কাঁপিয়ে, “জ” নয়। zoo, is, goes." },
  { test: /(ed|s|es)$/, sound: "end", tip: "শব্দের শেষের -s / -ed হারিয়ে যাচ্ছে। শেষ ধ্বনিটা ছোট করে হলেও স্পষ্ট বলুন: works, played." },
  { test: /^(sp|st|sk|sm|sn|sl|sc)/, sound: "s-cluster", tip: "শুরুর “s+ব্যঞ্জন”-এর আগে “ই” বসাবেন না: school (ইস্কুল নয়), speak, student." },
  { test: /sh|tion|sion/, sound: "sh", tip: "“sh” আর “s” আলাদা: she, nation-এ ঠোঁট একটু গোল করে “শ”; see, sit-এ দাঁতের কাছে “স”." },
  { test: /f/, sound: "f", tip: "“f”: ওপরের দাঁত নিচের ঠোঁটে, বাতাস বের হবে; “ফ” (ph) এর মতো ঠোঁট-ঠোঁট নয়। coffee, five." },
  { test: /^[ptk](?!h)/, sound: "aspirated", tip: "শুরুর p, t, k-তে ছোট একটা বাতাসের ঝাপটা দিন: pen, time, cat." },
  { test: /r/, sound: "r", tip: "“r”: জিভ মুখের ছাদে না ছুঁইয়ে পেছনে গুটিয়ে নিন, “র”-এর মতো কাঁপাবেন না।" },
];

const END_TIP = SOUND_TIPS.find((t) => t.sound === "end");

/** One tip per word that came out differently, grouped by sound, the commonest first. */
function tipsFor(marks) {
  const bySound = new Map();
  for (const { word, heard } of marks) {
    const w = norm(word);
    const h = heard ? norm(heard) : "";
    // "works" heard as "work": the ending is the problem, not the w.
    const lostEnding = h && w.startsWith(h) && END_TIP.test.test(w);
    const t = lostEnding ? END_TIP : SOUND_TIPS.find((x) => x.test.test(w));
    if (!t) continue;
    const entry = bySound.get(t.sound) ?? { sound: t.sound, tip: t.tip, words: [] };
    if (!entry.words.includes(word)) entry.words.push(word);
    bySound.set(t.sound, entry);
  }
  return [...bySound.values()].sort((a, b) => b.words.length - a.words.length).slice(0, 3);
}

// Sounds tracked per learner, each with the site's lesson for it. A word can
// carry several (three → th + r); every attempt at it counts for each.
export const SOUND_TAGS = [
  { sound: "th", label: "TH (think, this)", lesson: "th-think", test: /th/ },
  { sound: "v", label: "V (ভ নয়)", lesson: "v-b", test: /v/ },
  { sound: "w", label: "W", lesson: "w-v", test: /^w|[^a]w(?!$)/ },
  { sound: "f", label: "F (ফ নয়)", lesson: "f-p", test: /f|ph/ },
  { sound: "z", label: "Z", lesson: "z-s", test: /z/ },
  { sound: "sh", label: "S আর SH", lesson: "s-sh", test: /sh|tion|sion/ },
  { sound: "ed", label: "-ed শেষ", lesson: "ed-endings", test: /.{2,}ed$/ },
  { sound: "s-end", label: "-s / -es শেষ", lesson: "s-endings", test: /^(?!(is|was|has|his|this|us|bus|yes|plus|gas|its|thus)$).{2,}[^s']s$/ },
  { sound: "s-cluster", label: "শুরুর sp/st/sk", lesson: "clusters", test: /^(sp|st|sk|sm|sn|sl|sc)/ },
  // Long ee/ea, or a short i closing the word (sit, ship, fish), not wife or time.
  { sound: "ee", label: "ছোট ই / লম্বা ঈ", lesson: "i-ee", test: /ee|ea|i[^aeiouy]{1,2}$/ },
];

/** Which tracked sounds each attempted word carries, and whether it came out right. */
export function soundResults(words) {
  const out = [];
  for (const w of words) {
    if (w.status === "skipped") continue; // not said at all: not a pronunciation result
    const key = norm(w.word);
    for (const t of SOUND_TAGS) if (t.test.test(key)) out.push({ sound: t.sound, word: w.word, ok: w.status === "ok" });
  }
  return out;
}

export function assess(target, heard) {
  const want = target.split(/\s+/).filter((w) => norm(w));
  const wantKeys = want.map(norm);
  const heardKeys = heard.words.length ? heard.words.map((w) => norm(w.word)).filter(Boolean) : tokens(heard.text);
  const { marks, extra } = align(wantKeys, heardKeys);
  const words = want.map((w, i) => ({ word: w.replace(/^[^\w']+|[^\w']+$/g, ""), status: marks[i].status, heard: marks[i].heard }));

  const ok = words.filter((w) => w.status === "ok").length;
  const close = words.filter((w) => w.status === "close").length;
  const accuracy = words.length ? Math.round(((ok + close * 0.5) / words.length) * 100) : 0;

  // Fluency: speaking speed and pauses, measured from the word timings.
  const timed = heard.words.filter((w) => norm(w.word));
  const span = timed.length > 1 ? timed.at(-1).end - timed[0].start : heard.duration;
  const wpm = span > 0.3 && timed.length ? Math.round((timed.length / span) * 60) : 0;
  const pauses = [];
  for (let k = 1; k < timed.length; k++) {
    const gap = timed[k].start - timed[k - 1].end;
    // Whisper sometimes stretches a word over the pause that follows it.
    const stretched = timed[k - 1].end - timed[k - 1].start - 0.75;
    const pause = Math.max(gap, stretched);
    if (pause >= 0.6) pauses.push({ after: timed[k - 1].word.replace(/[^\w']/g, ""), seconds: round(pause) });
  }
  const pauseTime = pauses.reduce((a, p) => a + p.seconds, 0);
  // Speed means little in a three-word sentence.
  const short = want.length < 5;
  const speedScore = wpm === 0 ? 0 : short && wpm >= 50 ? 100 : wpm < 60 ? 45 + (wpm / 60) * 30 : wpm < 95 ? 75 + ((wpm - 60) / 35) * 25 : wpm <= 175 ? 100 : Math.max(60, 100 - (wpm - 175) * 0.8);
  const fluency = timed.length ? Math.round(Math.max(0, Math.min(100, speedScore - pauses.length * 8 - Math.max(0, pauseTime - 1) * 6))) : 0;

  const clarity = heard.text ? Math.round(heard.confidence * 100) : 0;
  const overall = heard.text ? Math.round(accuracy * 0.6 + fluency * 0.2 + clarity * 0.2) : 0;

  // Sound tips only for words that came out close to the right one; a
  // different word is named as it is.
  const tips = tipsFor(words.filter((w) => w.status === "close"));
  const swapped = words.filter((w) => w.status === "missed");
  if (swapped.length)
    tips.unshift({
      sound: "swapped",
      tip: `${swapped.slice(0, 3).map((w) => `“${w.word}”-এর জায়গায় “${w.heard}”`).join(", ")} শোনা গেছে। শব্দটায় চাপ দিয়ে শুনে আবার বলুন।`,
      words: swapped.slice(0, 3).map((w) => w.word),
    });
  const skipped = words.filter((w) => w.status === "skipped").map((w) => w.word);
  if (skipped.length) tips.unshift({ sound: "skipped", tip: `কিছু শব্দ শোনা যায়নি: ${skipped.slice(0, 5).join(", ")}। পুরো বাক্যটা শেষ পর্যন্ত বলুন।`, words: skipped.slice(0, 5) });
  if (!short && wpm && wpm < 70) tips.push({ sound: "speed", tip: "খুব ধীরে বলছেন। পুরো বাক্যটা একটানা, এক নিঃশ্বাসে বলার চেষ্টা করুন।", words: [] });
  if (pauses.length >= 2) tips.push({ sound: "pause", tip: `${pauses.length}টা লম্বা থামা ছিল। আগে মনে মনে বাক্যটা গুছিয়ে নিন, তারপর একটানা বলুন।`, words: [] });
  if (!short && wpm > 190) tips.push({ sound: "speed", tip: "একটু তাড়াহুড়ো হচ্ছে। শব্দগুলো আলাদা করে, একটু ধীরে বলুন।", words: [] });

  return {
    target,
    heard: heard.text,
    words,
    extra,
    scores: { overall, accuracy, fluency, clarity },
    wpm,
    pauses,
    seconds: round(span || heard.duration),
    tips: tips.slice(0, 4),
    verdict: !heard.text ? "silent" : overall >= 85 && accuracy >= 90 ? "great" : overall >= 65 && accuracy >= 70 ? "good" : "retry",
  };
}
