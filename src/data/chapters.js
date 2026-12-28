// The course: 50 chapters, beginner to advanced, in study order. A chapter's
// number is its position; `level` is the roadmap level (levels.js) it belongs
// to. Every grammar topic, sound, word pack, story, conversation, listening
// piece and plan lesson of the site belongs to exactly one chapter
// (checkContent.js makes sure).

import { bookMap, unitsTaughtBy } from "./bookMap.js";
import { parseSteps } from "./chapterFormat.js";
import { chaptersPart1 } from "./chapters1.js";
import { chaptersPart2 } from "./chapters2.js";
import { chaptersPart3 } from "./chapters3.js";
import { writers } from "./writers.js";

/** A chapter's own refs plus the units of the three starter books its lessons teach (bookMap.js). */
function withStarterBooks(refs, steps) {
  const lessons = new Set(steps.filter((s) => s.slug).map((s) => `${s.kind}:${s.slug}`));
  const starter = Object.keys(bookMap).map((id) => [id, unitsTaughtBy(id, lessons)]).filter(([, units]) => units);
  const at = refs[0]?.[0] === "et" ? 1 : 0;
  return [...refs.slice(0, at), ...starter, ...refs.slice(at)];
}

export const chapters = [...chaptersPart1, ...chaptersPart2, ...chaptersPart3].map((c, i) => {
  const steps = parseSteps(c.steps);
  return { n: i + 1, ...c, steps, refs: withStarterBooks(c.refs, steps), check: c.check ?? [], quote: writers[c.title] };
});

/** Position of every piece of content in the course: "kind:slug" → order. */
const place = new Map();
for (const c of chapters) for (const s of c.steps) if (s.slug && !place.has(`${s.kind}:${s.slug}`)) place.set(`${s.kind}:${s.slug}`, { order: place.size, chapter: c.n, level: c.level });

/** Chapter number that teaches a piece of content, or null. */
export const chapterOf = (kind, slug) => place.get(`${kind}:${slug}`)?.chapter ?? null;
/** Roadmap level (0–6) of the chapter that teaches it, or null. */
export const chapterLevelOf = (kind, slug) => place.get(`${kind}:${slug}`)?.level ?? null;
/** Sorts a list in the order the chapters teach it; pieces in no chapter go last. */
export const inCourseOrder = (kind, items, key = "slug") =>
  [...items].sort((a, b) => (place.get(`${kind}:${a[key]}`)?.order ?? 9999) - (place.get(`${kind}:${b[key]}`)?.order ?? 9999));

/** First and last chapter number of a roadmap level (0–6). */
export const firstChapterOf = (level) => chapters.find((c) => c.level === level).n;
export const lastChapterOf = (level) => chapters.findLast((c) => c.level === level).n;

/** The chapter that holds an old plan day (now "পাঠ n"). */
export const chapterOfLesson = (day) => chapters.find((c) => c.steps.some((s) => s.kind === "plan" && day >= s.days[0] && day <= s.days[1]))?.n ?? null;
