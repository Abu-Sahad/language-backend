// The mistakes notebook: every sentence the chat tutor or a speaking partner
// corrected, so the learner can practise saying it right.
//   GET  /api/users/:id/mistakes
//   POST /api/users/:id/mistakes/:mid   { action: "fixed" | "missed" | "hide" | "reset" }
//   GET  /api/mistakes/model             the review-timing model (mistakeMemory.js)
// When a fixed sentence comes back is set by a memory model learned from all
// learners' reviews; practice shows the ones most likely forgotten first.

import express from "express";
import { chatTopics } from "./data/chatTopics.js";
import { partners } from "./data/partners.js";
import { markMistake, mistakes } from "./db.js";
import { HttpError, requireUser } from "./http.js";
import { maybeRetrainMistakes, mistakeModel, mistakeScheduler } from "./mistakeMemory.js";

export const mistakesRouter = express.Router();

const TOPICS = new Map(chatTopics.map((t) => [t.id, { icon: t.icon ?? "💬", label: t.titleBn, href: `/chat?topic=${t.id}` }]));
for (const p of partners) TOPICS.set(`partner-${p.id}`, { icon: p.icon ?? "📞", label: `${p.name}-এর সাথে কল`, href: `/partner` });

TOPICS.set("free", { icon: "💬", label: "AI চ্যাট", href: "/chat?topic=free" });
TOPICS.set("teacher", { icon: "👩‍🏫", label: "শিক্ষকের ক্লাস", href: "/teacher" });

const ACTIONS = new Set(["fixed", "missed", "hide", "reset"]);

mistakesRouter.get("/users/:id/mistakes", (req, res) => {
  const id = requireUser(req.params.id);
  const items = mistakes(id, mistakeScheduler(id)).map((m) => ({
    ...m,
    source: m.topic.startsWith("partner-") ? "partner" : "chat",
    where: TOPICS.get(m.topic) ?? { icon: "💬", label: "চ্যাট", href: "/chat" },
  }));
  const fixed = items.filter((m) => m.fixed).length;
  // "open" = to practise now: never fixed, or fixed earlier and due for review.
  const due = items.filter((m) => m.due).length;
  res.json({ items, counts: { total: items.length, open: items.length - fixed + due, fixed, due } });
});

mistakesRouter.post("/users/:id/mistakes/:mid", (req, res) => {
  const id = requireUser(req.params.id);
  const mid = Number(req.params.mid);
  const action = req.body?.action;
  if (!Number.isInteger(mid) || mid < 1) throw new HttpError(400, "bad mistake id");
  if (!ACTIONS.has(action)) throw new HttpError(400, "unknown action");
  const out = markMistake(id, mid, action, mistakeScheduler(id));
  if (!out) throw new HttpError(404, "mistake not found");
  maybeRetrainMistakes();
  res.json(out);
});

mistakesRouter.get("/mistakes/model", (_req, res) => {
  res.json(mistakeModel());
});
