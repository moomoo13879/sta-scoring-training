import { execFileSync } from "node:child_process";

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const DB_URL = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

/** Runs SQL against the LOCAL test database only. */
export function sql(query: string): string {
  if (!DB_URL.includes("127.0.0.1") && !DB_URL.includes("localhost")) throw new Error("E2E SQL only runs against a local database");
  return execFileSync("psql", [DB_URL, "-tA", "-c", query], { encoding: "utf8" }).trim();
}

/**
 * Finds the newest email to an address in the local Mailpit inbox and returns
 * its action link. Works with Supabase's default templates (a /auth/v1/verify
 * link) and with the custom ones (a direct /auth/confirm link).
 */
export async function latestConfirmLink(to: string, after = 0): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    const newest = list.messages?.[0];
    if (newest && Date.parse(newest.Created) > after) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${newest.ID}`)).json();
      const m = String(msg.HTML).match(/href="([^"]*\/auth\/(?:v1\/verify|confirm)[^"]*)"/);
      if (m) return m[1].replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email with a sign-in link found for ${to}`);
}
