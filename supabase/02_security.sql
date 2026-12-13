-- =====================================================================
-- AI Foundry prototype database (T16b) - 02: access rules (RLS)
-- Run after 01_schema.sql.
-- Roles: requester, dpm (Digital Project Manager), engineer (AI Foundry
-- Engineer), governance. Based on the client answers (Set 2, Themes 3.3
-- and 10.2); to be checked against Bilal's permissions model (T14).
--   requester  - sees and submits only their own requests
--   dpm        - sees and manages everything; records decisions
--   engineer   - sees everything except restricted requests not assigned to them
--   governance - sees summaries only, never individual requests
-- =====================================================================

-- ---------- Helper functions ----------
create or replace function public.current_app_role()
returns text
language sql stable security definer set search_path = ''
as $$ select app_role from public.profiles where id = (select auth.uid()) $$;

create or replace function public.current_person_id()
returns uuid
language sql stable security definer set search_path = ''
as $$ select person_id from public.profiles where id = (select auth.uid()) $$;

revoke execute on function public.current_app_role()  from public, anon;
revoke execute on function public.current_person_id() from public, anon;
grant  execute on function public.current_app_role()  to authenticated;
grant  execute on function public.current_person_id() to authenticated;

-- New requests and decisions are linked to the signed-in person automatically
alter table public.opportunities alter column requester_id set default public.current_person_id();
alter table public.decisions     alter column decided_by   set default public.current_person_id();

-- ---------- Switch on row-level security everywhere ----------
alter table public.stages             enable row level security;
alter table public.benefit_categories enable row level security;
alter table public.reason_codes       enable row level security;
alter table public.people             enable row level security;
alter table public.profiles           enable row level security;
alter table public.opportunities      enable row level security;
alter table public.decisions          enable row level security;
alter table public.benefits           enable row level security;

-- ---------- Lookup tables: everyone signed in can read; DPM can change ----------
create policy "Signed-in users read stages" on public.stages
  for select to authenticated using (true);
create policy "DPM manages stages" on public.stages
  for all to authenticated
  using ((select public.current_app_role()) = 'dpm')
  with check ((select public.current_app_role()) = 'dpm');

create policy "Signed-in users read benefit categories" on public.benefit_categories
  for select to authenticated using (true);
create policy "DPM manages benefit categories" on public.benefit_categories
  for all to authenticated
  using ((select public.current_app_role()) = 'dpm')
  with check ((select public.current_app_role()) = 'dpm');

create policy "Signed-in users read reason codes" on public.reason_codes
  for select to authenticated using (true);
create policy "DPM manages reason codes" on public.reason_codes
  for all to authenticated
  using ((select public.current_app_role()) = 'dpm')
  with check ((select public.current_app_role()) = 'dpm');

-- ---------- People: names for pickers; DPM can add or edit ----------
create policy "Signed-in users read people" on public.people
  for select to authenticated using (true);
create policy "DPM manages people" on public.people
  for all to authenticated
  using ((select public.current_app_role()) = 'dpm')
  with check ((select public.current_app_role()) = 'dpm');

-- ---------- Profiles: see your own; DPM sees all ----------
create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "DPM reads all profiles" on public.profiles
  for select to authenticated using ((select public.current_app_role()) = 'dpm');

-- ---------- Opportunities ----------
create policy "Requesters read their own requests" on public.opportunities
  for select to authenticated
  using (requester_id = (select public.current_person_id()));

create policy "Requesters submit requests" on public.opportunities
  for insert to authenticated
  with check (
    (select public.current_app_role()) = 'requester'
    and requester_id = (select public.current_person_id())
    and stage = 'Review'
  );

create policy "Requesters answer when asked for more information" on public.opportunities
  for update to authenticated
  using (requester_id = (select public.current_person_id()) and stage = 'Paused')
  with check (requester_id = (select public.current_person_id()) and stage in ('Paused', 'Review'));

create policy "DPM manages all requests" on public.opportunities
  for all to authenticated
  using ((select public.current_app_role()) = 'dpm')
  with check ((select public.current_app_role()) = 'dpm');

create policy "Engineers read unrestricted or assigned requests" on public.opportunities
  for select to authenticated
  using (
    (select public.current_app_role()) = 'engineer'
    and (not is_restricted or engineer_id = (select public.current_person_id()))
  );

create policy "Engineers update requests assigned to them" on public.opportunities
  for update to authenticated
  using ((select public.current_app_role()) = 'engineer' and engineer_id = (select public.current_person_id()))
  with check ((select public.current_app_role()) = 'engineer' and engineer_id = (select public.current_person_id()));

-- ---------- Decisions: visible with the request; only the DPM records them ----------
-- No update or delete rule: the decision history cannot be changed.
create policy "Read decisions for requests you can see" on public.decisions
  for select to authenticated
  using (exists (select 1 from public.opportunities o where o.ref = decisions.ref));

create policy "DPM records decisions" on public.decisions
  for insert to authenticated
  with check (
    (select public.current_app_role()) = 'dpm'
    and decided_by = (select public.current_person_id())
  );

-- ---------- Benefits: visible with the request; DPM records them ----------
create policy "Read benefits for requests you can see" on public.benefits
  for select to authenticated
  using (exists (select 1 from public.opportunities o where o.ref = benefits.ref));

create policy "DPM manages benefits" on public.benefits
  for all to authenticated
  using ((select public.current_app_role()) = 'dpm')
  with check ((select public.current_app_role()) = 'dpm');

-- ---------- Summaries for the dashboard and governance ----------
-- Totals only, no individual requests. Allowed for dpm, engineer and governance.
create or replace function public.stage_summary()
returns table (stage text, sort_order int, ideas bigint)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if coalesce(public.current_app_role(), '') not in ('dpm', 'engineer', 'governance') then
    raise exception 'Not allowed: summaries are for the Foundry team and governance';
  end if;
  return query
    select s.name, s.sort_order, count(o.ref)
    from public.stages s
    left join public.opportunities o on o.stage = s.name
    group by s.name, s.sort_order
    order by s.sort_order;
end;
$$;

-- Open ideas only (Closed and Deferred are left out). Estimated and actual never added together.
create or replace function public.benefits_summary()
returns table (category text, unit text, open_ideas bigint,
               est_hours_per_year numeric, actual_hours_per_year numeric,
               est_gbp_per_year numeric, actual_gbp_per_year numeric)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if coalesce(public.current_app_role(), '') not in ('dpm', 'engineer', 'governance') then
    raise exception 'Not allowed: summaries are for the Foundry team and governance';
  end if;
  return query
    select c.name, c.unit,
           count(ob.ref),
           coalesce(sum(ob.est_hours_per_year), 0),
           coalesce(sum(ob.actual_hours_per_year), 0),
           coalesce(sum(ob.est_gbp_per_year), 0),
           coalesce(sum(ob.actual_gbp_per_year), 0)
    from public.benefit_categories c
    left join (
      select b.*
      from public.benefits b
      join public.opportunities o on o.ref = b.ref
      where o.stage not in ('Closed', 'Deferred')
    ) ob on ob.category = c.name
    group by c.name, c.unit, c.sort_order
    order by c.sort_order;
end;
$$;

revoke execute on function public.stage_summary()    from public, anon;
revoke execute on function public.benefits_summary() from public, anon;
grant  execute on function public.stage_summary()    to authenticated;
grant  execute on function public.benefits_summary() to authenticated;
