-- =====================================================================
-- AI Foundry prototype database (T16b) - 03: seed data
-- Run after 02_security.sql. All people and requests are fictional
-- (Task-9 test data, LAF-13). No real personal data.
-- =====================================================================

-- Stages (agreed with Ade, 24 Nov 2026)
insert into public.stages (name, sort_order, description) values
  ('Review', 1, 'Received and being looked at: triage, then scoping with the requester'),
  ('In progress', 2, 'Accepted: waiting to start, being built, or being tested and signed off by the business owner'),
  ('Live', 3, 'Ready to use; benefits are checked after it has been in use for a while'),
  ('Paused', 4, 'Waiting on someone (the requester or a check) before it can move on'),
  ('Deferred', 5, 'A good idea, but not now; has a date to look at it again'),
  ('Closed', 6, 'Not going ahead: declined, duplicate, redirected or solved with advice (reason in Status)');

-- Benefit categories (client PID: six categories)
insert into public.benefit_categories (name, unit, sort_order) values
  ('Efficiency', 'hours', 1),
  ('Financial', 'pounds', 2),
  ('Service', 'words', 3),
  ('Risk reduction', 'words', 4),
  ('Data', 'words', 5),
  ('Strategic', 'words', 6);

-- Triage reason codes (request flow, T06)
insert into public.reason_codes (code, outcome) values
  ('STRATEGIC_ALIGNMENT', 'accepted'),
  ('SUFFICIENT_BENEFITS', 'accepted'),
  ('ACCEPTABLE_RISK', 'accepted'),
  ('MISSING_REQUIREMENTS', 'needs_information'),
  ('UNCLEAR_SCOPE', 'needs_information'),
  ('MISSING_BUSINESS_JUSTIFICATION', 'needs_information'),
  ('INSUFFICIENT_EVIDENCE', 'needs_information'),
  ('LOW_PRIORITY', 'deferred'),
  ('RESOURCE_CONSTRAINTS', 'deferred'),
  ('OUTSTANDING_DEPENDENCY', 'deferred'),
  ('AWAITING_BUDGET', 'deferred'),
  ('INSUFFICIENT_BUSINESS_JUSTIFICATION', 'declined'),
  ('UNACCEPTABLE_RISK', 'declined'),
  ('EXISTING_REQUEST', 'duplicate'),
  ('DUPLICATE_SUBMISSION', 'duplicate'),
  ('FOR_OUTSIDE_TEAM', 'redirected'),
  ('EXISTING_FUNCTIONALITY_AVAILABLE', 'no_build_required'),
  ('MANUAL_WORKAROUND_ACCEPTABLE', 'no_build_required');

-- People: requesters (from the shuffle) and Foundry / governance staff
insert into public.people (full_name, department, job_role) values
  ('Ayesha Siddiqui', 'Finance', 'Staff member'),
  ('Lucy Thwaite', 'Admissions', 'Staff member'),
  ('Tomasz Zieliński', 'IT', 'Staff member'),
  ('Niamh Devlin', 'Procurement', 'Staff member'),
  ('Priya Venkatesan', 'Registry', 'Staff member'),
  ('Desmond Rowe', 'Finance', 'Staff member'),
  ('Elif Aksoy', 'HR', 'Staff member'),
  ('Liang Haoran', 'Marketing and Communications', 'Staff member'),
  ('Efua Mensah', 'Procurement', 'Staff member'),
  ('Oliver Pembridge', 'HR', 'Staff member'),
  ('Folasade Adebanjo', 'Admissions', 'Staff member'),
  ('Morag Sinclair', 'Registry', 'Staff member'),
  ('Rhys Prydderch', 'Marketing and Communications', 'Staff member'),
  ('Dinesh Jayawardena', 'Library', 'Staff member'),
  ('Sabrina Talukder', 'Library', 'Staff member'),
  ('Lucas Valadares', 'LSBU Digital', 'Digital Project Manager (triage)'),
  ('Khadar Elmi', 'LSBU Digital', 'Digital Project Manager'),
  ('Tariq Al-Rashidi', 'LSBU Digital', 'AI Foundry Engineer'),
  ('Wanjiru Kamau', 'Finance and Infrastructure Panel', 'Governance (read-only summaries)');

-- Opportunities (15 ideas)
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-001', 'Monthly budget report built by hand', 'Two staff copy figures from finance exports into a spreadsheet every month to send budget holders their spend report.', 'Finance', 'Form', null, (select id from public.people where full_name = 'Ayesha Siddiqui'), 'Live', 'Live – benefits measured', '2026-11-02', '2026-03-09', false, true, 'Not needed', false, (select id from public.people where full_name = 'Khadar Elmi'), null, (select id from public.people where full_name = 'Ayesha Siddiqui'), true, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-002', 'Applicants chasing their offer status', 'Applicants email to ask where their offer is, and staff answer each email by hand.', 'Admissions', 'Form', null, (select id from public.people where full_name = 'Lucy Thwaite'), 'Live', 'Live – business owner tested and signed off', '2026-10-05', '2026-06-15', true, false, 'Done', false, (select id from public.people where full_name = 'Khadar Elmi'), null, (select id from public.people where full_name = 'Lucy Thwaite'), true, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-003', 'Paying for software licences nobody uses', 'IT renews software licences every year, but checking who actually uses them is a manual job, so unused licences keep being paid for.', 'IT', 'Form', null, (select id from public.people where full_name = 'Tomasz Zieliński'), 'In progress', 'Testing and business sign-off', '2026-11-09', '2026-07-20', false, true, 'Not needed', false, (select id from public.people where full_name = 'Khadar Elmi'), (select id from public.people where full_name = 'Tariq Al-Rashidi'), (select id from public.people where full_name = 'Tomasz Zieliński'), false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-004', 'Contract renewal dates in a personal spreadsheet', 'Supplier contract renewal dates are tracked in one officer''s spreadsheet. Nobody else can see it, and renewals are sometimes missed.', 'Procurement', 'Form', null, (select id from public.people where full_name = 'Niamh Devlin'), 'In progress', 'Being built', '2026-11-02', '2026-08-24', false, true, 'Not needed', true, (select id from public.people where full_name = 'Lucas Valadares'), (select id from public.people where full_name = 'Tariq Al-Rashidi'), (select id from public.people where full_name = 'Niamh Devlin'), false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-005', 'Booking rooms for exam invigilators', 'Rooms for invigilator briefings are booked by email and a shared calendar, which takes hours each exam period.', 'Registry', 'Form', null, (select id from public.people where full_name = 'Priya Venkatesan'), 'Deferred', 'Deferred – look again in September 2027', '2026-09-18', '2026-09-07', false, false, 'Not needed', false, (select id from public.people where full_name = 'Lucas Valadares'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-006', 'Staff asking about expense claim status', 'The requester asked for an AI chatbot to answer staff questions about their expense claims. Most questions are just ''has it been paid?''.', 'Finance', 'Form', null, (select id from public.people where full_name = 'Desmond Rowe'), 'In progress', 'Accepted as simple automation – waiting to start', '2026-10-26', '2026-09-14', false, true, 'Not needed', false, (select id from public.people where full_name = 'Lucas Valadares'), null, (select id from public.people where full_name = 'Desmond Rowe'), false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-007', 'Leaver form sent to five teams by email', 'Managers fill in a Word leaver form and email it to HR, IT, Payroll and Estates, and each team re-types the details.', 'HR', 'Form', null, (select id from public.people where full_name = 'Elif Aksoy'), 'Paused', 'Approved – waiting for data protection check (DPIA)', '2026-11-04', '2026-09-28', true, false, 'In progress', true, (select id from public.people where full_name = 'Khadar Elmi'), null, (select id from public.people where full_name = 'Elif Aksoy'), false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-008', 'AI to write all social media posts', 'The requester wants a public AI tool to write and post LSBU''s social media content automatically.', 'Marketing and Communications', 'Form', null, (select id from public.people where full_name = 'Liang Haoran'), 'Closed', 'Closed – declined', '2026-10-16', '2026-10-05', false, false, 'Not needed', false, (select id from public.people where full_name = 'Lucas Valadares'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-009', 'New supplier bank details collected by email', 'New suppliers email their bank details, which are then typed into the finance system by hand.', 'Procurement', 'Form', null, (select id from public.people where full_name = 'Efua Mensah'), 'Closed', 'Closed – redirected to Finance Systems', '2026-10-19', '2026-10-12', false, true, 'Not needed', false, (select id from public.people where full_name = 'Lucas Valadares'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-010', 'Reminders for probation reviews', 'Managers sometimes forget staff probation review dates, and HR chases them by email.', 'HR', 'Form', null, (select id from public.people where full_name = 'Oliver Pembridge'), 'Closed', 'Closed – solved with advice', '2026-10-26', '2026-10-19', false, false, 'Not needed', false, (select id from public.people where full_name = 'Lucas Valadares'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-011', 'Clearing call-backs spread across spreadsheets', 'During Clearing, call notes are kept in several spreadsheets, so it''s hard to see who has been called back.', 'Admissions', 'Form', null, (select id from public.people where full_name = 'Folasade Adebanjo'), 'Review', 'Scoping with the requester', '2026-10-29', '2026-10-21', true, false, 'Required', false, (select id from public.people where full_name = 'Khadar Elmi'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-012', '"Exams admin takes forever – can AI fix it?"', 'One-line request with no detail about which task, how often or how many people.', 'Registry', 'Form', null, (select id from public.people where full_name = 'Morag Sinclair'), 'Paused', 'Waiting on requester (2 reminders sent)', '2026-10-28', '2026-10-22', null, null, 'Not needed', false, (select id from public.people where full_name = 'Lucas Valadares'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-013', 'Shared tracker for Clearing call-backs', 'Same idea as AIF-011, sent in by a different team.', 'Marketing and Communications', 'Form', null, (select id from public.people where full_name = 'Rhys Prydderch'), 'Closed', 'Closed – merged into AIF-011 (duplicate)', '2026-10-29', '2026-10-26', true, false, 'Not needed', false, (select id from public.people where full_name = 'Khadar Elmi'), null, null, false, 'AIF-011');
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-014', 'Inter-library loans tracked in a spreadsheet', 'Inter-library loan requests are tracked in a shared spreadsheet, and status emails are sent by hand.', 'Library', 'Hackathon', 'Hackathon (Library, 12 Nov)', (select id from public.people where full_name = 'Dinesh Jayawardena'), 'Review', 'In triage', '2026-11-12', '2026-11-12', true, false, 'Required', false, (select id from public.people where full_name = 'Lucas Valadares'), null, null, false, null);
insert into public.opportunities (ref, title, description, department, source, source_note, requester_id, stage, status_detail, status_since, submitted_on, personal_data, financial_data, dpia_status, is_restricted, assessor_id, engineer_id, business_owner_id, business_owner_tested, duplicate_of)
values ('AIF-015', 'Checking reading lists against library stock', 'Each term, staff compare module reading lists with library stock by hand to see which books to order.', 'Library', 'Hackathon', 'Hackathon (Library, 12 Nov)', (select id from public.people where full_name = 'Sabrina Talukder'), 'Review', 'New – received', '2026-11-16', '2026-11-16', false, false, 'Not needed', false, null, null, null, false, null);

-- New requests continue from AIF-016
select setval('public.opportunity_ref_seq', 15, true);

-- Decision history (who decided what, when and why)
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-001', 'accepted', 'SUFFICIENT_BENEFITS', 'Accepted: clear monthly time saving for Finance.', null, (select id from public.people where full_name = 'Khadar Elmi'), '2026-03-20 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-002', 'accepted', 'STRATEGIC_ALIGNMENT', 'Accepted: better applicant experience supports student recruitment.', null, (select id from public.people where full_name = 'Khadar Elmi'), '2026-06-26 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-003', 'accepted', 'SUFFICIENT_BENEFITS', 'Accepted: cancelling unused licences saves money every year.', null, (select id from public.people where full_name = 'Khadar Elmi'), '2026-07-31 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-004', 'accepted', 'ACCEPTABLE_RISK', 'Accepted: shared renewal list with reminders reduces the risk of missed renewals.', null, (select id from public.people where full_name = 'Lucas Valadares'), '2026-09-04 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-005', 'deferred', 'OUTSTANDING_DEPENDENCY', 'We''ll look at this again in September 2027, once the new timetabling system is live, so we don''t build the same thing twice.', '2027-09-01', (select id from public.people where full_name = 'Lucas Valadares'), '2026-09-18 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-006', 'accepted', 'SUFFICIENT_BENEFITS', 'We''ll send automatic status emails instead of building an AI chatbot. It fixes the same problem for a fraction of the cost.', null, (select id from public.people where full_name = 'Lucas Valadares'), '2026-09-25 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-007', 'accepted', 'SUFFICIENT_BENEFITS', 'Accepted, subject to a data protection impact assessment before anything is built.', null, (select id from public.people where full_name = 'Khadar Elmi'), '2026-11-04 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-008', 'declined', 'UNACCEPTABLE_RISK', 'We can''t send University content to public AI tools, and the benefit was small compared with the risk to the brand. This idea won''t go ahead.', null, (select id from public.people where full_name = 'Lucas Valadares'), '2026-10-16 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-009', 'redirected', 'FOR_OUTSIDE_TEAM', 'The Finance Systems team already has a secure supplier portal that does this. We''ve passed your request to them, and they''ll contact you.', null, (select id from public.people where full_name = 'Lucas Valadares'), '2026-10-19 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-010', 'no_build_required', 'EXISTING_FUNCTIONALITY_AVAILABLE', 'Good news: you can do this today with recurring tasks in Microsoft Planner. We''ve sent you a short guide, so no build is needed.', null, (select id from public.people where full_name = 'Lucas Valadares'), '2026-10-26 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-012', 'needs_information', 'UNCLEAR_SCOPE', 'Thanks for your idea. Could you tell us which exam task takes the time, how often it happens and how many people do it?', null, (select id from public.people where full_name = 'Lucas Valadares'), '2026-10-28 10:00+00');
insert into public.decisions (ref, outcome, reason_code, reason_text, revisit_on, decided_by, decided_at)
values ('AIF-013', 'duplicate', 'EXISTING_REQUEST', 'Someone in Admissions raised the same idea, so we''ve joined yours to AIF-011. You''ll get the same updates.', null, (select id from public.people where full_name = 'Khadar Elmi'), '2026-10-29 10:00+00');

-- Benefits (estimated and actual kept separate; duplicate AIF-013 counted under AIF-011 only)
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-001', 'Efficiency', 'Estimate: 2 staff x 4 h/month x 12. Actual after 5 months in use: 78 h/yr (some manual checks still needed).', 96, 78, null, 0, '2026-03-09');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-002', 'Strategic', 'Main benefit is strategic: a better applicant experience supports student recruitment. Also service (applicants see their status without emailing) and about 120 h/yr of staff time. Benefits review due Jan 2027.', 120, null, null, null, '2026-06-15');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-003', 'Financial', 'About £12,000/yr from cancelling unused licences, plus 24 h/yr of checking.', 24, null, 12000, null, '2026-07-20');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-004', 'Risk reduction', 'Shared list with automatic reminders. About 1 day/month saved (90 h/yr) and fewer missed renewals (about £3,500/yr avoided).', 90, null, 3500, null, '2026-08-24');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-005', 'Efficiency', 'Estimate kept for when the idea is reviewed again. Not counted in the total while deferred.', 80, null, null, null, '2026-09-07');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-006', 'Efficiency', 'About 40 emails/week x 5 min. The AI chatbot option was not taken forward: high running cost for the same benefit.', 170, null, null, null, '2026-09-14');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-007', 'Efficiency', 'About 250 leavers/yr x 1 h of re-typing. Also risk reduction: accounts and access closed on time.', 250, null, null, null, '2026-09-28');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-008', 'Strategic', 'Requester expected a stronger online profile. Not counted: declined.', null, null, null, null, '2026-10-05');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-009', 'Risk reduction', 'Lower fraud risk. Benefit belongs to Finance Systems, not counted here.', null, null, null, null, '2026-10-12');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-010', 'Risk reduction', 'Fewer missed probation reviews. Solved with an existing feature, so nothing to build.', null, null, null, null, '2026-10-19');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-011', 'Data', 'One shared view of every call-back. Includes the merged duplicate AIF-013 (counted once).', 60, null, null, null, '2026-10-21');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-014', 'Efficiency', 'Automatic status emails and one tracker.', 90, null, null, null, '2026-11-12');
insert into public.benefits (ref, category, description, est_hours_per_year, actual_hours_per_year, est_gbp_per_year, actual_gbp_per_year, recorded_on)
values ('AIF-015', 'Service', 'Students find set books on the shelf at the start of term.', 40, null, null, null, '2026-11-16');
