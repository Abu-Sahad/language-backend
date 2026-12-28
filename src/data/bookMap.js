// The three books a beginner is told to start with, unit by unit: which lesson
// of this site teaches the same thing. Used for the page /books, for the unit
// numbers under every chapter (chapters.js) and for a startup check that no
// unit is left out (checkContent.js). Only unit NUMBERS and our own lesson
// names appear on the site, nothing from inside the books.
//
// One line per unit or range: "units lesson lesson …". A lesson without a kind
// is of the book's own kind; others are written kind:slug.

/** "1-2 be-verb" → { label: "1–2", numbers: [1, 2], lessons: ["grammar:be-verb"] } */
const rows = (kind, text) =>
  text
    .trim()
    .split("\n")
    .map((line) => {
      const [units, ...lessons] = line.trim().split(/\s+/);
      const [from, to = from] = units.split("-");
      const numbers = /^\d/.test(units) ? Array.from({ length: to - from + 1 }, (_, i) => Number(from) + i) : [];
      return {
        label: units.replace("-", "–").replace("App.", "App. "),
        numbers,
        lessons: lessons.map((l) => (l.includes(":") ? l : `${kind}:${l}`)),
      };
    });

export const bookMap = {
  // Essential Grammar in Use, 4th edition
  egiu: {
    units: 115,
    rows: rows(
      "grammar",
      `
      1-2 be-verb
      3-4 present-continuous
      5-6 present-simple
      7 present-simple questions
      8 present-continuous present-simple
      9 have-has
      10-12 past-simple
      13-14 past-continuous
      15 present-perfect
      16 present-perfect still-yet-already
      17 present-perfect
      18 present-perfect present-perfect-continuous
      19 time-prepositions
      20 present-perfect past-simple
      21 passive-voice
      22 advanced-passive
      23 verb-forms
      24 past-simple
      25 arrangements-shall
      26-27 future
      28 arrangements-shall future
      29 modals-of-possibility
      30 modals
      31 must-have-to
      32 modals
      33 must-have-to
      34 would-like
      35 imperatives
      36 used-to
      37 there-is-are
      38 there-was-will-be
      39 it-sentences
      40 so-neither
      41 question-tags
      42 so-neither
      43 short-forms
      44 questions
      45 subject-questions
      46 what-like
      47 which-one how-questions
      48 how-questions
      49 embedded-questions
      50 reported-speech
      51 verb-forms
      52 gerund-infinitive
      53 want-someone-to
      54 to-for-purpose
      55 go-home-to-work
      56 get
      57 make-do-take
      58 make-do-take have-has
      59 pronouns
      60 pronouns possessives
      61-62 possessives
      63 myself-yourself
      64 possessives
      65 articles
      66 plurals
      67-68 countable-uncountable
      69-70 articles
      71 go-home-to-work
      72 articles
      73 advanced-articles
      74 this-that
      75 which-one
      76 countable-uncountable something-anything
      77 something-anything most-some-none
      78-79 something-anything
      80 all-every-each
      81-82 most-some-none
      83-84 countable-uncountable
      85-86 adjectives-adverbs
      87-88 comparatives
      89 as-as
      90 comparatives
      91-92 too-enough-so-such
      93-94 word-order
      95 still-yet-already
      96 give-me
      97 connectors
      98 when-before-after
      99 conditionals
      100 second-conditional
      101-102 relative-clauses
      103 prepositions
      104 time-prepositions
      105 when-before-after time-prepositions
      106-107 prepositions
      108 prepositions go-home-to-work
      109 prepositions
      110 movement-prepositions
      111 by-with-on
      112-113 word-prepositions
      114-115 everyday-phrasal-verbs
      App.1 passive-voice
      App.2-3 past-simple
      App.4 short-forms
      App.5 plurals
      App.6-7 everyday-phrasal-verbs words:phrasal-verbs
      `
    ),
  },

  // English Vocabulary in Use Elementary, 3rd edition
  vocel: {
    units: 60,
    rows: rows(
      "words",
      `
      1 family
      2 life-events
      3 body
      4 clothes
      5 describing-people
      6 health
      7 feelings
      8 basics:greetings phrases:greetings
      9 phrases:short-replies
      10 food-drink fruits-vegetables
      11 kitchen
      12 bedroom-bathroom
      13 living-room
      14 jobs
      15 school-things education
      16 technology
      17 phone-internet
      18 travel
      19 money-shopping
      20 online-shopping
      21 hotel
      22 eating-out
      23 sports-hobbies
      24 films-music
      25 sports-hobbies
      26 films-music
      27 countries
      28 weather
      29 in-the-city
      30 nature
      31 animals
      32 transport
      33 festivals-culture
      34 crime-law
      35 films-music news-society
      36 everyday-problems
      37 news-society environment
      38 grammar:make-do-take
      39 grammar:go-home-to-work
      40-41 grammar:make-do-take
      42 moving
      43 grammar:make-do-take
      44 confusing-words
      45 grammar:get
      46 grammar:everyday-phrasal-verbs
      47 daily-actions
      48 grammar:say-tell
      49 moving
      50 grammar:connectors
      51 basics:time
      52 time-words
      53 place-words
      54 grammar:adjectives-adverbs
      55 grammar:countable-uncountable
      56 good-and-bad
      57 grammar:word-prepositions
      58-59 prefixes-suffixes
      60 confusing-words
      `
    ),
  },

  // English Pronunciation in Use Elementary
  pronel: {
    units: 50,
    rows: rows(
      "sounds",
      `
      1 basics:phonics-rules
      2 i-ee
      3 oo-u
      4 ar-u
      5 o-aw
      6 a-e
      7 er-bird
      8 ear-air
      9 ay-e
      10 oh-o
      11-13 puff-ptk
      14 f-p v-b
      15 th-think th-this
      16 z-s
      17 s-sh
      18 ch-j j-z
      19 ng-n
      20 silent-letters
      21 r-sound tongue-twisters
      22 r-sound
      23 w-v y-year
      24-25 clusters
      26 final-clusters
      27 linking
      28 syllables
      29 weak-forms
      30-32 word-stress
      33 pausing
      34-35 linking
      36 pausing
      37-40 weak-forms
      41 grammar:short-forms
      42 s-endings
      43 ed-endings
      44 important-word
      45 pausing
      46 phrases:good-listener
      47-48 important-word
      49-50 intonation
      E5 basics:alphabet
      E6 basics:numbers
      `
    ),
  },
};

/** 1, 2, 3, 7 → "1–3, 7" */
function ranges(numbers) {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const out = [];
  for (const n of sorted) {
    const last = out.at(-1);
    if (last && last[1] === n - 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`));
}

/** The units of a book taught by a set of lessons ("kind:slug"), as text, or "" if none. */
export function unitsTaughtBy(bookId, lessons) {
  const hits = bookMap[bookId].rows.filter((r) => r.lessons.some((l) => lessons.has(l)));
  return [...ranges(hits.flatMap((r) => r.numbers)), ...hits.filter((r) => !r.numbers.length).map((r) => r.label)].join(", ");
}
