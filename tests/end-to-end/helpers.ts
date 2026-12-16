import { execFileSync } from "node:child_process";

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const DB_URL = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

/** Runs SQL against the LOCAL test database only. */
export function sql(query: string): string {
  if (!DB_URL.includes("127.0.0.1") && !DB_URL.includes("localhost")) throw new Error("E2E SQL only runs against a local database");
  return execFileSync("psql", [DB_URL, "-tA", "-c", query], { encoding: "utf8" }).trim();
}

/** Finds the newest email to an address in the local Mailpit inbox and returns the first link to /auth/confirm. */
export async function latestConfirmLink(to: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    const id = list.messages?.[0]?.ID;
    if (id) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const m = String(msg.HTML).match(/href="([^"]*\/auth\/confirm[^"]*)"/);
      if (m) return m[1].replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No confirmation email found for ${to}`);
}
