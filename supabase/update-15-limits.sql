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
