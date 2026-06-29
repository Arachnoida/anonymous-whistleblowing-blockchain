const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

function normalizeError(payload, fallback) {
  if (!payload) return fallback
  if (typeof payload === 'string') return payload
  if (payload.detail) {
    if (Array.isArray(payload.detail)) {
      return payload.detail.map((item) => item.msg || JSON.stringify(item)).join(', ')
    }
    return String(payload.detail)
  }
  if (payload.message) return String(payload.message)
  return fallback
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options)
  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    throw new Error(normalizeError(payload, `Request failed with status ${response.status}`))
  }

  return payload
}

function investigatorHeaders(token) {
  return {
    Authorization: `Bearer ${String(token || '').trim()}`,
    'Content-Type': 'application/json',
  }
}

export async function submitReport(form) {
  const formData = new FormData()
  formData.append('title', form.title)
  formData.append('category', form.category)
  formData.append('incident_location', form.incident_location || '')
  formData.append('incident_date', form.incident_date || '')
  formData.append('description', form.description)

  if (form.evidence) {
    formData.append('evidence', form.evidence)
  }

  return request('/api/reports', {
    method: 'POST',
    body: formData,
  })
}

export async function checkStatus(trackingCode) {
  return request(`/api/reports/status/${encodeURIComponent(trackingCode.trim())}`)
}

export async function listInvestigatorReports(token) {
  return request('/api/investigator/reports', {
    headers: investigatorHeaders(token),
  })
}

export async function getInvestigatorStats(token) {
  return request('/api/investigator/stats', {
    headers: investigatorHeaders(token),
  })
}

export async function getBlockchainStatus(token) {
  return request('/api/investigator/system/blockchain', {
    headers: investigatorHeaders(token),
  })
}

export async function getInvestigatorReport(token, reportId) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}`, {
    headers: investigatorHeaders(token),
  })
}

export async function getReportAuditLogs(token, reportId) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}/audit-logs`, {
    headers: investigatorHeaders(token),
  })
}

export async function getReportBlockchainProof(token, reportId) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}/blockchain-proof`, {
    headers: investigatorHeaders(token),
  })
}

export async function getReportIntegrityTimeline(token, reportId) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}/integrity-timeline`, {
    headers: investigatorHeaders(token),
  })
}

export async function updateReportStatus(token, reportId, status) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}/status`, {
    method: 'PATCH',
    headers: investigatorHeaders(token),
    body: JSON.stringify({ status }),
  })
}

export async function verifyReportIntegrity(token, reportId) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}/verify`, {
    method: 'POST',
    headers: investigatorHeaders(token),
  })
}

export async function recheckReportIntegrity(token, reportId) {
  return request(`/api/investigator/reports/${encodeURIComponent(reportId)}/integrity/recheck`, {
    method: 'POST',
    headers: investigatorHeaders(token),
  })
}
