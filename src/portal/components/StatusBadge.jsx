import React from 'react'
import { AlertTriangle, CheckCircle2, Clock, Lock, ShieldCheck, Eye } from 'lucide-react'
import { isIsoDate } from '../workflowEngine'

export function StatusBadge({ status }) {
  const styles = {
    open: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    closed: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  }

  const icons = {
    open: <CheckCircle2 className="h-3.5 w-3.5" />,
    pending: <Clock className="h-3.5 w-3.5" />,
    closed: <Lock className="h-3.5 w-3.5" />,
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset capitalize ${
        styles[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {icons[status]}
      {status}
    </span>
  )
}

export function ReviewerBadge({ role }) {
  const isRecruiter = role === 'recruiter'
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
        isRecruiter
          ? 'bg-teal-50 text-teal-800 border border-teal-200'
          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
      }`}
    >
      {isRecruiter ? (
        <ShieldCheck className="h-3 w-3" />
      ) : (
        <Eye className="h-3 w-3" />
      )}
      {role}
    </span>
  )
}

export function DateValueBadge({ value }) {
  const iso = isIsoDate(value)
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
      <span>{value}</span>
      {!iso && (
        <span
          title="Placeholder date preserved from source dataset (not ISO date/time)"
          className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200"
        >
          <AlertTriangle className="h-3 w-3 text-amber-600" />
          Placeholder
        </span>
      )}
    </span>
  )
}
