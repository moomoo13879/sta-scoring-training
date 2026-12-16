"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Browser-side Supabase client. Publishable key only; row-level security applies. */
export function createBrowserSupabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
