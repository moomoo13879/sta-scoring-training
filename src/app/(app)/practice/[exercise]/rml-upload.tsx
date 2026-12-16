"use client";

import { useActionState, useState } from "react";
import { submitG3Comparison, type CompareState } from "@/features/practical/actions";
import { RmlError, parseUserStaging, transitionsToEpochs } from "@/features/practical/rml";
import type { Stage } from "@/features/practical/stages";
import { Notice, buttonClass } from "@/components/ui";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function RmlUpload({ slug, epochCount }: { slug: string; epochCount: number }) {
  const [labels, setLabels] = useState<(Stage | null)[] | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [state, action, pending] = useActionState<CompareState, FormData>(submitG3Comparison.bind(null, slug), {});

  async function onFile(file: File | undefined) {
    setLabels(null);
    setReadError(null);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setReadError("That file is too large to be a G3 .rml scoring file.");
    try {
      const text = await file.text();
      setLabels(transitionsToEpochs(parseUserStaging(text), epochCount));
    } catch (e) {
      setReadError(e instanceof RmlError ? e.message : "That file could not be read as a G3 .rml file.");
    }
  }

  const scored = labels?.filter((l) => l !== null).length ?? 0;
  return (
    <form action={action} className="space-y-4">
      <input
        type="file"
        accept=".rml,.xml"
        onChange={(e) => onFile(e.target.files?.[0])}
        className="block text-sm file:mr-4 file:rounded-md file:border-0 file:bg-slate-100 file:px-4 file:py-2"
      />
      {readError ? <Notice kind="error">{readError}</Notice> : null}
      {state.error ? <Notice kind="error">{state.error}</Notice> : null}
      {labels ? <Notice kind="info">Found {scored} staged epochs out of {epochCount}. Ready to compare.</Notice> : null}
      {/* Only the derived labels are posted; the file input has no name, so the file is never sent. */}
      <input type="hidden" name="labels" value={labels ? JSON.stringify(labels) : ""} />
      <button type="submit" disabled={!labels || pending} className={buttonClass}>
        {pending ? "Comparing…" : "Compare with the answer key"}
      </button>
    </form>
  );
}
