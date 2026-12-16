"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActiveUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { getLesson, getModule, getQuiz } from "@/features/content/load";
import { responsesFromForm, scoreQuiz } from "@/features/quiz/score";

// Learning records are written here, on the server, after checking who the
// user is. The browser only says "I finished" or "these are my answers"; the
// server works out the content version and the score.

export async function markLessonComplete(moduleSlug: string, lessonSlug: string): Promise<void> {
  const user = await requireActiveUser();
  const mod = await getModule(moduleSlug);
  if (!mod.lessons.some((l) => l.slug === lessonSlug)) throw new Error("Unknown lesson");
  const lesson = await getLesson(moduleSlug, lessonSlug);

  const { error } = await createAdminClient()
    .from("lesson_progress")
    .upsert(
      { user_id: user.id, module_slug: moduleSlug, lesson_slug: lessonSlug, content_version: lesson.version, completed_at: new Date().toISOString() },
      { onConflict: "user_id,module_slug,lesson_slug" },
    );
  if (error) throw new Error(`Could not save progress: ${error.message}`);
  revalidatePath("/dashboard");
  redirect(`/learn/${moduleSlug}`);
}

export async function submitQuiz(moduleSlug: string, quizSlug: string, form: FormData): Promise<void> {
  const user = await requireActiveUser();
  const mod = await getModule(moduleSlug);
  if (mod.quiz !== quizSlug) throw new Error("Unknown quiz");
  const quiz = await getQuiz(moduleSlug, quizSlug);

  const responses = responsesFromForm(quiz, form);
  const result = scoreQuiz(quiz, responses);

  const { data, error } = await createAdminClient()
    .from("quiz_attempts")
    .insert({
      user_id: user.id,
      quiz_slug: quizSlug,
      content_version: quiz.version,
      score: result.score,
      max_score: result.maxScore,
      passed: result.passed,
      pass_mark: quiz.passMark,
      responses,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(`Could not save your attempt: ${error?.message}`);

  await audit(user.id, "quiz.submitted", data.id, { quiz: quizSlug, score: result.score, max: result.maxScore, passed: result.passed });
  revalidatePath("/dashboard");
  redirect(`/quiz/${moduleSlug}/${quizSlug}/result/${data.id}`);
}
