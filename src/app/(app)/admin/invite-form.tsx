"use client";

import { useActionState } from "react";
import { inviteUser, type AdminFormState } from "@/features/admin/actions";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";

export function InviteForm({ roles }: { roles: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(inviteUser, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {state.error ? <div className="sm:col-span-2"><Notice kind="error">{state.error}</Notice></div> : null}
      {state.message ? (
        <div className="sm:col-span-2 space-y-2">
          <Notice kind="success">{state.message}</Notice>
          {state.tempPassword ? (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
              Temporary password (shown once): <code className="select-all font-mono text-base font-semibold">{state.tempPassword}</code>
              <p className="mt-1 text-xs text-slate-600">Give it to the person in person or by phone, not by email. They will choose their own password when they first sign in.</p>
            </div>
          ) : null}
        </div>
      ) : null}
      <Field label="Full name"><input name="fullName" required className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" required className={inputClass} /></Field>
      <Field label="Staff ID" hint="Optional. STA's own identifier."><input name="staffId" className={inputClass} /></Field>
      <Field label="Role">
        <select name="role" defaultValue="learner" className={inputClass}>
          {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </Field>
      <fieldset className="text-sm sm:col-span-2">
        <legend className="font-medium">How should they get access?</legend>
        <label className="mt-1 flex items-center gap-2"><input type="radio" name="method" value="password" defaultChecked /> Create with a temporary password (no email needed)</label>
        <label className="mt-1 flex items-center gap-2"><input type="radio" name="method" value="email" /> Send an email invitation (needs custom email set up in Supabase)</label>
      </fieldset>
      <div className="sm:col-span-2">
        <button disabled={pending} className={buttonClass}>{pending ? "Creating…" : "Create account"}</button>
      </div>
    </form>
  );
}
