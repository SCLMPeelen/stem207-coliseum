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
