import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { assertSafeSlug, versionOf } from "@/features/content/load";
import { exerciseSchema, type EpochDrillExercise, type Exercise, type G3CompareExercise } from "./schema";
import type { AnswerKey } from "./compare";

export async function listExercises(): Promise<Exercise[]> {
  const entries = await readdir(path.join(process.cwd(), "content", "practical"), { withFileTypes: true });
  const out: Exercise[] = [];
  for (const e of entries) if (e.isDirectory()) out.push((await getExercise(e.name)).exercise);
  return out.sort((a, b) => a.title.localeCompare(b.title));
}

export async function getExercise(slug: string): Promise<{ exercise: Exercise; version: string }> {
  assertSafeSlug(slug);
  const text = await readFile(path.join(process.cwd(), "content", "practical", slug, "exercise.json"), "utf8");
  const exercise = exerciseSchema.parse(JSON.parse(text));
  if (exercise.slug !== slug) throw new Error(`exercise slug "${exercise.slug}" does not match folder "${slug}"`);
  return { exercise, version: versionOf(text) };
}

export function answerKeyOf(e: G3CompareExercise | EpochDrillExercise): AnswerKey {
  if (e.kind === "epoch_drill") {
    return {
      labels: e.items.map((i) => i.answer),
      ambiguous: e.items.flatMap((i, n) => (i.ambiguous ? [n] : [])),
    };
  }
  return { labels: e.key.map((l) => (l === "-" ? null : l)), ambiguous: e.ambiguous };
}
