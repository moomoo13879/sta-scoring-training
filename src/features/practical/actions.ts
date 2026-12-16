"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canViewAllProgress, requireActiveUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { answerKeyOf, getExercise } from "./load";
import { compareStaging, type Comparison } from "./compare";
import { isStage, type Stage } from "./stages";
import { learnerLabelsSchema } from "./schema";

export type CompareState = { error?: string };

/**
 * Receives the learner's epoch labels (already extracted from their .rml in
 * the browser), compares them with the answer key, and saves the result.
 */
export async function submitG3Comparison(slug: string, _prev: CompareState, form: FormData): Promise<CompareState> {
  const user = await requireActiveUser();
  const { exercise, version } = await getExercise(slug);
  if (exercise.kind !== "g3_compare") return { error: "This exercise is not a G3 comparison." };
  if (exercise.status !== "published" && !canViewAllProgress(user.role)) return { error: "This exercise is not available." };

  let labels;
  try {
    labels = learnerLabelsSchema.parse(JSON.parse(String(form.get("labels") ?? "")));
  } catch {
    return { error: "The scoring could not be read. Please choose your .rml file again." };
  }
  if (labels.length !== exercise.epochCount) return { error: "The scoring does not match this study's length." };
  if (!labels.some((l) => l !== null)) return { error: "No staged epochs were found in your file." };

  const id = await saveAttempt(user.id, slug, "g3_compare", version, labels, compareStaging(labels, answerKeyOf(exercise)));
  if (!id) return { error: "Your result could not be saved. Please try again." };
  redirect(`/practice/${slug}/result/${id}`);
}

/** Staging drill: one stage chosen per epoch image, marked against the key. */
export async function submitEpochDrill(slug: string, _prev: CompareState, form: FormData): Promise<CompareState> {
  const user = await requireActiveUser();
  const { exercise, version } = await getExercise(slug);
  if (exercise.kind !== "epoch_drill") return { error: "This exercise is not a staging drill." };
  if (exercise.status !== "published" && !canViewAllProgress(user.role)) return { error: "This exercise is not available." };

  const labels = exercise.items.map((_, n) => {
    const v = form.get(`item_${n}`);
    return isStage(v) ? v : null;
  });
  if (labels.some((l) => l === null)) return { error: "Please choose a stage for every epoch before submitting." };

  const id = await saveAttempt(user.id, slug, "epoch_drill", version, labels, compareStaging(labels, answerKeyOf(exercise)));
  if (!id) return { error: "Your result could not be saved. Please try again." };
  redirect(`/practice/${slug}/result/${id}`);
}

async function saveAttempt(
  userId: string,
  slug: string,
  kind: "g3_compare" | "epoch_drill",
  version: string,
  labels: (Stage | null)[],
  result: Comparison,
): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from("practical_attempts")
    .insert({
      user_id: userId,
      exercise_slug: slug,
      kind,
      content_version: version,
      epochs_compared: result.epochsCompared,
      agreed: result.agreed,
      agreement_percent: result.agreementPercent,
      kappa: result.kappa,
      learner_labels: labels,
      confusion: result.confusion,
      discordant: result.discordant,
    })
    .select("id")
    .single();
  if (error || !data) return null;
  await audit(userId, "practical.submitted", data.id, { exercise: slug, kind, agreement: result.agreementPercent, kappa: result.kappa });
  revalidatePath("/practice");
  return data.id;
}
