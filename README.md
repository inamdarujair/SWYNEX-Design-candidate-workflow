# Simulated Recruitment Portal — Candidate Workflow, Application API & Recruiter Dashboard

A complete, GitHub-ready Recruitment Portal covering **Task 01 (Candidate & Recruiter Workflow UI)**, **Task 02 (Node.js + Express Application REST API)**, and **Task 03 (Integrated Recruiter Dashboard)**, strictly aligned with the supplied assignment files, JSON Schema, and synthetic 24-record dataset.

## Deliverables

### Task 01 — Candidate Workflow & Portal Foundation
- **Workflow & Schema Documentation**: `workflow.md`, `schema.json`
- **Candidate Portal & Applications Directory** (`src/portal/components/CandidateDashboard.jsx`, `ApplicationsList.jsx`, `ApplicationDetail.jsx`, `ValidationView.jsx`)
- **Python Validator & Tests**: `src/validate_dataset.py`, `src/test_workflow.py`
- **Task 01 Outputs & Evidence**: `output/processed-applications.csv`, `output/validation-results.csv`, `output/validation-summary.json`, `evidence/validation-run.txt`

### Task 02 — Build Application API
- **Express REST API (`server/app.js`, `server/index.js`, `server/store.js`)**:
  - `POST /api/applications` — Create a new synthetic application (`201`, `400`, `409`).
  - `GET /api/applications` — List and filter applications (`?status=`, `?role=`, `?reviewer_role=`, `?search=`).
  - `GET /api/applications/:id` — Retrieve one application (`200`, `404`).
  - `PATCH /api/applications/:id/status` — Enforce `recruiter`/`viewer` permissions and state transitions (`200`, `400`, `403`, `404`, `409`).
  - `GET /api/health` & `POST /api/reset` — Health check and local testing utility to reset `output/api-applications.json` to the 24 baseline records (not a production endpoint).
- **API Documentation & Evidence**: `API.md`, `server/api.test.js`, `server/verify-live-api.mjs`, `output/task02-validation-results.csv`, `evidence/api-test-run.txt`

### Task 03 — Integrated Recruiter Dashboard
- **Integrated Dashboard (`src/portal/components/RecruiterDashboard.jsx`, `src/portal/apiClient.js`, `src/App.jsx`)**:
  - **Dynamic Summary Cards**: `Total Applications`, `Open Applications`, `Pending Applications`, and `Closed Applications` computed from live dataset counts.
  - **Status Filters & Search**: `All Applications`, `Open`, `Pending`, and `Closed` filter tabs combined with search (`application_id` or `submitted_date`), result counter (`Showing X of Y applications`), `Clear Filters` action, and graceful empty-state handling.
  - **Live API Integration & Fallback**: Connects to the Task 02 Express API via Vite `/api` proxy (`Live API Connected`), refreshes counts/lists after updates, and falls back to local synthetic data (`Local Fallback Mode`) if the API server is offline.
  - **Recruiter Review & Role-Based Permissions**: Displays `Application ID` (with `New` badge distinguishing newly created synthetic records from the 24 original records), `Source Role`, `Current Status`, `Reviewer Role`, `Submitted Date` (with `Placeholder` flag), workflow actions, and `Details` view. `closed` records are locked as `Terminal`, and `viewer` transitions are rejected.
- **Task 03 Tests, Validation & Evidence**: `src/portal/RecruiterDashboard.test.jsx`, `output/task03-validation-results.csv`, `evidence/task03-test-run.txt`, `evidence/task03-recruiter-dashboard-live.png`, `evidence/task03-recruiter-viewer-mode.png`

### Task 04 — QA Testing & Production Demo
- **Comprehensive QA Suite (`server/qa-task04.test.js`)**:
  - **Valid Workflow**: `open -> pending`, `pending -> open`, `open -> closed`, `pending -> closed`.
  - **Invalid Transitions**: `closed -> open` (`409`), `closed -> pending` (`409`), unknown status (`400`), missing status (`400`), non-existent ID (`404`).
  - **Unauthorized Access**: `viewer` status updates (`403 Forbidden`), omitted actor failing safe to `viewer`.
  - **Input Validation**: Empty `{}` (`400`), missing required fields (`400`), duplicate ID (`409`), invalid enums (`400`), malformed JSON (`400`).
  - **Dashboard & API Consistency**: Counts and combined `?status=&search=` filters verified after transitions.
- **Production Demo Serving (`server/app.js`, `.env.example`)**:
  - Express serves the production Vite bundle (`dist/`) alongside `/api/*` on a single origin (`npm run build && npm start` → `http://localhost:3001`).
- **Task 04 Deliverables & Evidence**: `output/task04-validation-results.csv`, `evidence/task04-test-run.txt`, `evidence/task04-working-demo.png`, `evidence/task04-unauthorized-access.png`, `evidence/task04-invalid-transitions.png`, `SWYNEX_Task_04_QA_Report_and_Demo.docx`

### Supplied Inputs (Unchanged)
- Task 01: `data/`
- Task 02: `Task 2/`
- Task 03: `Task 3/`
- Task 04: `Task 4/`

---

## Setup & Run

Requirements: **Node.js 18+** and **npm** (plus **Python 3.9+** & `pandas` for the Python validator).

```bash
npm install
```

### Run the Production Demo (Single-Origin Full-Stack)
Build the frontend and start Express to serve both the React UI and `/api/*` on `http://localhost:3001`:
```bash
npm run build
npm start
```
See `.env.example` for environment variables (`PORT=3001`, `VITE_API_BASE_URL=/api`). No secrets or external credentials are required.

### Deploy Public Demo on Render (`render.yaml`)
A Render Blueprint is included at `render.yaml`:
- **Runtime**: Node.js (`>=18.0.0`)
- **Build Command**: `npm ci --include=dev && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**: `NODE_ENV=production`, `VITE_API_BASE_URL=/api`
- **Public Demo URL**: *Pending Render account authorization and deployment (do not claim a public URL until deployed and verified).*

### Run the Integrated App in Development Mode (API + Frontend)
Start the Task 02 Express API (`http://localhost:3001`) in one terminal:
```bash
npm run api
```
Start the Vite React Portal (`http://localhost:5173`) in a second terminal:
```bash
npm run dev
```
Open `http://localhost:5173` — the Recruiter Dashboard will show **Live API Connected**.

### Run Automated Tests & Production Build
```bash
npm test          # Runs all Task 01, Task 02, and Task 03 Vitest suites
npm run build     # Builds production frontend bundle
```

### Run Live API & Python Verification
```bash
node server/verify-live-api.mjs
python src/validate_dataset.py
python src/test_workflow.py
```

---

## Original-to-Output Workflow & Data Integrity
- All original CSV/JSON files (`data/`, `Task 2/`, `Task 3/`) are preserved untouched.
- `application_id` values are preserved as text (`^APPLICATION-[0-9]{4}$`).
- Placeholder `submitted_date` values (`Submitted Date 1` through `Submitted Date 5`) are preserved verbatim and flagged (`submitted_date_not_iso_placeholder_preserved`) rather than fabricated.
- Newly created synthetic test records (`APPLICATION-0025+`) are labeled `New` in the dashboard so original 24 source records remain clearly distinguishable.

## Validation Results & Evidence
- **Automated Tests (`npm test`)**: **4 test files, 25/25 tests passed** (`src/portal/workflowEngine.test.js` 8/8, `server/api.test.js` 8/8, `src/portal/RecruiterDashboard.test.jsx` 4/4, `src/portal/App.test.jsx` 5/5). Full log in [evidence/task03-test-run.txt](evidence/task03-test-run.txt).
- **Task 03 Validation Cases (`output/task03-validation-results.csv`)**:
  - `T01` Normal input: Summary cards (`24`/`9`/`10`/`5`), status filters, combined search, and API query filtering verified (`PASS`).
  - `T02` Empty/missing input: Empty dataset renders clean empty-state message without crashing (`PASS`).
  - `T03` Constraint violation: Viewer transition rejected (`403 Forbidden` / `DENIED: only recruiter can change status`), `closed` records locked as `Terminal` (`PASS`).
- **Live API Verification (`node server/verify-live-api.mjs`)**: Verified HTTP `201`, `400`, `409`, `200`, `403`, logged in [evidence/api-test-run.txt](evidence/api-test-run.txt).
- **Python Validator & Workflow Tests**: `validate_dataset.py` (`24/24` structurally valid, `24` placeholder date warnings) and `test_workflow.py` (`3/3` passed).
- **Screenshots**:
  - [evidence/task03-recruiter-dashboard-live.png](evidence/task03-recruiter-dashboard-live.png)
  - [evidence/task03-recruiter-viewer-mode.png](evidence/task03-recruiter-viewer-mode.png)
- **Project Explanation Document**: [SWYNEX_Task_03_Recruiter_Dashboard_Project_Explanation.docx](SWYNEX_Task_03_Recruiter_Dashboard_Project_Explanation.docx)

## Assumptions & Limitations
1. `status` values remain strictly `open`, `pending`, and `closed`.
2. `recruiter` may transition `open <-> pending`, `open -> closed`, `pending -> closed`, and perform idempotent same-state updates; `viewer` is strictly read-only (`403 Forbidden`). These `recruiter`/`viewer` permissions are **simulated** workflow checks and do **not** represent production authentication.
3. `closed` is terminal (`409 Conflict` on outbound transitions).
4. `role` values (`owner`, `agent`, `requester`) are preserved without driving permissions because their semantics are undefined in `data-dictionary.csv`.
5. `POST /api/reset` is strictly a local testing utility for reproducibility and is not a production endpoint.
6. Persistence is local (`output/api-applications.json` for the API, `localStorage` for offline fallback); no external database, paid API, real PII, or production credentials are used.
