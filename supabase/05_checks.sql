-- =====================================================================
-- AI Foundry prototype database (T16b) - 05: checks
-- In the SQL Editor, use the role selector (top right of the editor):
-- choose "authenticated", then pick the test user to act as.
-- Run the two queries below for each user and compare with "Expected".
-- =====================================================================

-- Query A: which requests can this user see?
select ref, title, stage from public.opportunities order by ref;

-- Query B: dashboard summaries
select * from public.stage_summary();
select * from public.benefits_summary();

-- Expected results
-- | Acting as                  | Query A (requests)                  | Query B (summaries)            |
-- |----------------------------|-------------------------------------|--------------------------------|
-- | Sabrina (requester)        | 1 row: AIF-015                      | error: Not allowed             |
-- | Oliver (requester)         | 1 row: AIF-010                      | error: Not allowed             |
-- | Khadar (DPM)               | 15 rows: AIF-001 to AIF-015         | works                          |
-- | Tariq (engineer)           | 14 rows: no AIF-007 (restricted HR) | works                          |
-- | Wanjiru (governance)       | 0 rows                              | works                          |
-- benefits_summary open totals: 940 estimated hours/yr, 78 actual hours/yr, £15,500 estimated/yr.

-- Go-live check (run as postgres): this must FAIL, because a Live
-- request needs a named business owner who has tested it.
-- update public.opportunities set business_owner_tested = false where ref = 'AIF-002';
