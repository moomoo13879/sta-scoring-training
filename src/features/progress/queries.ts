import "server-only";
import { createUserClient } from "@/lib/supabase/server";

// Reads go through the signed-in user's client, so row-level security decides
// what comes back: learners get their own rows, staff get everyone's.

export type LessonRow = { user_id: string; module_slug: string; lesson_slug: string; content_version: string; completed_at: string };
export type AttemptRow = {
  id: string; user_id: string; quiz_slug: string; content_version: string; score: number; max_score: number;
  passed: boolean; pass_mark: number; responses: Record<string, unknown>; submitted_at: string;
};

export async function myLessonProgress(userId: string): Promise<LessonRow[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("lesson_progress").select("*").eq("user_id", userId);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function myAttempts(userId: string): Promise<AttemptRow[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", userId)
    .order("submitted_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getAttempt(id: string): Promise<AttemptRow | null> {
  const supabase = await createUserClient();
  const { data } = await supabase.from("quiz_attempts").select("*").eq("id", id).maybeSingle();
  return data;
}

export type ProfileRow = { id: string; email: string; full_name: string; staff_id: string | null; role: string | null; status: string; created_at: string };

export async function allProgress() {
  const supabase = await createUserClient();
  const [profiles, lessons, attempts] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, staff_id, role, status, created_at").order("full_name"),
    supabase.from("lesson_progress").select("*"),
    supabase.from("quiz_attempts").select("*").order("submitted_at", { ascending: false }),
  ]);
  for (const r of [profiles, lessons, attempts]) if (r.error) throw new Error(r.error.message);
  return {
    profiles: (profiles.data ?? []) as ProfileRow[],
    lessons: (lessons.data ?? []) as LessonRow[],
    attempts: (attempts.data ?? []) as AttemptRow[],
  };
}
