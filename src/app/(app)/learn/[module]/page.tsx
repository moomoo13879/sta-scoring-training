import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, buttonClass } from "@/components/ui";
import { requireActiveUser } from "@/lib/auth";
import { getModule } from "@/features/content/load";
import { myAttempts, myLessonProgress } from "@/features/progress/queries";

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = await params;
  const user = await requireActiveUser();
  const mod = await getModule(slug).catch(() => notFound());
  const [lessons, attempts] = await Promise.all([myLessonProgress(user.id), myAttempts(user.id)]);
  const done = new Set(lessons.filter((l) => l.module_slug === slug).map((l) => l.lesson_slug));
  const quizAttempts = attempts.filter((a) => a.quiz_slug === mod.quiz);

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="text-sm text-brand underline">← My training</Link>
      <h1 className="text-2xl font-semibold">{mod.title}</h1>
      <Card>
        <h2 className="font-semibold">By the end of this module you will be able to:</h2>
        <ul className="mt-2 list-disc pl-6 text-sm leading-6">
          {mod.objectives.map((o) => <li key={o}>{o}</li>)}
        </ul>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Lessons</h2>
        <ol className="space-y-2">
          {mod.lessons.map((l, i) => (
            <li key={l.slug} className="flex items-center justify-between text-sm">
              <Link href={`/learn/${slug}/${l.slug}`} className="text-brand underline">{i + 1}. {l.title}</Link>
              <span className={done.has(l.slug) ? "text-green-700" : "text-slate-500"}>{done.has(l.slug) ? "Completed" : "Not completed"}</span>
            </li>
          ))}
        </ol>
      </Card>
      {mod.quiz ? (
        <Card>
          <h2 className="font-semibold">Knowledge check</h2>
          {quizAttempts.length ? (
            <ul className="mt-2 space-y-1 text-sm">
              {quizAttempts.map((a) => (
                <li key={a.id}>
                  <Link href={`/quiz/${slug}/${mod.quiz}/result/${a.id}`} className="text-brand underline">
                    {new Date(a.submitted_at).toLocaleString("en-AU")}: {a.score}/{a.max_score} {a.passed ? "(passed)" : "(not passed)"}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-600">Not attempted yet.</p>
          )}
          <Link href={`/quiz/${slug}/${mod.quiz}`} className={`${buttonClass} mt-4`}>
            {quizAttempts.length ? "Retake the knowledge check" : "Take the knowledge check"}
          </Link>
        </Card>
      ) : null}
      {mod.references.length ? (
        <div className="text-xs text-slate-500">
          <h2 className="font-semibold">References</h2>
          <ul className="mt-1 list-disc pl-5">{mod.references.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      ) : null}
    </div>
  );
}
