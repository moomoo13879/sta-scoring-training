import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * Supabase client with the SECRET key. It bypasses row-level security, so:
 *   - it must only ever be imported by server code ("server-only" enforces this);
 *   - every caller must check the user's permission first (see src/lib/auth.ts).
 * Used for writing learning records and for administrator actions.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set (see .env.example)");
  return createClient(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
