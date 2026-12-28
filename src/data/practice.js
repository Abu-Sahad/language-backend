// Extra practice questions of every grammar topic: slug → [q, options, answer, whyBn][].
import { practiceAdvanced } from "./practiceAdvanced.js";
import { practiceBasic } from "./practiceBasic.js";
import { practiceCore } from "./practiceCore.js";
import { practiceMore } from "./practiceMore.js";
import { practiceStart } from "./practiceStart.js";

export const practice = { ...practiceBasic, ...practiceCore, ...practiceAdvanced, ...practiceMore, ...practiceStart };
