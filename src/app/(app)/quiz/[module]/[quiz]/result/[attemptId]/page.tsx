import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Notice, buttonClass } from "@/components/ui";
import { requireActiveUser } from "@/lib/auth";
import { getModule, getQuiz } from "@/features/content/load";
import { getAttempt } from "@/features/progress/queries";
import { markQuestion, type Responses } from "@/features/quiz/score";
import type { Question } from "@/features/content/schema";

function answerText(q: Question, value: unknown): string {
  if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) return "No answer";
  if (q.type === "true_false") return value === true ? "True" : "False";
  const ids = Array.isArray(value) ? value : [value];
  return ids.map((id) => q.choices.find((c) => c.id === id)?.text ?? String(id)).join("; ");
}

export default async function ResultPage({ params }: { params: Promise<{ module: string; quiz: string; attemptId: string }> }) {
  const { module: moduleSlug, quiz: quizSlug, attemptId } = await params;
  await requireActiveUser();
  const mod = await getModule(moduleSlug).catch(() => notFound());
  // Row-level security returns the attempt only to its owner or to staff.
  const attempt = await getAttempt(attemptId);
  if (!attempt || attempt.quiz_slug !== quizSlug) notFound();
  const quiz = await getQuiz(moduleSlug, quizSlug);
  const responses = attempt.responses as Responses;
  const percent = Math.round((attempt.score / attempt.max_score) * 100);

  return (
    <div className="space-y-6">
      <Link href={`/learn/${moduleSlug}`} className="text-sm text-brand underline">← {mod.title}</Link>
      <Card>
        <h1 className="text-2xl font-semibold">{attempt.passed ? "Passed" : "Not passed yet"}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {attempt.score} of {attempt.max_score} correct ({percent}%). Pass mark {attempt.pass_mark}%. Submitted {new Date(attempt.submitted_at).toLocaleString("en-AU")}.
        </p>
      </Card>
      {attempt.content_version !== quiz.version ? (
        <Notice kind="info">This quiz has been updated since this attempt. Your recorded score is unchanged; the review below shows the current wording.</Notice>
      ) : null}
      {quiz.questions.map((q, i) => {
        const ok = markQuestion(q, responses[q.id]);
        return (
          <Card key={q.id} className={ok ? "border-green-200" : "border-red-200"}>
            <p className="font-medium">{i + 1}. {q.prompt}</p>
            <p className={`mt-2 text-sm ${ok ? "text-green-800" : "text-red-800"}`}>
              {ok ? "Correct" : "Incorrect"}. Your answer: {answerText(q, responses[q.id])}
            </p>
            <p className="mt-2 text-sm text-slate-700">{q.explanation}</p>
          </Card>
        );
      })}
      <Link href={`/quiz/${moduleSlug}/${quizSlug}`} className={buttonClass}>Try again</Link>
    </div>
  );
}
