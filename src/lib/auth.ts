import "server-only";
import { redirect } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";

export type AppRole = "super_admin" | "training_admin" | "trainer" | "learner";
export type AccountStatus = "pending" | "active" | "suspended" | "archived";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole | null;
  status: AccountStatus;
  /** Set when an administrator created the account with a temporary password. */
  mustChangePassword: boolean;
};

/**
 * The one place that works out who is signed in. Returns null if nobody is.
 * Identity comes from Supabase Auth (verified token), and role/status from the
 * user's own profile row.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createUserClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, status")
    .eq("id", auth.user.id)
    .single();
  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
    status: profile.status,
    mustChangePassword: auth.user.app_metadata?.must_change_password === true,
  };
}

/** Any active account. Pending or suspended users go to the waiting page. */
export async function requireActiveUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "active" || !user.role) redirect("/pending");
  if (user.mustChangePassword) redirect("/set-password");
  return user;
}

export function isAdminRole(role: AppRole | null): boolean {
  return role === "super_admin" || role === "training_admin";
}

export function canViewAllProgress(role: AppRole | null): boolean {
  return isAdminRole(role) || role === "trainer";
}

/** Super Administrator or Training Administrator. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireActiveUser();
  if (!isAdminRole(user.role)) redirect("/dashboard");
  return user;
}

/** Admins and trainers (read-only oversight). */
export async function requireProgressViewer(): Promise<CurrentUser> {
  const user = await requireActiveUser();
  if (!canViewAllProgress(user.role)) redirect("/dashboard");
  return user;
}
