# Candidate and recruiter workflow

## Scope
A simulated recruitment portal workflow designed from the supplied fictional practice data. The source has 24 records and five fields. No real candidate personal data is present.

## State model
The supplied `status` values are `open`, `pending`, and `closed`. They are retained without renaming in the input/output dataset. For the designed workflow, they mean:
- `open`: application is active and available for recruiter action.
- `pending`: application is awaiting review or a decision.
- `closed`: application is terminal and cannot be changed through this workflow.

Candidate-facing conceptual states:
`draft -> submitted -> awaiting_review -> decision_recorded -> closed`
The source dataset does not contain candidate identity, resume, job title, shortlist/reject decision, or a separate candidate status. Those are conceptual future states, not inferred data.

## Transition permissions
| Actor | Allowed action | From | To | Rule |
|---|---|---|---|---|
| Candidate (conceptual) | Submit application | draft | pending | Required fields must validate |
| Candidate (conceptual) | View own application | any known state | no change | Own record only |
| Candidate (conceptual) | Withdraw request | open/pending | closed | Requires recruiter confirmation in this simulation |
| Recruiter | Start/reopen review | open | pending | Recruiter only |
| Recruiter | Return to active queue | pending | open | Recruiter only |
| Recruiter | Close application | open/pending | closed | Recruiter only |
| Viewer | Read application | any | no change | Read-only; no transitions |
| Any actor | Change closed application | closed | any other | Denied |

## Supplied role fields
`role` contains `owner`, `agent`, and `requester`; the data dictionary calls these fictional practice values but does not define their business meaning. Therefore the implementation preserves them and does not grant permissions based on them. `reviewer_role` is used for permission checks: `recruiter` may transition; `viewer` is read-only.

## Transition rules implemented
- Only `recruiter` may change status.
- Allowed transitions: `open -> pending`, `pending -> open`, `open -> closed`, `pending -> closed`.
- Same-state updates are idempotent and accepted for a recruiter.
- `closed` is terminal.
- Unknown statuses, roles, IDs, missing fields, duplicate IDs, and malformed IDs are rejected.
- Viewer transition attempts are rejected.

## Workflow diagram
```mermaid
flowchart TD
  A[Candidate creates draft] --> B{Required fields valid?}
  B -- No --> A
  B -- Yes --> C[Submit application: pending]
  C --> D[Recruiter review]
  D --> E{Decision / next action}
  E -- Continue review --> F[open]
  F --> D
  E -- Await decision --> C
  E -- Close --> G[closed]
  H[Viewer] -. read-only .-> D
  G --> I[Terminal state]
```
