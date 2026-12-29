-- ════════════════════════════════════════════════════════════════════════════
--  STEM 207: database schema for Supabase (free tier)
--
--  How to use: in your Supabase project, open SQL Editor → New query, paste this
--  whole file, and press Run. It is safe to run again; it only creates what's
--  missing and replaces the functions.
--
--  Who can see what (enforced by Postgres row-level security, not by the app):
--    • Educators sign in with Supabase Auth (email + password). They can read and
--      change only their own classes, the students in those classes, and those
--      students' activity.
--    • Students never get a Supabase account. They sign in with a class code, their
--      name, and three pictures through the functions at the bottom of this file,
--      which hand back a short-lived session token. Students can only add events to
--      their own log and read their own progress.
--    • Nobody can read a student's picture code except that student's educator.
--
--  What's stored about students: a display name (first name + last initial), a
--  grade band, a 3-picture sign-in code, their activity in the app, and the website
--  they make in the Website Builder (checked for personal information before it's
--  saved; classmates see it only if the student shares it and the teacher approves).
--  Nothing else.
-- ════════════════════════════════════════════════════════════════════════════

-- ───────── Tables ─────────
create table if not exists public.educators (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id text primary key check (char_length(id) <= 64),
  educator_id uuid not null references public.educators (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  code text not null unique check (code ~ '^[A-Z0-9]{3,12}$'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists classes_educator_idx on public.classes (educator_id);

create table if not exists public.students (
  id text primary key check (char_length(id) <= 64),
  class_id text not null references public.classes (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  grade_band text not null default '4-5' check (grade_band in ('2-3', '4-5', '6-8')),
  pic_code text[] not null check (array_length(pic_code, 1) = 3),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists students_class_idx on public.students (class_id);
create unique index if not exists students_class_name_uq on public.students (class_id, lower(display_name));

create table if not exists public.events (
  id text primary key check (char_length(id) <= 64),
  student_id text not null references public.students (id) on delete cascade,
  class_id text not null references public.classes (id) on delete cascade,
  type text not null check (char_length(type) between 1 and 40),
  at bigint not null,                      -- milliseconds since 1970, like JavaScript Date.now()
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 20000),
  by text,                                 -- educator id for teacher actions; null for student actions
  is_demo boolean not null default false
);
create index if not exists events_class_idx on public.events (class_id, at);
create index if not exists events_student_idx on public.events (student_id, at);

-- Missions a teacher has assigned to a class (activity ids come from the app's library).
create table if not exists public.assignments (
  id text primary key check (char_length(id) <= 64),
  class_id text not null references public.classes (id) on delete cascade,
  activity_id text not null check (char_length(activity_id) between 1 and 80),
  assigned_at timestamptz not null default now(),
  due_date date,
  note text,                               -- teacher's instructions for this mission, shown to students
  is_demo boolean not null default false,
  unique (class_id, activity_id)
);
create index if not exists assignments_class_idx on public.assignments (class_id);
alter table public.assignments add column if not exists note text;
alter table public.assignments drop constraint if exists assignments_note_len;
alter table public.assignments add constraint assignments_note_len check (note is null or char_length(note) <= 500);

-- Short messages from a teacher to the whole class (students read them through student_state).
create table if not exists public.class_messages (
  id text primary key check (char_length(id) <= 64),
  class_id text not null references public.classes (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  is_demo boolean not null default false
);
create index if not exists class_messages_class_idx on public.class_messages (class_id, created_at);

-- Student sessions and sign-in attempts are private: only the functions below touch them.
create table if not exists public.student_sessions (
  token uuid primary key default gen_random_uuid(),
  student_id text not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create index if not exists student_sessions_student_idx on public.student_sessions (student_id);

create table if not exists public.sign_in_attempts (
  id bigserial primary key,
  student_id text not null references public.students (id) on delete cascade,
  at timestamptz not null default now(),
  ok boolean not null
);
create index if not exists sign_in_attempts_idx on public.sign_in_attempts (student_id, at);

-- ───────── New educator accounts ─────────
-- When someone signs up through Supabase Auth, create their educator profile.
create or replace function public.handle_new_educator()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.educators (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_educator();

-- ───────── Row-level security ─────────
alter table public.educators enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.events enable row level security;
alter table public.student_sessions enable row level security;
alter table public.sign_in_attempts enable row level security;
alter table public.assignments enable row level security;
alter table public.class_messages enable row level security;

-- Does the signed-in educator own this class?
create or replace function public.owns_class(cid text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.classes where id = cid and educator_id = auth.uid());
$$;

drop policy if exists educators_self_read on public.educators;
create policy educators_self_read on public.educators for select to authenticated using (id = auth.uid());
drop policy if exists educators_self_update on public.educators;
create policy educators_self_update on public.educators for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists educators_self_insert on public.educators;
create policy educators_self_insert on public.educators for insert to authenticated with check (id = auth.uid());

drop policy if exists classes_owner on public.classes;
create policy classes_owner on public.classes for all to authenticated
  using (educator_id = auth.uid()) with check (educator_id = auth.uid());

drop policy if exists students_owner on public.students;
create policy students_owner on public.students for all to authenticated
  using (public.owns_class(class_id)) with check (public.owns_class(class_id));

drop policy if exists events_owner_read on public.events;
create policy events_owner_read on public.events for select to authenticated using (public.owns_class(class_id));
drop policy if exists events_owner_insert on public.events;
create policy events_owner_insert on public.events for insert to authenticated
  with check (
    public.owns_class(class_id)
    and exists (select 1 from public.students s where s.id = student_id and s.class_id = events.class_id)
    and (by is null or by = auth.uid()::text)
  );
drop policy if exists events_owner_delete on public.events;
create policy events_owner_delete on public.events for delete to authenticated using (public.owns_class(class_id));
drop policy if exists class_messages_owner on public.class_messages;
create policy class_messages_owner on public.class_messages for all to authenticated
  using (public.owns_class(class_id)) with check (public.owns_class(class_id));
drop policy if exists assignments_owner on public.assignments;
create policy assignments_owner on public.assignments for all to authenticated
  using (public.owns_class(class_id)) with check (public.owns_class(class_id));
-- student_sessions and sign_in_attempts have no policies, so no one can read them directly.

grant select, insert, update, delete on public.educators, public.classes, public.students, public.events, public.assignments, public.class_messages to authenticated;
revoke all on public.educators, public.classes, public.students, public.events, public.assignments, public.class_messages from anon;
revoke all on public.student_sessions, public.sign_in_attempts from anon, authenticated;

-- ───────── Student sign-in and progress (callable by anyone with the public key) ─────────

-- Step 1 of student sign-in: a class code returns the class name and the students' display names.
-- (Picture codes are never returned.)
create or replace function public.class_roster(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', c.id, 'name', c.name, 'code', c.code,
    'students', coalesce((
      select json_agg(json_build_object('id', s.id, 'displayName', s.display_name, 'gradeBand', s.grade_band) order by s.display_name)
      from public.students s where s.class_id = c.id), '[]'::json))
  from public.classes c
  where c.code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
$$;

-- A student's own state: profile, class, full activity log, assigned missions (with instructions), and class messages.
create or replace function public.student_state(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_student public.students;
begin
  select s.* into v_student from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  return json_build_object(
    'ok', true,
    'student', json_build_object('id', v_student.id, 'classId', v_student.class_id, 'displayName', v_student.display_name,
                                 'gradeBand', v_student.grade_band, 'isDemo', v_student.is_demo,
                                 'createdAt', (extract(epoch from v_student.created_at) * 1000)::bigint),
    'class', (select json_build_object('id', c.id, 'name', c.name, 'code', c.code, 'isDemo', c.is_demo) from public.classes c where c.id = v_student.class_id),
    'events', coalesce((select json_agg(json_build_object('id', e.id, 'studentId', e.student_id, 'classId', e.class_id, 'type', e.type,
                                                          'at', e.at, 'data', e.data, 'by', e.by, 'isDemo', e.is_demo) order by e.at)
                        from public.events e where e.student_id = v_student.id), '[]'::json),
    'assignments', coalesce((select json_agg(json_build_object('id', a.id, 'activityId', a.activity_id, 'dueDate', a.due_date, 'note', a.note,
                                                               'assignedAt', (extract(epoch from a.assigned_at) * 1000)::bigint) order by a.assigned_at)
                             from public.assignments a where a.class_id = v_student.class_id), '[]'::json),
    'messages', coalesce((select json_agg(json_build_object('id', m.id, 'body', m.body,
                                                            'createdAt', (extract(epoch from m.created_at) * 1000)::bigint) order by m.created_at desc)
                          from (select * from public.class_messages where class_id = v_student.class_id order by created_at desc limit 20) m), '[]'::json));
end $$;

-- Step 3 of student sign-in: check the three pictures. Too many wrong tries in 10 minutes
-- pauses sign-in for that student, so picture codes can't be guessed by brute force.
create or replace function public.student_sign_in(p_student_id text, p_code text[])
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  v_student public.students;
  v_fails int;
  v_token uuid;
begin
  select * into v_student from public.students where id = p_student_id;
  if not found then return json_build_object('ok', false, 'error', 'missing'); end if;

  select count(*) into v_fails from public.sign_in_attempts
   where student_id = p_student_id and not ok and at > now() - interval '10 minutes';
  if v_fails >= 8 then return json_build_object('ok', false, 'error', 'locked'); end if;

  if p_code is distinct from v_student.pic_code then
    insert into public.sign_in_attempts (student_id, ok) values (p_student_id, false);
    return json_build_object('ok', false, 'error', 'wrong');
  end if;

  insert into public.sign_in_attempts (student_id, ok) values (p_student_id, true);
  delete from public.sign_in_attempts where at < now() - interval '1 day';
  delete from public.student_sessions where expires_at < now();
  insert into public.student_sessions (student_id) values (p_student_id) returning token into v_token;
  return (json_build_object('ok', true, 'token', v_token)::jsonb || public.student_state(v_token)::jsonb)::json;
end $$;

-- Record one event in the signed-in student's own log.
create or replace function public.student_log(p_token uuid, p_event json)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students;
begin
  select s.* into v_student from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  -- Teacher-only events (a Pass, a Try again, a note, reviews, checks) can't come from a student device.
  if (p_event ->> 'type') in ('teacher_confirmed', 'teacher_try_again', 'teacher_note', 'reflection_reviewed', 'ican_verified',
                              'ican_returned', 'moxie_gate', 'moxie_rubric', 'pathway_review', 'pathway_observation') then
    return json_build_object('ok', false, 'error', 'teacher_only');
  end if;
  insert into public.events (id, student_id, class_id, type, at, data)
  values (p_event ->> 'id', v_student.id, v_student.class_id, p_event ->> 'type',
          least(coalesce((p_event ->> 'at')::bigint, 0), (extract(epoch from now()) * 1000)::bigint + 60000),
          coalesce((p_event -> 'data')::jsonb, '{}'::jsonb))
  on conflict (id) do nothing;
  return json_build_object('ok', true);
end $$;

create or replace function public.student_sign_out(p_token uuid)
returns json language sql volatile security definer set search_path = public as $$
  delete from public.student_sessions where token = p_token returning json_build_object('ok', true);
$$;

revoke all on function public.class_roster(text), public.student_state(uuid), public.student_sign_in(text, text[]),
  public.student_log(uuid, json), public.student_sign_out(uuid), public.owns_class(text), public.handle_new_educator() from public;
grant execute on function public.class_roster(text), public.student_state(uuid), public.student_sign_in(text, text[]),
  public.student_log(uuid, json), public.student_sign_out(uuid) to anon, authenticated;
grant execute on function public.owns_class(text) to authenticated;

-- Class journey totals for students (counts only). Same as supabase/update-4-class-journey.sql.
create or replace function public.class_journey(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_class text; v_students int;
begin
  select s.class_id into v_class from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  select count(*) into v_students from public.students where class_id = v_class;
  return (
    with st as (select id from public.students where class_id = v_class),
    ev as (select e.student_id, e.type, e.at, e.data from public.events e join st on st.id = e.student_id),
    asg as (select activity_id, due_date from public.assignments where class_id = v_class),
    -- first time each student sent each assigned mission
    sent as (select student_id, data->>'activityId' as act, min(at) as at from ev
             where type = 'mission_completed' and (data->>'activityId') in (select activity_id from asg)
             group by 1, 2),
    conf as (select distinct student_id, data->>'activityId' as act from ev where type = 'teacher_confirmed' and data ? 'activityId'),
    stg as (select distinct student_id, data->>'stage' as stage from ev where type = 'ican_verified'),
    -- assigned missions with a due date that every student sent before the end of that day (UTC)
    ontime as (select a.activity_id from asg a
               where a.due_date is not null and v_students > 0
                 and (select count(*) from sent s where s.act = a.activity_id
                        and s.at < extract(epoch from (a.due_date + 1)::timestamp) * 1000) = v_students)
    select json_build_object(
      'ok', true,
      'students', v_students,
      'assignedDone', (select count(*) from sent),
      'confirmed', (select count(*) from conf),
      'stages', (select count(*) from stg),
      'withAssigned', (select count(distinct student_id) from sent),
      'withStage1', (select count(distinct student_id) from stg where stage = '1'),
      'onTime', (select count(*) from ontime)));
end $$;

revoke all on function public.class_journey(uuid) from public;
grant execute on function public.class_journey(uuid) to anon, authenticated;

-- ───────── Moxie partner teams (same as supabase/update-5-moxie-teams.sql) ─────────
-- 1. Teams: a teacher puts two or more students from the same class together.
create table if not exists public.class_teams (
  id text primary key check (char_length(id) <= 64),
  class_id text not null references public.classes (id) on delete cascade,
  student_ids text[] not null check (cardinality(student_ids) between 2 and 4),
  created_at timestamptz not null default now(),
  is_demo boolean not null default false
);
create index if not exists class_teams_class_idx on public.class_teams (class_id);

-- Teachers can read and change teams only in their own classes, and only with students from
-- that class. Students never read the table; they get their team through team_events below.
alter table public.class_teams enable row level security;
drop policy if exists class_teams_owner on public.class_teams;
create policy class_teams_owner on public.class_teams for all to authenticated
  using (public.owns_class(class_id))
  with check (
    public.owns_class(class_id)
    and not exists (select 1 from unnest(student_ids) sid
                    where not exists (select 1 from public.students s where s.id = sid and s.class_id = class_teams.class_id))
  );
grant select, insert, update, delete on public.class_teams to authenticated;
revoke all on public.class_teams from anon;

-- 2. A student's team (names only) and their teammates' shared Moxie work.
--    Keep the list of types the same as TEAM_TYPES in assets/js/store.js.
create or replace function public.team_events(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_student public.students; v_team public.class_teams;
begin
  select s.* into v_student from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  select * into v_team from public.class_teams
   where class_id = v_student.class_id and v_student.id = any(student_ids)
   order by created_at desc limit 1;
  if not found then return json_build_object('ok', true, 'team', null, 'events', '[]'::json); end if;
  return json_build_object(
    'ok', true,
    'team', json_build_object('id', v_team.id, 'members', coalesce((
      select json_agg(json_build_object('id', s.id, 'displayName', s.display_name) order by s.display_name)
      from public.students s where s.id = any(v_team.student_ids) and s.class_id = v_student.class_id), '[]'::json)),
    'events', coalesce((
      select json_agg(json_build_object('id', e.id, 'studentId', e.student_id, 'classId', e.class_id, 'type', e.type,
                                        'at', e.at, 'data', e.data) order by e.at)
      from public.events e
      where e.class_id = v_student.class_id
        and e.student_id = any(v_team.student_ids)
        and e.student_id <> v_student.id
        and e.type in ('moxie_design', 'moxie_codecheck', 'moxie_buglog', 'moxie_test', 'moxie_feedback_got', 'moxie_improve', 'moxie_card')), '[]'::json));
end $$;
revoke all on function public.team_events(uuid) from public;
grant execute on function public.team_events(uuid) to anon, authenticated;

-- ───────── Educator pathways (same as supabase/update-6-pathways.sql) ─────────
-- 1. Pathways: owned by one educator. `steps` is the working copy (JSON list of steps).
create table if not exists public.pathways (
  id text primary key check (char_length(id) <= 64),
  educator_id uuid not null references public.educators (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  essential_question text check (essential_question is null or char_length(essential_question) <= 300),
  goal text check (goal is null or char_length(goal) <= 600),
  final_product text check (final_product is null or char_length(final_product) <= 600),
  audience jsonb not null default '{}'::jsonb,          -- { grades, minutes, equipment, prior }
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  version int not null default 0 check (version >= 0),  -- latest published version (0 = never published)
  steps jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array' and pg_column_size(steps) < 60000),
  based_on text check (based_on is null or char_length(based_on) <= 64),   -- template or pathway it was copied from
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pathways_educator_idx on public.pathways (educator_id);

-- 2. Published versions: one immutable snapshot per publish.
create table if not exists public.pathway_versions (
  pathway_id text not null references public.pathways (id) on delete cascade,
  version int not null check (version >= 1),
  snapshot jsonb not null check (pg_column_size(snapshot) < 80000),   -- title, goal, final product, audience, steps
  published_at timestamptz not null default now(),
  primary key (pathway_id, version)
);

-- 3. Assignments: a class works on one pinned version of a pathway.
create table if not exists public.pathway_assignments (
  id text primary key check (char_length(id) <= 64),
  class_id text not null references public.classes (id) on delete cascade,
  pathway_id text not null,
  version int not null,
  assigned_at timestamptz not null default now(),
  due_date date,
  note text check (note is null or char_length(note) <= 500),
  is_demo boolean not null default false,
  unique (class_id, pathway_id),
  foreign key (pathway_id, version) references public.pathway_versions (pathway_id, version) on delete restrict
);
create index if not exists pathway_assignments_class_idx on public.pathway_assignments (class_id);

-- Security: an educator sees and changes only their own pathways. Versions can be added and read,
-- never edited or deleted (they go away only with their pathway). Assignments need both the class
-- and the pathway to belong to the educator. Students never read these tables directly.
create or replace function public.owns_pathway(pid text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pathways where id = pid and educator_id = auth.uid());
$$;
revoke all on function public.owns_pathway(text) from public;
grant execute on function public.owns_pathway(text) to authenticated;

alter table public.pathways enable row level security;
alter table public.pathway_versions enable row level security;
alter table public.pathway_assignments enable row level security;

drop policy if exists pathways_owner on public.pathways;
create policy pathways_owner on public.pathways for all to authenticated
  using (educator_id = auth.uid()) with check (educator_id = auth.uid());

drop policy if exists pathway_versions_read on public.pathway_versions;
create policy pathway_versions_read on public.pathway_versions for select to authenticated using (public.owns_pathway(pathway_id));
drop policy if exists pathway_versions_add on public.pathway_versions;
create policy pathway_versions_add on public.pathway_versions for insert to authenticated with check (public.owns_pathway(pathway_id));

drop policy if exists pathway_assignments_owner on public.pathway_assignments;
create policy pathway_assignments_owner on public.pathway_assignments for all to authenticated
  using (public.owns_class(class_id))
  with check (public.owns_class(class_id) and public.owns_pathway(pathway_id));

grant select, insert, update, delete on public.pathways, public.pathway_assignments to authenticated;
grant select, insert on public.pathway_versions to authenticated;
revoke all on public.pathways, public.pathway_versions, public.pathway_assignments from anon;

-- 4. A student's own state now also lists their class's assigned pathways, each with its pinned snapshot.
--    Everything update-3 returned is unchanged.
create or replace function public.student_state(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_student public.students;
begin
  select s.* into v_student from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  return json_build_object(
    'ok', true,
    'student', json_build_object('id', v_student.id, 'classId', v_student.class_id, 'displayName', v_student.display_name,
                                 'gradeBand', v_student.grade_band, 'isDemo', v_student.is_demo,
                                 'createdAt', (extract(epoch from v_student.created_at) * 1000)::bigint),
    'class', (select json_build_object('id', c.id, 'name', c.name, 'code', c.code, 'isDemo', c.is_demo) from public.classes c where c.id = v_student.class_id),
    'events', coalesce((select json_agg(json_build_object('id', e.id, 'studentId', e.student_id, 'classId', e.class_id, 'type', e.type,
                                                          'at', e.at, 'data', e.data, 'by', e.by, 'isDemo', e.is_demo) order by e.at)
                        from public.events e where e.student_id = v_student.id), '[]'::json),
    'assignments', coalesce((select json_agg(json_build_object('id', a.id, 'activityId', a.activity_id, 'dueDate', a.due_date, 'note', a.note,
                                                               'assignedAt', (extract(epoch from a.assigned_at) * 1000)::bigint) order by a.assigned_at)
                             from public.assignments a where a.class_id = v_student.class_id), '[]'::json),
    'messages', coalesce((select json_agg(json_build_object('id', m.id, 'body', m.body,
                                                            'createdAt', (extract(epoch from m.created_at) * 1000)::bigint) order by m.created_at desc)
                          from (select * from public.class_messages where class_id = v_student.class_id order by created_at desc limit 20) m), '[]'::json),
    'pathways', coalesce((select json_agg(json_build_object('id', pa.id, 'pathwayId', pa.pathway_id, 'version', pa.version,
                                                            'dueDate', pa.due_date, 'note', pa.note, 'snapshot', pv.snapshot, 'finished', (pw.status = 'archived'),
                                                            'assignedAt', (extract(epoch from pa.assigned_at) * 1000)::bigint) order by pa.assigned_at)
                          from public.pathway_assignments pa
                          join public.pathway_versions pv on pv.pathway_id = pa.pathway_id and pv.version = pa.version
                          join public.pathways pw on pw.id = pa.pathway_id
                          where pa.class_id = v_student.class_id), '[]'::json));
end $$;
revoke all on function public.student_state(uuid) from public;
grant execute on function public.student_state(uuid) to anon, authenticated;

-- ───────── Team artifacts on pathway steps and Moxie feedback cards (same as supabase/update-12-moxie-feedback.sql) ─────────
-- A student's team (names only), their teammates' shared Moxie and pathway work, cards sent to the team, and the class's teams.
--    Keep the list of types the same as TEAM_TYPES in assets/js/store.js.
create or replace function public.team_events(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_student public.students; v_team public.class_teams; v_teams json;
begin
  select s.* into v_student from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  v_teams := coalesce((
    select json_agg(json_build_object('id', ct.id, 'members', coalesce((
      select json_agg(s.display_name order by s.display_name)
      from public.students s where s.id = any(ct.student_ids) and s.class_id = v_student.class_id), '[]'::json)) order by ct.created_at)
    from public.class_teams ct where ct.class_id = v_student.class_id), '[]'::json);
  select * into v_team from public.class_teams
   where class_id = v_student.class_id and v_student.id = any(student_ids)
   order by created_at desc limit 1;
  if not found then return json_build_object('ok', true, 'team', null, 'events', '[]'::json, 'cards', '[]'::json, 'classTeams', v_teams); end if;
  return json_build_object(
    'ok', true,
    'team', json_build_object('id', v_team.id, 'members', coalesce((
      select json_agg(json_build_object('id', s.id, 'displayName', s.display_name) order by s.display_name)
      from public.students s where s.id = any(v_team.student_ids) and s.class_id = v_student.class_id), '[]'::json)),
    'events', coalesce((
      select json_agg(json_build_object('id', e.id, 'studentId', e.student_id, 'classId', e.class_id, 'type', e.type,
                                        'at', e.at, 'data', e.data) order by e.at)
      from public.events e
      where e.class_id = v_student.class_id
        and e.student_id = any(v_team.student_ids)
        and e.student_id <> v_student.id
        and e.type in ('moxie_design', 'moxie_codecheck', 'moxie_buglog', 'moxie_test', 'moxie_feedback_got', 'moxie_improve', 'moxie_card',
                       'moxie_kit', 'moxie_standup', 'moxie_subsystem', 'moxie_change', 'moxie_pitch', 'pathway_artifact')), '[]'::json),
    'cards', coalesce((
      select json_agg(json_build_object('id', e.id, 'at', e.at, 'data', e.data) order by e.at)
      from public.events e
      where e.class_id = v_student.class_id
        and e.type = 'moxie_feedback_card'
        and e.data->>'toTeam' = v_team.id
        and not (e.student_id = any(v_team.student_ids))), '[]'::json),
    'classTeams', v_teams);
end $$;
revoke all on function public.team_events(uuid) from public;
grant execute on function public.team_events(uuid) to anon, authenticated;

-- ───────── Class journey from teacher passes (same as supabase/update-8-class-journey-passes.sql) ─────────
create or replace function public.class_journey(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_class text; v_students int;
begin
  select s.class_id into v_class from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  select count(*) into v_students from public.students where class_id = v_class;
  return (
    with st as (select id from public.students where class_id = v_class),
    ev as (select e.student_id, e.type, e.at, e.data, e.by from public.events e join st on st.id = e.student_id),
    -- assigned work: single assigned activities, plus every activity in an assigned Learning Plan version
    assigned as (
      select activity_id as act from public.assignments where class_id = v_class
      union
      select step->>'activityId' from public.pathway_assignments pa
        join public.pathway_versions pv on pv.pathway_id = pa.pathway_id and pv.version = pa.version
        cross join lateral jsonb_array_elements(pv.snapshot->'steps') step
       where pa.class_id = v_class and step->>'kind' = 'mission'),
    sent as (select student_id, data->>'activityId' as act, min(at) as at from ev
             where type = 'mission_completed' and data ? 'activityId' group by 1, 2),
    -- a pass counts only when a teacher wrote it (by is set), never from a student device
    passed_all as (select distinct student_id, data->>'activityId' as act from ev where type = 'teacher_confirmed' and by is not null and data ? 'activityId'),
    passed as (select * from passed_all where act in (select act from assigned)),
    per as (select student_id, count(*) as n from passed_all group by 1),
    -- assigned activities with a due date that every student sent before the end of that day (UTC)
    ontime as (select a.activity_id from public.assignments a
               where a.class_id = v_class and a.due_date is not null and v_students > 0
                 and (select count(*) from sent s where s.act = a.activity_id
                        and s.at < extract(epoch from (a.due_date + 1)::timestamp) * 1000) = v_students)
    select json_build_object(
      'ok', true,
      'students', v_students,
      'passed', (select count(*) from passed),
      'passedAll', (select count(*) from passed_all),
      'withPassed', (select count(distinct student_id) from passed),
      'withThree', (select count(*) from per where n >= 3),
      'onTime', (select count(*) from ontime)));
end $$;

revoke all on function public.class_journey(uuid) from public;
grant execute on function public.class_journey(uuid) to anon, authenticated;

-- ───────── Archive classes (same as supabase/update-9-classes.sql) ─────────
alter table public.classes add column if not exists archived_at timestamptz;

-- Step 1 of student sign-in: a class code finds only an active (not archived) class.
create or replace function public.class_roster(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', c.id, 'name', c.name, 'code', c.code,
    'students', coalesce((
      select json_agg(json_build_object('id', s.id, 'displayName', s.display_name, 'gradeBand', s.grade_band) order by s.display_name)
      from public.students s where s.class_id = c.id), '[]'::json))
  from public.classes c
  where c.code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')) and c.archived_at is null;
$$;

-- Step 3 of student sign-in: the pictures must match, and the student's class must be active.
create or replace function public.student_sign_in(p_student_id text, p_code text[])
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  v_student public.students;
  v_fails int;
  v_token uuid;
begin
  select s.* into v_student from public.students s join public.classes c on c.id = s.class_id
   where s.id = p_student_id and c.archived_at is null;
  if not found then return json_build_object('ok', false, 'error', 'missing'); end if;

  select count(*) into v_fails from public.sign_in_attempts
   where student_id = p_student_id and not ok and at > now() - interval '10 minutes';
  if v_fails >= 8 then return json_build_object('ok', false, 'error', 'locked'); end if;

  if p_code is distinct from v_student.pic_code then
    insert into public.sign_in_attempts (student_id, ok) values (p_student_id, false);
    return json_build_object('ok', false, 'error', 'wrong');
  end if;

  insert into public.sign_in_attempts (student_id, ok) values (p_student_id, true);
  delete from public.sign_in_attempts where at < now() - interval '1 day';
  delete from public.student_sessions where expires_at < now();
  insert into public.student_sessions (student_id) values (p_student_id) returning token into v_token;
  return (json_build_object('ok', true, 'token', v_token)::jsonb || public.student_state(v_token)::jsonb)::json;
end $$;

revoke all on function public.class_roster(text), public.student_sign_in(text, text[]) from public;
grant execute on function public.class_roster(text), public.student_sign_in(text, text[]) to anon, authenticated;

-- ───────── Website Builder: students' websites for their teacher, and a class gallery (same as supabase/update-13-student-websites.sql) ─────────
create table if not exists public.student_websites (
  student_id text primary key references public.students (id) on delete cascade,
  class_id text not null references public.classes (id) on delete cascade,
  title text not null default 'My Website' check (char_length(title) between 1 and 80),
  html text not null default '' check (char_length(html) <= 60000),
  css text not null default '' check (char_length(css) <= 60000),
  status text not null default 'draft' check (status in ('draft', 'handed_in')),
  reflect jsonb not null default '{}'::jsonb check (pg_column_size(reflect) < 4000),
  gallery text not null default 'none' check (gallery in ('none', 'requested', 'approved')),
  gallery_title text check (char_length(gallery_title) <= 80),
  gallery_html text check (char_length(gallery_html) <= 60000),
  gallery_css text check (char_length(gallery_css) <= 60000),
  teacher_note text check (char_length(teacher_note) <= 300),
  updated_at timestamptz not null default now(),
  handed_in_at timestamptz,
  is_demo boolean not null default false
);
create index if not exists student_websites_class_idx on public.student_websites (class_id);

create table if not exists public.website_kudos (
  website_id text not null references public.student_websites (student_id) on delete cascade,
  student_id text not null references public.students (id) on delete cascade,
  kind text not null check (kind in ('learned', 'design', 'readable')),
  at timestamptz not null default now(),
  primary key (website_id, student_id, kind)
);

alter table public.student_websites enable row level security;
alter table public.website_kudos enable row level security;

drop policy if exists student_websites_owner on public.student_websites;
create policy student_websites_owner on public.student_websites for all to authenticated
  using (public.owns_class(class_id)) with check (public.owns_class(class_id));
drop policy if exists website_kudos_owner_read on public.website_kudos;
create policy website_kudos_owner_read on public.website_kudos for select to authenticated
  using (exists (select 1 from public.student_websites w where w.student_id = website_id and public.owns_class(w.class_id)));

-- The student behind a session token (null when the session is over).
create or replace function public.website_student(p_token uuid)
returns public.students language sql stable security definer set search_path = public as $$
  select s.* from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
$$;

-- A student's own website, as JSON (no gallery copy; that's the teacher's to approve).
create or replace function public.website_json(w public.student_websites)
returns json language sql stable set search_path = public as $$
  select json_build_object('title', w.title, 'html', w.html, 'css', w.css, 'status', w.status, 'gallery', w.gallery,
    'teacherNote', w.teacher_note, 'updatedAt', (extract(epoch from w.updated_at) * 1000)::bigint,
    'handedInAt', case when w.handed_in_at is null then null else (extract(epoch from w.handed_in_at) * 1000)::bigint end);
$$;

-- Save the website from the student's device (creates the row the first time).
create or replace function public.website_save(p_token uuid, p_title text, p_html text, p_css text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students;
begin
  v_student := public.website_student(p_token);
  if v_student.id is null then return json_build_object('ok', false, 'error', 'session'); end if;
  if char_length(coalesce(p_html, '')) > 60000 or char_length(coalesce(p_css, '')) > 60000 then
    return json_build_object('ok', false, 'error', 'too_big');
  end if;
  insert into public.student_websites (student_id, class_id, title, html, css)
  values (v_student.id, v_student.class_id, left(coalesce(nullif(trim(p_title), ''), 'My Website'), 80), coalesce(p_html, ''), coalesce(p_css, ''))
  on conflict (student_id) do update
    set title = excluded.title, html = excluded.html, css = excluded.css, updated_at = now();
  return json_build_object('ok', true);
end $$;

-- The student's own website (to pick up work on another device, and to see the teacher's answer).
create or replace function public.website_mine(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_student public.students; w public.student_websites;
begin
  v_student := public.website_student(p_token);
  if v_student.id is null then return json_build_object('ok', false, 'error', 'session'); end if;
  select * into w from public.student_websites where student_id = v_student.id;
  if not found then return json_build_object('ok', true, 'website', null); end if;
  return json_build_object('ok', true, 'website', public.website_json(w));
end $$;

-- Hand in: the website is marked handed in, with the student's Human Touch answers for the teacher.
create or replace function public.website_hand_in(p_token uuid, p_reflect json)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students;
begin
  v_student := public.website_student(p_token);
  if v_student.id is null then return json_build_object('ok', false, 'error', 'session'); end if;
  update public.student_websites
     set status = 'handed_in', handed_in_at = now(), reflect = coalesce(p_reflect::jsonb, '{}'::jsonb)
   where student_id = v_student.id;
  if not found then return json_build_object('ok', false, 'error', 'missing'); end if;
  return json_build_object('ok', true);
end $$;

-- Ask to share with the class (a copy of the page as it is now, for the teacher to approve), or stop sharing.
create or replace function public.website_share(p_token uuid, p_on boolean)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students;
begin
  v_student := public.website_student(p_token);
  if v_student.id is null then return json_build_object('ok', false, 'error', 'session'); end if;
  if p_on then
    update public.student_websites
       set gallery = 'requested', gallery_title = title, gallery_html = html, gallery_css = css
     where student_id = v_student.id;
  else
    update public.student_websites
       set gallery = 'none', gallery_title = null, gallery_html = null, gallery_css = null
     where student_id = v_student.id;
  end if;
  if not found then return json_build_object('ok', false, 'error', 'missing'); end if;
  return json_build_object('ok', true);
end $$;

-- The class gallery: only websites the teacher approved, in the student's own class, with kudos counts.
create or replace function public.class_gallery(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_student public.students;
begin
  v_student := public.website_student(p_token);
  if v_student.id is null then return json_build_object('ok', false, 'error', 'session'); end if;
  return json_build_object('ok', true, 'websites', coalesce((
    select json_agg(json_build_object(
      'id', w.student_id, 'displayName', s.display_name, 'title', w.gallery_title, 'html', w.gallery_html, 'css', w.gallery_css,
      'mine', w.student_id = v_student.id,
      'kudos', json_build_object(
        'learned', (select count(*) from public.website_kudos k where k.website_id = w.student_id and k.kind = 'learned'),
        'design', (select count(*) from public.website_kudos k where k.website_id = w.student_id and k.kind = 'design'),
        'readable', (select count(*) from public.website_kudos k where k.website_id = w.student_id and k.kind = 'readable')),
      'given', coalesce((select json_agg(k.kind) from public.website_kudos k where k.website_id = w.student_id and k.student_id = v_student.id), '[]'::json))
      order by s.display_name)
    from public.student_websites w join public.students s on s.id = w.student_id
    where w.class_id = v_student.class_id and w.gallery = 'approved'), '[]'::json));
end $$;

-- Kind feedback on a classmate's shared website: a button turns on or off. Never on your own website.
create or replace function public.website_kudos(p_token uuid, p_website text, p_kind text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students;
begin
  v_student := public.website_student(p_token);
  if v_student.id is null then return json_build_object('ok', false, 'error', 'session'); end if;
  if coalesce(p_kind, '') not in ('learned', 'design', 'readable') or p_website is null or p_website = v_student.id or not exists (
    select 1 from public.student_websites w where w.student_id = p_website and w.class_id = v_student.class_id and w.gallery = 'approved') then
    return json_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if exists (select 1 from public.website_kudos where website_id = p_website and student_id = v_student.id and kind = p_kind) then
    delete from public.website_kudos where website_id = p_website and student_id = v_student.id and kind = p_kind;
    return json_build_object('ok', true, 'on', false);
  end if;
  insert into public.website_kudos (website_id, student_id, kind) values (p_website, v_student.id, p_kind);
  return json_build_object('ok', true, 'on', true);
end $$;

revoke all on function public.website_student(uuid), public.website_json(public.student_websites), public.website_save(uuid, text, text, text),
  public.website_mine(uuid), public.website_hand_in(uuid, json), public.website_share(uuid, boolean), public.class_gallery(uuid),
  public.website_kudos(uuid, text, text) from public;
grant execute on function public.website_save(uuid, text, text, text), public.website_mine(uuid), public.website_hand_in(uuid, json),
  public.website_share(uuid, boolean), public.class_gallery(uuid), public.website_kudos(uuid, text, text) to anon, authenticated;

-- ═════════ STEM Coliseum edition (same as supabase/update-14-coliseum.sql) ═════════
-- STEM 207 update 14: STEM Coliseum edition.
-- Paste this whole file in the Supabase SQL Editor and click Run. Safe to run more than once. Run updates 2–13 first.
--
-- 1. Class codes can't be guessed: too many wrong codes from one connection pauses sign-in for it.
-- 2. Picture codes get stronger limits: 5 wrong tries in 10 minutes, or 20 in a day, until the teacher sets new pictures.
-- 3. Teacher accounts are invite-only, checked by the database (not just the page).
-- 4. Workshop classes delete themselves on their end date.
-- 5. Classes with no activity for 12 months are deleted (the rule on the privacy page).
-- 6. Grade band 9–12.
--
-- AFTER RUNNING IT, make the first invite (this one also makes that person a site admin, who can invite others):
--     select public.make_first_invite('Luke');
-- To run the cleanup every night, turn on pg_cron (Database → Extensions), then run this file again.
-- NOTE: from now on "Add user" in the Supabase dashboard is refused too, because it has no invite.

-- ───────── Grade band 9–12 ─────────
alter table public.students drop constraint if exists students_grade_band_check;
alter table public.students add constraint students_grade_band_check check (grade_band in ('2-3', '4-5', '6-8', '9-12'));

-- ───────── Workshop classes ─────────
alter table public.classes add column if not exists expires_at timestamptz;   -- null: a regular class

-- ───────── Limits on class-code guesses ─────────
-- One row per wrong code. The connection is stored only as a salted hash, for one day, and no one can read it.
create table if not exists public.code_guess_salt (one boolean primary key default true check (one), salt text not null default gen_random_uuid()::text);
insert into public.code_guess_salt default values on conflict do nothing;
create table if not exists public.code_guesses (who text not null, at timestamptz not null default now());
create index if not exists code_guesses_idx on public.code_guesses (who, at);
alter table public.code_guess_salt enable row level security;
alter table public.code_guesses enable row level security;
revoke all on public.code_guess_salt, public.code_guesses from anon, authenticated;

create or replace function public.caller_hash()
returns text language plpgsql stable security definer set search_path = public as $$
declare h json; ip text;
begin
  begin h := nullif(current_setting('request.headers', true), '')::json; exception when others then h := null; end;
  -- cf-connecting-ip is set by Supabase's network and can't be faked by the caller; the other is a fallback.
  ip := coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), 'unknown');
  return md5((select salt from public.code_guess_salt) || ip);
end $$;
revoke all on function public.caller_hash() from public, anon, authenticated;

create or replace function public.class_roster(p_code text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_code text; v_class public.classes; v_who text := public.caller_hash();
begin
  -- A whole school can share one connection, so the limit is generous: 40 wrong codes in 10 minutes.
  if (select count(*) from public.code_guesses where who = v_who and at > now() - interval '10 minutes') >= 40 then
    return json_build_object('error', 'locked');
  end if;
  v_code := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
  select * into v_class from public.classes c
   where c.code = v_code and c.archived_at is null and (c.expires_at is null or c.expires_at > now());
  if not found then
    insert into public.code_guesses (who) values (v_who);
    delete from public.code_guesses where at < now() - interval '1 day';
    return null;
  end if;
  return json_build_object('id', v_class.id, 'name', v_class.name, 'code', v_class.code,
    'students', coalesce((
      select json_agg(json_build_object('id', s.id, 'displayName', s.display_name, 'gradeBand', s.grade_band) order by s.display_name)
      from public.students s where s.class_id = v_class.id), '[]'::json));
end $$;

-- ───────── Stronger limits on picture codes ─────────
create or replace function public.student_sign_in(p_student_id text, p_code text[])
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students; v_recent int; v_day int; v_token uuid;
begin
  -- "for update": two tries at the same moment are counted one after the other.
  select s.* into v_student from public.students s join public.classes c on c.id = s.class_id
   where s.id = p_student_id and c.archived_at is null and (c.expires_at is null or c.expires_at > now()) for update of s;
  if not found then return json_build_object('ok', false, 'error', 'missing'); end if;

  select count(*) filter (where at > now() - interval '10 minutes'), count(*) into v_recent, v_day
    from public.sign_in_attempts where student_id = p_student_id and not ok and at > now() - interval '1 day';
  if v_day >= 20 then return json_build_object('ok', false, 'error', 'locked_day'); end if;
  if v_recent >= 5 then return json_build_object('ok', false, 'error', 'locked'); end if;

  if p_code is distinct from v_student.pic_code then
    insert into public.sign_in_attempts (student_id, ok) values (p_student_id, false);
    return json_build_object('ok', false, 'error', 'wrong');
  end if;

  insert into public.sign_in_attempts (student_id, ok) values (p_student_id, true);
  delete from public.sign_in_attempts where at < now() - interval '2 days';
  delete from public.student_sessions where expires_at < now();
  insert into public.student_sessions (student_id) values (p_student_id) returning token into v_token;
  return (json_build_object('ok', true, 'token', v_token)::jsonb || public.student_state(v_token)::jsonb)::json;
end $$;
revoke all on function public.class_roster(text), public.student_sign_in(text, text[]) from public;
grant execute on function public.class_roster(text), public.student_sign_in(text, text[]) to anon, authenticated;

-- New pictures from the teacher clear the pause and end that student's old sign-ins.
create or replace function public.reset_student_access()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.sign_in_attempts where student_id = new.id;
  delete from public.student_sessions where student_id = new.id;
  return new;
end $$;
drop trigger if exists on_new_pictures on public.students;
create trigger on_new_pictures after update of pic_code on public.students
  for each row when (old.pic_code is distinct from new.pic_code) execute function public.reset_student_access();
revoke all on function public.reset_student_access() from public, anon, authenticated;

-- ───────── Invite-only teacher accounts ─────────
create table if not exists public.site_admins (user_id uuid primary key references auth.users (id) on delete cascade);
create table if not exists public.educator_invites (
  code text primary key,
  note text not null default '' check (char_length(note) <= 80),
  makes_admin boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz
);
alter table public.site_admins enable row level security;
alter table public.educator_invites enable row level security;
revoke all on public.site_admins, public.educator_invites from anon, authenticated;

create or replace function public.new_invite(p_note text, p_admin boolean)
returns text language plpgsql volatile security definer set search_path = public as $$
declare v_code text;
begin
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));   -- 12 random hex characters, single use
  insert into public.educator_invites (code, note, makes_admin) values (v_code, left(coalesce(p_note, ''), 80), p_admin);
  return v_code;
end $$;
revoke all on function public.new_invite(text, boolean) from public, anon, authenticated;

-- Only from the SQL Editor (no one signed in through the site can run it).
create or replace function public.make_first_invite(p_note text default '')
returns text language sql volatile security definer set search_path = public as $$ select public.new_invite(p_note, true) $$;
revoke all on function public.make_first_invite(text) from public, anon, authenticated;

create or replace function public.am_i_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.site_admins where user_id = auth.uid());
$$;
create or replace function public.create_invite(p_note text default '')
returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.am_i_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  return json_build_object('ok', true, 'code', public.new_invite(p_note, false));
end $$;
revoke all on function public.am_i_admin(), public.create_invite(text) from public, anon;
grant execute on function public.am_i_admin(), public.create_invite(text) to authenticated;

-- Runs inside the sign-up itself, so an account without a good invite is never created.
create or replace function public.handle_new_educator()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_invite public.educator_invites;
begin
  update public.educator_invites set used_at = now()
   where code = regexp_replace(upper(coalesce(new.raw_user_meta_data ->> 'invite', '')), '[^A-Z0-9]', '', 'g')
     and used_at is null and expires_at > now()
   returning * into v_invite;
  if v_invite.code is null then raise exception 'invite_required'; end if;
  insert into public.educators (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''), coalesce(new.email, '')) on conflict (id) do nothing;
  if v_invite.makes_admin then insert into public.site_admins (user_id) values (new.id) on conflict do nothing; end if;
  return new;
end $$;

-- ───────── Cleanup: expired workshops, and classes quiet for 12 months ─────────
create or replace function public.purge_old_data()
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_workshops int; v_quiet int;
begin
  delete from public.classes where expires_at < now();
  get diagnostics v_workshops = row_count;
  delete from public.classes c
   where not c.is_demo and c.created_at < now() - interval '12 months'
     and not exists (select 1 from public.events e where e.class_id = c.id and e.at > extract(epoch from now() - interval '12 months') * 1000);
  get diagnostics v_quiet = row_count;
  delete from public.educator_invites where expires_at < now() - interval '30 days';
  delete from public.code_guesses where at < now() - interval '1 day';
  return json_build_object('workshops', v_workshops, 'quiet', v_quiet);
end $$;
revoke all on function public.purge_old_data() from public, anon, authenticated;

-- A teacher opening the site also clears their own expired workshops, so they go away even without the nightly job.
create or replace function public.purge_my_workshops()
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  delete from public.classes where educator_id = auth.uid() and expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.purge_my_workshops() from public, anon;
grant execute on function public.purge_my_workshops() to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('stem207-cleanup', '15 7 * * *', 'select public.purge_old_data()');
  end if;
end $$;

-- ═════════ Limits on what a student device can save (same as supabase/update-15-limits.sql) ═════════
-- STEM 207 update 15: a student's device can't flood or damage the database.
-- Paste this whole file in the Supabase SQL Editor and click Run. Safe to run more than once. Run updates 2–14 first.
--
-- 1. Each student can save up to 600 things in 10 minutes and 30,000 in all, far more than real use.
-- 2. A saved time must be believable (after the student was added, not in the future), so it can't break a page.
-- 3. A student keeps at most 10 sign-ins at once; the oldest end first.

create table if not exists public.student_usage (
  student_id text primary key references public.students (id) on delete cascade,
  since timestamptz not null default now(),   -- start of the current 10 minutes
  recent int not null default 0,
  total int not null default 0
);
alter table public.student_usage enable row level security;
revoke all on public.student_usage from anon, authenticated;

create or replace function public.student_log(p_token uuid, p_event json)
returns json language plpgsql volatile security definer set search_path = public as $$
declare v_student public.students; v_use public.student_usage; v_data jsonb; v_at numeric; v_now bigint := (extract(epoch from now()) * 1000)::bigint; v_new int;
begin
  select s.* into v_student from public.student_sessions t join public.students s on s.id = t.student_id
   where t.token = p_token and t.expires_at > now();
  if not found then return json_build_object('ok', false, 'error', 'session'); end if;
  -- Teacher-only events (a Pass, a Try again, a note, reviews, checks) can't come from a student device.
  if (p_event ->> 'type') in ('teacher_confirmed', 'teacher_try_again', 'teacher_note', 'reflection_reviewed', 'ican_verified',
                              'ican_returned', 'moxie_gate', 'moxie_rubric', 'pathway_review', 'pathway_observation') then
    return json_build_object('ok', false, 'error', 'teacher_only');
  end if;
  v_data := coalesce((p_event -> 'data')::jsonb, '{}'::jsonb);
  if jsonb_typeof(v_data) <> 'object' then v_data := '{}'::jsonb; end if;
  if coalesce(p_event ->> 'id', '') !~ '^[A-Za-z0-9_-]{1,64}$' or coalesce(p_event ->> 'type', '') !~ '^[a-z0-9_]{1,40}$'
     or pg_column_size(v_data) >= 20000 then
    return json_build_object('ok', false, 'error', 'bad_event');
  end if;

  insert into public.student_usage (student_id) values (v_student.id) on conflict do nothing;
  select * into v_use from public.student_usage where student_id = v_student.id for update;
  if v_use.since < now() - interval '10 minutes' then v_use.since := now(); v_use.recent := 0; end if;
  if v_use.total >= 30000 then return json_build_object('ok', false, 'error', 'full'); end if;
  if v_use.recent >= 600 then return json_build_object('ok', false, 'error', 'slow'); end if;

  begin v_at := (p_event ->> 'at')::numeric; exception when others then v_at := null; end;
  if v_at is null or v_at = 'NaN' then v_at := v_now; end if;
  v_at := greatest(least(v_at, v_now + 60000), extract(epoch from v_student.created_at) * 1000 - 86400000);
  insert into public.events (id, student_id, class_id, type, at, data)
  values (p_event ->> 'id', v_student.id, v_student.class_id, p_event ->> 'type', v_at::bigint, v_data)
  on conflict (id) do nothing;
  get diagnostics v_new = row_count;   -- the same thing sent twice counts once
  update public.student_usage set since = v_use.since, recent = v_use.recent + 1, total = v_use.total + v_new where student_id = v_student.id;
  return json_build_object('ok', true);
end $$;
revoke all on function public.student_log(uuid, json) from public;
grant execute on function public.student_log(uuid, json) to anon, authenticated;

create or replace function public.trim_student_sessions()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.student_sessions where student_id = new.student_id and token in (
    select token from public.student_sessions where student_id = new.student_id and token <> new.token order by created_at desc offset 9);
  return null;
end $$;
drop trigger if exists on_student_session on public.student_sessions;
create trigger on_student_session after insert on public.student_sessions for each row execute function public.trim_student_sessions();
revoke all on function public.trim_student_sessions() from public, anon, authenticated;

-- ═════════ Problem reports (same as supabase/update-16-problem-reports.sql) ═════════
-- STEM 207 update 16: teachers can report a problem, and site admins read the reports.
-- Paste this whole file in the Supabase SQL Editor and click Run. Safe to run more than once. Run updates 2–15 first.

create table if not exists public.problem_reports (
  id uuid primary key default gen_random_uuid(),
  educator_id uuid references public.educators (id) on delete cascade,
  page text not null default '',      -- the kind of page, never which class or student
  body text not null,
  device text not null default '',
  created_at timestamptz not null default now(),
  fixed_at timestamptz
);
create index if not exists problem_reports_by_time on public.problem_reports (created_at desc);
alter table public.problem_reports enable row level security;   -- no policies: only the functions below can use it
revoke all on public.problem_reports from anon, authenticated;

create or replace function public.report_problem(p_page text, p_body text, p_device text default '')
returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from public.educators where id = auth.uid()) then return json_build_object('ok', false, 'error', 'not_educator'); end if;
  if length(trim(coalesce(p_body, ''))) < 3 then return json_build_object('ok', false, 'error', 'empty'); end if;
  if (select count(*) from public.problem_reports where educator_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    return json_build_object('ok', false, 'error', 'slow');
  end if;
  insert into public.problem_reports (educator_id, page, body, device)
  values (auth.uid(), left(coalesce(p_page, ''), 120), left(trim(p_body), 2000), left(coalesce(p_device, ''), 200));
  return json_build_object('ok', true);
end $$;

create or replace function public.problem_list()
returns json language sql stable security definer set search_path = public as $$
  select case when public.am_i_admin() then coalesce((
    select json_agg(json_build_object('id', p.id, 'page', p.page, 'body', p.body, 'device', p.device, 'from', e.name,
             'at', (extract(epoch from p.created_at) * 1000)::bigint, 'fixed', p.fixed_at is not null) order by p.fixed_at is not null, p.created_at desc)
      from (select * from public.problem_reports order by created_at desc limit 200) p left join public.educators e on e.id = p.educator_id), '[]'::json) end;
$$;

create or replace function public.problem_fixed(p_id uuid, p_fixed boolean default true)
returns json language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.am_i_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  update public.problem_reports set fixed_at = case when p_fixed then now() end where id = p_id;
  return json_build_object('ok', found);
end $$;
revoke all on function public.report_problem(text, text, text), public.problem_list(), public.problem_fixed(uuid, boolean) from public, anon;
grant execute on function public.report_problem(text, text, text), public.problem_list(), public.problem_fixed(uuid, boolean) to authenticated;
