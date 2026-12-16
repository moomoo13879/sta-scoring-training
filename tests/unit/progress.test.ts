import { describe, expect, it } from "vitest";
import { csvCell, summariseModule } from "@/features/progress/summary";
import type { ModuleMeta } from "@/features/content/schema";

const mod: ModuleMeta = {
  slug: "m", title: "M", level: "foundation", status: "draft", description: "d", objectives: ["o"],
  lessons: [{ slug: "l1", title: "L1" }, { slug: "l2", title: "L2" }], quiz: "q", references: [],
};
const lesson = (u: string, l: string, at = "2026-12-01T00:00:00Z") => ({ user_id: u, module_slug: "m", lesson_slug: l, content_version: "v", completed_at: at });
const attempt = (u: string, score: number, passed: boolean, at = "2026-12-02T00:00:00Z") => ({
  id: at, user_id: u, quiz_slug: "q", content_version: "v", score, max_score: 8, passed, pass_mark: 80, responses: {}, submitted_at: at,
});

describe("summariseModule", () => {
  it("is Not started with no activity", () => {
    expect(summariseModule(mod, "u", [], []).status).toBe("Not started");
  });
  it("is In progress until all lessons are done AND the quiz is passed", () => {
    const s = summariseModule(mod, "u", [lesson("u", "l1"), lesson("u", "l2")], [attempt("u", 5, false)]);
    expect(s).toMatchObject({ status: "In progress", lessonsDone: 2, bestPercent: 63, passed: false });
  });
  it("is Completed after passing, and ignores other users' records", () => {
    const s = summariseModule(mod, "u", [lesson("u", "l1"), lesson("u", "l2"), lesson("x", "l1")], [attempt("u", 5, false), attempt("u", 8, true, "2026-12-03T00:00:00Z"), attempt("x", 8, true)]);
    expect(s).toMatchObject({ status: "Completed", attempts: 2, bestPercent: 100, lastActivity: "2026-12-03T00:00:00Z" });
  });
});

describe("csvCell", () => {
  it("escapes quotes and blocks formula injection", () => {
    expect(csvCell('a "b"')).toBe('"a ""b"""');
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell(null)).toBe('""');
  });
});
