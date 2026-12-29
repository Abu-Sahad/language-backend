// Compact notation for the grammar lessons (lessons/*.js), turned into plain
// objects when the server starts. A mistake in a lesson stops the server.
//
//   > opening line(s): what the learner can say after this, or why it is needed
//   # title                a section (ক, খ, গ … on the page)
//   text                   a paragraph of the section
//   - English | বাংলা       an example with its sound button
//   |= a | b | c           head of a table        | a | b | c    a row of it
//   ! text                 a tip, set off from the text
//   [scene]                here comes the moving picture (grammarScenes.ts)
//   x wrong | right | why  a mistake Bangla speakers make
//   @ task | how to start / how to start     say something of your own
//
// Practice, in the order it is done:
//   ? sentence with ___ | a / b* / c | বাংলা | why    choose (* = right)
//   % sentence with the *wrong* word | right sentence | why    find the mistake
//   ~ sentence / another order that is right too | বাংলা | extra / words    put in order
//   = বাংলা | answer / another answer | hint    type it
//
// *word* is marked with the highlighter. A+B in a "~" sentence keeps two words
// on one tile.

const BANGLA = /[\u0980-\u09FF]/;
const plain = (s) => s.replaceAll("*", "");
const list = (s) => (s ? s.split(" / ").map((x) => x.trim()) : []);

/** The same shuffle every time for the same question, so that the right answer isn't always in the same place. */
function shuffled(items, seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((h / 2 ** 32) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** What the learner types and the answer are compared without capitals, punctuation and short forms. */
const words = (s) =>
  s
    .replace(/[.,!?;:"“”]/g, "")
    .trim()
    .split(/\s+/);
/** The first word loses its capital on its tile (it would give the order away), unless it always has one. */
const KEEPS_CAPITAL = /^(I|I'[a-z]+|[A-Z]{2,}.*|English|Bangla|Bangladesh|Dhaka|Sylhet|Khulna|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Rahim|Karim|Sadia|Rafi|Mina|Nadia|Tania|Hasan|Rumana|Arif|Farhan|Jamal|Shila|Mr|Mrs|Ms|Dr)$/;

const EXERCISE = {
  "?"(cells, fail) {
    const [q, choices, bn = "", whyBn = ""] = cells;
    const marked = list(choices);
    const right = marked.filter((o) => o.endsWith("*"));
    if (marked.length < 2 || marked.length > 4 || right.length !== 1) fail("needs 2–4 options with one *");
    const options = marked.map((o) => o.replace(/\*$/, ""));
    if (new Set(options).size !== options.length) fail("same option twice");
    if (!whyBn || !BANGLA.test(whyBn)) fail("no reason in Bangla");
    if (!q.includes("___") && !BANGLA.test(q) && !q.endsWith("?")) fail("no gap and no question");
    if (bn && !BANGLA.test(bn)) fail("third cell should be Bangla");
    return { type: "choice", q, bn, options, answer: options.indexOf(right[0].slice(0, -1)), whyBn };
  },
  "%"(cells, fail) {
    const [wrong, right, whyBn] = cells;
    const marks = wrong.match(/\*[^*]+\*/g) ?? [];
    if (marks.length !== 1) fail("mark one wrong word with *…*");
    if (!right || BANGLA.test(right) || right.includes("*")) fail("second cell: the right sentence");
    if (!whyBn || !BANGLA.test(whyBn)) fail("no reason in Bangla");
    // The marked words are one tile, every other word its own; a "?" right after the mark goes with it.
    const [before, after] = wrong.split(marks[0]);
    const tiles = (s) => s.trim().split(/\s+/).filter(Boolean);
    const [, end, rest] = after.match(/^([.,!?]*)(.*)$/s);
    return { type: "fix", words: [...tiles(before), marks[0].slice(1, -1) + end, ...tiles(rest)], wrong: tiles(before).length, right, whyBn };
  },
  "~"(cells, fail) {
    const [sentences, bn, extra] = cells;
    if (!bn || !BANGLA.test(bn)) fail("second cell should be Bangla");
    const accept = list(sentences);
    const tilesOf = (s) =>
      s
        .replace(/[.!?]+$/, "")
        .split(/\s+/)
        .map((w) => w.replaceAll("+", " "));
    const first = tilesOf(accept[0]);
    if (first.length < 3) fail("too short to put in order");
    const small = (w) => (KEEPS_CAPITAL.test(w.split(" ")[0]) ? w : w[0].toLowerCase() + w.slice(1));
    const key = (tiles) => tiles.map(small).join(" ");
    const same = (a, b) => [...a].sort().join("|") === [...b].sort().join("|");
    for (const other of accept.slice(1)) if (!same(tilesOf(other).map(small).join(" ").split(" "), key(first).split(" "))) fail("the other order should use the same words");
    const tiles = [...first.map(small), ...list(extra)];
    return { type: "order", bn, tiles: shuffled(tiles, accept[0]), accept: accept.map((s) => key(tilesOf(s))), sentence: accept[0].replaceAll("+", " ") };
  },
  "="(cells, fail) {
    const [bn, answers, hint = ""] = cells;
    if (!BANGLA.test(bn)) fail("first cell should be Bangla");
    const accept = list(answers);
    if (!accept.length || accept.some((a) => BANGLA.test(a) || words(a).length < 2)) fail("needs an English answer");
    return { type: "type", bn, hint, accept };
  },
};

/** Puts the right answers of a lesson's choice questions in every place about equally often. */
function spreadAnswers(slug, choices) {
  const places = new Map(); // number of options → places still to use
  choices.forEach((e, k) => {
    const n = e.options.length;
    if (!places.get(n)?.length) places.set(n, shuffled([...e.options.keys()], `${slug}${n}${k}`));
    const right = e.options[e.answer];
    const others = shuffled(e.options.filter((o) => o !== right), e.q);
    e.answer = places.get(n).pop();
    e.options = others.toSpliced(e.answer, 0, right);
  });
}

export function parseLesson(slug, text) {
  const out = { intro: "", sections: [], mistakes: [], say: null, exercises: [] };
  let section = null;
  let table = null;
  for (const raw of text.trim().split("\n")) {
    const line = raw.trim();
    if (!line) {
      table = null;
      continue;
    }
    const fail = (why) => {
      throw new Error(`lesson ${slug}: ${why}: "${line.slice(0, 90)}"`);
    };
    if ((line.match(/\*/g)?.length ?? 0) % 2 && line[0] !== "?") fail("a * without its pair");
    const mark = line[0];
    const rest = line.slice(1).trim();
    const cells = rest.split("|").map((c) => c.trim());
    const block = (b) => {
      if (!section) fail("before the first section");
      section.blocks.push(b);
    };
    if (mark === ">") out.intro += (out.intro ? " " : "") + rest;
    else if (mark === "#") {
      section = { title: rest, blocks: [] };
      out.sections.push(section);
    } else if (mark === "-") {
      if (cells.length !== 2 || BANGLA.test(cells[0]) || !BANGLA.test(cells[1])) fail("an example is English | বাংলা");
      const last = section?.blocks.at(-1);
      if (last?.examples) last.examples.push(cells);
      else block({ examples: [cells] });
    } else if (line.startsWith("|=")) {
      table = { head: line.slice(2).split("|").map((c) => c.trim()), rows: [] };
      block({ table });
    } else if (mark === "|") {
      if (!table) {
        table = { head: null, rows: [] };
        block({ table });
      }
      const width = table.head?.length ?? table.rows[0]?.length ?? cells.length;
      if (cells.length !== width) fail(`a row with ${cells.length} cells, not ${width}`);
      table.rows.push(cells);
    } else if (mark === "!") block({ note: rest });
    else if (line === "[scene]") block({ scene: true });
    else if (line.startsWith("x ")) {
      if (cells.length !== 3 || BANGLA.test(cells[1]) || !BANGLA.test(cells[2])) fail("a mistake is wrong | right | why");
      out.mistakes.push({ wrong: cells[0], right: cells[1], whyBn: cells[2] });
    } else if (mark === "@") {
      if (!BANGLA.test(cells[0]) || !cells[1]) fail("say: task in Bangla | how to start");
      out.say = { taskBn: cells[0], starters: list(cells[1]) };
    } else if (EXERCISE[mark]) out.exercises.push(EXERCISE[mark](cells, fail));
    else {
      if (!BANGLA.test(line)) fail("a paragraph without Bangla (or an unknown mark)");
      block({ p: line });
    }
    if (mark !== "|") table = null;
  }

  const need = (ok, why) => {
    if (!ok) throw new Error(`lesson ${slug}: ${why}`);
  };
  const examples = out.sections.flatMap((s) => s.blocks.flatMap((b) => b.examples ?? []));
  need(out.intro && BANGLA.test(out.intro), "no opening line");
  need(out.sections.length >= 2, "needs two sections or more");
  for (const s of out.sections) need(s.title && s.blocks.length && s.blocks.some((b) => b.p || b.table || b.examples), `section "${s.title}" is empty`);
  const rows = out.sections.reduce((n, s) => n + s.blocks.reduce((m, b) => m + (b.table?.rows.length ?? 0), 0), 0);
  need(examples.length >= 6 && examples.length + rows >= 10, `only ${examples.length} examples and ${rows} table rows`);
  need(new Set(examples.map(([en]) => plain(en))).size === examples.length, "the same example twice");
  need(out.mistakes.length >= 2, "needs two mistakes or more");
  need(out.say, "nothing to say");
  need(out.exercises.length >= 8, `only ${out.exercises.length} exercises`);
  need(new Set(out.exercises.map((e) => e.type)).size >= 3, "needs three kinds of exercise");
  const choices = out.exercises.filter((e) => e.type === "choice");
  need(new Set(choices.map((e) => e.q + e.bn)).size === choices.length, "the same question twice");
  spreadAnswers(slug, choices);
  // Its name in the practice bank (skills.js), so that answers count for the learner's grammar map.
  choices.forEach((e, i) => (e.item = `l-${slug}-${i}`));
  return out;
}
