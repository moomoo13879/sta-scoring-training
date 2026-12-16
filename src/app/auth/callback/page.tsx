"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { safeNextPath } from "@/lib/site";

// Finishes sign-in for links that carry tokens in the URL fragment (#...),
// which only the browser can read: invites from Supabase's default template.
/** Returns an error message, or null after starting the redirect. */
async function finishSignIn(): Promise<string | null> {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  if (hash.get("error") || hash.get("error_description")) return hash.get("error_description") ?? "This link is not valid.";
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  if (!accessToken || !refreshToken) return "This link is incomplete or has already been used.";
  const type = hash.get("type");
  const fallback = type === "invite" || type === "recovery" ? "/set-password" : "/dashboard";
  const { error } = await createBrowserSupabase().auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) return "This link has expired. Ask for a new one.";
  window.location.replace(safeNextPath(query.get("next"), fallback));
  return null;
}

export default function AuthCallbackPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    finishSignIn().then((message) => {
      if (message) setError(message);
    });
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 text-center">
      {error ? (
        <>
          <p className="text-sm text-red-800">{error}</p>
          <Link href="/login" className="mt-4 text-sm text-brand underline">Go to sign in</Link>
        </>
      ) : (
        <p className="text-sm text-slate-600">Signing you in…</p>
      )}
    </main>
  );
}
