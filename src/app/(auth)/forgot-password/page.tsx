"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type FormState } from "@/features/auth/actions";
import { Card, Field, Notice, buttonClass, inputClass } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, {});
  return (
    <Card>
      <h1 className="mb-4 text-xl font-semibold">Reset your password</h1>
      {state.message ? (
        <Notice kind="success">{state.message}</Notice>
      ) : (
        <form action={action} className="space-y-4">
          {state.error ? <Notice kind="error">{state.error}</Notice> : null}
          <Field label="Email">
            <input name="email" type="email" autoComplete="email" required className={inputClass} />
          </Field>
          <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>Send reset link</button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link href="/login" className="text-brand underline">Back to sign in</Link></p>
    </Card>
  );
}
