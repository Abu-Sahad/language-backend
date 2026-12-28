// Compact notation for chapters*.js, expanded into plain objects.
//
// steps: "kind:slug kind:slug …" in study order. Kinds: basics, grammar,
// lesson (old plan days, "lesson:4-7" or "lesson:3"), words, sounds, reading,
// listening, conversation, phrases, chat, scenario, page (key of PAGES).
// frame(en, bn, ...slots): a sentence pattern to tap together; {0} {1} are the
// slots, each "english=বাংলা|english=বাংলা". EVERY combination must be a
// natural sentence.
// check: [question, options, index of the right one, why in Bangla].

export const PAGES = {
  starter: { href: "/starter", label: "Starter Kit", labelBn: "pronoun, প্রশ্নের শব্দ আর ৮টা formula" },
  journal: { href: "/journal", label: "Journal", labelBn: "ইংরেজি ডায়েরি: নিজের একটা লেখা" },
  "level-check": { href: "/teacher?lesson=check", label: "Speaking level check", labelBn: "AI শিক্ষকের সাথে মুখে বলার লেভেল চেক" },
};

const KINDS = new Set(["basics", "grammar", "lesson", "words", "sounds", "reading", "listening", "conversation", "phrases", "chat", "scenario", "page"]);

export function parseSteps(text) {
  return text
    .trim()
    .split(/\s+/)
    .map((s) => {
      const at = s.indexOf(":");
      const kind = s.slice(0, at);
      const slug = s.slice(at + 1);
      if (!KINDS.has(kind) || !slug) throw new Error(`chapters: bad step "${s}"`);
      if (kind === "lesson") {
        const [from, to = from] = slug.split("-").map(Number);
        return { kind: "plan", days: [from, to] };
      }
      if (kind === "page") {
        if (!PAGES[slug]) throw new Error(`chapters: unknown page "${slug}"`);
        return { kind: "page", ...PAGES[slug] };
      }
      return { kind, slug };
    });
}

export function frame(en, bn, ...slots) {
  const parsed = slots.map((s) =>
    s.split("|").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    })
  );
  parsed.forEach((options, k) => {
    if (!en.includes(`{${k}}`) || !bn.includes(`{${k}}`)) throw new Error(`chapters: slot ${k} missing in "${en}"`);
    if (options.length < 2 || options.some(([a, b]) => !a || !b)) throw new Error(`chapters: bad slot ${k} in "${en}"`);
  });
  if (en.includes(`{${slots.length}}`)) throw new Error(`chapters: too few slots in "${en}"`);
  return { en, bn, slots: parsed };
}
