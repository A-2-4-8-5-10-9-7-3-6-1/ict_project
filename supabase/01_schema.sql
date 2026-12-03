-- =====================================================================
-- AI Foundry prototype database (T16b) - 01: tables
-- Run this first in the Supabase SQL Editor.
-- Stages, benefit categories and reason codes live in small lookup
-- tables, so they can be changed later without changing the structure.
-- =====================================================================

-- ---------- Lookup tables ----------
create table public.stages (
  name        text primary key,                 -- Review, In progress, Live, Paused, Deferred, Closed
  sort_order  int  not null unique,
  description text not null
);

create table public.benefit_categories (
  name        text primary key,                 -- Efficiency, Financial, Service, Risk reduction, Data, Strategic
  unit        text not null check (unit in ('hours', 'pounds', 'words')),
  sort_order  int  not null unique
);

-- Triage reason codes from the request flow (T06)
create table public.reason_codes (
  code     text primary key,
  outcome  text not null check (outcome in
           ('accepted', 'needs_information', 'deferred', 'declined',
            'duplicate', 'redirected', 'no_build_required')),
  unique (code, outcome)
);

-- ---------- People and accounts ----------
-- Everyone named in the app (all fictional test people)
create table public.people (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null unique,
  department  text,
  job_role    text
);

-- Links a login (Supabase Auth user) to a person and an app role
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  person_id  uuid not null unique references public.people (id),
  app_role   text not null check (app_role in ('requester', 'dpm', 'engineer', 'governance'))
);

-- ---------- Opportunities (one row per idea) ----------
create sequence public.opportunity_ref_seq start 1;

create table public.opportunities (
  ref                    text primary key
                         default ('AIF-' || lpad(nextval('public.opportunity_ref_seq')::text, 3, '0')),
  title                  text not null,
  description            text not null,
  department             text not null,
  source                 text not null default 'Form' check (source in ('Form', 'Hackathon')),
  source_note            text,
  requester_id           uuid not null references public.people (id),
  stage                  text not null default 'Review' references public.stages (name) on update cascade,
  status_detail          text,
  status_since           date not null default current_date,
  submitted_on           date not null default current_date,
  -- answers from the intake form (optional in the test data)
  how_often              text,
  people_involved        text,
  time_each_time         text,
  tools_used             text,
  deadline_note          text,
  -- data protection
  personal_data          boolean,                 -- null = not sure yet
  financial_data         boolean,
  dpia_status            text not null default 'Not needed'
                         check (dpia_status in ('Not needed', 'Required', 'In progress', 'Done')),
  is_restricted          boolean not null default false,
  -- people involved
  assessor_id            uuid references public.people (id),
  engineer_id            uuid references public.people (id),
  business_owner_id      uuid references public.people (id),
  business_owner_tested  boolean not null default false,
  duplicate_of           text references public.opportunities (ref),
  jira_key               text,
  created_at             timestamptz not null default now(),
  -- Go-live check (step 10): nothing is Live without a named business owner who has tested it
  constraint live_needs_tested_owner
    check (stage <> 'Live' or (business_owner_id is not null and business_owner_tested)),
  constraint not_duplicate_of_itself
    check (duplicate_of is null or duplicate_of <> ref)
);

-- ---------- Decisions (history: who decided what, when and why) ----------
create table public.decisions (
  id           bigint generated always as identity primary key,
  ref          text not null references public.opportunities (ref) on delete cascade,
  outcome      text not null,
  reason_code  text not null,
  reason_text  text not null,                     -- plain-language reason sent to the requester
  revisit_on   date,                              -- required when deferred
  decided_by   uuid not null references public.people (id),
  decided_at   timestamptz not null default now(),
  foreign key (reason_code, outcome) references public.reason_codes (code, outcome),
  constraint deferred_needs_revisit_date check (outcome <> 'deferred' or revisit_on is not null)
);

-- ---------- Benefits (estimated and actual kept separate) ----------
create table public.benefits (
  id                     bigint generated always as identity primary key,
  ref                    text not null references public.opportunities (ref) on delete cascade,
  category               text not null references public.benefit_categories (name) on update cascade,
  description            text not null,
  est_hours_per_year     numeric check (est_hours_per_year >= 0),
  actual_hours_per_year  numeric check (actual_hours_per_year >= 0),
  est_gbp_per_year       numeric check (est_gbp_per_year >= 0),
  actual_gbp_per_year    numeric check (actual_gbp_per_year >= 0),
  recorded_on            date not null default current_date,
  unique (ref, category)                          -- each benefit counted once per idea
);

-- ---------- Indexes for the access rules and lookups ----------
create index on public.opportunities (requester_id);
create index on public.opportunities (engineer_id);
create index on public.opportunities (stage);
create index on public.decisions (ref);
create index on public.benefits (ref);
