import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { canViewAllProgress, requireActiveUser } from "@/lib/auth";
import { getExercise } from "@/features/practical/load";
import { createUserClient } from "@/lib/supabase/server";
import { RmlUpload } from "./rml-upload";
import { EpochDrillForm } from "./epoch-drill-form";

export default async function ExercisePage({ params }: { params: Promise<{ exercise: string }> }) {
  const { exercise: slug } = await params;
  const user = await requireActiveUser();
  const loaded = await getExercise(slug).catch(() => null);
  if (!loaded) notFound();
  const { exercise } = loaded;
  if (exercise.status !== "published" && !canViewAllProgress(user.role)) notFound();

  const supabase = await createUserClient();
  const { data: attempts } = await supabase
    .from("practical_attempts")
    .select("id, agreement_percent, kappa, submitted_at")
    .eq("user_id", user.id)
    .eq("exercise_slug", slug)
    .order("submitted_at", { ascending: false });

  return (
    <div className="space-y-6">
      <Link href="/practice" className="text-sm text-brand underline">← Practical scoring</Link>
      <h1 className="text-2xl font-semibold">{exercise.title}</h1>
      <Card>
        <p className="text-sm">
          <strong>Study:</strong> {exercise.studyLabel} ·{" "}
          {exercise.kind === "g3_compare" ? `${exercise.epochCount} epochs` : `${exercise.items.length} epochs to stage`} · target agreement{" "}
          {exercise.passAgreementPercent}%
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
          {exercise.instructions.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </Card>
      {exercise.kind === "g3_compare" ? (
        <Card>
          <h2 className="mb-2 font-semibold">Upload your scoring</h2>
          <p className="mb-4 text-sm text-slate-600">Your .rml file is read on this computer. Only the stage you gave each epoch is sent to the platform; the file itself is not uploaded.</p>
          <RmlUpload slug={slug} epochCount={exercise.epochCount} />
        </Card>
      ) : (
        <EpochDrillForm slug={slug} images={exercise.items.map((i) => i.image)} />
      )}
      {attempts?.length ? (
        <Card>
          <h2 className="mb-2 font-semibold">Your previous attempts</h2>
          <ul className="space-y-1 text-sm">
            {attempts.map((a) => (
              <li key={a.id}>
                <Link href={`/practice/${slug}/result/${a.id}`} className="text-brand underline">
                  {new Date(a.submitted_at).toLocaleString("en-AU")}: {a.agreement_percent}% agreement, kappa {a.kappa ?? "—"}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
