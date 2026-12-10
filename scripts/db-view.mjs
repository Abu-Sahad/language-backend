// ডেটাবেস দেখার ছোট টুল — শুধু পড়ে, কিছু বদলায় না (read-only)।
//
//   node scripts/db-view.mjs                      সব টেবিল আর কয়টা করে row
//   node scripts/db-view.mjs users                একটা টেবিলের শেষ ২০টা row
//   node scripts/db-view.mjs users 50             শেষ ৫০টা row
//   node scripts/db-view.mjs "SELECT name, xp FROM users"   নিজের SELECT query
//
// অন্য ফাইল দেখতে: DB_FILE=path/to/file.db node scripts/db-view.mjs
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = resolve(process.env.DB_FILE ?? resolve(here, "../data/english45.db"));
if (!existsSync(file)) {
  console.error(`ডেটাবেস পাওয়া যায়নি: ${file}`);
  process.exit(1);
}

const db = new DatabaseSync(file, { readOnly: true });
const [arg, limitArg] = process.argv.slice(2);
const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((t) => t.name);

/** Long text (chat messages, JSON) is cut so the table stays readable. */
const short = (rows) =>
  rows.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [k, typeof v === "string" && v.length > 60 ? `${v.slice(0, 57)}...` : v]),
    ),
  );

function show(rows) {
  if (rows.length === 0) console.log("(কোনো row নেই)");
  else console.table(short(rows));
}

try {
  if (!arg) {
    console.log(`ফাইল: ${file}\n`);
    show(tables.map((name) => ({ table: name, rows: db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n })));
    console.log('\nএকটা টেবিল দেখতে: node scripts/db-view.mjs users');
  } else if (tables.includes(arg)) {
    const limit = Math.max(1, Math.min(1000, Number(limitArg) || 20));
    const cols = db.prepare(`PRAGMA table_info("${arg}")`).all().map((c) => c.name);
    console.log(`টেবিল ${arg} — কলাম: ${cols.join(", ")}\n`);
    show(db.prepare(`SELECT * FROM "${arg}" ORDER BY rowid DESC LIMIT ${limit}`).all().reverse());
  } else if (/^\s*(select|with|pragma)\b/i.test(arg)) {
    show(db.prepare(arg).all());
  } else {
    console.error(`"${arg}" নামে কোনো টেবিল নেই। টেবিলগুলো: ${tables.join(", ")}`);
    process.exit(1);
  }
} catch (e) {
  console.error(`ভুল: ${e.message}`);
  process.exit(1);
} finally {
  db.close();
}
