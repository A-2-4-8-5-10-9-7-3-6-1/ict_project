# AI Foundry prototype – Supabase database (T16b)

Database for the AI Foundry prototype: tables, access rules (row-level security), fictional seed data and test accounts.

## How to set it up

Run the files in order in the Supabase **SQL Editor** (project region: EU).

| Step | File | What it does |
|---|---|---|
| 1 | `01_schema.sql` | Creates the tables |
| 2 | `02_security.sql` | Switches on row-level security and adds the access rules and summary functions |
| 3 | `03_seed.sql` | Loads the fictional test data (Task-9, LAF-13): 15 requests, 19 people, decisions and benefits |
| 4 | Dashboard | Create the 5 test users in **Authentication → Users → Add user** (tick *Auto Confirm User*) |
| 5 | `04_test_accounts.sql` | Links each test user to a person and a role |
| 6 | `05_checks.sql` | Checks what each role can see |
| 7 | `06_benefits_model.sql` | Benefits model: benefit fields, one benefit per category, stuck rule (Paused for more than 14 days) |
| 8 | `07_scoring.sql` | Triage scoring: the five PID scores, scope, decision → stage, ready-to-build check |
| 9 | `08_dashboard.sql` | Dashboard summaries: benefits by business area, waiting and stuck totals, list of waiting requests |

## Data model

```mermaid
erDiagram
    PEOPLE ||--o{ OPPORTUNITIES : "requests / owns / assesses"
    PEOPLE ||--o| PROFILES : "signs in as"
    OPPORTUNITIES ||--o{ DECISIONS : "has history of"
    OPPORTUNITIES ||--o{ BENEFITS : "records"
    OPPORTUNITIES |o--o{ OPPORTUNITIES : "duplicate of"
    STAGES ||--o{ OPPORTUNITIES : "current stage"
    BENEFIT_CATEGORIES ||--o{ BENEFITS : "category"
    REASON_CODES ||--o{ DECISIONS : "reason"
    OPPORTUNITIES ||--o{ ASSESSMENTS : "scored in"

    OPPORTUNITIES {
        text ref PK "AIF-001, one reference from start to finish"
        text title
        text stage FK
        uuid requester_id FK
        uuid business_owner_id FK
        boolean business_owner_tested
        boolean personal_data
        text dpia_status
        boolean is_restricted
    }
    DECISIONS {
        bigint id PK
        text ref FK
        text outcome
        text reason_code FK
        text reason_text "plain-language reason for the requester"
        uuid decided_by FK
        timestamptz decided_at
    }
    BENEFITS {
        bigint id PK
        text ref FK
        text category FK
        numeric est_hours_per_year
        numeric actual_hours_per_year
        numeric est_gbp_per_year
        numeric actual_gbp_per_year
    }
    ASSESSMENTS {
        bigint id PK
        text ref FK
        smallint strategic_alignment "1-5, 5 = good"
        smallint benefit_potential
        smallint complexity "5 = simple, low risk"
        smallint resource_requirements "5 = needs little time"
        smallint speed_to_value
        numeric total "weighted, out of 5"
        uuid assessed_by FK
        timestamptz assessed_at
    }
    PEOPLE {
        uuid id PK
        text full_name
        text department
    }
    PROFILES {
        uuid id PK "Supabase Auth user"
        uuid person_id FK
        text app_role "requester, dpm, engineer, governance"
    }
```

## Stages

The six agreed stages: **Review, In progress, Live, Paused, Deferred, Closed**. They are stored in the `stages` table, so they can be renamed or added to without changing the structure. How the request flow (T06) maps onto them:

| Request flow step | Stage |
|---|---|
| 1 Submission, 3 Triage | Review |
| 4 More information required | Paused |
| 5 Deferred | Deferred |
| 2 Duplicate, 6 Rejected / redirected, 7 No build required | Closed (reason recorded in `decisions`) |
| 8 Delivery, 9 Testing, 10 Go-live check | In progress |
| Live, 11 Post-implementation review | Live |

## Triage scoring

Each request is scored 1–5 on the five PID criteria (5 is always good). The total is out of 5:

| Criterion | Weight |
|---|---|
| Benefit potential | 30% |
| Speed to value | 30% |
| Strategic alignment | 20% |
| Complexity (including risk) | 10% |
| Resource requirements | 10% |

The score only helps the Digital Project Manager decide. Personal or financial data is not part of the score; it is a separate check. Scores cannot be edited; re-scoring adds a new row (`latest_assessments` shows the newest).

Recording a decision moves the request automatically:

| Decision | Stage |
|---|---|
| Accepted | In progress (Paused while a required data protection check is not done) |
| Needs more information | Paused |
| Deferred | Deferred (revisit date required) |
| Declined, duplicate, redirected, no build required | Closed |

`ready_to_build` shows what each request still needs before the engineer starts: accepted decision, scope, estimated benefit with how it was worked out, named business owner and tester, and data checks.

## Dashboard

| What | Where it comes from | Who can use it |
|---|---|---|
| Ideas per stage | `stage_summary()` | DPM, engineers, governance |
| Benefits by category (estimated vs actual) | `benefits_summary()`, `words_benefits_summary()` | DPM, engineers, governance |
| Benefits by business area (estimated vs actual) | `area_summary()` | DPM, engineers, governance |
| Waiting and stuck: count and longest wait | `waiting_summary()`, `stuck_count()` | DPM, engineers, governance |
| Waiting requests, one by one, with days waiting | `waiting_items` view | DPM and engineers (governance sees none) |

Totals count open ideas only (Review, In progress, Live, Paused). Stuck = Paused for more than 14 days. The totals match the Summary sheet of the Task-9 test data spreadsheet.

## Access rules

| Role | Requests | Decisions and benefits | Summaries |
|---|---|---|---|
| Requester | Own only; can submit; can reply when Paused | For own requests | No |
| Digital Project Manager | All; manages them | All; records decisions and scores | Yes |
| AI Foundry Engineer | All except restricted ones not assigned to them; edits assigned ones | For requests they can see (can read scores) | Yes |
| Governance | None | None | Yes (totals only) |

Rules built into the data:
- **Go-live check:** a request cannot be Live without a named business owner who has tested it.
- **Decision history** cannot be edited or deleted.
- Each decision's **reason code must match its outcome**; a deferral needs a **revisit date**.
- **Estimated and actual benefits** are separate columns and are never added together; each benefit is counted once per request.

## Test accounts

All made up. Passwords are shared privately with the team, never in GitHub.

| Email | Person | Role |
|---|---|---|
| sabrina.requester@example.com | Sabrina Talukder | Requester (owns AIF-015) |
| oliver.requester@example.com | Oliver Pembridge | Requester (owns AIF-010) |
| khadar.dpm@example.com | Khadar Elmi | Digital Project Manager |
| tariq.engineer@example.com | Tariq Al-Rashidi | AI Foundry Engineer |
| wanjiru.governance@example.com | Wanjiru Kamau | Governance |

## Keys

- The app uses the project URL and the **anon / publishable key**, stored in a `.env` file that is listed in `.gitignore`. This key is safe in the browser because the access rules protect the data.
- The **service_role / secret key** and the database password are **never** committed or used in the app.

## Data

All people and requests are fictional test data. No real personal data is used.
