import React, { useState, useEffect, useCallback } from 'react'
import { Menu, CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { Sidebar } from './portal/components/Sidebar'
import { RecruiterDashboard } from './portal/components/RecruiterDashboard'
import { CandidateDashboard } from './portal/components/CandidateDashboard'
import { ApplicationsList } from './portal/components/ApplicationsList'
import { ApplicationDetail } from './portal/components/ApplicationDetail'
import { ValidationView } from './portal/components/ValidationView'
import {
  getInitialApplications,
  loadApplications,
  saveApplications,
  loadAuditLog,
  saveAuditLog,
  STORAGE_KEYS,
} from './portal/dataLoader'
import { attemptTransition } from './portal/workflowEngine'
import {
  fetchApplications,
  createApplicationApi,
  updateApplicationStatusApi,
  resetApplicationsApi,
} from './portal/apiClient'

export default function App() {
  const [applications, setApplications] = useState(() => loadApplications())
  const [auditLog, setAuditLog] = useState(() => loadAuditLog())
  const [actorRole, setActorRole] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const actorParam = params.get('actor')
      if (actorParam === 'recruiter' || actorParam === 'viewer') {
        return actorParam
      }
      return localStorage.getItem(STORAGE_KEYS.ACTOR_ROLE) || 'recruiter'
    } catch {
      return 'recruiter'
    }
  })
  const [activeView, setActiveView] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const v = params.get('view')
    return ['recruiter', 'candidate', 'applications', 'validation'].includes(v)
      ? v
      : 'recruiter'
  })
  const [selectedAppId, setSelectedAppId] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('app') || null
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [apiMode, setApiMode] = useState('offline')
  const [apiError, setApiError] = useState(null)
  const [isSyncing, setIsSyncing] = useState(false)

  const syncFromApi = useCallback(async () => {
    setIsSyncing(true)
    try {
      const data = await fetchApplications()
      if (Array.isArray(data.records)) {
        setApplications(data.records)
        setApiMode('connected')
        setApiError(null)
      }
    } catch (err) {
      setApiMode('offline')
      setApiError(err.message || 'Task 02 API unavailable')
    } finally {
      setIsSyncing(false)
    }
  }, [])

  useEffect(() => {
    syncFromApi()
  }, [syncFromApi])

  useEffect(() => {
    saveApplications(applications)
  }, [applications])

  useEffect(() => {
    saveAuditLog(auditLog)
  }, [auditLog])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTOR_ROLE, actorRole)
    } catch {
      // Ignore storage errors
    }
  }, [actorRole])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  const handleTransition = async (applicationId, newStatus) => {
    const target = applications.find((a) => a.application_id === applicationId)
    if (!target) return

    if (apiMode === 'connected') {
      try {
        const res = await updateApplicationStatusApi(
          applicationId,
          newStatus,
          actorRole
        )
        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          application_id: applicationId,
          actor: actorRole,
          from: target.status,
          to: newStatus,
          ok: true,
          message: res.message || `ACCEPTED: ${target.status}->${newStatus}`,
          timestamp: new Date().toLocaleTimeString(),
        }
        setAuditLog((prev) => [entry, ...prev])
        await syncFromApi()
        setToast({
          ok: true,
          text: `${applicationId}: ${entry.message}`,
        })
      } catch (err) {
        const errMsg = err.message || 'Transition denied'
        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          application_id: applicationId,
          actor: actorRole,
          from: target.status,
          to: newStatus,
          ok: false,
          message: errMsg,
          timestamp: new Date().toLocaleTimeString(),
        }
        setAuditLog((prev) => [entry, ...prev])
        setToast({
          ok: false,
          text: `${applicationId}: ${errMsg}`,
        })
      }
      return
    }

    const result = attemptTransition(target, actorRole, newStatus)
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      application_id: applicationId,
      actor: actorRole,
      from: target.status,
      to: newStatus,
      ok: result.ok,
      message: result.message,
      timestamp: new Date().toLocaleTimeString(),
    }

    setAuditLog((prev) => [entry, ...prev])

    if (result.ok && !result.noOp) {
      setApplications((prev) =>
        prev.map((app) =>
          app.application_id === applicationId
            ? { ...app, status: newStatus }
            : app
        )
      )
    }

    setToast({
      ok: result.ok,
      text: `${applicationId}: ${result.message}`,
    })
  }

  const handleAddApplication = async (newRecord) => {
    if (apiMode === 'connected') {
      try {
        await createApplicationApi(newRecord)
        await syncFromApi()
        setAuditLog((prev) => [
          {
            id: `${Date.now()}-create`,
            application_id: newRecord.application_id,
            actor: 'candidate (simulated)',
            from: 'draft',
            to: newRecord.status,
            ok: true,
            message: `ACCEPTED: created application with status ${newRecord.status}`,
            timestamp: new Date().toLocaleTimeString(),
          },
          ...prev,
        ])
        setToast({
          ok: true,
          text: `Created ${newRecord.application_id} (${newRecord.status}) via API`,
        })
      } catch (err) {
        setToast({
          ok: false,
          text: `${newRecord.application_id}: ${err.message}`,
        })
      }
      return
    }

    setApplications((prev) => [newRecord, ...prev])
    setAuditLog((prev) => [
      {
        id: `${Date.now()}-create`,
        application_id: newRecord.application_id,
        actor: 'candidate (simulated)',
        from: 'draft',
        to: newRecord.status,
        ok: true,
        message: `ACCEPTED: created application with status ${newRecord.status}`,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ])
    setToast({
      ok: true,
      text: `Created ${newRecord.application_id} (${newRecord.status})`,
    })
  }

  const handleResetData = async () => {
    if (apiMode === 'connected') {
      try {
        await resetApplicationsApi()
        await syncFromApi()
        setAuditLog([])
        setSelectedAppId(null)
        setToast({
          ok: true,
          text: 'Reset API store to original 24 supplied synthetic records.',
        })
        return
      } catch {
        // Fallback to local reset
      }
    }

    const fresh = getInitialApplications()
    setApplications(fresh)
    setAuditLog([])
    setSelectedAppId(null)
    setToast({
      ok: true,
      text: 'Reset to original 24 supplied synthetic records.',
    })
  }

  const handleSelectApplication = (id) => {
    setSelectedAppId(id)
  }

  const handleNavigate = (view) => {
    setSelectedAppId(null)
    setActiveView(view)
  }

  const selectedApplication = selectedAppId
    ? applications.find((a) => a.application_id === selectedAppId)
    : null

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        actorRole={actorRole}
        onActorChange={setActorRole}
        onResetData={handleResetData}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 backdrop-blur-xs px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs font-medium text-slate-500">
              Swynex Full-Stack Internship ·{' '}
              <span className="text-slate-800 font-semibold">
                {selectedAppId
                  ? `Application Detail (${selectedAppId})`
                  : activeView === 'recruiter'
                  ? 'Recruiter Dashboard'
                  : activeView === 'candidate'
                  ? 'Candidate Portal'
                  : activeView === 'applications'
                  ? 'Applications'
                  : 'Validation & Schema'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="hidden sm:inline text-slate-500">Actor:</span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                actorRole === 'recruiter'
                  ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-600/20'
                  : 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600/20'
              }`}
            >
              {actorRole}
            </span>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 max-w-sm">
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
                toast.ok
                  ? 'border-emerald-200 bg-white text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {toast.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              )}
              <span className="flex-1">{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {selectedAppId ? (
            <ApplicationDetail
              application={selectedApplication}
              actorRole={actorRole}
              auditLog={auditLog}
              onBack={() => setSelectedAppId(null)}
              onTransition={handleTransition}
            />
          ) : activeView === 'recruiter' ? (
            <RecruiterDashboard
              applications={applications}
              actorRole={actorRole}
              auditLog={auditLog}
              apiMode={apiMode}
              apiError={apiError}
              isSyncing={isSyncing}
              onRetryApi={syncFromApi}
              onTransition={handleTransition}
              onSelectApplication={handleSelectApplication}
              onNavigate={handleNavigate}
            />
          ) : activeView === 'candidate' ? (
            <CandidateDashboard
              applications={applications}
              actorRole={actorRole}
              onAddApplication={handleAddApplication}
              onTransition={handleTransition}
              onSelectApplication={handleSelectApplication}
            />
          ) : activeView === 'applications' ? (
            <ApplicationsList
              applications={applications}
              actorRole={actorRole}
              onTransition={handleTransition}
              onSelectApplication={handleSelectApplication}
            />
          ) : (
            <ValidationView />
          )}
        </main>
      </div>
    </div>
  )
}
