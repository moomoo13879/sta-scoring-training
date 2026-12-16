import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createUserClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/site";

// Landing point for every emailed link (confirm email, invite, password reset).
// The Supabase email templates must point here; see docs/DEPLOYMENT_GUIDE.md.
const ALLOWED_TYPES: EmailOtpType[] = ["signup", "invite", "recovery", "email", "magiclink", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const defaultNext = type === "invite" || type === "recovery" ? "/set-password" : "/dashboard";
  const next = safeNextPath(searchParams.get("next"), defaultNext);

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL("/login?link=expired", request.url));
}
