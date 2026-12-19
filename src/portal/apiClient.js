const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

async function parseJsonResponse(res) {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message =
      data.error ||
      (Array.isArray(data.details) ? data.details.join(', ') : null) ||
      `HTTP ${res.status}`
    const err = new Error(message)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export async function fetchApplications(filters = {}) {
  const params = new URLSearchParams()
  if (filters.status && filters.status !== 'all') {
    params.set('status', filters.status)
  }
  if (filters.role && filters.role !== 'all') {
    params.set('role', filters.role)
  }
  if (filters.reviewer_role && filters.reviewer_role !== 'all') {
    params.set('reviewer_role', filters.reviewer_role)
  }
  if (filters.search && filters.search.trim()) {
    params.set('search', filters.search.trim())
  }

  const query = params.toString()
  const url = `${API_BASE}/applications${query ? `?${query}` : ''}`
  const res = await fetch(url)
  return parseJsonResponse(res)
}

export async function createApplicationApi(payload) {
  const res = await fetch(`${API_BASE}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res)
}

export async function updateApplicationStatusApi(id, status, actorRole) {
  const res = await fetch(
    `${API_BASE}/applications/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-actor-role': actorRole,
      },
      body: JSON.stringify({ status, actor_role: actorRole }),
    }
  )
  return parseJsonResponse(res)
}

export async function resetApplicationsApi() {
  const res = await fetch(`${API_BASE}/reset`, {
    method: 'POST',
  })
  return parseJsonResponse(res)
}
