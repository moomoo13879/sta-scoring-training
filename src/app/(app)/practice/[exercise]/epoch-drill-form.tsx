"use client";

import { useActionState } from "react";
import { submitEpochDrill, type CompareState } from "@/features/practical/actions";
import { STAGES, STAGE_NAMES } from "@/features/practical/stages";
import { Card, Notice, buttonClass } from "@/components/ui";

export function EpochDrillForm({ slug, images }: { slug: string; images: string[] }) {
  const [state, action, pending] = useActionState<CompareState, FormData>(submitEpochDrill.bind(null, slug), {});
  return (
    <form action={action} className="space-y-6">
      {images.map((img, n) => (
        <Card key={img}>
          <fieldset>
            <legend className="mb-2 font-medium">Epoch {n + 1} of {images.length}</legend>
            {/* eslint-disable-next-line @next/next/no-img-element -- served by an authenticated route, not the image optimiser */}
            <img src={`/practice-image/${slug}/${img}`} alt={`Epoch ${n + 1}: EEG, EOG and chin EMG over 30 seconds`} className="w-full rounded border border-slate-200" loading="lazy" />
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              {STAGES.map((s) => (
                <label key={s} className="flex items-center gap-1.5">
                  <input type="radio" name={`item_${n}`} value={s} required /> {STAGE_NAMES[s]}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
      ))}
      {state.error ? <Notice kind="error">{state.error}</Notice> : null}
      <button disabled={pending} className={buttonClass}>{pending ? "Marking…" : "Submit my staging"}</button>
    </form>
  );
}
