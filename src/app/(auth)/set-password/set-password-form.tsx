"use client";

import { useActionState } from "react";
import { setPassword, type FormState } from "@/features/auth/actions";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";

export function SetPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(setPassword, {});
  return (
    <form action={action} className="space-y-4">
      {state.error ? <Notice kind="error">{state.error}</Notice> : null}
      <input type="hidden" name="next" value="/dashboard" />
      <Field label="New password" hint="At least 12 characters.">
        <input name="password" type="password" autoComplete="new-password" minLength={12} required className={inputClass} />
      </Field>
      <Field label="Confirm password">
        <input name="confirm" type="password" autoComplete="new-password" minLength={12} required className={inputClass} />
      </Field>
      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>Save password</button>
    </form>
  );
}
