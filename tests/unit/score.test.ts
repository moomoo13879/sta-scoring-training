import { describe, expect, it } from "vitest";
import { markQuestion, responsesFromForm, scoreQuiz } from "@/features/quiz/score";
import type { Quiz } from "@/features/content/schema";

const quiz: Quiz = {
  slug: "t",
  title: "Test",
  passMark: 80,
  questions: [
    { id: "s", type: "single", prompt: "p", choices: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correct: "b", explanation: "e" },
    { id: "m", type: "multiple", prompt: "p", choices: [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }], correct: ["a", "c"], explanation: "e" },
    { id: "t", type: "true_false", prompt: "p", correct: false, explanation: "e" },
    { id: "s2", type: "single", prompt: "p", choices: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correct: "a", explanation: "e" },
    { id: "s3", type: "single", prompt: "p", choices: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correct: "a", explanation: "e" },
  ],
};

describe("markQuestion", () => {
  it("multiple-answer needs exactly the right set, in any order", () => {
    const q = quiz.questions[1];
    expect(markQuestion(q, ["c", "a"])).toBe(true);
    expect(markQuestion(q, ["a"])).toBe(false);
    expect(markQuestion(q, ["a", "b", "c"])).toBe(false);
    expect(markQuestion(q, "a")).toBe(false);
  });
  it("true/false compares booleans, not strings", () => {
    const q = quiz.questions[2];
    expect(markQuestion(q, false)).toBe(true);
    expect(markQuestion(q, "false" as unknown as boolean)).toBe(false);
    expect(markQuestion(q, undefined)).toBe(false);
  });
});

describe("scoreQuiz", () => {
  it("passes at exactly the pass mark", () => {
    const r = scoreQuiz(quiz, { s: "b", m: ["a", "c"], t: false, s2: "a", s3: "b" });
    expect(r).toMatchObject({ score: 4, maxScore: 5, percent: 80, passed: true });
  });
  it("fails below the pass mark and treats blanks as wrong", () => {
    const r = scoreQuiz(quiz, { s: "b", m: ["a", "c"], t: false });
    expect(r).toMatchObject({ score: 3, percent: 60, passed: false });
    expect(r.results.find((x) => x.questionId === "s2")?.given).toBeNull();
  });
});

describe("responsesFromForm", () => {
  it("reads single, multiple and true/false fields", () => {
    const f = new FormData();
    f.append("q_s", "b");
    f.append("q_m", "a");
    f.append("q_m", "c");
    f.append("q_t", "false");
    expect(responsesFromForm(quiz, f)).toEqual({ s: "b", m: ["a", "c"], t: false, s2: undefined, s3: undefined });
  });
});
