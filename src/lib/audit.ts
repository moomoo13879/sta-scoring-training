import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Appends a row to the audit log. Failures are logged, never shown to users. */
export async function audit(actorId: string | null, action: string, targetId: string | null, details: Record<string, unknown> = {}) {
  const { error } = await createAdminClient()
    .from("audit_log")
    .insert({ actor_id: actorId, action, target_id: targetId, details });
  if (error) console.error("audit log write failed", action, error.message);
}
