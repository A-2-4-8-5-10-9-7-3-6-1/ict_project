-- =====================================================================
-- AI Foundry prototype database (T16b) - 04: link test accounts to roles
-- FIRST create these 5 users in Supabase: Authentication > Users >
-- Add user > Create new user (tick "Auto Confirm User").
-- Use these made-up emails; choose passwords yourself and share them
-- with the team privately (never in GitHub).
--   sabrina.requester@example.com     requester  (owns AIF-015)
--   oliver.requester@example.com      requester  (owns AIF-010)
--   khadar.dpm@example.com            Digital Project Manager
--   tariq.engineer@example.com        AI Foundry Engineer
--   wanjiru.governance@example.com    governance (summaries only)
-- THEN run this file.
-- =====================================================================

insert into public.profiles (id, person_id, app_role)
select u.id, p.id, v.app_role
from (values
  ('sabrina.requester@example.com',  'Sabrina Talukder',  'requester'),
  ('oliver.requester@example.com',   'Oliver Pembridge',  'requester'),
  ('khadar.dpm@example.com',         'Khadar Elmi',       'dpm'),
  ('tariq.engineer@example.com',     'Tariq Al-Rashidi',  'engineer'),
  ('wanjiru.governance@example.com', 'Wanjiru Kamau',     'governance')
) as v (email, full_name, app_role)
join auth.users u    on lower(u.email) = v.email
join public.people p on p.full_name    = v.full_name
on conflict (id) do update
  set person_id = excluded.person_id, app_role = excluded.app_role;

-- Should list 5 rows. If fewer, a user is missing or an email is mistyped.
select u.email, p.full_name, pr.app_role
from public.profiles pr
join auth.users u    on u.id = pr.id
join public.people p on p.id = pr.person_id
order by pr.app_role, u.email;
