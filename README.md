# Simulated Recruitment Portal — Candidate & Recruiter Workflow

A complete, GitHub-ready Recruitment Portal built with **React + Vite + Tailwind CSS** alongside a reproducible **Python** dataset validator, strictly following the supplied project assignment files, JSON Schema, and workflow specifications.

## Deliverables
- **Interactive Web Portal (`src/App.jsx`, `src/portal/`)**:
  - **Recruiter Dashboard**: Application KPIs (`24` total, `9` open, `10` pending, `5` closed), active review queue, quick status transitions, and live workflow audit log.
  - **Candidate Portal**: Conceptual candidate lifecycle (`draft -> submitted -> awaiting_review -> decision_recorded -> closed`), schema-validated synthetic application submission, and status tracker.
  - **Applications Directory**: Search by ID/date, filter by `status`, `role`, and `reviewer_role`, placeholder date flags, and filtered CSV export.
  - **Application Detail Page**: Full 5-field inspection, schema validation status, conceptual state mapping, transition controls, and per-record audit trail.
  - **Validation & Schema View**: Live 6-case validation runner (`T01`–`T06`), custom JSON record tester, and `schema.json` reference.
- **Workflow & Schema Documentation**: `workflow.md`, `schema.json`
- **Supplied Inputs (unchanged)**: `data/practice-data-original.csv`, `data/mock-input.json`, `data/data-dictionary.csv`, `data/validation-template.csv`, `data/submission-checklist.pdf`, `demo.html`
- **Python Validator & Tests**: `src/validate_dataset.py`, `src/test_workflow.py`
- **Outputs & Evidence**: `output/processed-applications.csv`, `output/validation-results.csv`, `output/validation-summary.json`, `evidence/validation-run.txt`, `evidence/portal-recruiter-dashboard.png`

## Setup & Run

### 1. Web Portal (React + Vite + Tailwind CSS)
Requirements: Node.js 18+ and npm.
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in a browser.

To run the automated unit and UI integration tests and production build:
```bash
npm test
npm run build
```

### 2. Python Dataset Validator & Workflow Tests
Requirements: Python 3.9+ and `pandas`.
```bash
pip install pandas
python src/validate_dataset.py
python src/test_workflow.py
```

## Source Fields & Data Integrity
`application_id`, `role`, `status`, `submitted_date`, and `reviewer_role` are retained exactly as supplied. `application_id` values are preserved as text (`^APPLICATION-[0-9]{4}$`). Although `data/data-dictionary.csv` describes `submitted_date` as ISO date/time, all 24 supplied practice values are placeholders (`Submitted Date 1` through `Submitted Date 5`). These values are preserved and explicitly flagged (`submitted_date_not_iso_placeholder_preserved`); no dates are fabricated or silently converted.

## Assumptions & Decisions
1. `status` values remain strictly `open`, `pending`, and `closed`.
2. Role-based permissions: `recruiter` may transition statuses (`open -> pending`, `open -> closed`, `pending -> open`, `pending -> closed`, plus idempotent no-op updates); `viewer` is strictly read-only.
3. `role` values (`owner`, `agent`, `requester`) are preserved but do not drive permissions because the source dictionary does not define their business semantics.
4. `closed` is terminal and cannot be transitioned to another state.
5. Candidate states (`draft`, `submitted`, `awaiting_review`, `decision_recorded`, `closed`) are conceptual lifecycle stages; the supplied dataset has no candidate identity, job, resume, or decision fields.
6. All data is synthetic. No real accounts, production systems, credentials, or personal information are used.

## Validation & Observed Test Results
- **Vitest (`npm test`)**: 2 test files, 13 tests passed (`src/portal/workflowEngine.test.js` — 8 tests; `src/portal/App.test.jsx` — 5 UI integration tests).
- **Python Validator (`python src/validate_dataset.py`)**: 24/24 records structurally valid, 0 errors, 24 placeholder dates preserved and flagged.
- **Python Workflow Tests (`python src/test_workflow.py`)**: 3/3 permission and terminal-state tests passed.
- **Validation Cases (`T01`–`T06`)**: Recorded in `output/validation-results.csv`, `evidence/validation-run.txt`, and verifiable live in the portal's **Validation & Schema** view.

## Limitations
- This is a simulated recruitment workflow portal and local demonstration, not a production ATS.
- Persistence uses browser `localStorage` (resettable via the sidebar's **Reset to 24 Source Records** button); no external backend database, authentication server, or email/file upload service is used.
- Supplied `submitted_date` values are placeholders, so chronological sorting and SLA metrics are not meaningful.
