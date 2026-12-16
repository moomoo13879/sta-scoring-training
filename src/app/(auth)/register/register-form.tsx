"use client";

import { useActionState } from "react";
import { register, type FormState } from "@/features/auth/actions";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";

export function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(register, {});
  if (state.message) return <Notice kind="success">{state.message}</Notice>;
  return (
    <form action={action} className="space-y-4">
      {state.error ? <Notice kind="error">{state.error}</Notice> : null}
      <Field label="Full name">
        <input name="fullName" autoComplete="name" required className={inputClass} />
      </Field>
      <Field label="Work email">
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="Password" hint="At least 12 characters.">
        <input name="password" type="password" autoComplete="new-password" minLength={12} required className={inputClass} />
      </Field>
      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? "Sending…" : "Request account"}
      </button>
    </form>
  );
}
