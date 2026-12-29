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
