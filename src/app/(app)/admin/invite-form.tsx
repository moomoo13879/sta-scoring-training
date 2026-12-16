"use client";

import { useActionState } from "react";
import { inviteUser, type AdminFormState } from "@/features/admin/actions";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";

export function InviteForm({ roles }: { roles: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(inviteUser, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {state.error ? <div className="sm:col-span-2"><Notice kind="error">{state.error}</Notice></div> : null}
      {state.message ? <div className="sm:col-span-2"><Notice kind="success">{state.message}</Notice></div> : null}
      <Field label="Full name"><input name="fullName" required className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" required className={inputClass} /></Field>
      <Field label="Staff ID" hint="Optional. STA's own identifier."><input name="staffId" className={inputClass} /></Field>
      <Field label="Role">
        <select name="role" defaultValue="learner" className={inputClass}>
          {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </Field>
      <div className="sm:col-span-2">
        <button disabled={pending} className={buttonClass}>{pending ? "Sending…" : "Send invitation"}</button>
      </div>
    </form>
  );
}
