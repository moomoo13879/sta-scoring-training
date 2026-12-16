import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, buttonClass } from "@/components/ui";
import { requireActiveUser } from "@/lib/auth";
import { getModule, getQuiz } from "@/features/content/load";
import { submitQuiz } from "@/features/learning/actions";

// Server-rendered: only questions and choices reach the browser, never the answers.
export default async function QuizPage({ params }: { params: Promise<{ module: string; quiz: string }> }) {
  const { module: moduleSlug, quiz: quizSlug } = await params;
  await requireActiveUser();
  const mod = await getModule(moduleSlug).catch(() => notFound());
  if (mod.quiz !== quizSlug) notFound();
  const quiz = await getQuiz(moduleSlug, quizSlug);
  const submit = submitQuiz.bind(null, moduleSlug, quizSlug);

  return (
    <div className="space-y-6">
      <Link href={`/learn/${moduleSlug}`} className="text-sm text-brand underline">← {mod.title}</Link>
      <div>
        <h1 className="text-2xl font-semibold">{quiz.title}</h1>
        <p className="text-sm text-slate-600">{quiz.questions.length} questions. Pass mark {quiz.passMark}%. You can retake it.</p>
      </div>
      <form action={submit} className="space-y-4">
        {quiz.questions.map((q, i) => (
          <Card key={q.id}>
            <fieldset>
              <legend className="font-medium">{i + 1}. {q.prompt}</legend>
              <div className="mt-3 space-y-2 text-sm">
                {q.type === "true_false" ? (
                  <>
                    <label className="flex items-center gap-2"><input type="radio" name={`q_${q.id}`} value="true" required /> True</label>
                    <label className="flex items-center gap-2"><input type="radio" name={`q_${q.id}`} value="false" /> False</label>
                  </>
                ) : (
                  q.choices.map((c) => (
                    <label key={c.id} className="flex items-center gap-2">
                      <input type={q.type === "multiple" ? "checkbox" : "radio"} name={`q_${q.id}`} value={c.id} required={q.type === "single"} />
                      {c.text}
                    </label>
                  ))
                )}
              </div>
            </fieldset>
          </Card>
        ))}
        <button className={buttonClass}>Submit answers</button>
      </form>
    </div>
  );
}
