import type { ModuleMeta } from "@/features/content/schema";
import type { AttemptRow, LessonRow } from "./queries";

// Pure summarising logic for dashboards and the CSV export (unit-tested).

export type ModuleSummary = {
  moduleSlug: string;
  lessonsDone: number;
  lessonsTotal: number;
  attempts: number;
  bestPercent: number | null;
  passed: boolean;
  lastActivity: string | null;
  status: "Not started" | "In progress" | "Completed";
};

export function summariseModule(mod: ModuleMeta, userId: string, lessons: LessonRow[], attempts: AttemptRow[]): ModuleSummary {
  const myLessons = lessons.filter((l) => l.user_id === userId && l.module_slug === mod.slug);
  const done = new Set(myLessons.map((l) => l.lesson_slug));
  const lessonsDone = mod.lessons.filter((l) => done.has(l.slug)).length;
  const myAttempts = attempts.filter((a) => a.user_id === userId && a.quiz_slug === mod.quiz);
  const bestPercent = myAttempts.length
    ? Math.max(...myAttempts.map((a) => Math.round((a.score / a.max_score) * 100)))
    : null;
  const passed = myAttempts.some((a) => a.passed);
  const dates = [...myLessons.map((l) => l.completed_at), ...myAttempts.map((a) => a.submitted_at)].sort();
  const quizDone = !mod.quiz || passed;
  const status =
    lessonsDone === mod.lessons.length && quizDone
      ? "Completed"
      : lessonsDone > 0 || myAttempts.length > 0
        ? "In progress"
        : "Not started";
  return {
    moduleSlug: mod.slug,
    lessonsDone,
    lessonsTotal: mod.lessons.length,
    attempts: myAttempts.length,
    bestPercent,
    passed,
    lastActivity: dates.at(-1) ?? null,
    status,
  };
}

/** Quote a value for CSV, and neutralise spreadsheet formula injection. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
