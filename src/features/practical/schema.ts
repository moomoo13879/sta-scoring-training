import { z } from "zod";
import { STAGES } from "./stages";

// A practical exercise lives in /content/practical/<slug>/exercise.json.
// The answer key is derived data (one stage label per epoch); raw study files
// never go in the repository.

const keyLabel = z.union([z.enum(STAGES), z.literal("-")]); // "-" = excluded epoch

const common = {
  slug: z.string().min(1),
  title: z.string().min(1),
  status: z.enum(["draft", "under_review", "published", "archived"]),
  synthetic: z.boolean().default(false),
  description: z.string().min(1),
  instructions: z.array(z.string().min(1)).min(1),
  studyLabel: z.string().min(1),
  passAgreementPercent: z.number().min(0).max(100),
  keySource: z.string().min(1),
};

/** Whole-study staging in G3, compared epoch by epoch. */
export const g3CompareSchema = z
  .object({
    ...common,
    kind: z.literal("g3_compare"),
    epochCount: z.number().int().positive(),
    key: z.array(keyLabel),
    ambiguous: z.array(z.number().int().nonnegative()).default([]),
  })
  .refine((e) => e.key.length === e.epochCount, { message: "key must have exactly epochCount labels" })
  .refine((e) => e.ambiguous.every((i) => i < e.epochCount), { message: "ambiguous epoch index out of range" });

/** Single-epoch images staged one at a time on the site. */
export const epochDrillSchema = z.object({
  ...common,
  kind: z.literal("epoch_drill"),
  items: z
    .array(
      z.object({
        image: z.string().regex(/^[a-z0-9-]+\.png$/),
        epoch: z.number().int().nonnegative(),
        answer: z.enum(STAGES),
        ambiguous: z.boolean().default(false),
      }),
    )
    .min(1),
});

export const exerciseSchema = z.union([g3CompareSchema, epochDrillSchema]);

export type G3CompareExercise = z.infer<typeof g3CompareSchema>;
export type EpochDrillExercise = z.infer<typeof epochDrillSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;

/** Learner labels as submitted from the browser: stage or null per epoch. */
export const learnerLabelsSchema = z.array(z.union([z.enum(STAGES), z.null()])).max(5000);
