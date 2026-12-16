import Link from "next/link";
import { Card } from "@/components/ui";
import { canViewAllProgress, requireActiveUser } from "@/lib/auth";
import { listExercises } from "@/features/practical/load";

export default async function PracticePage() {
  const user = await requireActiveUser();
  const staff = canViewAllProgress(user.role);
  const exercises = (await listExercises()).filter((e) => e.status === "published" || staff);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Practical scoring</h1>
        <p className="text-sm text-slate-600">Score a study in Sleepware G3, then upload your saved .rml to compare it with the expert answer key.</p>
      </div>
      {exercises.length === 0 ? <p className="text-sm text-slate-600">No practical exercises are available yet.</p> : null}
      {exercises.map((e) => (
        <Card key={e.slug}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{e.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{e.description}</p>
            </div>
            {e.status !== "published" ? <span className="rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">{e.synthetic ? "Synthetic demo · staff only" : "Draft · staff only"}</span> : null}
          </div>
          <Link href={`/practice/${e.slug}`} className="mt-4 inline-block text-sm font-medium text-brand underline">Open exercise</Link>
        </Card>
      ))}
    </div>
  );
}
