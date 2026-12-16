import { z } from "zod";

// Shape of the training content files in /content. Validated when loaded, so a
// typo in a content file is caught by the tests rather than by a learner.

export const contentStatus = z.enum(["draft", "under_review", "published", "archived"]);

const choice = z.object({ id: z.string().min(1), text: z.string().min(1) });

export const questionSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.literal("single"),
    prompt: z.string().min(1),
    choices: z.array(choice).min(2),
    correct: z.string().min(1),
    explanation: z.string().min(1),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("multiple"),
    prompt: z.string().min(1),
    choices: z.array(choice).min(2),
    correct: z.array(z.string().min(1)).min(1),
    explanation: z.string().min(1),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("true_false"),
    prompt: z.string().min(1),
    correct: z.boolean(),
    explanation: z.string().min(1),
  }),
]);

export const quizSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  passMark: z.number().int().min(1).max(100),
  questions: z.array(questionSchema).min(1),
});

export const moduleSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  level: z.enum(["foundation", "intermediate", "advanced"]),
  status: contentStatus,
  description: z.string().min(1),
  objectives: z.array(z.string().min(1)).min(1),
  lessons: z.array(z.object({ slug: z.string().min(1), title: z.string().min(1) })),
  quiz: z.string().optional(),
  references: z.array(z.string()).default([]),
});

export type Question = z.infer<typeof questionSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type ModuleMeta = z.infer<typeof moduleSchema>;
