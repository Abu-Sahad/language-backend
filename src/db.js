// SQLite database (Node's built-in node:sqlite — nothing to install).
// Holds everything about learners: profiles, daily checklists, every test
// attempt, the spaced-repetition word schedule and a daily XP log.
import { existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { connect, isRemote, transaction } from "./dbDriver.js";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const DB_FILE = resolve(process.env.DB_FILE ?? resolve(here, "../data/english45.db"));
const LEGACY_JSON = resolve(here, "../data/db.json");
const TZ = process.env.APP_TZ ?? "Asia/Dhaka";

// ---------- Dates (calendar days in the learner's time zone) ----------

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const today = () => dateFmt.format(new Date());
export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------- Rules ----------

/** Days until a word is shown again, by Leitner box (box 6 = mastered). */
const BOX_INTERVAL = [0, 1, 2, 4, 7, 15, 30];
export const MASTERED_BOX = 6;
const XP = {
  task: 10, // each checklist item, the first time it is ticked
  reviewRight: 2,
  reviewWrong: 1,
  libraryFirstTime: 10, // a grammar topic, story or dialogue, the first time it is finished
};
/** XP per practice activity; all of them together are capped per day. */
export const PRACTICE_XP = { sentence: 3, dictation: 3, speech: 3, journal: 10, chat: 2, mistake: 4, skillRight: 2, skillTry: 1, listening: 3, word: 1 };
const PRACTICE_XP_PER_DAY = 100;
const XP_PER_LEVEL = 150;

// ---------- Schema ----------

let db;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS day_progress (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day         INTEGER NOT NULL,
  tasks       TEXT NOT NULL,              -- JSON array of booleans
  hours       REAL,
  note        TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL,
  ticked_max  INTEGER NOT NULL DEFAULT 0, -- most items ever ticked (XP is paid once)
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS test_attempts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id     INTEGER NOT NULL,
  score       INTEGER NOT NULL,
  total       INTEGER NOT NULL,
  taken_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS test_attempts_user ON test_attempts(user_id, test_id);
CREATE TABLE IF NOT EXISTS word_reviews (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  en          TEXT NOT NULL,
  bn          TEXT NOT NULL,
  day         INTEGER NOT NULL,
  box         INTEGER NOT NULL DEFAULT 0,
  due_on      TEXT NOT NULL,
  right_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  last_seen   TEXT,
  PRIMARY KEY (user_id, en)
);
CREATE INDEX IF NOT EXISTS word_reviews_due ON word_reviews(user_id, due_on);
CREATE TABLE IF NOT EXISTS review_log (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  en            TEXT NOT NULL,
  at            TEXT NOT NULL,
  delta         REAL NOT NULL,            -- days since the word was last seen
  right_before  INTEGER NOT NULL,         -- times recalled before this review
  wrong_before  INTEGER NOT NULL,         -- times forgotten before this review
  recalled      INTEGER NOT NULL          -- 1 or 0: the outcome the memory model learns from
);
CREATE INDEX IF NOT EXISTS review_log_user ON review_log(user_id, id);
CREATE TABLE IF NOT EXISTS skill_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill       TEXT NOT NULL,              -- grammar topic slug
  item        TEXT NOT NULL,              -- which question (practice / quiz item id)
  correct     INTEGER NOT NULL,           -- 1 or 0
  source      TEXT NOT NULL,              -- practice | quiz | tense
  at          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS skill_events_user ON skill_events(user_id, id);
CREATE TABLE IF NOT EXISTS ai_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  skill       TEXT NOT NULL,              -- grammar topic slug
  q           TEXT NOT NULL,
  options     TEXT NOT NULL,              -- JSON array
  answer      INTEGER NOT NULL,
  why_bn      TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  retired     INTEGER NOT NULL DEFAULT 0, -- 1 = taken out (reported, or learners' answers show it is faulty)
  UNIQUE (skill, q)
);
CREATE TABLE IF NOT EXISTS item_reports (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item        TEXT NOT NULL,              -- practice question id a learner said is faulty
  created_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, item)
);
CREATE TABLE IF NOT EXISTS journal (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt      TEXT NOT NULL DEFAULT '',
  text        TEXT NOT NULL,
  words       INTEGER NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS journal_user ON journal(user_id, id);
CREATE TABLE IF NOT EXISTS library_done (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,              -- grammar | words | chapter | level | talk … (the full list is in getUser)
  slug        TEXT NOT NULL,
  score       INTEGER,
  total       INTEGER,
  done_at     TEXT NOT NULL,
  PRIMARY KEY (user_id, kind, slug)
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic       TEXT NOT NULL,
  role        TEXT NOT NULL,              -- user | bot
  text        TEXT NOT NULL,
  data        TEXT,                       -- bot extras as JSON (Bangla, feedback, suggestions)
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_user_topic ON chat_messages(user_id, topic, id);
CREATE INDEX IF NOT EXISTS chat_created ON chat_messages(created_at);
CREATE TABLE IF NOT EXISTS partner_memory (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  partner     TEXT NOT NULL,              -- which speaking partner heard it
  fact        TEXT NOT NULL,              -- e.g. "Works as a teacher in Bogura"
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS partner_memory_user ON partner_memory(user_id, id);
CREATE TABLE IF NOT EXISTS teacher_notes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note        TEXT NOT NULL,              -- e.g. "Forgets 'is' before adjectives"
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS teacher_notes_user ON teacher_notes(user_id, id);
CREATE TABLE IF NOT EXISTS level_checks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level       TEXT NOT NULL,              -- Pre-A1 | A1 | A2 | B1 | B2
  report      TEXT NOT NULL,              -- the examiner's report as JSON
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS level_checks_user ON level_checks(user_id, id);
CREATE TABLE IF NOT EXISTS sound_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sound       TEXT NOT NULL,              -- th, v, w … (speech.js SOUND_TAGS)
  word        TEXT NOT NULL,              -- lower case
  ok          INTEGER NOT NULL,           -- 1 said right, 0 not
  at          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sound_events_user ON sound_events(user_id, id);
CREATE TABLE IF NOT EXISTS sound_stats (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sound       TEXT NOT NULL,              -- th, v, w … (speech.js SOUND_TAGS)
  tries       INTEGER NOT NULL DEFAULT 0,
  misses      INTEGER NOT NULL DEFAULT 0,
  words       TEXT NOT NULL DEFAULT '[]', -- latest words that came out wrong, JSON
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, sound)
);
CREATE TABLE IF NOT EXISTS push_subs (
  endpoint    TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  keys        TEXT NOT NULL,              -- {p256dh, auth} JSON
  remind_at   TEXT NOT NULL,              -- HH:MM in APP_TZ
  last_sent   TEXT,                       -- date (YYYY-MM-DD) of the last reminder
  created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mistake_reviews (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id  INTEGER NOT NULL,           -- the learner's chat_messages row
  status      TEXT NOT NULL,              -- fixed | hidden
  fixes       INTEGER NOT NULL DEFAULT 0, -- times written or said right
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, message_id)
);
CREATE TABLE IF NOT EXISTS mistake_log (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id    INTEGER NOT NULL,
  at            TEXT NOT NULL,
  delta         REAL NOT NULL,            -- days since it was last said right
  fixes_before  INTEGER NOT NULL,         -- times said right before
  misses_before INTEGER NOT NULL,         -- reviews missed before
  words         INTEGER NOT NULL,         -- length of the right sentence
  recalled      INTEGER NOT NULL          -- 1 said right at the review, 0 not
);
CREATE INDEX IF NOT EXISTS mistake_log_user ON mistake_log(user_id, id);
CREATE TABLE IF NOT EXISTS listening_answers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item        TEXT NOT NULL,              -- data/listening.js id
  q           INTEGER NOT NULL,           -- question index
  choice      INTEGER NOT NULL,
  correct     INTEGER NOT NULL,
  attempt     INTEGER NOT NULL,           -- 1 = first time this piece was answered
  plays       INTEGER NOT NULL DEFAULT 1, -- times the audio was played before answering
  at          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS listening_user ON listening_answers(user_id, id);
CREATE TABLE IF NOT EXISTS word_learn (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  en          TEXT NOT NULL,              -- lower case
  bn          TEXT NOT NULL,
  day         INTEGER NOT NULL,           -- the plan day this word belongs to
  source      TEXT NOT NULL DEFAULT 'core', -- core (the day's words) | extra (from the topic packs)
  stage       INTEGER NOT NULL DEFAULT 0, -- 1 seen, 2 recognised, 3 recalled (learnt), 4 used in a sentence
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, en)
);
CREATE INDEX IF NOT EXISTS word_learn_day ON word_learn(user_id, day);
CREATE TABLE IF NOT EXISTS word_marks (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  en          TEXT NOT NULL,              -- lower case
  mark        TEXT NOT NULL,              -- read (goes to the revision) | known (knew it already)
  at          TEXT NOT NULL,
  PRIMARY KEY (user_id, en)
);
CREATE TABLE IF NOT EXISTS word_tries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  en          TEXT NOT NULL,              -- lower case
  ok          INTEGER NOT NULL,
  kind        TEXT NOT NULL,              -- mean | listen | gap | recall | check
  picked      TEXT,                       -- the wrong word chosen, if any
  fresh       INTEGER NOT NULL,           -- 1 = not studied here before, so it shows what the learner knew
  at          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS word_tries_user ON word_tries(user_id, id);
CREATE TABLE IF NOT EXISTS word_notes (
  en          TEXT PRIMARY KEY,           -- the AI's explanation of a word, made once for everyone
  note        TEXT NOT NULL,
  at          TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS word_day_checks (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day         INTEGER NOT NULL,           -- a review day
  en          TEXT NOT NULL,
  at          TEXT NOT NULL,
  PRIMARY KEY (user_id, day, en)
);
CREATE TABLE IF NOT EXISTS speech_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  src         TEXT NOT NULL,              -- where: partner | teacher | chat | drill | words | shadow | mistakes | other
  kind        TEXT NOT NULL,              -- talk (free speech) | assess (a given sentence read aloud)
  engine      TEXT NOT NULL,              -- ai (Whisper, word timings) | browser (the browser's recognizer)
  text        TEXT NOT NULL,
  words       INTEGER NOT NULL,
  seconds     REAL NOT NULL DEFAULT 0,    -- speaking time, first word to last
  wpm         INTEGER,                    -- words a minute (null when unknown)
  pauses      INTEGER NOT NULL DEFAULT 0, -- silences of 0.6 s or more inside the answer
  long_pauses INTEGER NOT NULL DEFAULT 0, -- 1.5 s or more
  fillers     INTEGER NOT NULL DEFAULT 0, -- um, uh, er …
  repeats     INTEGER NOT NULL DEFAULT 0, -- "I I went", restarts
  clarity     INTEGER,                    -- 0–100, how sure the recognizer was
  accuracy    INTEGER,                    -- assess only: 0–100
  fluency     INTEGER,                    -- assess only: 0–100
  detail      TEXT,                       -- JSON: pauses after which words, words that came out wrong
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS speech_events_user ON speech_events(user_id, created_at);
CREATE TABLE IF NOT EXISTS speaking_reports (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date        TEXT NOT NULL,              -- the day the report is about
  ai          TEXT NOT NULL,              -- the AI teacher's summary as JSON
  created_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, date)
);
CREATE TABLE IF NOT EXISTS level_tests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theta       REAL NOT NULL,              -- ability estimate (logits) from the adaptive test
  se          REAL NOT NULL,              -- its standard error
  level       INTEGER NOT NULL,           -- roadmap level id (0 Starter … 6 C1)
  items       INTEGER NOT NULL,           -- questions answered
  correct     INTEGER NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS level_tests_user ON level_tests(user_id, id);
CREATE TABLE IF NOT EXISTS test_responses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  test_id     INTEGER NOT NULL REFERENCES level_tests(id) ON DELETE CASCADE,
  item_id     TEXT NOT NULL,              -- levelTest.js item id
  correct     INTEGER NOT NULL,           -- 1 or 0
  theta       REAL NOT NULL               -- the learner's final estimate, for calibrating the item
);
CREATE INDEX IF NOT EXISTS test_responses_item ON test_responses(item_id);
CREATE TABLE IF NOT EXISTS item_params (
  item_id     TEXT PRIMARY KEY,
  b           REAL NOT NULL,              -- difficulty learned from learners' answers
  n           INTEGER NOT NULL,           -- answers it was learned from
  updated_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS activity (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date        TEXT NOT NULL,
  xp          INTEGER NOT NULL DEFAULT 0,
  practice_xp INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, date)
);
`;

export function openDb() {
  if (db) return isRemote ? "Turso (cloud)" : DB_FILE;
  if (isRemote) {
    db = connect(DB_FILE);
    db.exec("PRAGMA foreign_keys = ON;");
  } else {
    if (process.env.VERCEL) {
      throw new Error("No database: connect a Turso database to this Vercel project (TURSO_DATABASE_URL and TURSO_AUTH_TOKEN).");
    }
    mkdirSync(dirname(DB_FILE), { recursive: true });
    db = connect(DB_FILE);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  }
  db.exec(SCHEMA);
  migrate();
  if (!isRemote) importLegacyJson();
  return isRemote ? "Turso (cloud)" : DB_FILE;
}

/** Tables holding a learner's rows, from the schema (deleted by hand: a remote database may not keep foreign_keys on). */
const USER_TABLES = [...SCHEMA.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([^;]*?)\n\);/g)]
  .filter(([, , body]) => /user_id\s+TEXT[^,\n]*REFERENCES users\(id\)/.test(body))
  .map(([, name]) => name);

/** Column additions for databases made by earlier versions. */
function migrate() {
  // The mistakes notebook's memory model (mistakeMemory.js) added due_at, misses, learnt, last_miss.
  const added = {
    users: ["placement_score INTEGER", "placement_at TEXT", "word_goal INTEGER NOT NULL DEFAULT 10", "start_chapter INTEGER"],
    mistake_reviews: ["due_at TEXT", "misses INTEGER NOT NULL DEFAULT 0", "learnt INTEGER NOT NULL DEFAULT 0", "last_miss TEXT"],
  };
  for (const [table, columns] of Object.entries(added)) {
    const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
    for (const column of columns) {
      if (have.has(column.split(" ")[0])) continue;
      try {
        db.exec(`ALTER TABLE ${table} ADD COLUMN ${column};`);
      } catch (err) {
        // Two cloud instances starting at once may both add it: the other one won.
        if (!/duplicate column/i.test(err.message)) throw err;
      }
    }
  }
}

const tx = (fn) => transaction(db, fn);

/** Adds many rows with one statement per hundred: in the cloud every statement is a trip of its own. Returns how many were added. */
function insertMany(into, rows, after = "") {
  let added = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    const values = part.map((r) => `(${r.map(() => "?").join(", ")})`).join(", ");
    added += Number(db.prepare(`${into} VALUES ${values} ${after}`).run(...part.flat()).changes);
  }
  return added;
}

/** One-time move of profiles from the old JSON file into SQLite. */
function importLegacyJson() {
  if (!existsSync(LEGACY_JSON)) return;
  const { users = {} } = JSON.parse(readFileSync(LEGACY_JSON, "utf8"));
  tx(() => {
    for (const u of Object.values(users)) {
      db.prepare("INSERT OR IGNORE INTO users (id, name, created_at) VALUES (?, ?, ?)").run(
        u.id,
        u.name,
        u.createdAt
      );
      for (const [day, p] of Object.entries(u.progress ?? {})) {
        db.prepare(
          `INSERT OR IGNORE INTO day_progress (user_id, day, tasks, hours, note, status, ticked_max, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(u.id, Number(day), JSON.stringify(p.tasks), p.hours, p.note ?? "", p.status, p.tasks.filter(Boolean).length, p.updatedAt);
      }
      for (const [testId, t] of Object.entries(u.tests ?? {})) {
        db.prepare("INSERT INTO test_attempts (user_id, test_id, score, total, taken_at) VALUES (?, ?, ?, ?, ?)").run(
          u.id,
          Number(testId),
          t.best,
          t.total,
          t.takenAt
        );
      }
    }
  });
  renameSync(LEGACY_JSON, `${LEGACY_JSON}.imported`);
  console.log(`Imported ${Object.keys(users).length} profile(s) from db.json`);
}

// ---------- XP ----------

function addXp(userId, amount, { practice = false } = {}) {
  const date = today();
  db.prepare("INSERT OR IGNORE INTO activity (user_id, date) VALUES (?, ?)").run(userId, date);
  if (practice) {
    const row = db.prepare("SELECT practice_xp FROM activity WHERE user_id = ? AND date = ?").get(userId, date);
    amount = Math.max(0, Math.min(amount, PRACTICE_XP_PER_DAY - row.practice_xp));
    if (amount === 0) return 0;
    db.prepare("UPDATE activity SET practice_xp = practice_xp + ? WHERE user_id = ? AND date = ?").run(amount, userId, date);
  }
  db.prepare("UPDATE activity SET xp = xp + ? WHERE user_id = ? AND date = ?").run(amount, userId, date);
  return amount;
}

export function addPracticeXp(userId, kind) {
  return tx(() => addXp(userId, PRACTICE_XP[kind], { practice: true }));
}

// ---------- Users ----------

export function userExists(id) {
  return !!db.prepare("SELECT 1 FROM users WHERE id = ?").get(id);
}

export function createUser({ id, name, createdAt }) {
  db.prepare("INSERT INTO users (id, name, created_at) VALUES (?, ?, ?)").run(id, name, createdAt);
  return getUser(id);
}

export function deleteUser(id) {
  tx(() => {
    db.prepare("DELETE FROM test_responses WHERE test_id IN (SELECT id FROM level_tests WHERE user_id = ?)").run(id);
    for (const table of USER_TABLES) db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(id);
    db.prepare("DELETE FROM users WHERE id = ?").run(id);
  });
}

/** More of a profile from another module (path.js: where the learner is and today's lessons), set once at start-up. */
let profileHook = () => ({});
export function setProfileHook(fn) {
  profileHook = fn;
}

/** Profile in the shape the site uses, plus summary stats. */
export function getUser(id) {
  const row = db.prepare("SELECT id, name, created_at, placement_score, start_chapter FROM users WHERE id = ?").get(id);
  if (!row) return null;

  const progress = {};
  for (const p of db.prepare("SELECT * FROM day_progress WHERE user_id = ?").all(id)) {
    progress[p.day] = {
      tasks: JSON.parse(p.tasks),
      hours: p.hours,
      note: p.note,
      status: p.status,
      updatedAt: p.updated_at,
    };
  }

  const tests = {};
  const attempts = db
    .prepare("SELECT test_id, score, total, taken_at FROM test_attempts WHERE user_id = ? ORDER BY id")
    .all(id);
  for (const a of attempts) {
    const prev = tests[a.test_id];
    tests[a.test_id] = {
      last: a.score,
      total: a.total,
      best: Math.max(a.score, prev?.best ?? 0),
      attempts: (prev?.attempts ?? 0) + 1,
      takenAt: a.taken_at,
    };
  }

  const done = { wordday: [], grammar: [], reading: [], conversation: [], basics: [], sounds: [], words: [], phrases: [], level: [], exercise: [], talk: [], class: [], scenario: [], chapter: [], speak: [], listening: [] };
  for (const d of db.prepare("SELECT kind, slug FROM library_done WHERE user_id = ?").all(id)) done[d.kind]?.push(d.slug);
  done.listening = db.prepare("SELECT DISTINCT item FROM listening_answers WHERE user_id = ?").all(id).map((r) => r.item);

  const user = {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    placement: row.placement_score,
    startChapter: row.start_chapter,
    // Roadmap level (0 Starter … 6 C1) from the latest adaptive level test, or null.
    testLevel: db.prepare("SELECT level FROM level_tests WHERE user_id = ? ORDER BY id DESC LIMIT 1").get(id)?.level ?? null,
    progress,
    tests,
    done,
    stats: statsFor(id, progress),
  };
  return { ...user, ...profileHook(user) };
}

/** Where the learner's way through the chapters starts. With `untouched`, only for someone who hasn't begun it yet. */
export function setStartChapter(userId, n, { untouched = false } = {}) {
  const begun = `EXISTS (SELECT 1 FROM library_done WHERE user_id = users.id AND kind = 'chapter')
    OR EXISTS (SELECT 1 FROM day_progress WHERE user_id = users.id AND status = 'done')`;
  db.prepare(`UPDATE users SET start_chapter = ? WHERE id = ?${untouched ? ` AND NOT (${begun})` : ""}`).run(n, userId);
}

function streaks(userId) {
  const dates = db
    .prepare("SELECT date FROM activity WHERE user_id = ? AND xp > 0 ORDER BY date")
    .all(userId)
    .map((r) => r.date);
  let best = 0;
  let run = 0;
  let prev = null;
  for (const d of dates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  // The current streak survives until the end of the day after the last active day.
  const t = today();
  const current = prev === t || prev === addDays(t, -1) ? run : 0;
  return { current, best, activeToday: prev === t };
}

/** Extra stats from other modules (e.g. the daily word task), set once at start-up. */
let statsHook = () => ({});
export function setStatsHook(fn) {
  statsHook = fn;
}

function statsFor(userId, progress) {
  const xp = db.prepare("SELECT COALESCE(SUM(xp), 0) AS xp FROM activity WHERE user_id = ?").get(userId).xp;
  const words = db
    .prepare(
      `SELECT COUNT(*) AS started,
              COALESCE(SUM(box >= 3), 0) AS learned,
              COALESCE(SUM(box >= ?), 0) AS mastered,
              COALESCE(SUM(due_on <= ?), 0) AS due
       FROM word_reviews WHERE user_id = ?`
    )
    .get(MASTERED_BOX, today(), userId);
  const entries = Object.values(progress);
  const { current, best, activeToday } = streaks(userId);
  const level = 1 + Math.floor(xp / XP_PER_LEVEL);
  return {
    xp,
    level,
    levelXp: xp % XP_PER_LEVEL,
    levelSize: XP_PER_LEVEL,
    streak: current,
    bestStreak: best,
    activeToday,
    daysDone: entries.filter((p) => p.status === "done").length,
    totalHours: Math.round(entries.reduce((s, p) => s + (p.hours ?? 0), 0) * 10) / 10,
    wordsStarted: words.started,
    wordsLearned: words.learned,
    wordsMastered: words.mastered,
    wordsDue: words.due,
    today: todayActivity(userId),
    mistakesOpen: mistakes(userId).filter((m) => !m.fixed || m.due).length,
    // The plan made at the latest speaking level check.
    plan: latestPlan(userId),
    ...statsHook(userId),
  };
}

/** What the learner has done today (in the app's time zone), for the daily plan. */
function todayActivity(userId) {
  const t = today();
  const since = new Date(Date.now() - 36 * 3600 * 1000).toISOString();
  const isToday = (iso) => !!iso && dateFmt.format(new Date(iso)) === t;
  const xp = db.prepare("SELECT xp FROM activity WHERE user_id = ? AND date = ?").get(userId, t)?.xp ?? 0;
  const reviews = db
    .prepare("SELECT last_seen FROM word_reviews WHERE user_id = ? AND last_seen >= ?")
    .all(userId, since)
    .filter((r) => isToday(r.last_seen)).length;
  const sent = db
    .prepare("SELECT topic, created_at FROM chat_messages WHERE user_id = ? AND role = 'user' AND created_at >= ?")
    .all(userId, since)
    .filter((r) => isToday(r.created_at));
  const journal = db
    .prepare("SELECT created_at FROM journal WHERE user_id = ? AND created_at >= ?")
    .all(userId, since)
    .filter((r) => isToday(r.created_at)).length;
  const fixed = db
    .prepare("SELECT updated_at FROM mistake_reviews WHERE user_id = ? AND status = 'fixed' AND updated_at >= ?")
    .all(userId, since)
    .filter((r) => isToday(r.updated_at)).length;
  // Lessons finished today for the first time, as "kind:slug" (a full lesson is "plan:12").
  const finished = [
    ...db.prepare("SELECT kind, slug, done_at AS at FROM library_done WHERE user_id = ? AND done_at >= ? ORDER BY done_at").all(userId, since),
    ...db.prepare("SELECT 'listening' AS kind, item AS slug, MIN(at) AS at FROM listening_answers WHERE user_id = ? GROUP BY item HAVING MIN(at) >= ?").all(userId, since),
    ...db.prepare("SELECT 'plan' AS kind, day AS slug, updated_at AS at FROM day_progress WHERE user_id = ? AND status = 'done' AND updated_at >= ?").all(userId, since),
  ]
    .filter((r) => isToday(r.at))
    .map((r) => `${r.kind}:${r.slug}`);
  return {
    xp,
    reviews,
    talk: sent.filter((r) => r.topic.startsWith("partner-")).length,
    chat: sent.filter((r) => !r.topic.startsWith("partner-") && r.topic !== "teacher" && r.topic !== "check").length,
    // Answers given in AI teacher classes today.
    teacher: sent.filter((r) => r.topic === "teacher").length,
    journal,
    // Own mistakes said right today.
    mistakes: fixed,
    finished,
  };
}

// ---------- Daily checklist ----------

export function saveDayProgress(userId, day, { tasks, hours, note, status, updatedAt }) {
  return tx(() => {
    const ticked = tasks.filter(Boolean).length;
    const prev = db.prepare("SELECT ticked_max FROM day_progress WHERE user_id = ? AND day = ?").get(userId, day);
    const newlyTicked = ticked - (prev?.ticked_max ?? 0);
    if (newlyTicked > 0) addXp(userId, newlyTicked * XP.task);
    db.prepare(
      `INSERT INTO day_progress (user_id, day, tasks, hours, note, status, ticked_max, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, day) DO UPDATE SET
         tasks = excluded.tasks, hours = excluded.hours, note = excluded.note, status = excluded.status,
         ticked_max = MAX(day_progress.ticked_max, excluded.ticked_max), updated_at = excluded.updated_at`
    ).run(userId, day, JSON.stringify(tasks), hours, note, status, ticked, updatedAt);
    return { tasks, hours, note, status, updatedAt };
  });
}

// ---------- Tests ----------

export function addTestAttempt(userId, testId, score, total) {
  tx(() => {
    const takenAt = new Date().toISOString();
    // Score counts as XP for the first attempt of each test per day.
    const triedToday = db
      .prepare("SELECT 1 FROM test_attempts WHERE user_id = ? AND test_id = ? AND substr(taken_at, 1, 10) = ?")
      .get(userId, testId, takenAt.slice(0, 10));
    if (!triedToday) addXp(userId, score + (score / total >= 0.8 ? 10 : 0));
    db.prepare("INSERT INTO test_attempts (user_id, test_id, score, total, taken_at) VALUES (?, ?, ?, ?, ?)").run(
      userId,
      testId,
      score,
      total,
      takenAt
    );
  });
  return getUser(userId).tests[testId];
}

// ---------- Spaced-repetition word review ----------

/** Adds words to a learner's review deck (words already there are kept). Words just `learnt` come back tomorrow, others are due at once. */
export function addWordsToDeck(userId, words, { learnt = false } = {}) {
  const have = new Set(db.prepare("SELECT lower(en) AS en FROM word_reviews WHERE user_id = ?").all(userId).map((r) => r.en));
  const [box, dueOn] = learnt ? [1, addDays(today(), 1)] : [0, today()];
  return insertMany(
    "INSERT OR IGNORE INTO word_reviews (user_id, en, bn, day, box, due_on)",
    words.filter((w) => !have.has(w.en.toLowerCase())).map((w) => [userId, w.en, w.bn, w.day ?? 0, box, dueOn])
  );
}

export function dueWords(userId, limit = 30) {
  return db
    .prepare(
      `SELECT en, bn, day, box, right_count AS right, wrong_count AS wrong, last_seen AS lastSeen FROM word_reviews
       WHERE user_id = ? AND due_on <= ?
       ORDER BY box, due_on, day LIMIT ?`
    )
    .all(userId, today(), limit);
}

/** Every word in a learner's deck that has been reviewed at least once (for the memory model). */
export function seenWords(userId) {
  return db
    .prepare("SELECT en, right_count AS right, wrong_count AS wrong, last_seen AS lastSeen FROM word_reviews WHERE user_id = ? AND last_seen IS NOT NULL")
    .all(userId);
}

/** Review history: every learner's (limit, newest first) or one learner's. */
export function reviewLog(limit = 50000) {
  return db
    .prepare("SELECT user_id AS userId, en, delta, right_before AS right, wrong_before AS wrong, recalled FROM review_log ORDER BY id DESC LIMIT ?")
    .all(limit)
    .reverse();
}
export function reviewLogFor(userId, limit = 2000) {
  return db
    .prepare("SELECT en, delta, right_before AS right, wrong_before AS wrong, recalled FROM review_log WHERE user_id = ? ORDER BY id DESC LIMIT ?")
    .all(userId, limit);
}
export const reviewLogCount = (userId) =>
  userId
    ? db.prepare("SELECT COUNT(*) AS n FROM review_log WHERE user_id = ?").get(userId).n
    : db.prepare("SELECT COUNT(*) AS n FROM review_log").get().n;

/** How often each word is recalled / forgotten, over all learners (word difficulty). */
export function wordTotals() {
  return db
    .prepare("SELECT lower(en) AS en, SUM(right_count) AS right, SUM(wrong_count) AS wrong FROM word_reviews GROUP BY lower(en)")
    .all();
}

export function deckSummary(userId) {
  const byBox = db
    .prepare("SELECT box, COUNT(*) AS n FROM word_reviews WHERE user_id = ? GROUP BY box")
    .all(userId);
  const boxes = Array.from({ length: MASTERED_BOX + 1 }, (_, box) => byBox.find((b) => b.box === box)?.n ?? 0);
  const upcoming = db
    .prepare(
      `SELECT due_on AS date, COUNT(*) AS n FROM word_reviews
       WHERE user_id = ? AND due_on > ? GROUP BY due_on ORDER BY due_on LIMIT 7`
    )
    .all(userId, today());
  return { boxes, upcoming };
}

/**
 * Records a review. `intervalFor(word after the answer)` gives the days until
 * the next review (the memory model); without it the fixed Leitner boxes are used.
 */
export function answerReview(userId, en, correct, intervalFor) {
  return tx(() => {
    const w = db
      .prepare("SELECT box, due_on, right_count AS right, wrong_count AS wrong, last_seen AS lastSeen FROM word_reviews WHERE user_id = ? AND en = ?")
      .get(userId, en);
    if (!w) return null;
    const t = today();
    const now = new Date();
    const wasDue = w.due_on <= t;
    const box = correct ? Math.min(w.box + 1, MASTERED_BOX) : 1;
    // What the memory model learns from: how long since last seen, and was it remembered.
    if (w.lastSeen) {
      const delta = Math.max(0, (now.getTime() - new Date(w.lastSeen).getTime()) / 86_400_000);
      db.prepare("INSERT INTO review_log (user_id, en, at, delta, right_before, wrong_before, recalled) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
        userId, en, now.toISOString(), delta, w.right, w.wrong, correct ? 1 : 0
      );
    }
    const after = { en, right: w.right + (correct ? 1 : 0), wrong: w.wrong + (correct ? 0 : 1) };
    // A missed word comes back tomorrow; a known word waits as long as the model expects it to stay remembered.
    const days = !correct ? 1 : intervalFor ? intervalFor(after) : BOX_INTERVAL[box];
    const dueOn = addDays(t, days);
    db.prepare(
      `UPDATE word_reviews SET box = ?, due_on = ?, last_seen = ?,
         right_count = right_count + ?, wrong_count = wrong_count + ?
       WHERE user_id = ? AND en = ?`
    ).run(box, dueOn, now.toISOString(), correct ? 1 : 0, correct ? 0 : 1, userId, en);
    const xp = wasDue ? addXp(userId, correct ? XP.reviewRight : XP.reviewWrong) : 0;
    return { en, box, dueOn, days, xp };
  });
}

// ---------- The vocabulary page (vocabulary.js) ----------

/** The learner's revision deck and marks, by lower-case word. */
export function wordShelf(userId) {
  const deck = db
    .prepare("SELECT en, bn, box, due_on AS dueOn, right_count AS right, wrong_count AS wrong, last_seen AS lastSeen FROM word_reviews WHERE user_id = ?")
    .all(userId);
  const marks = db.prepare("SELECT en, mark FROM word_marks WHERE user_id = ?").all(userId);
  return { today: today(), deck: new Map(deck.map((r) => [r.en.toLowerCase(), r])), marks: new Map(marks.map((r) => [r.en, r.mark])) };
}

/** Marks words read (they join the revision, back tomorrow) or known (no revision), or clears the mark (null). */
export function markWords(userId, words, mark) {
  const keys = words.map((w) => w.en.toLowerCase());
  const list = keys.map(() => "?").join(", ");
  tx(() => {
    const at = new Date().toISOString();
    if (mark === null) db.prepare(`DELETE FROM word_marks WHERE user_id = ? AND en IN (${list})`).run(userId, ...keys);
    else
      insertMany(
        "INSERT INTO word_marks (user_id, en, mark, at)",
        keys.map((k) => [userId, k, mark, at]),
        "ON CONFLICT(user_id, en) DO UPDATE SET mark = excluded.mark, at = excluded.at"
      );
    // Out of the revision again, but a word with a history there stays.
    if (mark !== "read") db.prepare(`DELETE FROM word_reviews WHERE user_id = ? AND last_seen IS NULL AND lower(en) IN (${list})`).run(userId, ...keys);
  });
  if (mark === "read") addWordsToDeck(userId, words, { learnt: true });
}

export function addWordTry(userId, { en, ok, kind, picked, fresh }) {
  db.prepare("INSERT INTO word_tries (user_id, en, ok, kind, picked, fresh, at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    userId, en.toLowerCase(), ok ? 1 : 0, kind, picked ?? null, fresh ? 1 : 0, new Date().toISOString()
  );
}

/** What learners knew before studying it here: first answers and "I know this" marks, newest first. One learner's, or everyone's. */
export function knowledgeRows(userId = null, limit = 20000) {
  const own = userId ? "AND user_id = ?" : "";
  const args = userId ? [userId, limit] : [limit];
  return [
    ...db.prepare(`SELECT user_id AS userId, en, ok, kind FROM word_tries WHERE fresh = 1 ${own} ORDER BY id DESC LIMIT ?`).all(...args),
    ...db.prepare(`SELECT user_id AS userId, en, 1 AS ok, 'mark' AS kind FROM word_marks m WHERE mark = 'known' ${own}
       AND NOT EXISTS (SELECT 1 FROM word_tries t WHERE t.user_id = m.user_id AND t.en = m.en AND t.fresh = 1) ORDER BY at DESC LIMIT ?`).all(...args),
  ];
}
export const wordTryCount = () => db.prepare("SELECT COUNT(*) AS n FROM word_tries").get().n;

/** Which wrong word learners pick for a word, most often first. */
export const wordMixUps = () =>
  db.prepare("SELECT en, picked, COUNT(*) AS n FROM word_tries WHERE ok = 0 AND picked IS NOT NULL GROUP BY en, picked ORDER BY n DESC LIMIT 3000").all();

export const wordNote = (en) => db.prepare("SELECT note FROM word_notes WHERE en = ?").get(en.toLowerCase())?.note ?? null;
export function saveWordNote(en, note) {
  db.prepare("INSERT INTO word_notes (en, note, at) VALUES (?, ?, ?) ON CONFLICT(en) DO UPDATE SET note = excluded.note, at = excluded.at").run(
    en.toLowerCase(), note, new Date().toISOString()
  );
}

/** Words the learner gets wrong most often. */
export function hardestWords(userId, limit = 8) {
  return db
    .prepare(
      `SELECT en, bn, wrong_count AS wrong, right_count AS right FROM word_reviews
       WHERE user_id = ? AND wrong_count > 0
       ORDER BY wrong_count - right_count DESC, wrong_count DESC LIMIT ?`
    )
    .all(userId, limit);
}

// ---------- Dashboard ----------

export function activityLastDays(userId, n = 28) {
  const t = today();
  const from = addDays(t, -(n - 1));
  const rows = db.prepare("SELECT date, xp FROM activity WHERE user_id = ? AND date >= ?").all(userId, from);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(from, i);
    return { date, xp: rows.find((r) => r.date === date)?.xp ?? 0 };
  });
}

export function testHistory(userId) {
  return db
    .prepare("SELECT test_id AS testId, score, total, taken_at AS takenAt FROM test_attempts WHERE user_id = ? ORDER BY id")
    .all(userId);
}

// ---------- Library progress, placement, journal ----------

/** Marks a lesson as finished; XP only the first time, and `done_at` stays the first time. Returns XP earned. */
export function markDone(userId, kind, slug, score = null, total = null) {
  return tx(() => {
    const prev = db.prepare("SELECT 1 FROM library_done WHERE user_id = ? AND kind = ? AND slug = ?").get(userId, kind, slug);
    db.prepare(
      `INSERT INTO library_done (user_id, kind, slug, score, total, done_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, kind, slug) DO UPDATE SET
         score = MAX(COALESCE(library_done.score, 0), COALESCE(excluded.score, 0)), total = excluded.total`
    ).run(userId, kind, slug, score, total, new Date().toISOString());
    return prev ? 0 : addXp(userId, XP.libraryFirstTime);
  });
}

export function savePlacement(userId, score) {
  db.prepare("UPDATE users SET placement_score = ?, placement_at = ? WHERE id = ?").run(score, new Date().toISOString(), userId);
}

export function addJournalEntry(userId, prompt, text, words) {
  return tx(() => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO journal (user_id, prompt, text, words, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(userId, prompt, text, words, new Date().toISOString());
    const xp = addXp(userId, PRACTICE_XP.journal, { practice: true });
    return { id: Number(lastInsertRowid), xp };
  });
}

export function journalEntries(userId, limit = 50) {
  return db
    .prepare("SELECT id, prompt, text, words, created_at AS createdAt FROM journal WHERE user_id = ? ORDER BY id DESC LIMIT ?")
    .all(userId, limit);
}

export function deleteJournalEntry(userId, id) {
  return db.prepare("DELETE FROM journal WHERE user_id = ? AND id = ?").run(userId, id).changes > 0;
}

export function journalStats(userId) {
  return db
    .prepare("SELECT COUNT(*) AS entries, COALESCE(SUM(words), 0) AS words FROM journal WHERE user_id = ?")
    .get(userId);
}

// ---------- Chat with the bot ----------

const insertChat = (userId, topic, role, text, data, at) =>
  db
    .prepare("INSERT INTO chat_messages (user_id, topic, role, text, data, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(userId, topic, role, text, data == null ? null : JSON.stringify(data), at);

/** Stores the bot's opening line of a topic (no XP). */
export function addChatBotMessage(userId, topic, { text, ...data }) {
  insertChat(userId, topic, "bot", text, data, new Date().toISOString());
}

/** Stores one learner message and the bot's answer; returns XP earned. */
export function addChatTurn(userId, topic, userText, { text, ...data }, earnsXp = true) {
  return tx(() => {
    const now = new Date().toISOString();
    insertChat(userId, topic, "user", userText, null, now);
    insertChat(userId, topic, "bot", text, data, now);
    return earnsXp ? addXp(userId, PRACTICE_XP.chat, { practice: true }) : 0;
  });
}

/** The latest messages of one topic, oldest first. */
export function chatHistory(userId, topic, limit = 80) {
  return db
    .prepare("SELECT role, text, data FROM chat_messages WHERE user_id = ? AND topic = ? ORDER BY id DESC LIMIT ?")
    .all(userId, topic, limit)
    .reverse()
    .map((r) => ({ ...(r.data ? JSON.parse(r.data) : {}), role: r.role, text: r.text }));
}

export function clearChat(userId, topic) {
  db.prepare("DELETE FROM chat_messages WHERE user_id = ? AND topic = ?").run(userId, topic);
}

/** Messages the learner has sent and how many topics they used. */
export function chatStats(userId) {
  const r = db
    .prepare("SELECT COUNT(*) AS messages, COUNT(DISTINCT topic) AS topics FROM chat_messages WHERE user_id = ? AND role = 'user'")
    .get(userId);
  return { messages: r.messages, topics: r.topics };
}

// ---------- Mistakes notebook ----------

const MISTAKE_LIMIT = 300;

/**
 * Every message where the chat tutor or a speaking partner corrected the
 * learner, newest first: what they said, the right version and the tips.
 * Mistakes the learner hid are left out.
 */
// A fixed mistake comes back for review after 1, 3, 7 and 21 days (spaced
// repetition); fixed that many times, it counts as learnt.
const REVIEW_DAYS = [1, 3, 7, 21];

/** When a fixed mistake is due again, or null once it is learnt. */
function reviewAt(fixes, updatedAt) {
  if (!fixes || fixes > REVIEW_DAYS.length || !updatedAt) return null;
  return new Date(new Date(updatedAt).getTime() + REVIEW_DAYS[fixes - 1] * 86_400_000).toISOString();
}

/**
 * The learner's corrected sentences. `sched` (mistakeMemory.js) gives each
 * fixed one its chance of still being remembered now: { recall(m) → 0–1 }.
 */
export function mistakes(userId, sched = null) {
  const rows = db
    .prepare(
      `SELECT u.id, u.topic, u.text AS said, u.created_at AS at, b.data, r.status, COALESCE(r.fixes, 0) AS fixes, r.updated_at AS reviewed,
              COALESCE(r.misses, 0) AS misses, r.due_at AS dueAt, COALESCE(r.learnt, 0) AS learntFlag
         FROM chat_messages u
         JOIN chat_messages b ON b.id = (SELECT MIN(n.id) FROM chat_messages n WHERE n.user_id = u.user_id AND n.topic = u.topic AND n.id > u.id)
         LEFT JOIN mistake_reviews r ON r.user_id = u.user_id AND r.message_id = u.id
        WHERE u.user_id = ? AND u.role = 'user' AND b.role = 'bot' AND b.data IS NOT NULL
          AND (b.data LIKE '%"corrected":"%' OR b.data LIKE '%"excerpt"%')
          AND (r.status IS NULL OR r.status <> 'hidden')
        ORDER BY u.id DESC LIMIT ?`
    )
    .all(userId, MISTAKE_LIMIT);
  const out = [];
  const now = new Date().toISOString();
  for (const r of rows) {
    let d;
    try {
      d = JSON.parse(r.data);
    } catch {
      continue;
    }
    const corrected = typeof d.corrected === "string" && d.corrected.trim() ? d.corrected.trim() : null;
    const tips = (Array.isArray(d.feedback) ? d.feedback : [])
      .filter((f) => f && typeof f.tip === "string")
      .map((f) => ({ excerpt: String(f.excerpt ?? ""), tip: f.tip }));
    if (!corrected && !tips.length) continue;
    const fixed = r.status === "fixed";
    // Scheduled by the memory model (due_at), or by the old fixed steps for older rows.
    const learnt = fixed && (r.learntFlag === 1 || (!r.dueAt && r.fixes > REVIEW_DAYS.length));
    const next = !fixed || learnt ? null : (r.dueAt ?? reviewAt(r.fixes, r.reviewed));
    const words = corrected ? corrected.split(/\s+/).length : r.said.split(/\s+/).length;
    const recall = fixed && sched ? sched.recall({ fixes: r.fixes, misses: r.misses, words, at: r.reviewed }) : null;
    out.push({
      id: r.id,
      topic: r.topic,
      said: r.said,
      corrected,
      tips,
      at: r.at,
      fixed,
      fixes: r.fixes,
      misses: r.misses,
      due: !!next && next <= now,
      next,
      learnt,
      recall: recall == null ? null : Math.round(recall * 100),
    });
  }
  return out;
}

/**
 * Marks one of the learner's corrected messages: "fixed" (written or said
 * right; the first fix earns practice XP), "hide" (not a real mistake) or
 * "reset" (practise again). Returns { xp }, or null if the message isn't theirs.
 */
export function markMistake(userId, messageId, action, sched = null) {
  const own = db.prepare("SELECT 1 FROM chat_messages WHERE id = ? AND user_id = ? AND role = 'user'").get(messageId, userId);
  if (!own) return null;
  return tx(() => {
    const now = new Date().toISOString();
    if (action === "reset") {
      db.prepare("DELETE FROM mistake_reviews WHERE user_id = ? AND message_id = ?").run(userId, messageId);
      return { xp: 0 };
    }
    if (action === "hide") {
      db.prepare(
        `INSERT INTO mistake_reviews (user_id, message_id, status, fixes, updated_at) VALUES (?, ?, 'hidden', 0, ?)
         ON CONFLICT(user_id, message_id) DO UPDATE SET status = 'hidden', updated_at = excluded.updated_at`
      ).run(userId, messageId, now);
      return { xp: 0 };
    }
    const prev = db
      .prepare("SELECT status, fixes, updated_at, COALESCE(misses, 0) AS misses, due_at, COALESCE(learnt, 0) AS learnt, last_miss FROM mistake_reviews WHERE user_id = ? AND message_id = ?")
      .get(userId, messageId);
    const wasFixed = prev?.status === "fixed";
    // Too early for a review: nothing changes (the schedule only moves on when due).
    const next = wasFixed && !prev.learnt ? (prev.due_at ?? reviewAt(prev.fixes, prev.updated_at)) : null;
    const due = wasFixed && !!next && next <= now;
    // A review right after a miss in the same sitting is relearning, not memory: not logged.
    const relearn = !!prev?.last_miss && Date.now() - new Date(prev.last_miss).getTime() < 6 * 3600_000;
    const words = mistakeWords(messageId);
    const log = (recalled) =>
      db.prepare(
        "INSERT INTO mistake_log (user_id, message_id, at, delta, fixes_before, misses_before, words, recalled) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).run(userId, messageId, now, Math.max(0, (Date.now() - new Date(prev.updated_at).getTime()) / 86_400_000), prev.fixes, prev.misses, words, recalled);

    if (action === "missed") {
      // Tried at a review and couldn't say it right: logged once, stays due.
      if (!due || relearn) return { xp: 0 };
      log(0);
      db.prepare("UPDATE mistake_reviews SET misses = misses + 1, last_miss = ? WHERE user_id = ? AND message_id = ?").run(now, userId, messageId);
      return { xp: 0 };
    }

    if (wasFixed && !due) return { xp: 0 };
    if (due && !relearn) log(1);
    const fixes = (prev?.fixes ?? 0) + 1;
    const misses = wasFixed ? prev.misses : 0;
    const days = sched ? sched.interval({ fixes, misses, words }) : (REVIEW_DAYS[fixes - 1] ?? null);
    const learnt = days == null || days >= 60 ? 1 : 0;
    const dueAt = learnt ? null : new Date(Date.now() + days * 86_400_000).toISOString();
    db.prepare(
      `INSERT INTO mistake_reviews (user_id, message_id, status, fixes, updated_at, due_at, misses, learnt) VALUES (?, ?, 'fixed', 1, ?, ?, 0, ?)
       ON CONFLICT(user_id, message_id) DO UPDATE SET status = 'fixed', fixes = fixes + 1, updated_at = excluded.updated_at, due_at = excluded.due_at, learnt = excluded.learnt`
    ).run(userId, messageId, now, dueAt, learnt);
    // The first fix and each review on time earn XP.
    return { xp: addXp(userId, prev?.fixes ? Math.ceil(PRACTICE_XP.mistake / 2) : PRACTICE_XP.mistake, { practice: true }), days, learnt: !!learnt, next: dueAt };
  });
}

// ---------- AI teacher's notes ----------

const TEACHER_NOTES = 20;

/** What the AI teacher noticed the learner finds hard, oldest first. */
export function teacherNotes(userId) {
  return db
    .prepare("SELECT id, note, created_at AS at FROM teacher_notes WHERE user_id = ? ORDER BY id DESC LIMIT ?")
    .all(userId, TEACHER_NOTES)
    .reverse();
}

/** Saves a new note (unless already known) and keeps only the latest ones. Returns true if added. */
export function addTeacherNote(userId, note) {
  const known = teacherNotes(userId);
  if (known.some((n) => sameFact(n.note, note))) return false;
  db.prepare("INSERT INTO teacher_notes (user_id, note, created_at) VALUES (?, ?, ?)").run(userId, note, new Date().toISOString());
  db.prepare(
    "DELETE FROM teacher_notes WHERE user_id = ? AND id NOT IN (SELECT id FROM teacher_notes WHERE user_id = ? ORDER BY id DESC LIMIT ?)"
  ).run(userId, userId, TEACHER_NOTES);
  return true;
}

// ---------- Speaking progress ----------

const BANGLA_LETTERS = /[ঀ-৿]/;

/**
 * The learner's English answers to the AI (teacher, partners, chatbot) over the
 * last `weeks` weeks, per week (the last one ends today): how many, how long,
 * and how many needed no correction.
 */
export function speakingWeeks(userId, weeks = 6) {
  const end = today();
  const start = addDays(end, -7 * weeks + 1);
  const since = new Date(new Date(`${start}T00:00:00Z`).getTime() - 24 * 3600 * 1000).toISOString(); // a day of slack for the time zone
  const rows = db
    .prepare(
      `SELECT u.text, u.created_at AS at, b.data
         FROM chat_messages u
         JOIN chat_messages b ON b.id = (SELECT MIN(n.id) FROM chat_messages n WHERE n.user_id = u.user_id AND n.topic = u.topic AND n.id > u.id)
        WHERE u.user_id = ? AND u.role = 'user' AND b.role = 'bot' AND u.created_at >= ?`
    )
    .all(userId, since);
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    from: addDays(end, -7 * (weeks - i) + 1),
    to: addDays(end, -7 * (weeks - 1 - i)),
    answers: 0,
    words: 0,
    judged: 0,
    clean: 0,
  }));
  for (const r of rows) {
    if (BANGLA_LETTERS.test(r.text)) continue;
    const words = (r.text.match(/[A-Za-z']+/g) ?? []).length;
    if (words < 2) continue;
    const day = dateFmt.format(new Date(r.at));
    const bucket = buckets.find((b) => day >= b.from && day <= b.to);
    if (!bucket) continue;
    let d = {};
    try {
      d = JSON.parse(r.data ?? "{}") ?? {};
    } catch {
      // Unreadable extras: count the answer as corrected-free.
    }
    if (d.check === "none") continue; // a question or small talk in a class, not an answer
    bucket.answers++;
    bucket.words += words;
    if (d.check === "exam") continue; // level-check answers are not corrected
    bucket.judged++;
    if (!d.corrected && !(Array.isArray(d.feedback) && d.feedback.length)) bucket.clean++;
  }
  return buckets.map(({ from, to, answers, words, judged, clean }) => ({
    from,
    to,
    answers,
    avgWords: answers ? Math.round((words / answers) * 10) / 10 : 0,
    judged,
    clean,
  }));
}

// ---------- Speaking analysis (speaking.js) ----------

/** Stores one thing the learner said into the mic, with its voice measures. */
export function addSpeechEvent(userId, e) {
  db.prepare(
    `INSERT INTO speech_events (user_id, src, kind, engine, text, words, seconds, wpm, pauses, long_pauses, fillers, repeats, clarity, accuracy, fluency, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId, e.src, e.kind, e.engine, e.text, e.words, e.seconds ?? 0, e.wpm ?? null, e.pauses ?? 0, e.longPauses ?? 0, e.fillers ?? 0, e.repeats ?? 0,
    e.clarity ?? null, e.accuracy ?? null, e.fluency ?? null, e.detail ? JSON.stringify(e.detail) : null, new Date().toISOString()
  );
}

/** Mic events since an ISO time, oldest first. */
export function speechEventsSince(userId, since) {
  return db
    .prepare(
      `SELECT src, kind, engine, text, words, seconds, wpm, pauses, long_pauses AS longPauses, fillers, repeats, clarity, accuracy, fluency, detail, created_at AS at
         FROM speech_events WHERE user_id = ? AND created_at >= ? ORDER BY id`
    )
    .all(userId, since)
    .map((r) => ({ ...r, detail: r.detail ? JSON.parse(r.detail) : null }));
}

/**
 * The learner's messages to the AI since an ISO time, each with the reply's
 * extras (corrected version, tips, check), oldest first.
 */
export function learnerTurnsSince(userId, since) {
  return db
    .prepare(
      `SELECT u.id, u.topic, u.text, u.created_at AS at, b.data
         FROM chat_messages u
         JOIN chat_messages b ON b.id = (SELECT MIN(n.id) FROM chat_messages n WHERE n.user_id = u.user_id AND n.topic = u.topic AND n.id > u.id)
        WHERE u.user_id = ? AND u.role = 'user' AND b.role = 'bot' AND u.created_at >= ?
        ORDER BY u.id`
    )
    .all(userId, since)
    .map((r) => {
      let d = {};
      try {
        d = JSON.parse(r.data ?? "{}") ?? {};
      } catch {
        // unreadable extras: treat as no correction
      }
      return { id: r.id, topic: r.topic, text: r.text, at: r.at, data: d };
    });
}

/** The first day the learner talked to the AI or used the mic (or null). */
export function firstSpeakingAt(userId) {
  const a = db.prepare("SELECT MIN(created_at) AS at FROM chat_messages WHERE user_id = ? AND role = 'user'").get(userId)?.at;
  const b = db.prepare("SELECT MIN(created_at) AS at FROM speech_events WHERE user_id = ?").get(userId)?.at;
  return [a, b].filter(Boolean).sort()[0] ?? null;
}

export function reportAi(userId, date) {
  const r = db.prepare("SELECT ai, created_at FROM speaking_reports WHERE user_id = ? AND date = ?").get(userId, date);
  return r ? { ...JSON.parse(r.ai), at: r.created_at } : null;
}

export function saveReportAi(userId, date, ai) {
  db.prepare(
    `INSERT INTO speaking_reports (user_id, date, ai, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, date) DO UPDATE SET ai = excluded.ai, created_at = excluded.created_at`
  ).run(userId, date, JSON.stringify(ai), new Date().toISOString());
}

// ---------- Adaptive level test (levelTest.js) ----------

/** Saves a finished adaptive test and its answers; returns the test id. */
export function addLevelTest(userId, { theta, se, level, responses }) {
  return tx(() => {
    const correct = responses.filter((r) => r.correct).length;
    const id = db
      .prepare("INSERT INTO level_tests (user_id, theta, se, level, items, correct, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(userId, theta, se, level, responses.length, correct, new Date().toISOString()).lastInsertRowid;
    insertMany("INSERT INTO test_responses (test_id, item_id, correct, theta)", responses.map((r) => [id, r.id, r.correct ? 1 : 0, theta]));
    return Number(id);
  });
}

export function levelTests(userId, limit = 10) {
  return db
    .prepare("SELECT theta, se, level, items, correct, created_at AS at FROM level_tests WHERE user_id = ? ORDER BY id DESC LIMIT ?")
    .all(userId, limit);
}

/** Every stored answer, for calibrating item difficulty. */
export function allTestResponses() {
  return db.prepare("SELECT item_id AS id, correct, theta FROM test_responses").all();
}
export const testResponseCount = () => db.prepare("SELECT COUNT(*) AS n FROM test_responses").get().n;

export function itemParams() {
  return db.prepare("SELECT item_id AS id, b, n FROM item_params").all();
}
export function saveItemParams(rows) {
  const now = new Date().toISOString();
  tx(() =>
    insertMany(
      "INSERT INTO item_params (item_id, b, n, updated_at)",
      rows.map((r) => [r.id, r.b, r.n, now]),
      "ON CONFLICT(item_id) DO UPDATE SET b = excluded.b, n = excluded.n, updated_at = excluded.updated_at"
    )
  );
}

// ---------- Skills (grammar mastery) ----------

export function addSkillEvent(userId, { skill, item, correct, source }) {
  db.prepare("INSERT INTO skill_events (user_id, skill, item, correct, source, at) VALUES (?, ?, ?, ?, ?, ?)").run(
    userId, skill, item, correct ? 1 : 0, source, new Date().toISOString()
  );
}
export function skillEvents(userId) {
  return db.prepare("SELECT skill, item, correct, source, at FROM skill_events WHERE user_id = ? ORDER BY id").all(userId);
}
/** Every learner's answers (newest `limit`, oldest first), for fitting the skill model. */
export function allSkillEvents(limit = 50000) {
  return db
    .prepare("SELECT user_id AS userId, skill, item, correct, source, at FROM skill_events ORDER BY id DESC LIMIT ?")
    .all(limit)
    .reverse();
}
export const skillEventCount = () => db.prepare("SELECT COUNT(*) AS n FROM skill_events").get().n;

/** Grammar questions the learner answered in smart level tests. */
export function levelTestAnswers(userId) {
  return db
    .prepare(
      `SELECT r.item_id AS item, r.correct, t.created_at AS at FROM test_responses r JOIN level_tests t ON t.id = r.test_id
       WHERE t.user_id = ? AND r.item_id LIKE 'g-%' ORDER BY r.id`
    )
    .all(userId);
}
/** Every learner's level-test grammar answers, for fitting. */
export function allLevelTestAnswers() {
  return db
    .prepare(
      `SELECT t.user_id AS userId, r.item_id AS item, r.correct, t.created_at AS at FROM test_responses r JOIN level_tests t ON t.id = r.test_id
       WHERE r.item_id LIKE 'g-%' ORDER BY r.id`
    )
    .all();
}

export function aiItems() {
  return db
    .prepare("SELECT id, skill, q, options, answer, why_bn AS whyBn FROM ai_items WHERE retired = 0 ORDER BY id")
    .all()
    .map((r) => ({ ...r, options: JSON.parse(r.options) }));
}
export const retireAiItem = (id) => db.prepare("UPDATE ai_items SET retired = 1 WHERE id = ?").run(id).changes > 0;
export function reportItem(userId, item) {
  db.prepare("INSERT OR IGNORE INTO item_reports (user_id, item, created_at) VALUES (?, ?, ?)").run(userId, item, new Date().toISOString());
}
export const reportedBy = (userId) => new Set(db.prepare("SELECT item FROM item_reports WHERE user_id = ?").all(userId).map((r) => r.item));
export const reportCounts = () => db.prepare("SELECT item, COUNT(*) AS n FROM item_reports GROUP BY item ORDER BY n DESC").all();

/** Saves AI-written practice questions; returns the ones that were new. */
export function addAiItems(skill, items) {
  const ins = db.prepare("INSERT OR IGNORE INTO ai_items (skill, q, options, answer, why_bn, created_at) VALUES (?, ?, ?, ?, ?, ?)");
  const now = new Date().toISOString();
  return tx(() => {
    const out = [];
    for (const it of items) {
      const r = ins.run(skill, it.q, JSON.stringify(it.options), it.answer, it.whyBn, now);
      if (r.changes) out.push({ id: Number(r.lastInsertRowid), skill, ...it });
    }
    return out;
  });
}

/** The calendar day (learner's time zone) of an ISO time. */
export const dayOf = (iso) => dateFmt.format(new Date(iso));

/** Saves a speaking level check; the first one each day earns XP. Returns the XP. */
export function addLevelCheck(userId, level, report) {
  return tx(() => {
    const t = today();
    const earlier = db.prepare("SELECT created_at FROM level_checks WHERE user_id = ? ORDER BY id DESC LIMIT 1").get(userId);
    db.prepare("INSERT INTO level_checks (user_id, level, report, created_at) VALUES (?, ?, ?, ?)").run(userId, level, JSON.stringify(report), new Date().toISOString());
    return earlier && dateFmt.format(new Date(earlier.created_at)) === t ? 0 : addXp(userId, 20);
  });
}

/** The learner's level checks, newest first. */
function latestPlan(userId) {
  const row = db.prepare("SELECT report, created_at AS at FROM level_checks WHERE user_id = ? ORDER BY id DESC LIMIT 1").get(userId);
  if (!row) return null;
  const items = JSON.parse(row.report).plan;
  return Array.isArray(items) && items.length ? { at: row.at, items } : null;
}

export function levelChecks(userId, limit = 12) {
  return db
    .prepare("SELECT id, level, report, created_at AS at FROM level_checks WHERE user_id = ? ORDER BY id DESC LIMIT ?")
    .all(userId, limit)
    .map((r) => ({ id: r.id, level: r.level, at: r.at, report: JSON.parse(r.report) }));
}

export function deleteTeacherNote(userId, id) {
  return db.prepare("DELETE FROM teacher_notes WHERE user_id = ? AND id = ?").run(userId, id).changes > 0;
}

// ---------- Speaking partner memory ----------

const MEMORY_LIMIT = 40;
const sameFact = (a, b) => a.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() === b.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** What the partners remember about a learner, oldest first. */
export function partnerMemory(userId) {
  return db
    .prepare("SELECT id, partner, fact, created_at AS at FROM partner_memory WHERE user_id = ? ORDER BY id DESC LIMIT ?")
    .all(userId, MEMORY_LIMIT)
    .reverse();
}

/** Saves new facts (skipping ones already known) and keeps only the latest ones. Returns the facts added. */
export function addPartnerFacts(userId, partner, facts) {
  return tx(() => {
    const known = partnerMemory(userId).map((m) => m.fact);
    const added = [];
    for (const fact of facts) {
      if ([...known, ...added].some((k) => sameFact(k, fact))) continue;
      db.prepare("INSERT INTO partner_memory (user_id, partner, fact, created_at) VALUES (?, ?, ?, ?)").run(userId, partner, fact, new Date().toISOString());
      added.push(fact);
    }
    db.prepare(
      "DELETE FROM partner_memory WHERE user_id = ? AND id NOT IN (SELECT id FROM partner_memory WHERE user_id = ? ORDER BY id DESC LIMIT ?)"
    ).run(userId, userId, MEMORY_LIMIT);
    return added;
  });
}

export function deletePartnerFact(userId, id) {
  return db.prepare("DELETE FROM partner_memory WHERE user_id = ? AND id = ?").run(userId, id).changes > 0;
}

export function clearPartnerMemory(userId) {
  db.prepare("DELETE FROM partner_memory WHERE user_id = ?").run(userId);
}

// ---------- Hard sounds (from AI pronunciation checks) ----------

const SOUND_WORDS = 8;

/** Adds one check's results: [{ sound, word, ok }]. */
export function recordSounds(userId, results) {
  if (!results.length) return;
  const now = new Date().toISOString();
  tx(() => {
    const stats = new Map(soundStats(userId).map((s) => [s.sound, s]));
    const touched = new Map();
    for (const r of results) {
      const s = stats.get(r.sound) ?? { tries: 0, misses: 0, words: [] };
      // A word said right drops off the list; a miss moves it to the front.
      const words = s.words.filter((w) => w.toLowerCase() !== r.word.toLowerCase());
      if (!r.ok) words.unshift(r.word);
      const next = { tries: s.tries + 1, misses: s.misses + (r.ok ? 0 : 1), words: words.slice(0, SOUND_WORDS) };
      stats.set(r.sound, next);
      touched.set(r.sound, next);
    }
    insertMany(
      "INSERT INTO sound_stats (user_id, sound, tries, misses, words, updated_at)",
      [...touched].map(([sound, s]) => [userId, sound, s.tries, s.misses, JSON.stringify(s.words), now]),
      "ON CONFLICT(user_id, sound) DO UPDATE SET tries = excluded.tries, misses = excluded.misses, words = excluded.words, updated_at = excluded.updated_at"
    );
    insertMany(
      "INSERT INTO sound_events (user_id, sound, word, ok, at)",
      results.map((r) => [userId, r.sound, r.word.toLowerCase().slice(0, 40), r.ok ? 1 : 0, now])
    );
  });
}

export function soundStats(userId) {
  return db
    .prepare("SELECT sound, tries, misses, words, updated_at AS updatedAt FROM sound_stats WHERE user_id = ?")
    .all(userId)
    .map((r) => ({ ...r, words: JSON.parse(r.words) }));
}

// ---------- Daily reminders (web push) ----------

export function savePushSub(userId, { endpoint, keys }, remindAt) {
  db.prepare(
    `INSERT INTO push_subs (endpoint, user_id, keys, remind_at, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, keys = excluded.keys, remind_at = excluded.remind_at`
  ).run(endpoint, userId, JSON.stringify(keys), remindAt, new Date().toISOString());
}

export function deletePushSub(endpoint) {
  return db.prepare("DELETE FROM push_subs WHERE endpoint = ?").run(endpoint).changes > 0;
}

export function pushSubsFor(userId) {
  return db
    .prepare("SELECT endpoint, keys, remind_at AS remindAt FROM push_subs WHERE user_id = ?")
    .all(userId)
    .map((r) => ({ ...r, keys: JSON.parse(r.keys) }));
}

/** Subscriptions whose reminder time has come today and that got none yet. */
export function duePushSubs(now) {
  return db
    .prepare("SELECT endpoint, user_id AS userId, keys, remind_at AS remindAt FROM push_subs WHERE remind_at <= ? AND (last_sent IS NULL OR last_sent < ?)")
    .all(now.time, now.date)
    .map((r) => ({ ...r, keys: JSON.parse(r.keys) }));
}

export function markPushSent(endpoint, date) {
  db.prepare("UPDATE push_subs SET last_sent = ? WHERE endpoint = ?").run(date, endpoint);
}

/** Share of the words of a that also appear in b (0 to 1), ignoring case and punctuation. */
export function sameWordsShare(a, b) {
  const words = (t) => new Set(String(t).toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) ?? []);
  const x = words(a);
  const y = words(b);
  return x.size ? [...x].filter((w) => y.has(w)).length / x.size : 0;
}

// ---------- Daily word task ----------
// Each plan day has its words (plus extra pack words for a bigger daily goal).
// A word climbs four steps: seen, recognised, recalled (= learnt, and it goes
// into the revision deck for tomorrow), used in a sentence.

const WORD_XP = { learnt: 2, used: 3, check: 1 };

export function wordGoal(userId) {
  return db.prepare("SELECT word_goal FROM users WHERE id = ?").get(userId)?.word_goal ?? 10;
}
export function setWordGoal(userId, goal) {
  db.prepare("UPDATE users SET word_goal = ? WHERE id = ?").run(goal, userId);
}

/** Everything the word pages need about one learner, in three queries. */
export function wordState(userId) {
  const learn = new Map(
    db.prepare("SELECT en, bn, day, source, stage FROM word_learn WHERE user_id = ?").all(userId).map((r) => [r.en, r])
  );
  const boxes = new Map(db.prepare("SELECT lower(en) AS en, box FROM word_reviews WHERE user_id = ?").all(userId).map((r) => [r.en, r.box]));
  const checks = new Map();
  for (const r of db.prepare("SELECT day, en FROM word_day_checks WHERE user_id = ?").all(userId)) {
    if (!checks.has(r.day)) checks.set(r.day, new Set());
    checks.get(r.day).add(r.en);
  }
  const finished = new Set(
    db.prepare("SELECT slug FROM library_done WHERE user_id = ? AND kind = ?").all(userId, "wordday").map((r) => Number(r.slug.replace("day-", "")))
  );
  return { learn, boxes, checks, finished };
}

export function assignExtraWords(userId, day, words) {
  const at = new Date().toISOString();
  insertMany(
    "INSERT OR IGNORE INTO word_learn (user_id, en, bn, day, source, stage, updated_at)",
    words.map((w) => [userId, w.en.toLowerCase(), w.bn, day, "extra", 0, at])
  );
}

/**
 * Moves a word up to `stage` (never down). Reaching "recalled" the first time
 * puts it in the revision deck for tomorrow. Returns the new stage and XP.
 */
export function raiseWordStage(userId, w, stage) {
  return tx(() => {
    const en = w.en.toLowerCase();
    const at = new Date().toISOString();
    const prev = db.prepare("SELECT stage FROM word_learn WHERE user_id = ? AND en = ?").get(userId, en)?.stage ?? 0;
    if (stage <= prev) return { stage: prev, xp: 0, learntNow: false };
    db.prepare(
      `INSERT INTO word_learn (user_id, en, bn, day, source, stage, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, en) DO UPDATE SET stage = excluded.stage, updated_at = excluded.updated_at`
    ).run(userId, en, w.bn, w.day, w.source ?? "core", stage, at);
    let xp = 0;
    const learntNow = prev < 3 && stage >= 3;
    if (learntNow) {
      db.prepare(
        "INSERT OR IGNORE INTO word_reviews (user_id, en, bn, day, box, due_on) VALUES (?, ?, ?, ?, 1, ?)"
      ).run(userId, en, w.bn, w.day, addDays(today(), 1));
      xp += addXp(userId, WORD_XP.learnt);
    }
    if (prev < 4 && stage >= 4) xp += addXp(userId, WORD_XP.used, { practice: true });
    return { stage, xp, learntNow };
  });
}

/** A word answered right on a review day. Returns XP (0 if it was already checked). */
export function checkReviewWord(userId, day, en) {
  return tx(() => {
    const r = db
      .prepare("INSERT OR IGNORE INTO word_day_checks (user_id, day, en, at) VALUES (?, ?, ?, ?)")
      .run(userId, day, en.toLowerCase(), new Date().toISOString());
    return r.changes ? addXp(userId, WORD_XP.check, { practice: true }) : 0;
  });
}

// ---------- Speaking ML (speakingML.js) ----------

/** Learners who spoke or typed to the AI since `since` (ISO), newest activity first. */
export function speakingLearners(since, limit = 3000) {
  return db
    .prepare(
      `SELECT user_id AS id, MAX(at) AS last FROM (
         SELECT user_id, created_at AS at FROM chat_messages WHERE role = 'user' AND created_at >= ?
         UNION ALL SELECT user_id, created_at AS at FROM speech_events WHERE created_at >= ?
       ) GROUP BY user_id ORDER BY last DESC LIMIT ?`
    )
    .all(since, since, limit)
    .map((r) => r.id);
}

/** Every speaking level check (the AI examiner's CEFR verdict), oldest first. */
export function allLevelChecks() {
  return db.prepare("SELECT user_id AS userId, level, created_at AS at FROM level_checks ORDER BY id").all();
}

/** Every adaptive level test result (roadmap level 0–6), oldest first. */
export function allLevelTestResults() {
  return db.prepare("SELECT user_id AS userId, level, se, created_at AS at FROM level_tests ORDER BY id").all();
}

/** How much grammar practice and word review a learner did in [from, to) (ISO times). */
export function studyCounts(userId, from, to) {
  const practice = db.prepare("SELECT COUNT(*) AS n FROM skill_events WHERE user_id = ? AND at >= ? AND at < ?").get(userId, from, to).n;
  const reviews = db.prepare("SELECT COUNT(*) AS n FROM review_log WHERE user_id = ? AND at >= ? AND at < ?").get(userId, from, to).n;
  return { practice, reviews };
}

/** Level checks plus level tests (the speaking level model's labels), for "has new data arrived?". */
export function levelLabelCount() {
  return db.prepare("SELECT (SELECT COUNT(*) FROM level_checks) + (SELECT COUNT(*) FROM level_tests) AS n").get().n;
}

/** Diary sentences already counted as grammar evidence (skills.js). */
export function writingItems(userId) {
  return db.prepare("SELECT DISTINCT item FROM skill_events WHERE user_id = ? AND source = 'writing'").all(userId).map((r) => r.item);
}

/** Every learner's sound results (newest `limit`), for the pronunciation model. */
export function allSoundEvents(limit = 50000) {
  return db.prepare("SELECT user_id AS userId, sound, word, ok, at FROM (SELECT * FROM sound_events ORDER BY id DESC LIMIT ?) ORDER BY id").all(limit);
}
export function soundEventsFor(userId) {
  return db.prepare("SELECT sound, word, ok, at FROM sound_events WHERE user_id = ? ORDER BY id").all(userId);
}
export function soundEventCount() {
  return db.prepare("SELECT COUNT(*) AS n FROM sound_events").get().n;
}

/** Words in the right version of a corrected message (its bot reply's "corrected"), for the mistake model. */
function mistakeWords(messageId) {
  const row = db
    .prepare("SELECT u.text, b.data FROM chat_messages u JOIN chat_messages b ON b.id = (SELECT MIN(n.id) FROM chat_messages n WHERE n.user_id = u.user_id AND n.topic = u.topic AND n.id > u.id) WHERE u.id = ?")
    .get(messageId);
  let text = row?.text ?? "";
  try {
    const d = JSON.parse(row?.data ?? "{}");
    if (typeof d.corrected === "string" && d.corrected.trim()) text = d.corrected;
  } catch {
    /* the learner's own text */
  }
  return text.split(/\s+/).filter(Boolean).length;
}

/** The mistakes notebook's review history (mistakeMemory.js), oldest first. */
export function mistakeLog(limit = 20000) {
  return db
    .prepare(
      "SELECT user_id AS userId, delta, fixes_before AS fixes, misses_before AS misses, words, recalled FROM (SELECT * FROM mistake_log ORDER BY id DESC LIMIT ?) ORDER BY id"
    )
    .all(limit);
}
export function mistakeLogCount() {
  return db.prepare("SELECT COUNT(*) AS n FROM mistake_log").get().n;
}

// ---------- Listening (listening.js) ----------

export function addListeningAnswers(userId, item, answers, plays) {
  return tx(() => {
    const prev = db.prepare("SELECT MAX(attempt) AS n FROM listening_answers WHERE user_id = ? AND item = ?").get(userId, item).n ?? 0;
    const at = new Date().toISOString();
    insertMany(
      "INSERT INTO listening_answers (user_id, item, q, choice, correct, attempt, plays, at)",
      answers.map((a) => [userId, item, a.q, a.choice, a.correct ? 1 : 0, prev + 1, plays, at])
    );
    return prev + 1;
  });
}
/** First attempts only: what the difficulty model learns from. */
export function allListeningAnswers() {
  return db.prepare("SELECT user_id AS userId, item, q, correct, at FROM listening_answers WHERE attempt = 1 ORDER BY id").all();
}
export function listeningAnswersFor(userId) {
  return db.prepare("SELECT item, q, choice, correct, attempt, plays, at FROM listening_answers WHERE user_id = ? ORDER BY id").all(userId);
}
export function listeningAnswerCount() {
  return db.prepare("SELECT COUNT(*) AS n FROM listening_answers WHERE attempt = 1").get().n;
}

// ---------- Engagement (engagement.js) and the daily plan (todayPlan.js) ----------

/** When the learner did anything (answers, reviews, practice, mic, listening) since `since`, oldest first. */
export function activityTimes(userId, since) {
  return db
    .prepare(
      `SELECT at FROM (
         SELECT created_at AS at FROM chat_messages WHERE user_id = ? AND role = 'user' AND created_at >= ?
         UNION ALL SELECT at FROM review_log WHERE user_id = ? AND at >= ?
         UNION ALL SELECT at FROM skill_events WHERE user_id = ? AND at >= ?
         UNION ALL SELECT created_at FROM speech_events WHERE user_id = ? AND created_at >= ?
         UNION ALL SELECT at FROM listening_answers WHERE user_id = ? AND at >= ?
       ) ORDER BY at`
    )
    .all(userId, since, userId, since, userId, since, userId, since, userId, since)
    .map((r) => r.at);
}

/** Every learner's active days (some XP), for the return model. */
export function allActiveDays(since) {
  return db.prepare("SELECT user_id AS userId, date FROM activity WHERE xp > 0 AND date >= ? ORDER BY user_id, date").all(since);
}
export function activeDaysFor(userId) {
  return db.prepare("SELECT date FROM activity WHERE user_id = ? AND xp > 0 ORDER BY date").all(userId).map((r) => r.date);
}

/** Today's (from the local midnight, ISO) counts of each kind of work, to tick off the daily plan. */
export function workSince(userId, since) {
  const n = (sql, ...args) => db.prepare(sql).get(...args).n;
  return {
    reviews: n("SELECT COUNT(*) AS n FROM review_log WHERE user_id = ? AND at >= ?", userId, since),
    practice: n("SELECT COUNT(*) AS n FROM skill_events WHERE user_id = ? AND at >= ? AND source IN ('practice', 'quiz')", userId, since),
    mistakes: n("SELECT COUNT(*) AS n FROM mistake_reviews WHERE user_id = ? AND status = 'fixed' AND updated_at >= ?", userId, since),
    listening: n("SELECT COUNT(DISTINCT item) AS n FROM listening_answers WHERE user_id = ? AND at >= ?", userId, since),
    sounds: n("SELECT COUNT(*) AS n FROM sound_events WHERE user_id = ? AND at >= ?", userId, since),
    answers: n("SELECT COUNT(*) AS n FROM chat_messages WHERE user_id = ? AND role = 'user' AND created_at >= ?", userId, since),
  };
}
