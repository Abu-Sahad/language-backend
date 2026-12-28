// Chat bot. Two brains:
//  - "guided" (always available, offline): walks through a topic's questions,
//    reacts to answers, checks common grammar mistakes, explains words and
//    turns Bangla into ready-made English sentences.
//  - "ai" (optional): Claude, when the server has Anthropic credentials. Any
//    AI failure falls back to the guided brain, so the chat never breaks.
import express from "express";
import { acks, chatTopics, praise } from "./data/chatTopics.js";
import { exampleOf } from "./data/examples.js";
import { allPhrases } from "./data/phrases.js";
import { verbs } from "./data/starter.js";
import { checkWriting } from "./data/writing.js";
import { addChatBotMessage, addChatTurn, addWordsToDeck, chatHistory, chatStats, clearChat, userExists } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { dictionary, verbPast } from "./library.js";

export const chat = express.Router();
export { BANGLA, words as wordsOf };

// ---------- Topics ----------

const FREE_TOPIC = {
  id: "free",
  icon: "💬",
  title: "Free chat (AI)",
  titleBn: "যেকোনো বিষয়ে কথা (AI)",
  level: "A1–B1",
  bot: "Maya",
  roleBn: "AI ইংরেজি শিক্ষক",
  descBn: "যা ইচ্ছা জিজ্ঞেস করুন বা গল্প করুন — AI উত্তর দেবে আর ভুল ঠিক করে দেবে।",
  aiOnly: true,
  steps: [
    {
      ask: "Hi! I'm Maya, your English buddy. What would you like to talk about today?",
      bn: "হাই! আমি মায়া, তোমার ইংরেজি বন্ধু। আজ কী নিয়ে কথা বলতে চাও?",
      suggestions: ["Let's talk about my job.", "Can you teach me some new words?", "How can I improve my speaking?"],
    },
  ],
  closing: { en: "Bye! Talk again soon.", bn: "বিদায়! আবার কথা হবে।" },
};
const topics = [...chatTopics, FREE_TOPIC];
const findTopic = (id) => topics.find((t) => t.id === id);

/**
 * The AIs that can answer in AI mode, tried in this order until one answers:
 * Groq (free key, GROQ_API_KEY), Gemini (GEMINI_API_KEY), Ollama on this
 * computer (OLLAMA=on, free and offline), then Claude (Anthropic credentials,
 * or CHAT_AI=on after `ant auth login`). CHAT_AI=off turns AI off.
 */
const env = process.env;
const aiFlag = (env.CHAT_AI ?? "").toLowerCase();
export const aiProviders =
  aiFlag === "off"
    ? []
    : [
        env.GROQ_API_KEY && "groq",
        env.GEMINI_API_KEY && "gemini",
        /^(on|true|1|yes)$/i.test(env.OLLAMA ?? "") && "ollama",
        (aiFlag === "on" || env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN) && "claude",
      ].filter(Boolean);
export const aiProvider = aiProviders[0] ?? null;
export const aiEnabled = aiProviders.length > 0;
const CLAUDE_MODEL = process.env.CHAT_MODEL ?? "claude-opus-5-5";
const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-flash-latest";

// ---------- Helpers ----------

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const words = (text) => text.toLowerCase().match(/[a-z']+/g) ?? [];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (template, facts) => cap(template.replace(/\{(\w+)\}/g, (_, k) => facts[k] ?? ""));
const canFill = (template, facts) => [...template.matchAll(/\{(\w+)\}/g)].every(([, k]) => facts[k]);
const BANGLA = /[ঀ-৿]/;

const pastForms = new Set(
  verbs.flatMap((v) => v.past.toLowerCase().split(/[\s/]+/)).concat(["was", "were", "did", "didn't", "had", "went", "ate", "saw"])
);
const STOP = new Set(["a", "an", "the", "my", "our", "his", "her", "this", "that", "there", "here", "home", "it", "me"]);

// Words the bot can recognise in answers, mapped to how it talks about them.
const FOODS = ["biryani", "khichuri", "polao", "fish", "chicken", "beef", "mutton", "rice", "dal", "pitha", "sweets", "mishti", "fuchka",
  "noodles", "pizza", "burger", "kebab", "curry", "egg", "eggs", "firni", "mango", "bread", "vegetables", "fried rice", "hilsa"];
const HOBBIES = [
  [/cricket/, "cricket"], [/football/, "football"], [/movie|film/, "watching movies"], [/read|book/, "reading"],
  [/music|song/, "music"], [/sing/, "singing"], [/draw|paint/, "drawing"], [/garden/, "gardening"], [/cook/, "cooking"],
  [/travel/, "travelling"], [/game/, "playing games"], [/photo/, "photography"], [/swim/, "swimming"], [/walk/, "walking"],
  [/\btv\b|drama/, "watching TV"], [/badminton/, "badminton"], [/chess/, "chess"],
];
const THINGS = [
  [/t-?shirt/, "T-shirts"], [/shirt/, "shirts"], [/saree|sari/, "sarees"], [/jeans/, "jeans"], [/panjabi/, "panjabis"],
  [/shoe/, "shoes"], [/dress/, "dresses"], [/jacket/, "jackets"], [/pant|trouser/, "trousers"], [/kameez|three-piece/, "three-pieces"],
];

/** Pulls simple facts (name, place, job, …) out of an answer. */
function extractFacts(text, facts) {
  const out = { ...facts };
  const lower = text.toLowerCase();
  const name =
    text.match(/\bmy name(?: is|'s)\s+([a-z]+)/i)?.[1] ??
    text.match(/\b(?:I am|I'm|this is|call me)\s+([A-Z][a-z]+)/)?.[1] ??
    (/^[A-Za-z]+[.!]?$/.test(text.trim()) && !STOP.has(lower.replace(/[.!]/g, "")) ? text.trim().replace(/[.!]/g, "") : null);
  if (name && !["fine", "good", "ok", "okay", "yes", "no", "from", "a", "an", "not", "very"].includes(name.toLowerCase())) out.name = cap(name.toLowerCase());

  for (const m of text.matchAll(/\b(from|live in|living in|visit|go to|travel to|in)\s+(?:the\s+)?([A-Za-z][\w'’]+(?:\s+[A-Z][\w'’]+)?)/gi)) {
    const [, kw, place] = m;
    if (STOP.has(place.toLowerCase())) continue;
    if (/^[A-Z]/.test(place) || /from|live/i.test(kw)) {
      out.place = place.split(" ").map(cap).join(" ");
      break;
    }
  }
  const job = text.match(/\b(?:I am|I'm|I work as)\s+(?:a|an)\s+([a-z-]+)/i)?.[1];
  if (job && !["little", "very", "bit"].includes(job.toLowerCase())) out.job = `${/^[aeiou]/i.test(job) ? "an" : "a"} ${job.toLowerCase()}`;
  const food = FOODS.find((f) => new RegExp(`\\b${f}\\b`).test(lower));
  if (food) out.food = food;
  const hobby = HOBBIES.find(([re]) => re.test(lower));
  if (hobby) out.hobby = hobby[1];
  const thing = THINGS.find(([re]) => re.test(lower));
  if (thing) out.things = thing[1];
  return out;
}

/** Grammar feedback from the writing checker, kept to what matters in chat. */
function feedbackFor(text) {
  return checkWriting(text).feedback
    .filter((f) => f.kind === "grammar" || f.excerpt === "i → I")
    .map(({ tip, excerpt }) => ({ tip, excerpt }));
}

function tenseTip(step, text) {
  const ws = words(text);
  if (ws.length < 3 || !step.tense) return null;
  if (step.tense === "past" && !ws.some((w) => pastForms.has(w) || (/ed$/.test(w) && w.length > 3))) {
    return `এটা অতীতের প্রশ্ন — past tense-এ উত্তর দিন। যেমন: "${step.suggestions[0]}"`;
  }
  if (step.tense === "future" && !/\b(will|'ll|going to|gonna|want|plan|hope|would like)\b/i.test(text)) {
    return `এটা ভবিষ্যতের প্রশ্ন — will / going to ব্যবহার করুন। যেমন: "${step.suggestions[0]}"`;
  }
  return null;
}

/** Finds English words and phrases for a Bangla message. */
function translateBangla(text) {
  const tokens = text.replace(/[।?!,.;:"'()]/g, " ").split(/\s+/).filter((t) => t.length > 1);
  const common = new Set(["আমি", "আমার", "আমাকে", "তুমি", "আপনি", "কি", "কী", "না", "এটা", "এই", "কে", "করে", "আছে", "হয়", "ইংরেজিতে", "ইংরেজি", "বলে", "বলব", "কিভাবে", "কীভাবে"]);
  const key = tokens.filter((t) => !common.has(t));
  const score = (bn) => key.reduce((n, t) => n + (bn.includes(t) ? t.length : 0), 0);
  const hits = (bn) => key.filter((t) => bn.includes(t)).length;
  // A phrase must share at least two of the message's key words (one if it has only one).
  const need = Math.min(2, key.length);
  const phrases = allPhrases
    .map((p) => ({ en: p.en, bn: p.bn, s: score(p.bn) }))
    .filter((p) => p.s >= 4 && hits(p.bn) >= need)
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);
  // A Bangla word may carry a case ending (পরিবারে = পরিবার + ে).
  const endings = new Set(["ে", "র", "ের", "কে", "তে", "য়", "টা", "টি", "রা", "দের", "এ", "ও"]);
  const matches = (b) => b.length >= 2 && key.some((t) => t === b || (t.startsWith(b) && endings.has(t.slice(b.length))));
  const found = dictionary
    .filter((w) => w.bn.split(/[\s/,()]+/).some(matches))
    .slice(0, 5)
    .map((w) => ({ en: w.en, bn: w.bn }));
  return { phrases: phrases.map(({ en, bn }) => ({ en, bn })), words: found };
}

function lookupWord(raw) {
  const w = raw.toLowerCase().replace(/[^a-z' -]/g, "").trim();
  if (!w) return null;
  return dictionary.find((d) => d.en.toLowerCase() === w) ?? dictionary.find((d) => d.en.toLowerCase().split(/[\s/]+/).includes(w)) ?? null;
}

// ---------- Guided brain ----------

function question(topic, i) {
  const step = topic.steps[i];
  return { ask: step.ask, bn: step.bn, suggestions: step.suggestions };
}

function opening(topic) {
  const q = question(topic, 0);
  return { text: q.ask, bn: q.bn, suggestions: q.suggestions, feedback: [], tips: [], source: "guided" };
}

/**
 * Answers one learner message. `state` is { step, facts, answered, done }.
 * Returns { bot, state }.
 */
function guidedReply(topic, text, state) {
  const step = Math.min(Math.max(0, state.step | 0), topic.steps.length - 1);
  const facts = typeof state.facts === "object" && state.facts ? state.facts : {};
  const current = question(topic, step);
  const lower = text.toLowerCase().trim();
  const stay = (lead, extra = {}) => ({
    bot: {
      text: `${lead} ${current.ask}`.trim(),
      bn: current.bn,
      suggestions: current.suggestions,
      feedback: [],
      tips: [],
      source: "guided",
      ...extra,
    },
    state: { ...state, step, facts },
  });

  if (state.done) {
    if (/^(again|start again|restart|yes)\b/i.test(lower)) {
      return { bot: { ...opening(topic), text: `Let's start again! ${topic.steps[0].ask}` }, state: { step: 0, facts, answered: 0 } };
    }
    return {
      bot: {
        text: "We finished this topic! 🎉 Type \"again\" to practise it once more, or choose another topic.",
        bn: "এই বিষয় শেষ! আবার করতে \"again\" লিখুন, অথবা অন্য বিষয় বেছে নিন।",
        suggestions: ["again"],
        feedback: [],
        tips: [],
        source: "guided",
        done: true,
      },
      state,
    };
  }

  // 1. Bangla → English help.
  if (BANGLA.test(text)) {
    const { phrases, words: found } = translateBangla(text);
    const lines = [...found, ...phrases];
    if (!lines.length) {
      return stay("Please try in English — even a few words are fine! 🙂 Tap a sample answer below if you need help.", {
        tips: ["ইংরেজিতে লেখার চেষ্টা করুন — ভুল হলে সমস্যা নেই, আমি ঠিক করে দেব। নিচের নমুনা উত্তরে চাপ দিলেও হবে।"],
      });
    }
    return stay("Here's how you can say it in English. Now try writing it yourself!", {
      lookup: lines,
      tips: ["নিচের ইংরেজি বাক্যগুলো দেখে নিজে টাইপ করুন — কপি না করে লিখলে মনে থাকবে।"],
    });
  }

  // 2. Word meanings.
  const meaning = lower.match(/^(?:what does|what is the meaning of|what's the meaning of|meaning of|define)\s+["']?([a-z' -]+?)["']?(?:\s+mean)?\s*\??$/);
  if (meaning) {
    const d = lookupWord(meaning[1]);
    if (!d) return stay(`Sorry, I don't know "${meaning[1]}" yet. Try the Words page (শব্দভান্ডার).`);
    const past = verbPast.get(d.en.toLowerCase());
    return stay(`"${d.en}" means ${d.bn}.${past ? ` Past form: ${past}.` : ""} Now, back to our chat:`, {
      lookup: [{ en: d.en, bn: d.bn }],
    });
  }

  // 3. Commands and small talk.
  if (/^(help|\?|what can you do\??)$/.test(lower)) {
    return stay("I ask you questions — you answer in English. I'll check your grammar. You can also type: \"what does … mean?\", \"skip\", \"repeat\", or write in Bangla to get the English.", {
      tips: ["আমি প্রশ্ন করব, আপনি ইংরেজিতে উত্তর দেবেন। শব্দের মানে জানতে লিখুন: what does happy mean? প্রশ্ন বাদ দিতে: skip, আবার শুনতে: repeat, আর বাংলায় লিখলে ইংরেজি বাক্য দেখিয়ে দেব।"],
    });
  }
  if (/^(bye|goodbye|good bye|see you|exit|quit|stop)\b/.test(lower)) {
    return {
      bot: { text: fill(topic.closing.en, { name: "friend", ...facts }), bn: topic.closing.bn, suggestions: ["again"], feedback: [], tips: [], source: "guided", done: true },
      state: { ...state, step, facts, done: true },
    };
  }
  if (/^(repeat|again|say again|sorry\??|pardon\??|what\??|i don'?t understand\.?|i do not understand\.?|i can'?t understand\.?)$/.test(lower)) {
    return stay("No problem! Let me ask again, slowly:", { tips: [`বাংলায়: ${current.bn}`] });
  }
  if (/^(skip|next|pass)$/.test(lower)) {
    return advance(topic, step, facts, state, "OK, let's skip that one.", text, { skipped: true });
  }
  if (/^(hi|hello|hey|hii+|salam|assalamu ?alaikum)[!. ]*$/.test(lower)) return stay("Hello! 😊");
  if (/^(thanks|thank you|thank you so much|ok|okay|ok thanks)[!. ]*$/.test(lower)) return stay("You're welcome! 😊");
  if (/^(how are you|how are you\?|and you\??|what('s| is) your name\??)$/.test(lower)) {
    return stay(/name/.test(lower) ? `My name is ${topic.bot}.` : "I'm great, thanks for asking!");
  }

  // 4. A real answer: check it, react, move on.
  const extra = /\b(and you|how about you|what about you|how are you)\b/.test(lower) ? "I'm good too, thanks! " : "";
  return advance(topic, step, facts, state, extra, text);
}

function advance(topic, step, facts, state, lead, text, { skipped = false } = {}) {
  const stepData = topic.steps[step];
  const newFacts = skipped ? facts : extractFacts(text, facts);
  const feedback = skipped ? [] : feedbackFor(text);
  const tips = [];
  if (!skipped) {
    const tense = tenseTip(stepData, text);
    if (tense) tips.push(tense);
    const n = words(text).length;
    if (n > 0 && n <= 2 && !/^(yes|no|yeah|nope|sure)\b/i.test(text.trim())) {
      tips.push(`পুরো বাক্যে বলার অভ্যাস করুন, যেমন: "${stepData.suggestions[0]}"`);
    }
  }
  let reaction = "";
  if (!skipped) {
    const fitting = (stepData.react ?? []).filter((r) => canFill(r, newFacts));
    // For a "no" answer, a step's last reaction is the one written for it.
    const line = /^(no|not really|nope|i can'?t|i don'?t)\b/i.test(text.trim()) ? fitting.at(-1) : fitting[0];
    reaction = line ? fill(line, newFacts) : pick(acks);
    if (!feedback.length && !tips.length && words(text).length >= 5) reaction = `${pick(praise)} ${reaction}`;
  }
  const answered = (state.answered | 0) + (skipped ? 0 : 1);
  const lead2 = `${lead}${reaction}`.trim();

  if (step + 1 >= topic.steps.length) {
    const closing = fill(topic.closing.en, { name: "friend", ...newFacts });
    return {
      bot: {
        text: `${lead2} ${closing}`.trim(),
        bn: topic.closing.bn,
        suggestions: ["again"],
        feedback,
        tips: [...tips, `আপনি ${answered}টা প্রশ্নের উত্তর ইংরেজিতে দিয়েছেন। আবার করতে "again" লিখুন বা অন্য বিষয় বেছে নিন।`],
        source: "guided",
        done: true,
      },
      state: { step, facts: newFacts, answered, done: true },
    };
  }
  const next = question(topic, step + 1);
  return {
    bot: { text: `${lead2} ${next.ask}`.trim(), bn: next.bn, suggestions: next.suggestions, feedback, tips, source: "guided" },
    state: { step: step + 1, facts: newFacts, answered },
  };
}

// ---------- AI brain (Gemini or Claude) ----------

let clientPromise = null;
async function anthropic() {
  clientPromise ??= import("@anthropic-ai/sdk")
    .then(({ default: Anthropic }) => new Anthropic())
    .catch((err) => {
      clientPromise = null; // try again next time (e.g. after signing in)
      throw err;
    });
  return clientPromise;
}

const SYSTEM = `You are a warm, patient English conversation partner for Bangladeshi adults who are beginners (CEFR A1–A2). Bangla is their first language.

How to talk:
- Reply in simple, natural English: 1–3 short sentences, everyday words, and end with one easy question so the conversation keeps going.
- Stay in the role and topic you are given. If the learner changes the subject, follow them kindly.
- If the learner writes in Bangla, show them how to say it in English in "reply", then invite them to type it themselves.
- If they ask about grammar or a word, explain briefly and simply, with one example.
- Your reply is also read aloud, so write plain sentences: no lists, no markdown, at most one emoji.

How to correct:
- Look only at the learner's latest message. If it has real mistakes (grammar, word choice, word order, spelling), put the full corrected sentence(s) in "corrected" and list each mistake in "mistakes" with the wrong part as "excerpt" and a short explanation in Bangla as "tipBn". Ignore punctuation and capital letters completely (including a lowercase "i"): learners type fast on phones.
- If the message is correct, leave "corrected" empty and "mistakes" empty.
- Never correct your own text, and never make the learner feel bad.

Also give:
- "replyBn": the Bangla meaning of your reply.
- "suggestions": three short, correct English answers the learner could send next (A1–A2 level).`;

const SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    replyBn: { type: "string" },
    corrected: { type: "string" },
    mistakes: {
      type: "array",
      items: {
        type: "object",
        properties: { excerpt: { type: "string" }, tipBn: { type: "string" } },
        required: ["excerpt", "tipBn"],
        additionalProperties: false,
      },
    },
    suggestions: { type: "array", items: { type: "string" } },
  },
  required: ["reply", "replyBn", "corrected", "mistakes", "suggestions"],
  additionalProperties: false,
};

/** The tutor's instructions, answer shape and key list (for AIs without schema support). */
const TUTOR = {
  system: SYSTEM,
  schema: SCHEMA,
  keys: `"reply" (string), "replyBn" (string), "corrected" (string, empty if the learner made no mistake), "mistakes" (array of {"excerpt": string, "tipBn": string}), "suggestions" (array of 3 strings)`,
};

async function claudeReply(brain, scene, history, text) {
  const client = await anthropic();
  const messages = [{ role: "user", content: `[Start of chat. ${scene}]` }];
  for (const m of history) messages.push({ role: m.role === "bot" ? "assistant" : "user", content: m.text });
  messages.push({ role: "user", content: text });

  const response = await client.beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: brain.system,
    output_config: { effort: "low", format: { type: "json_schema", schema: brain.schema } },
    messages,
  });
  if (response.stop_reason === "refusal") throw new Error("refused");
  const block = response.content.find((b) => b.type === "text");
  return JSON.parse(block?.text ?? "");
}

// Gemini's response schema uses its own (OpenAPI-style) type names.
const geminiSchema = (schema) => {
  const out = { type: schema.type.toUpperCase() };
  if (schema.properties) {
    out.properties = Object.fromEntries(Object.entries(schema.properties).map(([k, v]) => [k, geminiSchema(v)]));
    out.required = schema.required;
  }
  if (schema.items) out.items = geminiSchema(schema.items);
  return out;
};
async function geminiReply(brain, scene, history, text) {
  const contents = [{ role: "user", parts: [{ text: `[Start of chat. ${scene}]` }] }];
  for (const m of history) contents.push({ role: m.role === "bot" ? "model" : "user", parts: [{ text: m.text }] });
  contents.push({ role: "user", parts: [{ text }] });

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: brain.system }] },
      contents,
      generationConfig: { responseMimeType: "application/json", responseSchema: geminiSchema(brain.schema) },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${body.error?.message ?? "request failed"}`);
  const reply = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!reply) throw new Error(`Gemini gave no answer (${body.candidates?.[0]?.finishReason ?? body.promptFeedback?.blockReason ?? "empty"})`);
  return JSON.parse(reply);
}

// Groq and Ollama both speak the OpenAI-style chat API.
const COMPATIBLE = {
  groq: {
    base: "https://api.groq.com/openai/v1",
    key: () => env.GROQ_API_KEY,
    model: env.GROQ_MODEL,
    prefer: ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b", "llama-3.1-8b-instant"],
    timeout: 30_000,
  },
  ollama: {
    base: (env.OLLAMA_URL ?? "http://localhost:11434/v1").replace(/\/$/, ""),
    key: () => null,
    model: env.OLLAMA_MODEL,
    prefer: ["gemma3:4b", "llama3.2:3b", "qwen2.5:3b", "gemma3:1b", "llama3.2:1b"],
    timeout: 180_000, // a computer without a graphics card answers slowly, and the first answer loads the model
  },
};
const chosenModel = {};
const backupModels = {};

/** The model to use: the one set in .env, else the best one the service offers. */
async function modelFor(name) {
  const cfg = COMPATIBLE[name];
  if (cfg.model) return cfg.model;
  if (chosenModel[name]) return chosenModel[name];
  const headers = cfg.key() ? { Authorization: `Bearer ${cfg.key()}` } : {};
  const res = await fetch(`${cfg.base}/models`, { headers, signal: AbortSignal.timeout(15_000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.error?.message ?? body.error ?? "could not list models"}`);
  const ids = (body.data ?? []).map((m) => m.id).filter((id) => !/whisper|tts|guard|embed|vision|audio|orpheus|compound/i.test(id));
  const pick = cfg.prefer.find((id) => ids.includes(id)) ?? ids[0];
  if (!pick) throw new Error(name === "ollama" ? "no model installed (run: ollama pull gemma3:4b)" : "no chat model available");
  chosenModel[name] = pick;
  // Other good models to fall back on: each has its own rate limit.
  backupModels[name] = cfg.prefer.filter((id) => id !== pick && ids.includes(id));
  console.log(`Chat AI (${name}) is using model ${pick}`);
  return pick;
}

/** The first complete {...} in a model's text (some add words or a second object). */
function firstJsonObject(text) {
  const start = text.indexOf("{");
  if (start < 0) return text;
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Asks the service's chosen model; when it is rate-limited or fails to write
 * JSON, the backup models are tried in turn.
 */
async function openAiCompatibleReply(name, brain, scene, history, text) {
  const models = [await modelFor(name), ...(backupModels[name] ?? [])];
  let lastErr;
  for (const [i, model] of models.entries()) {
    try {
      return await compatibleCall(name, model, brain, scene, history, text);
    } catch (err) {
      lastErr = err;
      console.warn(`${name} ${model} failed: ${String(err.message).slice(0, 120)}`);
      // The best model is only briefly over its per-minute limit: waiting beats a weaker model.
      const wait = i === 0 && /^429/.test(err.message) ? Number(err.message.match(/try again in ([\d.]+)s/)?.[1]) : NaN;
      if (wait > 0 && wait <= 8) {
        await sleep(wait * 1000 + 300);
        try {
          return await compatibleCall(name, model, brain, scene, history, text);
        } catch (again) {
          lastErr = again;
        }
      }
      // Rate limits, bad output (no JSON, a stray tool call) and outages: try the next model.
      if (!/^(400|429|5\d\d)/.test(err.message) && !(err instanceof SyntaxError)) throw err;
    }
  }
  throw lastErr;
}

async function compatibleCall(name, model, brain, scene, history, text) {
  const cfg = COMPATIBLE[name];
  const messages = [
    {
      role: "system",
      content: `${brain.system}

Answer with only one JSON object with exactly these keys: ${brain.keys}.`,
    },
    { role: "user", content: `[Start of chat. ${scene}]` },
    ...history.map((m) => ({ role: m.role === "bot" ? "assistant" : "user", content: m.text })),
    { role: "user", content: text },
  ];
  const res = await fetch(`${cfg.base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cfg.key() ? { Authorization: `Bearer ${cfg.key()}` } : {}) },
    body: JSON.stringify({
      model,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: brain.maxTokens ?? 1500,
      // Reasoning models think less, so a spoken reply comes back quickly.
      ...(/gpt-oss/.test(model) ? { reasoning_effort: brain.effort ?? "low" } : /qwen3/.test(model) ? { reasoning_effort: "none" } : {}),
    }),
    signal: AbortSignal.timeout(cfg.timeout),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.error?.message ?? body.error ?? "request failed"}`);
  const content = body.choices?.[0]?.message?.content ?? "";
  // Some models wrap the JSON in extra text; keep the outermost {...}.
  return { ...JSON.parse(firstJsonObject(content)), model };
}

/**
 * Asks the configured AIs in turn (the first good answer wins) and returns
 * the parsed JSON answer plus which AI gave it. `brain` is { system, schema, keys }.
 */
export async function askAI(brain, scene, history, text) {
  const failures = [];
  for (const provider of aiProviders) {
    try {
      const answer =
        provider === "gemini"
          ? await geminiReply(brain, scene, history, text)
          : provider === "claude"
            ? await claudeReply(brain, scene, history, text)
            : await openAiCompatibleReply(provider, brain, scene, history, text);
      // mustHave: a key or keys that must be filled in (default "reply"); false = any JSON object.
      const must = brain.mustHave === false ? [] : [].concat(brain.mustHave ?? "reply");
      if (!answer || typeof answer !== "object") throw new Error("answer was not JSON");
      for (const key of must) {
        const got = answer[key];
        const filled = typeof got === "string" ? got.trim() : Array.isArray(got) ? got.length : got && typeof got === "object";
        if (!filled) throw new Error(`answer had no ${key}`);
      }
      return { ...answer, provider };
    } catch (err) {
      failures.push(`${provider}: ${err?.message ?? err}`);
    }
  }
  throw new Error(failures.join(" | ") || "no AI configured");
}

async function aiReply(topic, history, text, scenario = null) {
  const scene = scenario
    ? `Role-play. Situation chosen by the learner: "${scenario}". You play the other person in this situation (give yourself a fitting name and role) and stay in it; the learner plays themselves.`
    : topic.aiOnly
    ? "Free conversation about anything the learner likes."
    : `Topic: "${topic.title}" (${topic.titleBn}). You play: ${topic.bot} (${topic.roleBn}). Questions you may ask along the way: ${topic.steps.map((s) => s.ask).join(" | ")}`;
  const out = await askAI(TUTOR, scene, history, text);
  return {
    text: out.reply,
    bn: out.replyBn || null,
    corrected: out.corrected || null,
    feedback: (out.mistakes ?? []).map((m) => ({ excerpt: m.excerpt, tip: m.tipBn })),
    tips: [],
    suggestions: (out.suggestions ?? []).slice(0, 3),
    source: "ai",
  };
}

// ---------- Routes ----------

const cleanHistory = (h) =>
  (Array.isArray(h) ? h : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-16)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 800) }));

chat.get("/chat/topics", (_req, res) => {
  res.json({
    ai: aiEnabled,
    provider: aiProvider,
    providers: aiProviders,
    topics: topics
      .filter((t) => aiEnabled || !t.aiOnly)
      .map(({ id, icon, title, titleBn, level, bot, roleBn, descBn, steps, aiOnly }) => ({
        id, icon, title, titleBn, level, bot, roleBn, descBn, questions: steps.length, aiOnly: !!aiOnly,
      })),
  });
});

/** Saved conversation for a learner, plus totals. */
chat.get("/users/:id/chat", (req, res) => {
  const id = requireUser(req.params.id);
  const topic = findTopic(String(req.query.topic ?? ""));
  res.json({ messages: topic ? chatHistory(id, topic.id) : [], stats: chatStats(id) });
});

chat.delete("/users/:id/chat", (req, res) => {
  const id = requireUser(req.params.id);
  const topic = findTopic(String(req.query.topic ?? ""));
  if (!topic) throw new HttpError(400, "unknown topic");
  clearChat(id, topic.id);
  res.status(204).end();
});

/**
 * One chat turn. Body: { topic, text?, start?, mode: "guided"|"ai", state, history, userId? }.
 * With start: true the bot opens the topic. The client keeps `state` and
 * `history`; a learner with a profile also gets the chat saved and XP.
 */
chat.post("/chat", async (req, res) => {
  const body = req.body ?? {};
  const topic = findTopic(body.topic);
  if (!topic) throw new HttpError(400, "unknown topic");
  const userId = typeof body.userId === "string" && userExists(body.userId) ? body.userId : null;
  const wantAi = body.mode === "ai" && aiEnabled;
  if (topic.aiOnly && !wantAi) throw new HttpError(400, "এই বিষয়টা শুধু AI মোডে চলে");

  // Each bot message carries the conversation state, so a saved chat can be
  // resumed from its last message on any device.
  const scenario = topic.aiOnly && typeof body.scenario === "string" && body.scenario.trim() ? body.scenario.trim().slice(0, 150) : null;
  if (body.start) {
    const state = { step: 0, facts: {}, answered: 0, ...(scenario ? { scenario } : {}) };
    let first = opening(topic);
    if (scenario && wantAi) {
      try {
        first = await aiReply(topic, [], "[Start the role-play now: greet the learner in your role and say the first line of the situation. Keep it short.]", scenario);
        first.corrected = null;
        first.feedback = [];
      } catch (err) {
        console.warn("AI role-play start failed:", err?.message ?? err);
        first = { ...first, text: `Let's practise this: ${scenario}. You start! What do you say first?` , bn: `চলুন এটা অনুশীলন করি: ${scenario}। আপনি শুরু করুন!` };
      }
    }
    const bot = { role: "bot", ...first, state };
    if (userId) addChatBotMessage(userId, topic.id, bot);
    return res.json({ bot, state, xp: 0 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 500) throw new HttpError(400, "মেসেজ ১ থেকে ৫০০ অক্ষরের মধ্যে লিখুন");
  const state = typeof body.state === "object" && body.state ? body.state : { step: 0, facts: {}, answered: 0 };

  let result;
  if (wantAi) {
    try {
      const sc = scenario ?? (typeof state.scenario === "string" ? state.scenario.slice(0, 150) : null);
      result = { bot: await aiReply(topic, cleanHistory(body.history), text, sc), state };
    } catch (err) {
      console.warn("AI chat failed, using guided reply:", err?.message ?? err);
      if (topic.aiOnly) {
        result = {
          bot: {
            text: "Sorry, I can't think right now. Please try again in a moment, or pick a guided topic.",
            bn: "দুঃখিত, এই মুহূর্তে AI উত্তর দিতে পারছে না। একটু পরে আবার চেষ্টা করুন, অথবা অন্য বিষয় বেছে নিন।",
            feedback: feedbackFor(text), tips: [], suggestions: [], source: "guided",
          },
          state,
        };
      } else {
        result = guidedReply(topic, text, state);
        result.bot.tips = ["AI এই মুহূর্তে পাওয়া যাচ্ছে না, তাই গাইডেড উত্তর দেওয়া হলো।", ...result.bot.tips];
      }
    }
  } else {
    result = guidedReply(topic, text, state);
  }

  result.bot = { role: "bot", ...result.bot, state: result.state };
  // XP only for real English answers (3+ words), not for "hi", "skip" or Bangla.
  const earns = !BANGLA.test(text) && words(text).length >= 3;
  const xp = userId ? addChatTurn(userId, topic.id, text, result.bot, earns) : 0;
  res.json({ ...result, xp });
});

// ---------- Helpers for one message: simpler, explained, word meaning ----------

const HELP = {
  system: `You help a Bangladeshi adult (CEFR A1–B1, Bangla is their first language) understand English from a chat. Be short, warm and clear. Write Bangla in Bangla script.`,
  schema: {
    type: "object",
    properties: { en: { type: "string" }, bn: { type: "string" }, example: { type: "string" } },
    required: ["en", "bn", "example"],
    additionalProperties: false,
  },
  keys: `"en" (string), "bn" (string), "example" (string)`,
};

const HELP_TASK = {
  simpler: (t) => `Rewrite this in very simple English (A1, short sentences) as "en", give its Bangla meaning as "bn", and leave "example" empty: "${t}"`,
  explain: (t) => `Explain this English text for the learner. "en": the same text. "bn": a short Bangla explanation of its meaning and of any useful grammar or phrase in it (2–4 sentences). "example": one more simple English sentence using the same pattern. Text: "${t}"`,
  word: (t, ctx) => `The learner tapped the word or phrase "${t}"${ctx ? ` in: "${ctx}"` : ""}. "en": its base form (e.g. "went" → "go"). "bn": its Bangla meaning in this context (a few words, then a short note if useful). "example": one simple example sentence.`,
};

/** One-off help for a message: { ask: "simpler" | "explain" | "word", text, context? } → { en, bn, example }. */
chat.post("/chat/help", async (req, res) => {
  const { ask, text, context } = req.body ?? {};
  if (!HELP_TASK[ask]) throw new HttpError(400, "unknown help");
  const t = typeof text === "string" ? text.trim().slice(0, 600) : "";
  if (!t) throw new HttpError(400, "text required");
  if (ask === "word") {
    const found = lookupWord(t);
    if (found) return res.json({ en: found.en, bn: found.bn, example: exampleOf(found) ?? "", source: "dictionary" });
  }
  if (!aiEnabled) throw new HttpError(503, "এর জন্য AI চালু থাকা লাগবে");
  try {
    const ctx = typeof context === "string" ? context.slice(0, 300) : "";
    const out = await askAI({ ...HELP, effort: "low", mustHave: "bn" }, "Help request.", [], HELP_TASK[ask](t, ctx));
    res.json({ en: String(out.en ?? t), bn: String(out.bn ?? ""), example: String(out.example ?? ""), source: "ai" });
  } catch (err) {
    console.warn("Chat help failed:", err?.message ?? err);
    throw new HttpError(502, "এই মুহূর্তে বোঝানো যাচ্ছে না, একটু পরে চেষ্টা করুন");
  }
});

/** Saves one word from a chat into the learner's revision deck. */
chat.post("/users/:id/words", (req, res) => {
  const id = requireUser(req.params.id);
  const en = typeof req.body?.en === "string" ? req.body.en.trim().toLowerCase().slice(0, 60) : "";
  const bn = typeof req.body?.bn === "string" ? req.body.bn.trim().slice(0, 120) : "";
  if (!/^[a-z][a-z' -]*$/.test(en) || !bn) throw new HttpError(400, "শব্দ আর মানে দুটোই লাগবে");
  addWordsToDeck(id, [{ en, bn, day: 0 }]);
  res.json({ ok: true });
});
