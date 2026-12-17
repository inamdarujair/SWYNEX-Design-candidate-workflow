import React from 'react'
import {
  LayoutDashboard,
  UserCheck,
  FileSpreadsheet,
  ShieldAlert,
  RotateCcw,
  Shield,
  Eye,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'recruiter', label: 'Recruiter Dashboard', icon: LayoutDashboard },
  { id: 'candidate', label: 'Candidate Portal', icon: UserCheck },
  { id: 'applications', label: 'Applications', icon: FileSpreadsheet },
  { id: 'validation', label: 'Validation & Schema', icon: ShieldAlert },
]

export function Sidebar({
  activeView,
  onNavigate,
  actorRole,
  onActorChange,
  onResetData,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white font-bold text-sm shadow-xs">
              SR
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 leading-tight">
                Recruitment Portal
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Synthetic Workflow Demo
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-4 border-b border-slate-100 bg-slate-50/70">
          <label
            htmlFor="actor-role-select"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2"
          >
            Active Actor Role
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => onActorChange('recruiter')}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                actorRole === 'recruiter'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Recruiter
            </button>
            <button
              type="button"
              onClick={() => onActorChange('viewer')}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                actorRole === 'viewer'
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Viewer
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
            {actorRole === 'recruiter'
              ? 'Recruiter: may transition open ↔ pending and close applications.'
              : 'Viewer: strictly read-only. Status transitions are denied.'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id)
                  onCloseMobile()
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 border border-teal-200/70'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 ${
                    isActive ? 'text-teal-700' : 'text-slate-400'
                  }`}
                />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <button
            type="button"
            onClick={onResetData}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to 24 Source Records
          </button>
          <div className="rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500 border border-slate-200/70">
            Fictional training data only. No real PII, production accounts, or
            external APIs.
          </div>
        </div>
      </aside>
    </>
  )
}
