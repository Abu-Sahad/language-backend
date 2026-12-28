// The learner's way through the course: the chapter they are at, and what
// today's session takes from it. Only where the way starts is stored
// (users.start_chapter); the rest is worked out from what is finished, on
// every profile read, and sent as `path`.
//
// A day is about 30 minutes of new lessons, mixed: a rule, some words, then
// something to hear, read or say. The chapter's test comes when its lessons
// are done, the level-up test after the level's last chapter.
//   PUT /api/users/:id/chapter   { n }   start (or go on) from this chapter

import express from "express";
import { chapterOfLesson, firstChapterOf, lastChapterOf } from "./data/chapters.js";
import { course } from "./data/course.js";
import { days } from "./data/curriculum.js";
import { levels } from "./data/levels.js";
import { recommend } from "./data/placement.js";
import { getUser, setProfileHook, setStartChapter } from "./db.js";
import { HttpError, requireUser } from "./http.js";

export const pathRouter = express.Router();

const bn = (n) => n.toLocaleString("bn-BD");

// ---------- The pieces of a chapter ----------

/** Minutes of new lessons a day; a little more is fine when a lesson doesn't fit exactly. */
const DAY = 30;
const EXTRA = 5;
/** What each piece takes. A full lesson: 10 for its words, 20 for the rest. */
const MINUTES = { basics: 10, grammar: 10, plan: 30, words: 10, phrases: 5, sounds: 5, reading: 6, listening: 5, conversation: 6, chapter: 5, level: 10 };
/** A day takes from these in turn: rules, words, input. */
const LANE = { basics: 0, grammar: 0, plan: 0, words: 1, phrases: 1, sounds: 2, reading: 2, listening: 2, conversation: 2 };
/** New words stick when there are few of them: one word pack and at most two word lessons a day. */
const isVocabulary = (u) => u.kind === "words" || u.kind === "basics";

const unit = (kind, slug, chapter, label, labelBn, href, more = {}) => ({ id: `${kind}:${slug}`, kind, slug: String(slug), chapter, label, labelBn, href, minutes: MINUTES[kind], ...more });

/** Chapter number → everything in it that the site can tick off, a range of full lessons one by one. */
const units = new Map(
  course.map((c) => [
    c.n,
    c.steps
      .filter((s) => s.kind in LANE)
      .flatMap((s) => {
        if (s.kind !== "plan") return [unit(s.kind, s.slug, c.n, s.label, s.labelBn ?? null, s.href)];
        const [from, to] = s.days;
        return days
          .filter((d) => d.day >= from && d.day <= to)
          .map((d) => unit("plan", d.day, c.n, `Lesson ${d.day}: ${d.title}`, d.titleBn, `/lesson/${d.day}`, { lesson: d.day }));
      }),
  ])
);
const chapterTest = (c) => unit("chapter", c.n, c.n, `Chapter ${c.n} test`, `অধ্যায় ${bn(c.n)}-এর টেস্ট`, `/chapter/${c.n}#test`);
const levelTest = (c) => unit("level", c.level, c.n, `${levels[c.level].code} level-up test`, `${levels[c.level].code} লেভেল-আপ টেস্ট`, `/levels/${c.level}`);
const closesLevel = (c) => c.n === lastChapterOf(c.level);

/** Everything a learner has finished, as "kind:slug". */
const finishedBy = (user) =>
  new Set([
    ...Object.entries(user.done).flatMap(([kind, slugs]) => slugs.map((s) => `${kind}:${s}`)),
    ...Object.entries(user.progress).filter(([, p]) => p.status === "done").map(([n]) => `plan:${n}`),
  ]);

// ---------- Where the learner is ----------

/** For profiles from before the start was stored: go on from where the old lessons, tests and levels leave them. */
function guessStart(user) {
  let lesson = 1;
  while (lesson <= days.length && user.progress[lesson]?.status === "done") lesson++;
  return Math.max(
    1,
    lesson > days.length ? firstChapterOf(4) : lesson > 1 ? chapterOfLesson(lesson) : 1,
    ...user.done.chapter.map((n) => Number(n) + 1),
    ...user.done.level.map((l) => lastChapterOf(Number(l)) + 1),
    user.testLevel ? firstChapterOf(user.testLevel) : 1,
    user.placement != null ? recommend(user.placement).chapter : 1
  );
}

/** The first chapter not finished; chapter null = only the level-up test is left; level null = the whole course is done. */
function positionOf(start, done) {
  for (const c of course) {
    if (c.n < start) continue;
    if (!done.has(`chapter:${c.n}`)) return { level: c.level, chapter: c.n };
    if (closesLevel(c) && !done.has(`level:${c.level}`)) return { level: c.level, chapter: null };
  }
  return { level: null, chapter: null };
}

// ---------- Today ----------

/**
 * Today's new lessons: what the day held this morning, ticked as it gets done,
 * so the list stays the same all day. Other lessons of the way done today
 * count too, in place of the last open ones.
 */
function todaysUnits(start, done, today) {
  const before = (id) => done.has(id) && !today.has(id);
  const plan = [];
  const turns = [0, 0, 0];
  let minutes = 0;
  const take = (u) => {
    plan.push(u);
    minutes += u.minutes;
    if (u.kind in LANE) turns[LANE[u.kind]]++;
  };
  const vocabulary = () => plan.filter(isVocabulary);
  const fits = (u) =>
    (minutes < DAY / 2 || minutes + u.minutes <= DAY + EXTRA) &&
    (!isVocabulary(u) || (vocabulary().length < 2 && !(u.kind === "words" && vocabulary().some((v) => v.kind === "words"))));

  for (const c of course) {
    if (c.n < start) continue;
    const test = chapterTest(c);
    if (!before(test.id)) {
      // Passing the test early makes the lessons left in the chapter needless.
      const passed = done.has(test.id);
      const open = units.get(c.n).filter((u) => !before(u.id) && !(passed && !done.has(u.id)));
      for (;;) {
        // The kind that had the fewest turns today; within it, the chapter's own order.
        const next = open.filter(fits).sort((x, y) => turns[LANE[x.kind]] - turns[LANE[y.kind]])[0];
        if (!next) break;
        open.splice(open.indexOf(next), 1);
        take(next);
      }
      if (open.length || !(passed || fits(test))) break;
      take(test);
    }
    if (closesLevel(c)) {
      const level = levelTest(c);
      if (!before(level.id)) {
        if (!(done.has(level.id) || fits(level))) break;
        take(level);
      }
    }
    if (minutes >= DAY) break;
  }

  const reached = plan.at(-1)?.chapter ?? 0;
  const others = [...units].filter(([n]) => n >= start && n <= reached).flatMap(([, list]) => list.filter((u) => done.has(u.id) && today.has(u.id) && !plan.includes(u)));
  if (others.length) {
    let total = [...plan, ...others].reduce((m, u) => m + u.minutes, 0);
    for (const u of plan.toReversed()) {
      if (done.has(u.id) || total - u.minutes < DAY) continue;
      total -= u.minutes;
      plan.splice(plan.indexOf(u), 1);
    }
  }
  return [...others, ...plan].map((u) => ({ ...u, done: done.has(u.id) }));
}

const classIdOf = (u) => (u.kind === "plan" ? `day-${u.lesson}` : u.kind === "grammar" ? `g-${u.slug}` : null);

/** The AI teacher's class for today: a topic of today's lessons, or on a day without one the latest topic not yet practised aloud. */
function todaysClass(list, chapter, start, done, today) {
  const before = (u) => done.has(`class:${classIdOf(u)}`) && !today.has(`class:${classIdOf(u)}`);
  const topics = list.filter(classIdOf);
  const earlier = () =>
    course
      .filter((c) => c.level === chapter.level && c.n >= start && c.n <= chapter.n)
      .reverse()
      .flatMap((c) => units.get(c.n).filter(classIdOf))
      .find((u) => !before(u));
  const u = topics.find((x) => !before(x)) ?? topics[0] ?? earlier();
  if (!u) return null;
  const id = classIdOf(u);
  return { id, label: u.label, labelBn: u.labelBn, href: `/teacher?lesson=${id}`, done: done.has(`class:${id}`) };
}

/** Five minutes of talk that use today's lesson: its own topic, the chapter's role-play when the chapter ends, else the chapter's theme. */
function todaysCall(list, chapter, done, today) {
  const lesson = list.find((u) => u.kind === "plan");
  if (lesson) return { href: `/partner?day=${lesson.lesson}`, labelBn: lesson.labelBn, optional: false };
  const ending = list.some((u) => u.id === `chapter:${chapter.n}`);
  const role = ending ? chapter.steps.find((s) => s.kind === "scenario" && (!done.has(`scenario:${s.slug}`) || today.has(`scenario:${s.slug}`))) : null;
  if (role) return { href: role.href, labelBn: role.labelBn, optional: false };
  // Letters, numbers, first words: a phone call can wait.
  const early = chapter.level === 0 && !units.get(chapter.n).some(classIdOf);
  return { href: `/partner?chapter=${chapter.n}`, labelBn: chapter.titleBn, optional: early };
}

export function pathOf(user, start) {
  const done = finishedBy(user);
  const today = new Set(user.stats.today.finished);
  const at = positionOf(start, done);
  const list = todaysUnits(start, done, today);
  const chapter = course.find((c) => c.n === (list[0]?.chapter ?? at.chapter)) ?? null;
  const from = at.chapter ?? (at.level === null ? Infinity : lastChapterOf(at.level) + 1);
  return {
    ...at,
    today: list,
    // The full lesson (1–45) of today, or the next one on the way; the ones before it count as learnt.
    lesson: (list.find((u) => u.lesson) ?? days.map((d) => ({ lesson: d.day })).find(({ lesson }) => chapterOfLesson(lesson) >= from && !done.has(`plan:${lesson}`)))?.lesson ?? days.length,
    class: chapter ? todaysClass(list, chapter, start, done, today) : null,
    call: chapter ? todaysCall(list, chapter, done, today) : { href: "/partner", labelBn: null, optional: false },
    write: chapter ? chapter.write[1] : null,
  };
}

setProfileHook((user) => {
  let start = user.startChapter;
  if (!start) {
    start = guessStart(user);
    setStartChapter(user.id, start);
  }
  return { startChapter: start, path: pathOf(user, start) };
});

/**
 * Passing a level-up test closes the level, also for someone who jumped ahead
 * and left chapters of it (or of earlier levels) open.
 */
export function closeLevel(userId, level) {
  const { path } = getUser(userId);
  const skipped = path.level !== null && (level > path.level || (level === path.level && path.chapter !== null));
  if (skipped) setStartChapter(userId, lastChapterOf(level) + 1);
}

pathRouter.put("/users/:id/chapter", (req, res) => {
  const id = requireUser(req.params.id);
  const n = req.body?.n;
  if (!Number.isInteger(n) || !units.has(n)) throw new HttpError(400, `n: 1–${course.length}`);
  setStartChapter(id, n);
  res.json(getUser(id));
});
