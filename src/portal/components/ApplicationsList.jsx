import React, { useState, useMemo } from 'react'
import { Search, Download, ArrowUpRight, Filter } from 'lucide-react'
import { StatusBadge, ReviewerBadge, DateValueBadge } from './StatusBadge'
import { exportApplicationsToCsv } from '../dataLoader'
import { ALLOWED_TRANSITIONS } from '../workflowEngine'

export function ApplicationsList({
  applications,
  actorRole,
  onTransition,
  onSelectApplication,
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [reviewerFilter, setReviewerFilter] = useState('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesSearch =
        !q ||
        app.application_id.toLowerCase().includes(q) ||
        app.submitted_date.toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === 'all' || app.status === statusFilter
      const matchesRole = roleFilter === 'all' || app.role === roleFilter
      const matchesReviewer =
        reviewerFilter === 'all' || app.reviewer_role === reviewerFilter
      return matchesSearch && matchesStatus && matchesRole && matchesReviewer
    })
  }, [applications, search, statusFilter, roleFilter, reviewerFilter])

  const handleExport = () => {
    const csv = exportApplicationsToCsv(filtered)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'applications-export.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Applications Directory
          </h1>
          <p className="text-sm text-slate-600">
            Showing {filtered.length} of {applications.length} applications. Original placeholder dates are preserved and flagged.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
        >
          <Download className="h-3.5 w-3.5" />
          Export Filtered CSV
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID or date..."
              aria-label="Search applications"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            >
              <option value="all">All Statuses</option>
              <option value="open">open</option>
              <option value="pending">pending</option>
              <option value="closed">closed</option>
            </select>
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="all">All Source Roles</option>
            <option value="owner">owner</option>
            <option value="agent">agent</option>
            <option value="requester">requester</option>
          </select>

          <select
            value={reviewerFilter}
            onChange={(e) => setReviewerFilter(e.target.value)}
            aria-label="Filter by reviewer role"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
          >
            <option value="all">All Reviewer Roles</option>
            <option value="recruiter">recruiter</option>
            <option value="viewer">viewer</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reviewer Role</th>
                <th className="px-4 py-3">Submitted Date</th>
                <th className="px-4 py-3 text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((app) => {
                const nextStates = ALLOWED_TRANSITIONS[app.status] || []
                return (
                  <tr
                    key={app.application_id}
                    className="hover:bg-slate-50/80 transition"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => onSelectApplication(app.application_id)}
                        className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 hover:underline"
                      >
                        {app.application_id}
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 capitalize">
                      {app.role}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3">
                      <ReviewerBadge role={app.reviewer_role} />
                    </td>
                    <td className="px-4 py-3">
                      <DateValueBadge value={app.submitted_date} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {nextStates.length === 0 ? (
                          <span className="text-[11px] font-medium text-slate-400">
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
                              className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                                actorRole === 'recruiter'
                                  ? target === 'closed'
                                    ? 'bg-slate-800 text-white hover:bg-slate-900'
                                    : 'bg-teal-600 text-white hover:bg-teal-700'
                                  : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-700'
                              }`}
                            >
                              → {target}
                            </button>
                          ))
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectApplication(app.application_id)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No applications match your current search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
