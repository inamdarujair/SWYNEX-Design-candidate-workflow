import mockInputData from '../../data/mock-input.json'

export const STORAGE_KEYS = {
  APPLICATIONS: 'swynex_recruitment_applications_v1',
  AUDIT_LOG: 'swynex_recruitment_audit_v1',
  ACTOR_ROLE: 'swynex_recruitment_actor_v1',
}

export const ORIGINAL_APPLICATION_IDS = new Set(
  mockInputData.map((item) => item.application_id)
)

export function isOriginalSourceRecord(applicationId) {
  return ORIGINAL_APPLICATION_IDS.has(applicationId)
}

export function getInitialApplications() {
  return mockInputData.map((item) => ({ ...item }))
}

export function loadApplications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.APPLICATIONS)
    if (!raw) return getInitialApplications()
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
    }
  } catch {
    // Fallback to initial supplied dataset
  }
  return getInitialApplications()
}

export function saveApplications(applications) {
  try {
    localStorage.setItem(
      STORAGE_KEYS.APPLICATIONS,
      JSON.stringify(applications)
    )
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAuditLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT_LOG)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveAuditLog(entries) {
  try {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOG, JSON.stringify(entries))
  } catch {
    // Ignore storage quota errors
  }
}

export function exportApplicationsToCsv(applications) {
  const headers = [
    'application_id',
    'role',
    'status',
    'submitted_date',
    'reviewer_role',
  ]
  const escapeCsv = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }
  const lines = [
    headers.join(','),
    ...applications.map((row) =>
      headers.map((h) => escapeCsv(row[h])).join(',')
    ),
  ]
  return lines.join('\n')
}
