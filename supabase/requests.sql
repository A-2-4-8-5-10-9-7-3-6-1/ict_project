-- Proposed table for the pipeline board (LAF-41). Agree with Ade before running.
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  title text not null,
  business_area text not null,
  owner text,
  stage text not null default 'Review'
    check (stage in ('Review','In progress','Live','Paused','Deferred','Closed')),
  stage_changed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  personal_data boolean not null default false,
  possible_duplicate boolean not null default false,
  fast_track boolean not null default false,
  escalated boolean not null default false,
  jira_key text,
  close_reason text
    check (close_reason is null or close_reason in
      ('Duplicate','Another team''s work','Solved without building','Benefit too small','No owner to test it')),
  constraint closed_needs_reason check (stage <> 'Closed' or close_reason is not null)
);
