import React, { useState, useEffect, useMemo } from 'react'
import {
  Briefcase,
  Clock,
  CheckCircle2,
  Lock,
  ArrowRight,
  AlertTriangle,
  History,
  Search,
  RotateCcw,
  RefreshCw,
  Wifi,
  WifiOff,
  Inbox,
} from 'lucide-react'
import { StatusBadge, ReviewerBadge, DateValueBadge } from './StatusBadge'
import { ALLOWED_TRANSITIONS } from '../workflowEngine'
import { isOriginalSourceRecord } from '../dataLoader'
import { fetchApplications } from '../apiClient'

export function RecruiterDashboard({
  applications,
  actorRole,
  auditLog,
  apiMode = 'offline',
  apiError = null,
  isSyncing = false,
  onRetryApi,
  onTransition,
  onSelectApplication,
  onNavigate,
}) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [apiFilteredApps, setApiFilteredApps] = useState(null)
  const [filterLoading, setFilterLoading] = useState(false)
  const [filterError, setFilterError] = useState(null)

  const total = applications.length
  const openCount = applications.filter((a) => a.status === 'open').length
  const pendingCount = applications.filter((a) => a.status === 'pending').length
  const closedCount = applications.filter((a) => a.status === 'closed').length

  useEffect(() => {
    if (apiMode !== 'connected') {
      setApiFilteredApps(null)
      setFilterError(null)
      return
    }

    let cancelled = false
    setFilterLoading(true)
    setFilterError(null)

    fetchApplications({ status: statusFilter, search: searchQuery })
      .then((data) => {
        if (!cancelled) {
          setApiFilteredApps(Array.isArray(data.records) ? data.records : [])
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFilterError(err.message || 'Failed to filter via API')
          setApiFilteredApps(null)
        }
      })
      .finally(() => {
        if (!cancelled) setFilterLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [apiMode, statusFilter, searchQuery, applications])

  const localFilteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesStatus =
        statusFilter === 'all' || app.status === statusFilter
      const matchesSearch =
        !q ||
        app.application_id.toLowerCase().includes(q) ||
        String(app.submitted_date).toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [applications, statusFilter, searchQuery])

  const displayedApps =
    apiMode === 'connected' && apiFilteredApps !== null
      ? apiFilteredApps
      : localFilteredApps

  const hasActiveFilters = statusFilter !== 'all' || searchQuery.trim() !== ''

  const handleClearFilters = () => {
    setStatusFilter('all')
    setSearchQuery('')
  }

  const stats = [
    {
      key: 'all',
      label: 'Total Applications',
      value: total,
      sub: 'All synthetic records',
      icon: Briefcase,
      color: 'text-slate-700 bg-slate-100',
    },
    {
      key: 'open',
      label: 'Open Applications',
      value: openCount,
      sub: 'Active for recruiter action',
      icon: CheckCircle2,
      color: 'text-emerald-700 bg-emerald-100',
    },
    {
      key: 'pending',
      label: 'Pending Applications',
      value: pendingCount,
      sub: 'Awaiting review / decision',
      icon: Clock,
      color: 'text-amber-700 bg-amber-100',
    },
    {
      key: 'closed',
      label: 'Closed Applications',
      value: closedCount,
      sub: 'Immutable terminal state',
      icon: Lock,
      color: 'text-slate-600 bg-slate-200/70',
    },
  ]

  const filterTabs = [
    { id: 'all', label: 'All Applications', count: total },
    { id: 'open', label: 'Open', count: openCount },
    { id: 'pending', label: 'Pending', count: pendingCount },
    { id: 'closed', label: 'Closed', count: closedCount },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Recruiter Review Dashboard
            </h1>
            {apiMode === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                <Wifi className="h-3 w-3" />
                Live API Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-600/20">
                <WifiOff className="h-3 w-3" />
                Local Fallback Mode
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-0.5">
            Filter applications by status, inspect records, and manage permitted transitions (
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">open</code>,{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">pending</code>,{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">closed</code>).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          {apiMode !== 'connected' && onRetryApi && (
            <button
              type="button"
              onClick={onRetryApi}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
              />
              Connect API
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('applications')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition shadow-xs"
          >
            View All Applications
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {apiError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <span className="font-semibold">API Notice:</span> {apiError} —
            showing local synthetic dataset fallback.
          </div>
        </div>
      )}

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
          const isSelected = statusFilter === stat.key
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => setStatusFilter(stat.key)}
              className={`text-left rounded-xl border bg-white p-5 shadow-2xs transition ${
                isSelected
                  ? 'border-teal-600 ring-1 ring-teal-600/30'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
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
            </button>
          )
        })}
      </div>

      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden flex flex-col">
          <div className="border-b border-slate-200 p-4 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recruiter Review Queue
                </h2>
                <p className="text-xs text-slate-500">
                  Showing{' '}
                  <span className="font-semibold text-slate-800">
                    {displayedApps.length}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-slate-800">{total}</span>{' '}
                  applications
                  {filterLoading ? ' · Syncing with API…' : ''}
                </p>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear Filters
                </button>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                className="flex flex-wrap gap-1.5"
                role="tablist"
                aria-label="Filter applications by status"
              >
                {filterTabs.map((tab) => {
                  const active = statusFilter === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-teal-700 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                          active
                            ? 'bg-teal-800 text-teal-50'
                            : 'bg-white text-slate-600'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID or date..."
                  aria-label="Search dashboard applications"
                  className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                />
              </div>
            </div>

            {filterError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                API filter error: {filterError}
              </div>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 whitespace-nowrap">Application ID</th>
                  <th className="px-2.5 py-2.5 whitespace-nowrap">Status</th>
                  <th className="px-2.5 py-2.5 whitespace-nowrap">Role / Reviewer</th>
                  <th className="px-2.5 py-2.5 whitespace-nowrap">Submitted Date</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedApps.map((app) => {
                  const nextStates = ALLOWED_TRANSITIONS[app.status] || []
                  const isOriginal = isOriginalSourceRecord(app.application_id)
                  return (
                    <tr
                      key={app.application_id}
                      className="hover:bg-slate-50/80 transition"
                    >
                      <td className="px-3 py-2.5 font-mono text-xs font-semibold whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectApplication(app.application_id)}
                            className="text-teal-700 hover:text-teal-900 hover:underline"
                          >
                            {app.application_id}
                          </button>
                          {!isOriginal && (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-sans text-[10px] font-medium text-emerald-700 border border-emerald-200">
                              New
                            </span>
                          )}
                        </div>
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
                          {nextStates.length === 0 ? (
                            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500">
                              <Lock className="h-2.5 w-2.5" />
                              Terminal
                            </span>
                          ) : (
                            nextStates.map((target) => (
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
                            ))
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectApplication(app.application_id)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {displayedApps.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-slate-500">
                        <Inbox className="h-8 w-8 text-slate-300" />
                        <div className="text-sm font-semibold text-slate-700">
                          {applications.length === 0
                            ? 'No application records available'
                            : 'No matching applications found'}
                        </div>
                        <p className="text-xs text-slate-500">
                          {applications.length === 0
                            ? 'The dataset is currently empty. Reset to the 24 source records or submit a synthetic application.'
                            : 'Try adjusting your status filter or search query to see matching records.'}
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={handleClearFilters}
                            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset Filters
                          </button>
                        )}
                      </div>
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
          <div className="flex-1 p-4 space-y-3 max-h-[520px] overflow-y-auto">
            {auditLog.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No transitions recorded yet. Trigger a status update as Recruiter or test a Viewer permission check to record audit evidence.
              </div>
            ) : (
              auditLog.slice(0, 15).map((entry) => (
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
