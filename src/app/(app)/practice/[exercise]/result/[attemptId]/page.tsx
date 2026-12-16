import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Notice } from "@/components/ui";
import { requireActiveUser } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { getExercise } from "@/features/practical/load";
import { EPOCH_SECONDS, STAGES, STAGE_NAMES, type Stage } from "@/features/practical/stages";
import type { Comparison, Discordance } from "@/features/practical/compare";

function clock(epoch: number): string {
  const s = epoch * EPOCH_SECONDS;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default async function PracticalResultPage({ params }: { params: Promise<{ exercise: string; attemptId: string }> }) {
  const { exercise: slug, attemptId } = await params;
  await requireActiveUser();
  const supabase = await createUserClient();
  // Row-level security returns the attempt only to its owner or to staff.
  const { data: a } = await supabase.from("practical_attempts").select("*").eq("id", attemptId).maybeSingle();
  if (!a || a.exercise_slug !== slug) notFound();
  const { exercise, version } = await getExercise(slug);
  const confusion = a.confusion as Comparison["confusion"];
  const discordant = a.discordant as Discordance[];
  const meets = Number(a.agreement_percent) >= exercise.passAgreementPercent;

  return (
    <div className="space-y-6">
      <Link href={`/practice/${slug}`} className="text-sm text-brand underline">← {exercise.title}</Link>
      <Card>
        <h1 className="text-2xl font-semibold">{a.agreement_percent}% agreement with the answer key</h1>
        <p className="mt-1 text-sm text-slate-600">
          {a.agreed} of {a.epochs_compared} epochs agree · Cohen&apos;s kappa {a.kappa ?? "—"} · target {exercise.passAgreementPercent}%{" "}
          {meets ? "(met)" : "(not yet met)"}
        </p>
        <p className="mt-2 text-xs text-slate-500">Answer key: {exercise.keySource}. This is practice feedback, not a competency decision.</p>
      </Card>
      {a.content_version !== version ? <Notice kind="info">The answer key has been updated since this attempt; figures above are as recorded at the time.</Notice> : null}

      <Card>
        <h2 className="mb-3 font-semibold">Where your stages went</h2>
        <p className="mb-3 text-xs text-slate-500">Rows: answer key. Columns: your scoring. The diagonal is agreement.</p>
        <table className="text-sm">
          <thead>
            <tr><th className="pr-3 text-left text-slate-500">Key ↓ / You →</th>{STAGES.map((s) => <th key={s} className="px-3">{STAGE_NAMES[s]}</th>)}<th className="px-3">Unscored</th></tr>
          </thead>
          <tbody>
            {STAGES.map((k) => (
              <tr key={k}>
                <th className="pr-3 text-left">{STAGE_NAMES[k]}</th>
                {[...STAGES, "U" as const].map((l) => (
                  <td key={l} className={`px-3 py-1 text-center ${l === k ? "bg-green-50 font-semibold" : confusion[k][l] ? "bg-red-50" : ""}`}>{confusion[k][l]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {exercise.kind === "epoch_drill" ? (
        <Card>
          <h2 className="mb-1 font-semibold">Epochs to review ({discordant.length})</h2>
          <p className="mb-3 text-xs text-slate-500">For each one, find the feature that decides the stage (for example spindles, slow waves, rapid eye movements or chin tone).</p>
          <div className="space-y-6">
            {discordant.map((d) => {
              const item = exercise.items[d.epoch];
              return (
                <div key={d.epoch}>
                  <p className="mb-1 text-sm">
                    Epoch {d.epoch + 1}: you chose <strong>{d.learner ? STAGE_NAMES[d.learner as Stage] : "nothing"}</strong>, answer key{" "}
                    <strong>{STAGE_NAMES[d.key]}</strong>
                    {d.ambiguous ? <span className="ml-2 rounded bg-amber-100 px-2 text-xs text-amber-900">experts split</span> : null}
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element -- authenticated image route */}
                  <img src={`/practice-image/${slug}/${item.image}`} alt={`Epoch ${d.epoch + 1}`} className="w-full rounded border border-slate-200" loading="lazy" />
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
      <Card>
        <h2 className="mb-1 font-semibold">Epochs to review ({discordant.length})</h2>
        <p className="mb-3 text-xs text-slate-500">Open these epochs in G3 and decide which rule applies. Epochs marked &ldquo;experts split&rdquo; were scored differently by the expert scorers too.</p>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500"><tr><th>Epoch</th><th>Time from start</th><th>You</th><th>Answer key</th><th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {discordant.map((d) => (
              <tr key={d.epoch}>
                <td className="py-1">{d.epoch + 1}</td>
                <td>{clock(d.epoch)}</td>
                <td>{d.learner ? STAGE_NAMES[d.learner as Stage] : "Unscored"}</td>
                <td>{STAGE_NAMES[d.key]}</td>
                <td>{d.ambiguous ? <span className="rounded bg-amber-100 px-2 text-xs text-amber-900">experts split</span> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      )}
    </div>
  );
}
