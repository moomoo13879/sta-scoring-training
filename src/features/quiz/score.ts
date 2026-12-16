import type { Question, Quiz } from "@/features/content/schema";

// Marks a quiz. Pure function: no database, no network, fully unit-tested.
// Runs on the server only; the browser never decides a learner's score.

export type Responses = Record<string, string | string[] | boolean | undefined>;

export type QuestionResult = {
  questionId: string;
  correct: boolean;
  given: string | string[] | boolean | null;
};

export type QuizResult = {
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  results: QuestionResult[];
};

export function markQuestion(q: Question, given: Responses[string]): boolean {
  switch (q.type) {
    case "single":
      return typeof given === "string" && given === q.correct;
    case "true_false":
      return typeof given === "boolean" && given === q.correct;
    case "multiple": {
      if (!Array.isArray(given)) return false;
      const a = [...new Set(given)].sort();
      const b = [...new Set(q.correct)].sort();
      return a.length === b.length && a.every((v, i) => v === b[i]);
    }
  }
}

export function scoreQuiz(quiz: Quiz, responses: Responses): QuizResult {
  const results = quiz.questions.map((q) => {
    const given = responses[q.id];
    return { questionId: q.id, correct: markQuestion(q, given), given: given ?? null };
  });
  const score = results.filter((r) => r.correct).length;
  const maxScore = quiz.questions.length;
  const percent = Math.round((score / maxScore) * 100);
  return { score, maxScore, percent, passed: percent >= quiz.passMark, results };
}

/** Turns submitted form fields (q_<id>) into typed responses for the quiz. */
export function responsesFromForm(quiz: Quiz, form: FormData): Responses {
  const out: Responses = {};
  for (const q of quiz.questions) {
    const key = `q_${q.id}`;
    if (q.type === "multiple") {
      out[q.id] = form.getAll(key).map(String);
    } else if (q.type === "true_false") {
      const v = form.get(key);
      out[q.id] = v === "true" ? true : v === "false" ? false : undefined;
    } else {
      const v = form.get(key);
      out[q.id] = typeof v === "string" ? v : undefined;
    }
  }
  return out;
}
