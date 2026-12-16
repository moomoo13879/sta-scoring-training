import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createUserClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/site";

// Landing point for every emailed link (confirm email, invite, password reset).
// It accepts all three shapes Supabase can send, so it works with Supabase's
// DEFAULT email templates (no custom SMTP needed) as well as custom ones:
//   ?code=...            PKCE flow (default templates; sign-up and password reset)
//   ?token_hash=&type=   custom templates (supabase/templates/*.html)
//   #access_token=...    implicit flow (invites sent by an administrator).
//                        The fragment never reaches the server, so we hand over
//                        to the /auth/callback page, which reads it in the browser.
const ALLOWED_TYPES: EmailOtpType[] = ["signup", "invite", "recovery", "email", "magiclink", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const defaultNext = type === "invite" || type === "recovery" ? "/set-password" : "/dashboard";
  const next = safeNextPath(searchParams.get("next"), defaultNext);

  if (code) {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    return NextResponse.redirect(new URL("/login?link=expired", request.url));
  }

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    return NextResponse.redirect(new URL("/login?link=expired", request.url));
  }

  // No code in the query: the tokens (or an error) may be in the URL fragment.
  // Browsers keep the fragment across this redirect.
  const callback = new URL("/auth/callback", request.url);
  if (searchParams.get("next")) callback.searchParams.set("next", next);
  return NextResponse.redirect(callback);
}
