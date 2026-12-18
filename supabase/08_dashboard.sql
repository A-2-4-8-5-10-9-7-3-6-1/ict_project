-- =====================================================================
-- AI Foundry prototype database - 08: benefits and governance dashboard
-- Run once, after files 01-07.
--   1. area_summary():    estimated vs actual benefits by business area
--   2. waiting_summary(): how many requests are waiting, the longest wait,
--                         and how many are stuck (totals only, for governance)
--   3. waiting_items:     the list of waiting requests and for how long
--                         (follows the access rules: governance sees none)
-- Already available from earlier files: stage_summary(), benefits_summary(),
-- words_benefits_summary(), stuck_count().
-- Stuck = Paused for more than 14 days (same rule as stuck_count in file 06).
-- =====================================================================

-- ---------- 1. By business area ----------
-- Open ideas only (Closed and Deferred are left out of the totals).
-- Estimated and actual are separate columns and are never added together.
create or replace function public.area_summary()
returns table (department text, open_ideas bigint, live_ideas bigint,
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
    with per_request as (            -- one row per request, so ideas are not counted twice
      select b.ref,
             sum(b.est_hours_per_year)    as est_h,
             sum(b.actual_hours_per_year) as act_h,
             sum(b.est_gbp_per_year)      as est_g,
             sum(b.actual_gbp_per_year)   as act_g
      from public.benefits b
      group by b.ref
    )
    select o.department,
           count(*) filter (where o.stage not in ('Closed', 'Deferred')),
           count(*) filter (where o.stage = 'Live'),
           coalesce(sum(p.est_h) filter (where o.stage not in ('Closed', 'Deferred')), 0),
           coalesce(sum(p.act_h) filter (where o.stage not in ('Closed', 'Deferred')), 0),
           coalesce(sum(p.est_g) filter (where o.stage not in ('Closed', 'Deferred')), 0),
           coalesce(sum(p.act_g) filter (where o.stage not in ('Closed', 'Deferred')), 0)
    from public.opportunities o
    left join per_request p on p.ref = o.ref
    group by o.department
    order by 4 desc, o.department;
end;
$$;

-- ---------- 2. Waiting and stuck (totals only) ----------
-- Waiting = in Review (waiting for triage) or Paused (waiting on someone).
create or replace function public.waiting_summary()
returns table (stage text, waiting bigint, longest_wait_days int, stuck bigint)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if coalesce(public.current_app_role(), '') not in ('dpm', 'engineer', 'governance') then
    raise exception 'Not allowed: summaries are for the Foundry team and governance';
  end if;
  return query
    select s.name,
           count(o.ref),
           coalesce(max(current_date - o.status_since), 0),
           count(o.ref) filter (where s.name = 'Paused' and current_date - o.status_since > 14)
    from public.stages s
    left join public.opportunities o on o.stage = s.name
    where s.name in ('Review', 'Paused')
    group by s.name, s.sort_order
    order by s.sort_order;
end;
$$;

revoke execute on function public.area_summary()    from public, anon;
revoke execute on function public.waiting_summary() from public, anon;
grant  execute on function public.area_summary()    to authenticated;
grant  execute on function public.waiting_summary() to authenticated;

-- ---------- 3. Waiting requests, one by one ----------
-- Uses the signed-in person's access rules: the Digital Project Manager sees
-- all, engineers see the ones they can see, governance sees none.
create view public.waiting_items with (security_invoker = true) as
select o.ref,
       o.title,
       o.department,
       o.stage,
       o.status_detail,
       o.status_since,
       current_date - o.status_since                               as days_waiting,
       (o.stage = 'Paused' and current_date - o.status_since > 14) as is_stuck
from public.opportunities o
where o.stage in ('Review', 'Paused');

-- Check (should total 940 h estimated, 78 h actual, £15,500 estimated):
select sum(b.est_hours_per_year) as est_hours, sum(b.actual_hours_per_year) as actual_hours,
       sum(b.est_gbp_per_year) as est_gbp
from public.benefits b
join public.opportunities o on o.ref = b.ref
where o.stage not in ('Closed', 'Deferred');
