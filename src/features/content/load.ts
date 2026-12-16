import "server-only";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { moduleSchema, quizSchema, type ModuleMeta, type Quiz } from "./schema";

// Proof-of-concept content store: Markdown and JSON files in /content.
// Each file's version is a short hash of its exact text, and that version is
// saved with every lesson completion and quiz attempt, so a later edit never
// changes what a historical record refers to.
// Planned replacement: database-backed content with an admin editor
// (see docs/CONTENT_MANAGEMENT.md and docs/TECHNICAL_DEBT.md).


export function versionOf(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 12);
}

export async function listModules(): Promise<ModuleMeta[]> {
  const entries = await readdir(path.join(process.cwd(), "content", "modules"), { withFileTypes: true });
  const modules: ModuleMeta[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    modules.push(await getModule(e.name));
  }
  return modules.sort((a, b) => a.slug.localeCompare(b.slug));
}

export async function getModule(slug: string): Promise<ModuleMeta> {
  assertSafeSlug(slug);
  const raw = await readFile(path.join(process.cwd(), "content", "modules", slug, "module.json"), "utf8");
  const parsed = moduleSchema.parse(JSON.parse(raw));
  if (parsed.slug !== slug) throw new Error(`module.json slug "${parsed.slug}" does not match folder "${slug}"`);
  return parsed;
}

export async function getLesson(moduleSlug: string, lessonSlug: string) {
  assertSafeSlug(moduleSlug);
  assertSafeSlug(lessonSlug);
  const text = await readFile(path.join(process.cwd(), "content", "modules", moduleSlug, "lessons", `${lessonSlug}.md`), "utf8");
  return { markdown: text, version: versionOf(text) };
}

export async function getQuiz(moduleSlug: string, quizSlug: string): Promise<Quiz & { version: string }> {
  assertSafeSlug(moduleSlug);
  assertSafeSlug(quizSlug);
  const text = await readFile(path.join(process.cwd(), "content", "modules", moduleSlug, "quizzes", `${quizSlug}.json`), "utf8");
  const quiz = quizSchema.parse(JSON.parse(text));
  return { ...quiz, version: versionOf(text) };
}

/** Slugs come from URLs, so refuse anything that could walk out of /content. */
export function assertSafeSlug(slug: string): void {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid content slug: ${slug}`);
}
