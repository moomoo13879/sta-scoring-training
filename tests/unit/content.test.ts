import { describe, expect, it } from "vitest";
import { assertSafeSlug, getLesson, getQuiz, listModules, versionOf } from "@/features/content/load";

describe("training content files", () => {
  it("every module, lesson and quiz loads and validates", async () => {
    const modules = await listModules();
    expect(modules.length).toBeGreaterThan(0);
    for (const m of modules) {
      for (const l of m.lessons) {
        const lesson = await getLesson(m.slug, l.slug);
        expect(lesson.markdown.length).toBeGreaterThan(100);
      }
      if (m.quiz) {
        const quiz = await getQuiz(m.slug, m.quiz);
        for (const q of quiz.questions) {
          if (q.type === "single") expect(q.choices.map((c) => c.id)).toContain(q.correct);
          if (q.type === "multiple") for (const c of q.correct) expect(q.choices.map((x) => x.id)).toContain(c);
        }
        expect(new Set(quiz.questions.map((q) => q.id)).size).toBe(quiz.questions.length);
      }
    }
  });
});

describe("content safety and versioning", () => {
  it("refuses slugs that could escape the content folder", () => {
    expect(() => assertSafeSlug("../secrets")).toThrow();
    expect(() => assertSafeSlug("a/b")).toThrow();
    expect(() => assertSafeSlug("signal-literacy")).not.toThrow();
  });
  it("version changes when the text changes", () => {
    expect(versionOf("a")).not.toBe(versionOf("b"));
    expect(versionOf("a")).toBe(versionOf("a"));
  });
});
