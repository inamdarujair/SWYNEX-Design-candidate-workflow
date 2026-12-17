import React, { useState, useMemo } from 'react'
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Info,
  ArrowRight,
  Search,
} from 'lucide-react'
import {
  CONCEPTUAL_CANDIDATE_STATES,
  VALID_ROLES,
  VALID_REVIEWERS,
  mapToConceptualCandidateState,
  validateRecord,
} from '../workflowEngine'
import { StatusBadge, DateValueBadge } from './StatusBadge'

export function CandidateDashboard({
  applications,
  actorRole,
  onAddApplication,
  onTransition,
  onSelectApplication,
}) {
  const suggestedId = useMemo(() => {
    const nums = applications
      .map((a) => {
        const m = /^APPLICATION-(\d{4})$/.exec(a.application_id)
        return m ? parseInt(m[1], 10) : 0
      })
      .filter((n) => n > 0)
    const nextNum = (nums.length ? Math.max(...nums) : 24) + 1
    return `APPLICATION-${String(nextNum).padStart(4, '0')}`
  }, [applications])

  const [formData, setFormData] = useState({
    application_id: suggestedId,
    role: 'requester',
    status: 'pending',
    submitted_date: new Date().toISOString().slice(0, 10),
    reviewer_role: 'recruiter',
  })
  const [formFeedback, setFormFeedback] = useState(null)
  const [trackId, setTrackId] = useState(
    applications[0]?.application_id || 'APPLICATION-0001'
  )

  const trackedApp =
    applications.find((a) => a.application_id === trackId) || applications[0]
  const conceptualKey = trackedApp
    ? mapToConceptualCandidateState(trackedApp.status)
    : 'draft'

  const handleSubmit = (e) => {
    e.preventDefault()
    const existingIds = new Set(applications.map((a) => a.application_id))
    const validation = validateRecord(formData, existingIds)
    if (!validation.valid) {
      setFormFeedback({
        ok: false,
        message: `Validation failed: ${validation.errors.join(', ')}`,
      })
      return
    }
    onAddApplication({ ...formData })
    setFormFeedback({
      ok: true,
      message: `Submitted ${formData.application_id} (${formData.status}) and persisted to local storage.`,
      warnings: validation.warnings,
    })
    const nextNum =
      parseInt(formData.application_id.replace('APPLICATION-', ''), 10) + 1
    setFormData((prev) => ({
      ...prev,
      application_id: `APPLICATION-${String(nextNum).padStart(4, '0')}`,
    }))
    setTrackId(formData.application_id)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Candidate Workflow Portal
        </h1>
        <p className="text-sm text-slate-600">
          Submit schema-compliant synthetic applications and track conceptual candidate states mapped from source statuses.
        </p>
      </div>

      <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" />
        <div className="text-xs text-teal-900 leading-relaxed">
          <strong>Conceptual Workflow Alignment:</strong> Per{' '}
          <code className="font-mono bg-white/80 px-1 rounded">workflow.md</code>,
          candidate states (<code className="font-mono">draft → submitted → awaiting_review → decision_recorded → closed</code>) are conceptual lifecycle stages. The supplied CSV/JSON contains only 5 fields and no candidate PII, resume, or job title.
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">
          Conceptual Candidate Lifecycle
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {CONCEPTUAL_CANDIDATE_STATES.map((stage, idx) => {
            const isCurrent = stage.key === conceptualKey
            return (
              <div
                key={stage.key}
                className={`relative rounded-lg border p-3 transition ${
                  isCurrent
                    ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>Stage {idx + 1}</span>
                  {isCurrent && (
                    <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] text-white">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {stage.label}
                </div>
                <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                  {stage.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900">
            Submit New Synthetic Application
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Validated strictly against <code className="font-mono">schema.json</code> before acceptance.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Application ID
                </label>
                <input
                  type="text"
                  value={formData.application_id}
                  onChange={(e) =>
                    setFormData({ ...formData, application_id: e.target.value })
                  }
                  placeholder="APPLICATION-0025"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Role (Source Enum)
                </label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  {VALID_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  <option value="pending">pending (awaiting review)</option>
                  <option value="open">open (active queue)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reviewer Role
                </label>
                <select
                  value={formData.reviewer_role}
                  onChange={(e) =>
                    setFormData({ ...formData, reviewer_role: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  {VALID_REVIEWERS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Submitted Date (ISO or Placeholder)
              </label>
              <input
                type="text"
                value={formData.submitted_date}
                onChange={(e) =>
                  setFormData({ ...formData, submitted_date: e.target.value })
                }
                placeholder="YYYY-MM-DD"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            {formFeedback && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  formFeedback.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {formFeedback.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <div>{formFeedback.message}</div>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition shadow-xs"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Application
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Candidate Status Tracker
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select an application ID to inspect its current status and conceptual stage.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Application
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <select
                  value={trackedApp?.application_id || ''}
                  onChange={(e) => setTrackId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 font-mono text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  {applications.map((app) => (
                    <option key={app.application_id} value={app.application_id}>
                      {app.application_id} — {app.status} ({app.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {trackedApp && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-900">
                    {trackedApp.application_id}
                  </span>
                  <StatusBadge status={trackedApp.status} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-slate-600">
                  <div>
                    <span className="text-slate-400">Role:</span>{' '}
                    <span className="font-medium text-slate-800 capitalize">
                      {trackedApp.role}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Reviewer:</span>{' '}
                    <span className="font-medium text-slate-800 capitalize">
                      {trackedApp.reviewer_role}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Submitted:</span>{' '}
                    <DateValueBadge value={trackedApp.submitted_date} />
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Conceptual Stage:</span>{' '}
                    <span className="font-mono font-medium text-teal-800">
                      {conceptualKey}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {trackedApp && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onSelectApplication(trackedApp.application_id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
              >
                Open Full Detail
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              {trackedApp.status !== 'closed' && (
                <button
                  type="button"
                  onClick={() =>
                    onTransition(trackedApp.application_id, 'closed')
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    actorRole === 'recruiter'
                      ? 'bg-slate-800 text-white hover:bg-slate-900'
                      : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-700'
                  }`}
                >
                  Request Withdrawal (Close)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
