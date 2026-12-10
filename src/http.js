import { userExists } from "./db.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Returns the id if that profile exists, else answers 404. */
export function requireUser(id) {
  if (typeof id !== "string" || !userExists(id)) {
    throw new HttpError(404, "প্রোফাইল পাওয়া যায়নি (profile not found)");
  }
  return id;
}
