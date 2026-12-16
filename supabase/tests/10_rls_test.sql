-- Security policy tests. Each block raises an exception on failure.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@example.test',   '{"full_name":"Ada Admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'learner1@example.test','{"full_name":"Lee Learner"}'),
  ('00000000-0000-0000-0000-00000000000c', 'learner2@example.test','{"full_name":"Lou Learner"}'),
  ('00000000-0000-0000-0000-00000000000d', 'pending@example.test', '{"full_name":"Pat Pending"}');

-- trigger created pending profiles with names
do $$ begin
  if (select count(*) from public.profiles where status = 'pending' and role is null) <> 4 then
    raise exception 'FAIL: trigger should create 4 pending profiles without role';
  end if;
end $$;

update public.profiles set status = 'active', role = 'training_admin' where email = 'admin@example.test';
update public.profiles set status = 'active', role = 'learner' where email like 'learner%';

insert into public.quiz_attempts (user_id, quiz_slug, content_version, score, max_score, passed, pass_mark, responses) values
  ('00000000-0000-0000-0000-00000000000b', 'q', 'v1', 5, 8, false, 80, '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'q', 'v1', 8, 8, true,  80, '{}');

insert into public.practical_attempts (user_id, exercise_slug, kind, content_version, epochs_compared, agreed, agreement_percent, kappa, learner_labels, confusion, discordant) values
  ('00000000-0000-0000-0000-00000000000b', 'x', 'g3_compare', 'v1', 10, 8, 80.0, 0.7, '[]', '{}', '[]'),
  ('00000000-0000-0000-0000-00000000000c', 'x', 'g3_compare', 'v1', 10, 9, 90.0, 0.8, '[]', '{}', '[]');

-- learner 1 sees only their own attempt and profile
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  if (select count(*) from public.quiz_attempts) <> 1 then raise exception 'FAIL: learner sees other attempts'; end if;
  if (select count(*) from public.practical_attempts) <> 1 then raise exception 'FAIL: learner sees other practical attempts'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: learner sees other profiles'; end if;
  if (select count(*) from public.audit_log) <> 0 then raise exception 'FAIL: learner sees audit log'; end if;
end $$;

-- learner cannot write a result or promote themselves
do $$ begin
  begin
    insert into public.quiz_attempts (user_id, quiz_slug, content_version, score, max_score, passed, pass_mark, responses)
    values ('00000000-0000-0000-0000-00000000000b', 'q', 'v1', 8, 8, true, 80, '{}');
    raise exception 'FAIL: learner could insert a quiz attempt';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.practical_attempts set agreement_percent = 100;
    raise exception 'FAIL: learner could change a practical result';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-00000000000b';
    raise exception 'FAIL: learner could update own role';
  exception when insufficient_privilege then null;
  end;
end $$;

-- pending user sees only themselves and no progress of others
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
do $$ begin
  if (select count(*) from public.quiz_attempts) <> 0 then raise exception 'FAIL: pending user sees attempts'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: pending user sees other profiles'; end if;
end $$;

-- admin sees everyone
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  if (select count(*) from public.quiz_attempts) <> 2 then raise exception 'FAIL: admin cannot see all attempts'; end if;
  if (select count(*) from public.practical_attempts) <> 2 then raise exception 'FAIL: admin cannot see all practical attempts'; end if;
  if (select count(*) from public.profiles) <> 4 then raise exception 'FAIL: admin cannot see all profiles'; end if;
end $$;

-- anonymous visitors see nothing
reset request.jwt.claim.sub;
set role anon;
do $$ begin
  begin
    perform count(*) from public.profiles;
    raise exception 'FAIL: anon can read profiles';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- the server (secret key) role can write every learning record, relying only
-- on the grants in the migrations
set role service_role;
do $$ declare new_id uuid; begin
  insert into public.quiz_attempts (user_id, quiz_slug, content_version, score, max_score, passed, pass_mark, responses)
    values ('00000000-0000-0000-0000-00000000000b', 'q', 'v2', 7, 8, true, 80, '{}') returning id into new_id;
  if new_id is null then raise exception 'FAIL: service_role could not insert quiz attempt'; end if;
  insert into public.practical_attempts (user_id, exercise_slug, kind, content_version, epochs_compared, agreed, agreement_percent, kappa, learner_labels, confusion, discordant)
    values ('00000000-0000-0000-0000-00000000000b', 'x', 'epoch_drill', 'v2', 5, 4, 80.0, 0.7, '[]', '{}', '[]');
  insert into public.lesson_progress (user_id, module_slug, lesson_slug, content_version)
    values ('00000000-0000-0000-0000-00000000000b', 'm', 'l', 'v1')
    on conflict (user_id, module_slug, lesson_slug) do update set completed_at = now();
  insert into public.audit_log (actor_id, action) values ('00000000-0000-0000-0000-00000000000a', 'test');
  update public.profiles set full_name = 'Lee L. Learner' where email = 'learner1@example.test';
end $$;
reset role;
\echo 'All RLS tests passed.'
