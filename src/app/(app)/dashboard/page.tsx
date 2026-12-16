import Link from "next/link";
import { Card } from "@/components/ui";
import { requireActiveUser } from "@/lib/auth";
import { listModules } from "@/features/content/load";
import { myAttempts, myLessonProgress } from "@/features/progress/queries";
import { summariseModule } from "@/features/progress/summary";

const STATUS_STYLE = {
  "Not started": "bg-slate-100 text-slate-700",
  "In progress": "bg-blue-100 text-blue-800",
  Completed: "bg-green-100 text-green-800",
} as const;

export default async function DashboardPage() {
  const user = await requireActiveUser();
  const [modules, lessons, attempts] = await Promise.all([listModules(), myLessonProgress(user.id), myAttempts(user.id)]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My training</h1>
        <p className="text-sm text-slate-600">Finishing a module shows you have completed the training. Competency is signed off separately by a trainer.</p>
      </div>

      {modules.map((m) => {
        const s = summariseModule(m, user.id, lessons, attempts);
        return (
          <Card key={m.slug}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">{m.level} level</p>
                <h2 className="text-lg font-semibold">{m.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{m.description}</p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[s.status]}`}>{s.status}</span>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
              <div><dt className="text-slate-500">Lessons</dt><dd>{s.lessonsDone} of {s.lessonsTotal}</dd></div>
              <div><dt className="text-slate-500">Best quiz score</dt><dd>{s.bestPercent === null ? "Not attempted" : `${s.bestPercent}%`}</dd></div>
              <div><dt className="text-slate-500">Quiz attempts</dt><dd>{s.attempts}</dd></div>
            </dl>
            <Link href={`/learn/${m.slug}`} className="mt-4 inline-block text-sm font-medium text-brand underline">
              {s.status === "Not started" ? "Start module" : "Open module"}
            </Link>
          </Card>
        );
      })}

      <Card>
        <h2 className="text-lg font-semibold">Practical scoring</h2>
        <p className="mt-1 text-sm text-slate-600">
          Score a study in Sleepware G3 and compare your staging with the expert answer key, epoch by epoch.
        </p>
        <Link href="/practice" className="mt-4 inline-block text-sm font-medium text-brand underline">Go to practical scoring</Link>
      </Card>
    </div>
  );
}
