-- Practical scoring attempts: G3 .rml comparisons and epoch drills.
-- Stores only DERIVED data (epoch labels and results), never the .rml file.

create table public.practical_attempts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles (id) on delete cascade,
  exercise_slug       text not null,
  kind                text not null check (kind in ('g3_compare', 'epoch_drill')),
  content_version     text not null,         -- version of the answer key used
  epochs_compared     integer not null check (epochs_compared >= 0),
  agreed              integer not null check (agreed >= 0),
  agreement_percent   numeric(5, 1) not null,
  kappa               numeric(4, 3),
  learner_labels      jsonb not null,        -- learner's stage per epoch
  confusion           jsonb not null,
  discordant          jsonb not null,
  submitted_at        timestamptz not null default now()
);

create index practical_attempts_user_idx on public.practical_attempts (user_id, exercise_slug, submitted_at desc);

alter table public.practical_attempts enable row level security;
revoke all on public.practical_attempts from anon, authenticated;
grant select on public.practical_attempts to authenticated;

create policy "practical_attempts: own rows or staff"
  on public.practical_attempts for select to authenticated
  using (user_id = auth.uid() or public.can_view_all_progress());
