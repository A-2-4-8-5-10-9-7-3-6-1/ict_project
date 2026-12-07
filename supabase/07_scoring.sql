-- =====================================================================
-- AI Foundry prototype database - 07: triage scoring and decisions
-- Run once, after files 01-06.
--   1. assessments: the five PID scores for a request (1-5, 5 = good)
--   2. scope on each request
--   3. a decision moves the request to the right stage automatically
--   4. ready_to_build: what the record must hold before the engineer starts
-- The score only helps the Digital Project Manager decide; it never
-- decides on its own.
-- =====================================================================

-- ---------- 1. Assessments (scores) ----------
-- Weights: benefit potential 30%, speed to value 30%,
-- strategic alignment 20%, complexity (including risk) 10%,
-- resource requirements 10%. Total is out of 5.
-- If the weights change, change them here AND in the screen's preview.
create table public.assessments (
  id                     bigint generated always as identity primary key,
  ref                    text not null references public.opportunities (ref) on delete cascade,
  strategic_alignment    smallint not null check (strategic_alignment   between 1 and 5),
  benefit_potential      smallint not null check (benefit_potential     between 1 and 5),
  complexity             smallint not null check (complexity            between 1 and 5),  -- 5 = simple, low risk
  resource_requirements  smallint not null check (resource_requirements between 1 and 5),  -- 5 = needs little time
  speed_to_value         smallint not null check (speed_to_value        between 1 and 5),
  strategic_note         text,
  benefit_note           text,
  complexity_note        text,
  resource_note          text,
  speed_note             text,
  total                  numeric(3,2) generated always as (round(
                           0.20 * strategic_alignment
                         + 0.30 * benefit_potential
                         + 0.10 * complexity
                         + 0.10 * resource_requirements
                         + 0.30 * speed_to_value, 2)) stored,
  assessed_by            uuid not null default public.current_person_id() references public.people (id),
  assessed_at            timestamptz not null default now()
);

-- Re-scoring adds a new row, so the history is kept. This view shows the latest one.
create view public.latest_assessments with (security_invoker = true) as
  select distinct on (ref) *
  from public.assessments
  order by ref, assessed_at desc, id desc;

alter table public.assessments enable row level security;

create policy "DPM and engineers read scores" on public.assessments
  for select to authenticated
  using (
    (select public.current_app_role()) in ('dpm', 'engineer')
    and exists (select 1 from public.opportunities o where o.ref = assessments.ref)
  );

create policy "DPM records scores" on public.assessments
  for insert to authenticated
  with check (
    (select public.current_app_role()) = 'dpm'
    and assessed_by = (select public.current_person_id())
  );
-- No update or delete policy: scores, like decisions, cannot be changed afterwards.

-- ---------- 2. Scope ----------
alter table public.opportunities add column scope text;

-- ---------- 3. Decision -> stage ----------
--   accepted                                  -> In progress
--     (but Paused while a required data check is not done)
--   needs_information                         -> Paused
--   deferred                                  -> Deferred
--   declined, duplicate, redirected, no build -> Closed
create or replace function public.apply_decision_stage()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  dpia text;
begin
  select o.dpia_status into dpia from public.opportunities o where o.ref = new.ref;

  update public.opportunities o
  set stage = case
                when new.outcome = 'accepted' and dpia in ('Required', 'In progress') then 'Paused'
                when new.outcome = 'accepted'          then 'In progress'
                when new.outcome = 'needs_information' then 'Paused'
                when new.outcome = 'deferred'          then 'Deferred'
                else 'Closed'
              end,
      status_detail = case
                when new.outcome = 'accepted' and dpia in ('Required', 'In progress')
                  then 'Accepted – waiting for data protection check (DPIA)'
                when new.outcome = 'accepted'          then 'Accepted'
                when new.outcome = 'needs_information' then 'Waiting on requester'
                when new.outcome = 'deferred'          then 'Deferred until ' || to_char(new.revisit_on, 'DD Mon YYYY')
                else 'Closed – ' || replace(new.outcome, '_', ' ')
              end,
      status_since = current_date
  where o.ref = new.ref;

  return new;
end;
$$;

create trigger decision_sets_stage
  after insert on public.decisions
  for each row execute function public.apply_decision_stage();

-- ---------- 4. Ready to build ----------
-- What the record must hold before the engineer starts (client Set 2, 5.3).
create view public.ready_to_build with (security_invoker = true) as
select
  o.ref,
  o.title,
  coalesce(d.outcome = 'accepted', false)                         as decision_accepted,
  coalesce(nullif(trim(o.scope), '') is not null, false)          as scope_agreed,
  exists (select 1 from public.benefits b
          where b.ref = o.ref and b.method is not null
            and (b.est_hours_per_year is not null
                 or b.est_gbp_per_year is not null
                 or b.rating is not null))                        as benefit_and_baseline,
  (o.business_owner_id is not null)                               as owner_and_tester_named,
  (o.personal_data is not null and o.financial_data is not null
   and o.dpia_status in ('Not needed', 'Done'))                   as data_checks_done
from public.opportunities o
left join lateral (
  select dd.outcome from public.decisions dd
  where dd.ref = o.ref
  order by dd.decided_at desc, dd.id desc
  limit 1
) d on true;

-- ---------- Test data: scores and scope (fictional) ----------
update public.opportunities set scope = s.scope
from (values
  ('AIF-001', 'Monthly budget report built automatically from the finance export and sent to budget holders.'),
  ('AIF-002', 'Applicants see their offer status online; automatic emails when it changes.'),
  ('AIF-003', 'Monthly report of licences not used in 90 days, sent to IT for cancellation.'),
  ('AIF-004', 'Shared list of supplier contracts with automatic reminders to budget holders before renewal.'),
  ('AIF-006', 'Automatic status emails when a request changes; no manual replies.'),
  ('AIF-007', 'One online leaver form that sends the details to HR, IT, Payroll and Estates.')
) as s(ref, scope)
where opportunities.ref = s.ref;

insert into public.assessments
  (ref, strategic_alignment, benefit_potential, complexity, resource_requirements, speed_to_value,
   strategic_note, benefit_note, complexity_note, resource_note, speed_note, assessed_by, assessed_at)
select v.ref, v.sa, v.bp, v.cx, v.rr, v.sv, v.sa_n, v.bp_n, v.cx_n, v.rr_n, v.sv_n,
       o.assessor_id, v.at::timestamptz
from (values
  ('AIF-004', 5, 4, 4, 4, 5,
   'Replaces a personal spreadsheet; better data visibility (PID aims)',
   'About 90 h/yr plus about £3,500/yr of missed renewals avoided',
   'Simple shared list; contract details need access control',
   'A few days of Engineer time plus testing by the officer',
   'Could be live within weeks', '2026-11-05 10:00+00'),
  ('AIF-001', 4, 4, 4, 4, 5,
   'Removes a manual spreadsheet',
   '96 h/yr estimated, every month',
   'Uses an existing finance export',
   'A few days of Engineer time',
   'Quick win', '2026-06-02 10:00+00'),
  ('AIF-007', 5, 5, 2, 2, 2,
   'Removes repeated data entry across five teams',
   'About 250 h/yr plus accounts closed on time',
   'Personal data about staff; five teams involved',
   'Needs time from HR, IT, Payroll and Estates',
   'Data protection check (DPIA) needed first', '2026-11-04 09:00+00'),
  ('AIF-005', 3, 3, 3, 3, 1,
   'Useful but not a current priority',
   'About 80 h/yr, only in exam periods',
   'Needs links to room booking',
   'Moderate',
   'New timetabling system due in 2027 would replace it', '2026-10-15 10:00+00'),
  ('AIF-008', 1, 2, 1, 3, 2,
   'Public AI tools cannot be used with University content',
   'Vague: a stronger online profile',
   'High risk to the brand',
   'Moderate',
   'Slow: needs policy and approval first', '2026-10-20 10:00+00')
) as v(ref, sa, bp, cx, rr, sv, sa_n, bp_n, cx_n, rr_n, sv_n, at)
join public.opportunities o on o.ref = v.ref;

-- Check: expected totals 4.50, 4.30, 3.50, 2.40, 1.80
select ref, total from public.assessments order by total desc;
