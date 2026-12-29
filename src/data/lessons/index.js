// The full lesson of every grammar topic, by slug, in the notation of
// ../lessonFormat.js. The short fields of a topic (grammar.js) stay for the AI
// teacher, the search and the lists; a learner reads and practises these.

import { parseLesson } from "../lessonFormat.js";
import ch05to07 from "./ch05-07.js";
import ch08to10 from "./ch08-10.js";
import ch11to13 from "./ch11-13.js";
import ch14to16 from "./ch14-16.js";
import ch17to21 from "./ch17-21.js";
import ch22to24 from "./ch22-24.js";
import ch25to27 from "./ch25-27.js";
import ch28to30 from "./ch28-30.js";
import ch32to34 from "./ch32-34.js";
import ch35to37 from "./ch35-37.js";
import ch38to41 from "./ch38-41.js";
import ch42to46 from "./ch42-46.js";
import ch47to50 from "./ch47-50.js";

const written = [
  ch05to07, ch08to10, ch11to13, ch14to16, ch17to21, ch22to24, ch25to27,
  ch28to30, ch32to34, ch35to37, ch38to41, ch42to46, ch47to50,
];

export const lessons = new Map();
for (const file of written) {
  for (const [slug, text] of Object.entries(file)) {
    if (lessons.has(slug)) throw new Error(`lesson ${slug}: written twice`);
    lessons.set(slug, parseLesson(slug, text));
  }
}
