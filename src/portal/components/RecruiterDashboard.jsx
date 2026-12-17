import React from 'react'
import {
  Briefcase,
  Clock,
  CheckCircle2,
  Lock,
  ArrowRight,
  AlertTriangle,
  History,
} from 'lucide-react'
import { StatusBadge, ReviewerBadge, DateValueBadge } from './StatusBadge'
import { ALLOWED_TRANSITIONS } from '../workflowEngine'

export function RecruiterDashboard({
  applications,
  actorRole,
  auditLog,
  onTransition,
  onSelectApplication,
  onNavigate,
}) {
  const total = applications.length
  const openCount = applications.filter((a) => a.status === 'open').length
  const pendingCount = applications.filter((a) => a.status === 'pending').length
  const closedCount = applications.filter((a) => a.status === 'closed').length

  const actionQueue = applications.filter((a) => a.status !== 'closed')

  const stats = [
    {
      label: 'Total Applications',
      value: total,
      sub: 'Supplied synthetic dataset',
      icon: Briefcase,
      color: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Open Queue',
      value: openCount,
      sub: 'Active for recruiter action',
      icon: CheckCircle2,
      color: 'text-emerald-700 bg-emerald-100',
    },
    {
      label: 'Pending Review',
      value: pendingCount,
      sub: 'Awaiting review / decision',
      icon: Clock,
      color: 'text-amber-700 bg-amber-100',
    },
    {
      label: 'Closed (Terminal)',
      value: closedCount,
      sub: 'Immutable terminal state',
      icon: Lock,
      color: 'text-slate-600 bg-slate-200/70',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Recruiter Review Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Manage application status transitions (<code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">open</code>,{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">pending</code>,{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">closed</code>) with role-based permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('applications')}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition shadow-xs"
        >
          View All Applications
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {actorRole === 'viewer' && (
        <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-indigo-600 mt-0.5" />
          <div>
            <div className="font-semibold">Viewer Mode Active (Read-Only)</div>
            <p className="text-xs text-indigo-800 mt-0.5">
              You are viewing the dashboard as <code className="font-mono">viewer</code>. Status transitions are disabled and any attempted transition will be rejected by the permission guard. Switch to <strong>Recruiter</strong> in the sidebar to perform reviews.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {stat.label}
                </span>
                <span className={`rounded-lg p-2 ${stat.color}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                {stat.value}
              </div>
              <div className="mt-1 text-xs text-slate-500">{stat.sub}</div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Active Review Queue
              </h2>
              <p className="text-xs text-slate-500">
                {actionQueue.length} non-closed applications eligible for recruiter workflow transitions
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 whitespace-nowrap">Application ID</th>
                  <th className="px-2.5 py-2.5 whitespace-nowrap">Status</th>
                  <th className="px-2.5 py-2.5 whitespace-nowrap">Role / Reviewer</th>
                  <th className="px-2.5 py-2.5 whitespace-nowrap">Submitted Date</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {actionQueue.slice(0, 8).map((app) => {
                  const nextStates = ALLOWED_TRANSITIONS[app.status] || []
                  return (
                    <tr
                      key={app.application_id}
                      className="hover:bg-slate-50/80 transition"
                    >
                      <td className="px-3 py-2.5 font-mono text-xs font-semibold whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectApplication(app.application_id)}
                          className="text-teal-700 hover:text-teal-900 hover:underline"
                        >
                          {app.application_id}
                        </button>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-600 capitalize">
                            {app.role}
                          </span>
                          <ReviewerBadge role={app.reviewer_role} />
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <DateValueBadge value={app.submitted_date} />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {nextStates.map((target) => (
                            <button
                              key={target}
                              type="button"
                              onClick={() =>
                                onTransition(app.application_id, target)
                              }
                              className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition ${
                                actorRole === 'recruiter'
                                  ? target === 'closed'
                                    ? 'bg-slate-800 text-white hover:bg-slate-900'
                                    : 'bg-teal-600 text-white hover:bg-teal-700'
                                  : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-700'
                              }`}
                              title={
                                actorRole === 'recruiter'
                                  ? `Transition ${app.status} -> ${target}`
                                  : 'Click to verify viewer permission denial'
                              }
                            >
                              → {target}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {actionQueue.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-slate-500"
                    >
                      All applications are currently closed.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">
              Recent Workflow Audit
            </h2>
          </div>
          <div className="flex-1 p-4 space-y-3 max-h-[420px] overflow-y-auto">
            {auditLog.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No transitions recorded yet. Trigger a status update as Recruiter or test a Viewer permission check to record audit evidence.
              </div>
            ) : (
              auditLog.slice(0, 12).map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-lg border p-3 text-xs ${
                    entry.ok
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between font-medium">
                    <span className="font-mono text-slate-900">
                      {entry.application_id}
                    </span>
                    <span
                      className={
                        entry.ok ? 'text-emerald-700' : 'text-rose-700'
                      }
                    >
                      {entry.ok ? 'ACCEPTED' : 'DENIED'}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-700">{entry.message}</div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    Actor: <span className="font-medium">{entry.actor}</span> ·{' '}
                    {entry.timestamp}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
