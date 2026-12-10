// Daily study reminders as web push notifications: the learner picks a time,
// and if they haven't studied yet that day, a notification arrives (even with
// the site closed, as long as the browser runs). Sent from this server through
// the browser's push service, signed with VAPID keys made on first use.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import webpush from "web-push";
import { deletePushSub, duePushSubs, getUser, markPushSent, pushSubsFor, savePushSub } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { returnChance } from "./engagement.js";

export const remindersRouter = express.Router();

const here = dirname(fileURLToPath(import.meta.url));
const KEY_FILE = resolve(process.env.VAPID_FILE ?? resolve(here, "../data/vapid.json"));
const TZ = process.env.APP_TZ ?? "Asia/Dhaka";
/** Below this much XP today, the learner still gets the reminder. */
const STUDIED_XP = 20;

let keys = null;
function vapid() {
  if (keys) return keys;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  } else if (existsSync(KEY_FILE)) {
    keys = JSON.parse(readFileSync(KEY_FILE, "utf8"));
  } else {
    keys = webpush.generateVAPIDKeys();
    mkdirSync(dirname(KEY_FILE), { recursive: true });
    writeFileSync(KEY_FILE, JSON.stringify(keys, null, 2));
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:reminders@english45.invalid", keys.publicKey, keys.privateKey);
  return keys;
}

const nowParts = () => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
};

const bn = (n) => n.toLocaleString("bn-BD");

/** The reminder's words, from how the learner is doing today. */
function messageFor(user) {
  const s = user.stats;
  // The return model (engagement.js) says this learner is drifting away: ask for very little.
  let back = null;
  try {
    back = returnChance(user.id);
  } catch {
    back = null;
  }
  if (back?.risk === "high" && back.gap >= 2) {
    return {
      title: `💙 ${user.name}, আপনার জন্য ৫ মিনিটের প্ল্যান`,
      body: `${bn(back.gap)} দিন হলো। আজ শুধু ছোট্ট একটা কাজ — আজকের ML প্ল্যানের প্রথমটা। এক দিনও শূন্য না রাখাটাই আসল।`,
      url: "/session",
      tag: "daily-reminder",
    };
  }
  const title = s.streak > 1 ? `🔥 ${bn(s.streak)} দিনের streak ভাঙবেন না!` : "📚 আজকের ইংরেজি বাকি আছে";
  const bits = [];
  if (s.wordsDue) bits.push(`${bn(s.wordsDue)}টা শব্দ রিভিশন`);
  if (s.mistakesOpen) bits.push(`${bn(s.mistakesOpen)}টা ভুল ঠিক করা`);
  const body = `${user.name}, আজকের সেশন শুরু করুন${bits.length ? `: ${bits.join(", ")} অপেক্ষা করছে` : ", ১৫ মিনিটই যথেষ্ট"}।`;
  return { title, body, url: "/session", tag: "daily-reminder" };
}

async function send(sub, payload) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload), { TTL: 6 * 3600 });
    return true;
  } catch (err) {
    // Gone or invalid: the browser dropped this subscription.
    if (err?.statusCode === 404 || err?.statusCode === 410) deletePushSub(sub.endpoint);
    else console.warn(`push failed (${err?.statusCode ?? err?.message ?? err})`);
    return false;
  }
}

/** Runs every minute: sends today's due reminders to learners who haven't studied yet. */
export async function sendDueReminders() {
  const now = nowParts();
  for (const sub of duePushSubs(now)) {
    markPushSent(sub.endpoint, now.date);
    const user = getUser(sub.userId);
    if (!user || user.stats.today.xp >= STUDIED_XP) continue;
    vapid();
    await send(sub, messageFor(user));
  }
}

// Vercel cron (vercel.json) calls this, sending "Authorization: Bearer <CRON_SECRET>".
// The free plan runs it once a day, so everyone whose reminder time has passed gets it then.
remindersRouter.get("/cron/reminders", async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.get("authorization") !== `Bearer ${secret}`) throw new HttpError(401, "Unauthorized");
  await sendDueReminders();
  res.json({ ok: true });
});

export function startReminders() {
  const timer = setInterval(() => void sendDueReminders().catch((e) => console.warn("reminders:", e?.message ?? e)), 60_000);
  timer.unref();
}

// Only the browsers' own push services (Chrome/Edge, Firefox, Windows, Safari).
const PUSH_HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "notify.windows.com", "push.apple.com"];
const pushHost = (url) => {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && PUSH_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
};

const validTime = (t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
function readSub(body) {
  const sub = body?.subscription;
  if (!sub || typeof sub.endpoint !== "string" || !pushHost(sub.endpoint) || typeof sub.keys?.p256dh !== "string" || typeof sub.keys?.auth !== "string") {
    throw new HttpError(400, "subscription ঠিক নেই");
  }
  return { endpoint: sub.endpoint.slice(0, 1000), keys: { p256dh: sub.keys.p256dh.slice(0, 200), auth: sub.keys.auth.slice(0, 100) } };
}

remindersRouter.get("/push/key", (_req, res) => {
  res.json({ publicKey: vapid().publicKey });
});

remindersRouter.get("/users/:id/push", (req, res) => {
  res.json({ subs: pushSubsFor(requireUser(req.params.id)).map(({ endpoint, remindAt }) => ({ endpoint, remindAt })) });
});

remindersRouter.post("/users/:id/push", (req, res) => {
  const id = requireUser(req.params.id);
  const remindAt = req.body?.remindAt;
  if (!validTime(remindAt)) throw new HttpError(400, "সময় HH:MM আকারে দিন");
  savePushSub(id, readSub(req.body), remindAt);
  res.status(201).json({ ok: true, remindAt });
});

remindersRouter.post("/users/:id/push/test", async (req, res) => {
  const id = requireUser(req.params.id);
  const endpoint = req.body?.endpoint;
  const sub = pushSubsFor(id).find((x) => x.endpoint === endpoint);
  if (!sub) throw new HttpError(404, "এই ব্রাউজারে রিমাইন্ডার চালু নেই");
  vapid();
  const ok = await send(sub, { title: "✅ রিমাইন্ডার চালু আছে", body: `${getUser(id).name}, প্রতিদিন ঠিক সময়ে এভাবেই মনে করিয়ে দেব।`, url: "/session", tag: "test" });
  if (!ok) throw new HttpError(502, "নোটিফিকেশন পাঠানো গেল না। ব্রাউজারের অনুমতি দেখুন।");
  res.json({ ok });
});

remindersRouter.delete("/users/:id/push", (req, res) => {
  const id = requireUser(req.params.id);
  const endpoint = req.body?.endpoint;
  if (pushSubsFor(id).some((x) => x.endpoint === endpoint)) deletePushSub(endpoint);
  res.status(204).end();
});
