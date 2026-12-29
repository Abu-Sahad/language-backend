// Which SQLite the app talks to.
//
// - On this computer: Node's built-in node:sqlite and the file data/english45.db.
// - On Vercel (or anywhere TURSO_DATABASE_URL is set): a Turso cloud database
//   through the `libsql` package, whose synchronous API matches node:sqlite's
//   prepare().run/get/all closely enough that db.js stays the same.
// - DB_DRIVER=libsql with no Turso URL: libsql on the local file (for testing).
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";

/** The first env value whose name ends with one of these (the Vercel–Turso integration may add a prefix). */
function envEnding(...suffixes) {
  for (const suffix of suffixes) {
    if (process.env[suffix]) return process.env[suffix];
    const key = Object.keys(process.env).find((k) => k.endsWith(`_${suffix}`) && process.env[k]);
    if (key) return process.env[key];
  }
  return "";
}

export const REMOTE_URL = envEnding("TURSO_DATABASE_URL", "LIBSQL_URL");
const REMOTE_TOKEN = envEnding("TURSO_AUTH_TOKEN", "LIBSQL_AUTH_TOKEN");
export const isRemote = Boolean(REMOTE_URL);

const bindable = (v) =>
  v === null || v === undefined || typeof v === "number" || typeof v === "bigint" || typeof v === "string" || v instanceof Uint8Array;

/** libsql aborts the whole process on a value SQLite can't store; node:sqlite throws. Throw like node:sqlite. */
function checkArgs(sql, args) {
  if (!args.every(bindable)) throw new TypeError(`Provided value cannot be bound to SQLite parameter (${sql.slice(0, 60)})`);
}

/** The line to the cloud was cut, after a quiet spell for example. */
const isCut = (err) => /Hrana\(Http\(/.test(err?.message ?? "");
/** That, or the session in the cloud has ended. */
const isLost = (err) => isCut(err) || /CursorClosed|stream not found|stream_?\s?(has )?expired|baton|status=5\d\d/i.test(err?.message ?? "");
/** Another server was writing just then. Nothing has been saved. */
const isBusy = (err) => /SQLITE_BUSY|database is locked/i.test(err?.message ?? "");

const TRIES = 7;
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Prepared statements kept at most; the site has some 250. */
const KEEP = 600;

/**
 * Every call is a trip to the cloud, some milliseconds each, and while it lasts
 * this server does nothing else. So prepared statements are kept, and a question
 * asked twice in one go is answered once. A cut line or a busy database is not
 * the learner's problem: the call is made again.
 */
function libsqlConnection(path, opts) {
  const Database = createRequire(import.meta.url)("libsql");
  let raw;
  // A statement prepared outside a transaction ends the session once it has run.
  // Used inside a transaction it would end that halfway, so the two are kept apart.
  let kept;
  const open = () => {
    raw = new Database(path, opts);
    kept = [new Map(), new Map()];
  };
  open();

  const statement = (sql) => {
    const mine = kept[Number(raw.inTransaction)];
    let s = mine.get(sql);
    if (!s) {
      if (mine.size >= KEEP) mine.clear();
      s = raw.prepare(sql);
      mine.set(sql, s);
    }
    return s;
  };

  /** Gets ready for one more try, if the error is one that passes. */
  const recover = (err, tries) => {
    if (tries >= TRIES || !(isLost(err) || isBusy(err))) return false;
    // After one cut the driver finds a new line by itself. If that fails too, or the session is gone, start afresh.
    if (isLost(err) && !(isCut(err) && tries === 1)) open();
    pause(Math.min(40 * 2 ** (tries - 1), 1200) * (0.5 + Math.random()));
    return true;
  };
  /** Inside a transaction an error goes up, and the whole of it is done again (transaction). */
  const again = (fn) => {
    for (let tries = 1; ; tries++) {
      const inside = raw.inTransaction;
      try {
        return fn();
      } catch (err) {
        if (inside || !recover(err, tries)) throw err;
      }
    }
  };

  // Rows read since the last write, for as long as the code runs without a break.
  let seen = null;
  const read = (sql, args) => {
    checkArgs(sql, args);
    if (!seen) {
      seen = new Map();
      queueMicrotask(() => (seen = null));
    }
    const key = `${sql}\n${args.map((a) => `${typeof a}:${a}`).join("\n")}`;
    let rows = seen.get(key);
    if (!rows) {
      // Always all rows: a reply left half read costs a new connection for the next call.
      rows = again(() => statement(sql).all(...args));
      seen?.set(key, rows);
    }
    return rows.map((r) => ({ ...r }));
  };

  return {
    exec(sql) {
      seen = null;
      if (!/^\s*(BEGIN|COMMIT|ROLLBACK)/i.test(sql)) return again(() => raw.exec(sql));
      try {
        raw.exec(sql);
      } catch (err) {
        // Cut at COMMIT: the session still waits for it, unless it did arrive. Then this fails too, and nothing is done twice.
        if (sql !== "COMMIT" || !isCut(err)) throw err;
        raw.exec(sql);
      }
    },
    prepare: (sql) => ({
      run(...args) {
        checkArgs(sql, args);
        seen = null;
        return again(() => statement(sql).run(...args));
      },
      get: (...args) => read(sql, args)[0],
      all: (...args) => read(sql, args),
    }),
    /** After a transaction that failed: true if it should be done again. */
    recover(err, tries, committing) {
      // Whether it was saved is not known: never risk doing it twice.
      if (committing && isLost(err)) return false;
      if (raw.inTransaction) open();
      return recover(err, tries);
    },
    close: () => raw.close(),
  };
}

export function connect(file) {
  if (isRemote) return libsqlConnection(REMOTE_URL, { authToken: REMOTE_TOKEN });
  if (process.env.DB_DRIVER === "libsql") return libsqlConnection(file);
  return new DatabaseSync(file);
}

/** Runs fn as one transaction: all of it is saved, or nothing. It may run more than once, so it must only touch the database. */
export function transaction(db, fn) {
  for (let tries = 1; ; tries++) {
    let committing = false;
    try {
      // IMMEDIATE waits for other writers at the start; a plain BEGIN fails at its first write if somebody else wrote in the meantime.
      db.exec("BEGIN IMMEDIATE");
      const result = fn();
      committing = true;
      db.exec("COMMIT");
      return result;
    } catch (err) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // Already ended: keep the real error.
      }
      if (!db.recover?.(err, tries, committing)) throw err;
    }
  }
}
