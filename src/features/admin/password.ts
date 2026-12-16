import { randomInt } from "node:crypto";

// Not a server action: kept out of actions.ts so it can never be called from a browser.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/l/I

/** Readable temporary password, e.g. "k7Qm-Xp2d-...": 16 random characters (~92 bits). */
export function makeTemporaryPassword(): string {
  const chars = Array.from({ length: 16 }, () => ALPHABET[randomInt(ALPHABET.length)]);
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join("")).join("-");
}
