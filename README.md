# Simulated Recruitment Portal — Candidate Workflow & Application API

A complete, GitHub-ready Recruitment Portal covering **Task 01 (Candidate & Recruiter Workflow UI)** and **Task 02 (Node.js + Express Application REST API)**, strictly aligned with the supplied assignment files, JSON Schema, and synthetic 24-record dataset.

## Deliverables

### Task 01 — Candidate Workflow & Dashboard
- **Interactive Web Portal (`src/App.jsx`, `src/portal/`)**:
  - **Recruiter Dashboard**: Application KPIs (`24` total, `9` open, `10` pending, `5` closed), active review queue, quick status transitions, and live workflow audit log.
  - **Candidate Portal**: Conceptual candidate lifecycle (`draft -> submitted -> awaiting_review -> decision_recorded -> closed`), schema-validated synthetic application submission, and status tracker.
  - **Applications Directory & Detail**: Search/filter by `status`, `role`, `reviewer_role`, placeholder date flags, filtered CSV export, and per-record detail view.
  - **Validation & Schema View**: Live 6-case validation runner (`T01`–`T06`), custom JSON record tester, and `schema.json` reference.
- **Workflow & Schema Documentation**: `workflow.md`, `schema.json`
- **Python Validator & Tests**: `src/validate_dataset.py`, `src/test_workflow.py`

### Task 02 — Build Application API
- **REST API (`server/app.js`, `server/index.js`, `server/store.js`)**:
  - `POST /api/applications` — Create a new synthetic application (`201`, `400`, `409`).
  - `GET /api/applications` — List and filter applications (`200`).
  - `GET /api/applications/:id` — Retrieve one application (`200`, `404`).
  - `PATCH /api/applications/:id/status` — Enforce `recruiter`/`viewer` permissions and state transitions (`200`, `400`, `403`, `404`, `409`).
  - `GET /api/health` & `POST /api/reset` — Health check and local testing utility to reset [output/api-applications.json](output/api-applications.json) to the 24 baseline records (not a production endpoint).
- **API Documentation**: `API.md`
- **API Tests & Live Verification**: `server/api.test.js`, `server/verify-live-api.mjs`
- **Task 02 Validation Outputs & Evidence**: `output/task02-validation-results.csv`, `output/api-applications.json`, `evidence/api-test-run.txt`

### Supplied Inputs (Unchanged)
- Task 01: `data/practice-data-original.csv`, `data/mock-input.json`, `data/data-dictionary.csv`, `data/validation-template.csv`, `data/submission-checklist.pdf`, `demo.html`
- Task 02: `Task 2/practice-data (1).csv`, `Task 2/mock-input (1).json`, `Task 2/data-dictionary (1).csv`, `Task 2/validation-template (1).csv`, `Task 2/task-brief (2).pdf`, `Task 2/learning-guide (1).pdf`, `Task 2/submission-checklist (1).pdf`

---

## Setup & Run

Requirements: **Node.js 18+** and **npm** (plus **Python 3.9+** & `pandas` for the Python validator).

```bash
npm install
```

### Run the Task 02 REST API (`http://localhost:3001`)
```bash
npm run api
```
Run the live HTTP endpoint verification script (saves output to `evidence/api-test-run.txt`):
```bash
node server/verify-live-api.mjs
```

### Run the Task 01 Web Portal (`http://localhost:5173`)
```bash
npm run dev
```

### Run All Automated Tests & Production Build
```bash
npm test          # Runs Task 01 workflow/UI tests + Task 02 Supertest API tests
npm run test:api  # Runs Task 02 API tests only
npm run build     # Builds production frontend bundle
```

### Run Python Dataset Validator & Permission Tests
```bash
pip install pandas
python src/validate_dataset.py
python src/test_workflow.py
```

---

## Original-to-Output Workflow & Data Integrity
- Source files (`data/practice-data-original.csv`, `data/mock-input.json`, and `Task 2/`) are preserved untouched.
- The API initializes its working JSON store at `output/api-applications.json` from the supplied 24 synthetic records.
- `application_id` values are preserved as text (`^APPLICATION-[0-9]{4}$`).
- Placeholder `submitted_date` values (`Submitted Date 1` through `Submitted Date 5`) are preserved verbatim and flagged (`submitted_date_not_iso_placeholder_preserved`) rather than fabricated.

## Assumptions & Limitations
1. `status` values remain strictly `open`, `pending`, and `closed`.
2. `recruiter` may transition `open <-> pending`, `open -> closed`, `pending -> closed`, and perform idempotent same-state updates; `viewer` is strictly read-only (`403 Forbidden`). These `recruiter`/`viewer` permissions are **simulated** workflow checks and do **not** represent production authentication.
3. In `PATCH /api/applications/:id/status`, actor role is read from `body.actor_role` or `x-actor-role` header and defaults to `viewer` if omitted (fail-safe read-only default).
4. `closed` is terminal (`409 Conflict` on outbound transitions).
5. `role` values (`owner`, `agent`, `requester`) are preserved without driving permissions because their semantics are undefined in `data-dictionary.csv`.
6. `POST /api/reset` is strictly a local testing utility for reproducibility and is not a production endpoint.
7. Persistence is local (`output/api-applications.json` for the API, `localStorage` for the frontend); no external database, paid API, real PII, or production credentials are used.

## Observed Test Results
- **Vitest (`npm test`)**: 3 test files, 21/21 tests passed (`src/portal/workflowEngine.test.js` 8/8, `src/portal/App.test.jsx` 5/5, `server/api.test.js` 8/8).
- **Live API Verification (`node server/verify-live-api.mjs`)**: Verified HTTP `201` (valid create), `400` (empty payload / invalid status), `409` (duplicate ID / closed terminal transition), `200` (recruiter update / list / reset), and `403` (viewer denial), logged in `evidence/api-test-run.txt`.
- **Python Checks**: `validate_dataset.py` (24/24 valid structure, 24 placeholder date warnings) and `test_workflow.py` (3/3 passed).
