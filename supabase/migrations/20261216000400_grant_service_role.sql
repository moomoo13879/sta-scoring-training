-- Explicit table privileges for the server-side (secret key) role.
--
-- Supabase projects created from late 2026 no longer grant new tables in the
-- `public` schema to the Data API roles automatically. The app writes every
-- learning record through server actions that use the secret key, which acts
-- as `service_role`. Without these grants those writes fail with
-- "permission denied for table ...", which showed up as a server error when a
-- learner submitted a quiz. Grants are idempotent, so this is safe to run on
-- projects that already had the old automatic grants.
--
-- `service_role` bypasses row-level security, so it must only ever be used on
-- the server (see docs/SECURITY.md). Browser roles keep SELECT only.

grant usage on schema public to service_role;

grant select, insert, update, delete on
  public.profiles,
  public.lesson_progress,
  public.quiz_attempts,
  public.practical_attempts,
  public.audit_log
to service_role;

grant usage, select on all sequences in schema public to service_role;

grant execute on function public.current_app_role(), public.is_admin(), public.can_view_all_progress()
  to service_role;

