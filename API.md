# Recruitment Portal REST API Documentation (Task 02)

Base URL (local): `http://localhost:3001`

All endpoints operate on the 5-field synthetic application schema defined in `schema.json` (`application_id`, `role`, `status`, `submitted_date`, `reviewer_role`). Working state is persisted locally in `output/api-applications.json` without modifying the original supplied files in `data/` or `Task 2/`.

---

## Endpoints

### 1. `GET /api/health`
Returns service health and the current count of stored applications.

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "service": "recruitment-portal-api",
  "records": 24
}
```

---

### 2. `GET /api/applications`
Lists all applications. Supports optional query filters:
- `status`: `open` | `pending` | `closed`
- `role`: `owner` | `agent` | `requester`
- `reviewer_role`: `recruiter` | `viewer`
- `search`: case-insensitive substring match against `application_id` or `submitted_date`

**Response (`200 OK`):**
```json
{
  "count": 24,
  "records": [
    {
      "application_id": "APPLICATION-0001",
      "role": "owner",
      "status": "pending",
      "submitted_date": "Submitted Date 1",
      "reviewer_role": "recruiter"
    }
  ],
  "note": "Synthetic practice dataset; placeholder submitted_date values are preserved as supplied."
}
```

---

### 3. `GET /api/applications/:id`
Retrieves a single application by `application_id`.

- **Response (`200 OK`):** `{ "record": { ... }, "warnings": ["submitted_date_not_iso_placeholder_preserved"] }`
- **Response (`404 Not Found`):** `{ "error": "Application not found", "application_id": "APPLICATION-9999" }`

---

### 4. `POST /api/applications`
Creates a new synthetic application after validating all 5 required fields against `schema.json` and checking for duplicate IDs.

**Request Body:**
```json
{
  "application_id": "APPLICATION-0025",
  "role": "requester",
  "status": "pending",
  "submitted_date": "2026-12-19",
  "reviewer_role": "recruiter"
}
```

**Responses:**
- `201 Created`: `{ "message": "Application created", "record": { ... }, "warnings": [] }`
- `400 Bad Request`: Empty/missing payload, invalid `application_id` (`^APPLICATION-[0-9]{4}$`), or unknown enum (`role`, `status`, `reviewer_role`).
- `409 Conflict`: `{ "error": "Duplicate application_id", "details": ["duplicate_application_id"] }`

---

### 5. `PATCH /api/applications/:id/status`
Updates an application's `status` while enforcing Task 01 role permissions and state transitions.

**Headers / Actor Role:**
- Pass `x-actor-role: recruiter` (or `viewer`), or include `"actor_role": "recruiter"` in the JSON body. Defaults to `"viewer"` (read-only) if omitted.
- **Note:** `recruiter` and `viewer` permissions are **simulated** for this local workflow exercise and do **not** represent production authentication or authorization.

**Request Body:**
```json
{
  "status": "open"
}
```

**Rules:**
- Only `recruiter` may change status (`viewer` receives `403 Forbidden`).
- Allowed transitions: `open -> pending`, `pending -> open`, `open -> closed`, `pending -> closed`, plus idempotent same-state updates.
- `closed` is terminal (`409 Conflict` if a transition out of `closed` is attempted).
- Unknown `status` values receive `400 Bad Request`.

**Responses:**
- `200 OK`: `{ "message": "ACCEPTED: pending->open", "actor_role": "recruiter", "record": { ... } }`
- `400 Bad Request`: Missing or unknown `status`.
- `403 Forbidden`: `{ "error": "DENIED: only recruiter can change status", ... }`
- `404 Not Found`: Application ID does not exist.
- `409 Conflict`: `{ "error": "DENIED: transition closed->open not allowed", ... }`

---

### 6. `POST /api/reset` *(Local Testing Utility Only)*
Resets `output/api-applications.json` back to the baseline 24 supplied synthetic records (`200 OK`).
> **Note:** `POST /api/reset` is strictly a **local testing and reproducibility utility** for this simulated project and is **not** a production endpoint.
