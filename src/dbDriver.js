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

/** Turso's statements add a _metadata field to get() rows; the site never wants it. */
function clean(row) {
  if (!row || typeof row !== "object" || !("_metadata" in row)) return row;
  const { _metadata, ...rest } = row;
  return rest;
}

const bindable = (v) =>
  v === null || v === undefined || typeof v === "number" || typeof v === "bigint" || typeof v === "string" || v instanceof Uint8Array;

/** libsql aborts the whole process on a value SQLite can't store; node:sqlite throws. Throw like node:sqlite. */
function checkArgs(sql, args) {
  const named = args.length === 1 && args[0] && typeof args[0] === "object" && !(args[0] instanceof Uint8Array);
  const values = named ? Object.values(args[0]) : args;
  if (!values.every(bindable)) throw new TypeError(`Provided value cannot be bound to SQLite parameter (${sql.slice(0, 60)})`);
}

function libsqlConnection(path, opts) {
  const Database = createRequire(import.meta.url)("libsql");
  const raw = new Database(path, opts);
  // On a remote database a statement prepared before BEGIN runs outside the
  // transaction (tested against Turso), and db.js often prepares a statement
  // and then runs it inside tx(). So the real statement is prepared at each
  // run/get/all, inside whatever transaction is open at that moment.
  const fresh = (sql, args) => {
    checkArgs(sql, args);
    return raw.prepare(sql);
  };
  return {
    exec: (sql) => raw.exec(sql),
    prepare: (sql) => ({
      run: (...args) => fresh(sql, args).run(...args),
      get: (...args) => clean(fresh(sql, args).get(...args)),
      all: (...args) => fresh(sql, args).all(...args),
    }),
    close: () => raw.close(),
  };
}

export function connect(file) {
  if (isRemote) return libsqlConnection(REMOTE_URL, { authToken: REMOTE_TOKEN });
  if (process.env.DB_DRIVER === "libsql") return libsqlConnection(file);
  return new DatabaseSync(file);
}
