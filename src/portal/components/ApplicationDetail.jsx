import React from 'react'
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  History,
} from 'lucide-react'
import { StatusBadge, ReviewerBadge, DateValueBadge } from './StatusBadge'
import {
  ALLOWED_TRANSITIONS,
  CONCEPTUAL_CANDIDATE_STATES,
  mapToConceptualCandidateState,
  validateRecord,
} from '../workflowEngine'

export function ApplicationDetail({
  application,
  actorRole,
  auditLog,
  onBack,
  onTransition,
}) {
  if (!application) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">Application not found.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Applications
        </button>
      </div>
    )
  }

  const validation = validateRecord(application, null)
  const nextStates = ALLOWED_TRANSITIONS[application.status] || []
  const conceptualKey = mapToConceptualCandidateState(application.status)
  const appAudit = auditLog.filter(
    (entry) => entry.application_id === application.application_id
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold font-mono tracking-tight text-slate-900">
                {application.application_id}
              </h1>
              <StatusBadge status={application.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Application Detail & Workflow State Inspection
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Supplied Record Fields (5-Field Schema)
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                <dt className="text-slate-500 font-medium">application_id</dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900">
                  {application.application_id}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                <dt className="text-slate-500 font-medium">
                  role (preserved label)
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 capitalize">
                  {application.role}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                <dt className="text-slate-500 font-medium">status</dt>
                <dd className="mt-1">
                  <StatusBadge status={application.status} />
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                <dt className="text-slate-500 font-medium">reviewer_role</dt>
                <dd className="mt-1">
                  <ReviewerBadge role={application.reviewer_role} />
                </dd>
              </div>
              <div className="sm:col-span-2 rounded-lg bg-slate-50 p-3 border border-slate-100">
                <dt className="text-slate-500 font-medium">submitted_date</dt>
                <dd className="mt-1">
                  <DateValueBadge value={application.submitted_date} />
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
              {validation.valid ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-slate-800">
                  Schema Validation: {validation.valid ? 'PASS' : 'FAIL'}
                </span>
                {validation.warnings.length > 0 && (
                  <p className="text-amber-800 mt-0.5">
                    Flagged warning: <code className="font-mono">{validation.warnings.join(', ')}</code> — original placeholder string preserved without fabrication.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Conceptual Candidate State Mapping
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {CONCEPTUAL_CANDIDATE_STATES.map((s) => {
                const active = s.key === conceptualKey
                return (
                  <div
                    key={s.key}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      active
                        ? 'border-teal-600 bg-teal-50 text-teal-900 font-semibold'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    {s.label}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              Recruiter Review Controls
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Current active actor:{' '}
              <strong className="text-slate-800">{actorRole}</strong>
            </p>

            {application.status === 'closed' ? (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Terminal State Reached</div>
                  <p className="mt-0.5 text-slate-600">
                    <code className="font-mono">closed</code> is terminal and cannot be transitioned to another state.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {nextStates.map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() =>
                      onTransition(application.application_id, target)
                    }
                    className={`w-full rounded-lg px-3.5 py-2.5 text-xs font-semibold transition flex items-center justify-between ${
                      actorRole === 'recruiter'
                        ? target === 'closed'
                          ? 'bg-slate-800 text-white hover:bg-slate-900'
                          : 'bg-teal-700 text-white hover:bg-teal-800'
                        : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700 border border-slate-200'
                    }`}
                  >
                    <span>
                      Transition {application.status} → {target}
                    </span>
                    <span className="text-[11px] opacity-85">
                      {actorRole === 'recruiter' ? 'Execute' : 'Test Guard'}
                    </span>
                  </button>
                ))}
                {actorRole === 'viewer' && (
                  <p className="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg p-2.5">
                    Viewer is read-only. Clicking a transition button demonstrates the permission guard denying the action.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <History className="h-4 w-4 text-slate-500" />
              Record Audit History
            </h2>
            {appAudit.length === 0 ? (
              <p className="text-xs text-slate-500">
                No transitions logged for {application.application_id} yet.
              </p>
            ) : (
              <div className="space-y-2">
                {appAudit.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      entry.ok
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-rose-200 bg-rose-50/50'
                    }`}
                  >
                    <div className="font-semibold">
                      {entry.ok ? 'ACCEPTED' : 'DENIED'} · {entry.actor}
                    </div>
                    <div className="text-slate-700 mt-0.5">{entry.message}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {entry.timestamp}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
