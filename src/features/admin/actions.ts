"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, type AppRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { siteUrl } from "@/lib/site";
import { makeTemporaryPassword } from "./password";

export type AdminFormState = { error?: string; message?: string; tempPassword?: string };

const roleSchema = z.enum(["super_admin", "training_admin", "trainer", "learner"]);

/** Only a Super Administrator may create or approve another Super Administrator. */
function canGrant(actorRole: AppRole | null, role: AppRole): boolean {
  return role !== "super_admin" || actorRole === "super_admin";
}

export async function approveUser(form: FormData): Promise<void> {
  const actor = await requireAdmin();
  const userId = z.string().uuid().parse(form.get("userId"));
  const role = roleSchema.parse(form.get("role"));
  if (!canGrant(actor.role, role)) throw new Error("Not allowed to grant that role");

  const { error } = await createAdminClient()
    .from("profiles")
    .update({ status: "active", role, approved_at: new Date().toISOString(), approved_by: actor.id })
    .eq("id", userId)
    .eq("status", "pending");
  if (error) throw new Error(error.message);
  await audit(actor.id, "user.approved", userId, { role });
  revalidatePath("/admin");
}

export async function setUserStatus(form: FormData): Promise<void> {
  const actor = await requireAdmin();
  const userId = z.string().uuid().parse(form.get("userId"));
  const status = z.enum(["active", "suspended"]).parse(form.get("status"));
  if (userId === actor.id) throw new Error("You cannot change your own status");

  const db = createAdminClient();
  const { data: target } = await db.from("profiles").select("role").eq("id", userId).single();
  if (target?.role === "super_admin" && actor.role !== "super_admin") throw new Error("Not allowed");

  const { error } = await db.from("profiles").update({ status }).eq("id", userId);
  if (error) throw new Error(error.message);
  if (status === "suspended") await db.auth.admin.signOut(userId).catch(() => undefined);
  await audit(actor.id, `user.${status === "suspended" ? "suspended" : "reactivated"}`, userId);
  revalidatePath("/admin");
}

const inviteSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the person's full name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  staffId: z.string().trim().max(40).optional().transform((v) => (v ? v : null)),
  role: roleSchema,
  method: z.enum(["password", "email"]).default("password"),
});

export async function inviteUser(_prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  const actor = await requireAdmin();
  const parsed = inviteSchema.safeParse({
    fullName: form.get("fullName"),
    email: form.get("email"),
    staffId: form.get("staffId") ?? undefined,
    role: form.get("role"),
    method: form.get("method") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { fullName, email, staffId, role, method } = parsed.data;
  if (!canGrant(actor.role, role)) return { error: "Only a Super Administrator can invite another Super Administrator." };

  const db = createAdminClient();
  let tempPassword: string | null = null;
  let created;
  if (method === "password") {
    // No email needed: the administrator passes the temporary password on in
    // person, and the user must choose their own at first sign-in.
    tempPassword = makeTemporaryPassword();
    created = await db.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
      app_metadata: { must_change_password: true },
    });
  } else {
    created = await db.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo: `${siteUrl()}/auth/confirm?next=/set-password`,
    });
  }
  const { data, error } = created;
  if (error || !data.user) {
    return { error: `Could not create the account: ${error?.message ?? "unknown error"}` };
  }

  // The sign-up trigger has created a pending profile; activate it with the chosen role.
  const { error: upErr } = await db
    .from("profiles")
    .update({ full_name: fullName, staff_id: staffId, role, status: "active", approved_at: new Date().toISOString(), approved_by: actor.id })
    .eq("id", data.user.id);
  if (upErr) {
    return { error: upErr.message.includes("staff_id") ? "That staff ID is already in use." : `Invite sent, but the profile could not be updated: ${upErr.message}` };
  }
  await audit(actor.id, "user.invited", data.user.id, { role, method });
  revalidatePath("/admin");
  if (tempPassword) {
    return {
      message: `Account created for ${email}.`,
      tempPassword,
    };
  }
  return { message: `Invitation sent to ${email}.` };
}
