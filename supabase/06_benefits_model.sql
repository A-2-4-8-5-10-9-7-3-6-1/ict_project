-- =====================================================================
-- AI Foundry prototype database - 06: benefits model update (T17)
-- Run once, after files 01-04. Adds the benefit fields from the
-- benefits model and reloads the benefits so each one sits in its own
-- category: hours only under Efficiency, pounds only under Financial,
-- the other four in words with an optional Low/Medium/High rating.
-- =====================================================================

alter table public.benefits
  add column method            text,
  add column actual_checked_on date,
  add column rating            text check (rating in ('Low', 'Medium', 'High'));

-- Reload the benefits under the model (test data only)
delete from public.benefits;

alter table public.benefits
  add constraint hours_only_for_efficiency
    check (category = 'Efficiency' or (est_hours_per_year is null and actual_hours_per_year is null)),
  add constraint pounds_only_for_financial
    check (category = 'Financial' or (est_gbp_per_year is null and actual_gbp_per_year is null)),
  add constraint rating_only_for_words
    check (rating is null or category in ('Service', 'Risk reduction', 'Data', 'Strategic')),
  add constraint actual_needs_check_date
    check ((actual_hours_per_year is null and actual_gbp_per_year is null) or actual_checked_on is not null),
  alter column method set not null;

insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-001', 'Efficiency', 'Monthly budget report no longer built by hand', 96, 78, null, null, null, 'Estimate: (4 h − 0 h) × 12 times a year × 2 people = 96 h. Actual: (4 h − 0.75 h) × 12 × 2 = 78 h, timed on the November report.', '2026-11-02');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-002', 'Efficiency', 'Fewer offer-status emails to answer by hand', 120, null, null, null, null, '(5 min − 0 min) × 1,440 queries a year (30 a week × 48 weeks) × 1 person = 120 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-002', 'Strategic', 'Better applicant experience supports student recruitment', null, null, null, null, 'High', 'Recorded in words; rated by the Digital Project Manager at triage', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-003', 'Efficiency', 'Less manual checking of licence use', 24, null, null, null, null, '(2 h − 0 h) × 12 times a year × 1 person = 24 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-003', 'Financial', 'Unused software licences cancelled', null, null, 12000, null, null, '40 unused licences × £300 a year = £12,000, from the renewal list', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-004', 'Efficiency', 'Renewal dates tracked automatically', 90, null, null, null, null, '(7.5 h − 0 h) × 12 times a year × 1 person = 90 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-004', 'Financial', 'Missed automatic renewals avoided', null, null, 3500, null, null, 'One missed renewal a year avoided; typical cost £3,500', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-004', 'Risk reduction', 'Renewals no longer depend on one person''s spreadsheet', null, null, null, null, 'High', 'Recorded in words; rated by the Digital Project Manager at triage', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-005', 'Efficiency', 'Invigilator rooms booked automatically', 80, null, null, null, null, '(4 h − 0 h) × 4 exam periods a year × 5 people = 80 h. Not counted while deferred.', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-006', 'Efficiency', 'Automatic status emails replace manual replies', 170, null, null, null, null, '(5 min − 0 min) × 2,040 emails a year (40 a week × 51 weeks) × 1 person = 170 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-007', 'Efficiency', 'Leaver details entered once, not re-typed by each team', 250, null, null, null, null, '(1 h − 0 h) × 250 leavers a year × 1 person = 250 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-007', 'Risk reduction', 'Accounts and building access closed on time', null, null, null, null, 'High', 'Recorded in words; rated by the Digital Project Manager at triage', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-008', 'Strategic', 'Stronger online profile (requester''s view)', null, null, null, null, null, 'Recorded in words. Idea declined, so not counted.', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-009', 'Risk reduction', 'Lower risk of payment fraud', null, null, null, null, null, 'Recorded in words. Redirected to Finance Systems, so not counted here.', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-010', 'Risk reduction', 'Fewer missed probation reviews', null, null, null, null, 'Low', 'Recorded in words. Solved with an existing feature, so nothing built and not counted.', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-011', 'Efficiency', 'Less time searching several spreadsheets', 60, null, null, null, null, '(10 min − 0 min) × 360 call-backs a year × 1 person = 60 h. Includes the merged duplicate AIF-013.', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-011', 'Data', 'One shared view of every Clearing call-back', null, null, null, null, 'Medium', 'Recorded in words; rated by the Digital Project Manager at triage', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-014', 'Efficiency', 'Automatic status emails for inter-library loans', 90, null, null, null, null, '(15 min − 0 min) × 360 requests a year × 1 person = 90 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-015', 'Efficiency', 'Reading lists checked against stock automatically', 40, null, null, null, null, '(10 h − 0 h) × 2 terms a year × 2 people = 40 h', null);
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, rating, method, actual_checked_on)
values ('AIF-015', 'Service', 'Students find set books on the shelf at the start of term', null, null, null, null, 'Medium', 'Recorded in words; rated by the Digital Project Manager at triage', null);

-- Stuck = Paused (waiting on someone) for more than 14 days
create or replace function public.stuck_count(days int default 14)
returns bigint
language plpgsql stable security definer set search_path = ''
as $$
begin
  if coalesce(public.current_app_role(), '') not in ('dpm', 'engineer', 'governance') then
    raise exception 'Not allowed: summaries are for the Foundry team and governance';
  end if;
  return (select count(*) from public.opportunities
          where stage = 'Paused' and current_date - status_since > days);
end;
$$;

revoke execute on function public.stuck_count(int) from public, anon;
grant  execute on function public.stuck_count(int) to authenticated;

-- Words-only categories: number of open ideas with a rating (not totalled)
create or replace function public.words_benefits_summary()
returns table (category text, open_ideas bigint, rated_high bigint, rated_medium bigint, rated_low bigint)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if coalesce(public.current_app_role(), '') not in ('dpm', 'engineer', 'governance') then
    raise exception 'Not allowed: summaries are for the Foundry team and governance';
  end if;
  return query
    select c.name, count(ob.ref),
           count(*) filter (where ob.rating = 'High'),
           count(*) filter (where ob.rating = 'Medium'),
           count(*) filter (where ob.rating = 'Low')
    from public.benefit_categories c
    left join (
      select b.* from public.benefits b
      join public.opportunities o on o.ref = b.ref
      where o.stage not in ('Closed', 'Deferred')
    ) ob on ob.category = c.name
    where c.unit = 'words'
    group by c.name, c.sort_order
    order by c.sort_order;
end;
$$;

revoke execute on function public.words_benefits_summary() from public, anon;
grant  execute on function public.words_benefits_summary() to authenticated;

-- Check: open totals should be 940 estimated hours, 78 actual hours and £15,500 estimated
select category, est_hours_per_year, actual_hours_per_year, est_gbp_per_year
from (select c.name as category, sum(b.est_hours_per_year) as est_hours_per_year,
             sum(b.actual_hours_per_year) as actual_hours_per_year, sum(b.est_gbp_per_year) as est_gbp_per_year, c.sort_order
      from public.benefit_categories c
      left join public.benefits b on b.category = c.name
        and b.ref in (select ref from public.opportunities where stage not in ('Closed', 'Deferred'))
      where c.unit in ('hours', 'pounds')
      group by c.name, c.sort_order) t
order by sort_order;
