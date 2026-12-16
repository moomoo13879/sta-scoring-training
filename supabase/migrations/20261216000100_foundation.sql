-- Foundation schema for the proof of concept.
-- People, roles, lesson progress, quiz attempts and an audit log.
--
-- Security model (see docs/AUTHENTICATION.md and docs/SECURITY.md):
--   * Row-level security (RLS) is on for every table.
--   * Signed-in users can READ their own rows; staff roles can read more.
--   * Nobody writes learning records directly from the browser. Scores are
--     calculated on the server and written with the server-only secret key,
--     so a learner cannot forge a result by calling the database API.

-- ---------------------------------------------------------------- types
create type public.app_role as enum ('super_admin', 'training_admin', 'trainer', 'learner');
create type public.account_status as enum ('pending', 'active', 'suspended', 'archived');

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  full_name    text not null default '',
  staff_id     text unique,
  role         public.app_role,            -- null until an administrator approves
  status       public.account_status not null default 'pending',
  created_at   timestamptz not null default now(),
  approved_at  timestamptz,
  approved_by  uuid references public.profiles (id)
);

comment on table public.profiles is 'One row per login. id = auth user id (stable key). Email is contact detail only.';

-- Every new auth user gets a pending profile with no role.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- helpers
-- Role of the signed-in user, or null if not active. SECURITY DEFINER so it can
-- read profiles without tripping the profiles RLS policy (avoids recursion).
create function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid() and p.status = 'active'
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'training_admin'), false)
$$;

-- Admins and trainers may view learners' progress.
create function public.can_view_all_progress()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'training_admin', 'trainer'), false)
$$;

-- ---------------------------------------------------------------- learning records
create table public.lesson_progress (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  module_slug      text not null,
  lesson_slug      text not null,
  content_version  text not null,          -- version of the lesson the learner saw
  completed_at     timestamptz not null default now(),
  unique (user_id, module_slug, lesson_slug)
);

create table public.quiz_attempts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  quiz_slug        text not null,
  content_version  text not null,          -- frozen version of the quiz answered
  score            integer not null check (score >= 0),
  max_score        integer not null check (max_score > 0),
  passed           boolean not null,
  pass_mark        integer not null,       -- percent required at the time
  responses        jsonb not null,         -- learner's answers, for review and audit
  submitted_at     timestamptz not null default now(),
  check (score <= max_score)
);

create index quiz_attempts_user_idx on public.quiz_attempts (user_id, quiz_slug, submitted_at desc);

-- ---------------------------------------------------------------- audit log
create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,               -- e.g. 'user.approved', 'quiz.submitted'
  target_id   uuid,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS
alter table public.profiles        enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quiz_attempts   enable row level security;
alter table public.audit_log       enable row level security;

-- Browser-facing roles get read access only; RLS then filters rows.
revoke all on public.profiles, public.lesson_progress, public.quiz_attempts, public.audit_log from anon, authenticated;
grant select on public.profiles, public.lesson_progress, public.quiz_attempts, public.audit_log to authenticated;

create policy "profiles: own row or admin/trainer"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.can_view_all_progress());

create policy "lesson_progress: own rows or staff"
  on public.lesson_progress for select to authenticated
  using (user_id = auth.uid() or public.can_view_all_progress());

create policy "quiz_attempts: own rows or staff"
  on public.quiz_attempts for select to authenticated
  using (user_id = auth.uid() or public.can_view_all_progress());

create policy "audit_log: admins only"
  on public.audit_log for select to authenticated
  using (public.is_admin());

-- Helper functions are callable by signed-in users only.
revoke execute on function public.current_app_role(), public.is_admin(), public.can_view_all_progress() from public, anon;
grant execute on function public.current_app_role(), public.is_admin(), public.can_view_all_progress() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
