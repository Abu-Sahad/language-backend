// Reads settings such as GEMINI_API_KEY from backend/.env, if that file
// exists. Imported first by server.js so every module sees the values.
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const file = resolve(dirname(fileURLToPath(import.meta.url)), "../.env");
if (existsSync(file)) process.loadEnvFile(file);
