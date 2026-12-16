"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeNextPath, siteUrl } from "@/lib/site";
import { MIN_PASSWORD_LENGTH, isAllowedSignupEmail, registerSchema } from "./validation";

export type FormState = { error?: string; message?: string };

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // Same message for every failure, so the form does not reveal which emails exist.
  if (error) return { error: "Email or password is incorrect, or the email is not yet confirmed." };
  redirect("/dashboard");
}

export async function register(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    fullName: form.get("fullName"),
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  const { fullName, email, password } = parsed.data;
  if (!isAllowedSignupEmail(email)) {
    return { error: "Self-registration is only open to STA email addresses. Ask a training administrator to invite you." };
  }

  const supabase = await createUserClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${siteUrl()}/auth/confirm` },
  });
  if (error) return { error: "Registration could not be completed. Please try again or contact an administrator." };
  return {
    message: "Check your email to confirm your address. An administrator then needs to approve your account before you can start training.",
  };
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  const email = z.string().trim().email().safeParse(form.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const supabase = await createUserClient();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/set-password`,
  });
  // Always the same answer, whether or not the account exists.
  return { message: "If an account exists for that address, a reset link is on its way." };
}

export async function setPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) return { error: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (password !== confirm) return { error: "The two passwords do not match." };

  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      error: error.message.toLowerCase().includes("different from the old")
        ? "Choose a password different from your temporary one."
        : "Your link may have expired. Request a new one from the login page.",
    };
  }
  if (data.user?.app_metadata?.must_change_password) {
    await createAdminClient().auth.admin.updateUserById(data.user.id, { app_metadata: { must_change_password: false } });
  }
  redirect(safeNextPath(String(form.get("next") ?? ""), "/dashboard"));
}

export async function signOut(): Promise<void> {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  redirect("/login");
}
