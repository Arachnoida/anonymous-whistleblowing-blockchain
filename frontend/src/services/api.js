const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

async function parseResponse(response) {
  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    const message = typeof data === 'object' ? data.detail || JSON.stringify(data) : data
    throw new Error(message || 'Request failed')
  }

  return data
}

function investigatorHeaders(token) {
  const cleanToken = String(token || '').trim()

  return {
    Authorization: `Bearer ${cleanToken}`,
  }
}

export async function submitReport(payload) {
  const formData = new FormData()
  formData.append('title', payload.title)
  formData.append('category', payload.category)
  formData.append('description', payload.description)

  if (payload.incident_location) formData.append('incident_location', payload.incident_location)
  if (payload.incident_date) formData.append('incident_date', payload.incident_date)
  if (payload.evidence) formData.append('evidence', payload.evidence)

  const response = await fetch(`${API_BASE_URL}/api/reports`, {
    method: 'POST',
    body: formData,
  })

  return parseResponse(response)
}

export async function checkStatus(trackingCode) {
  const response = await fetch(`${API_BASE_URL}/api/reports/status/${encodeURIComponent(trackingCode)}`)
  return parseResponse(response)
}

export async function listInvestigatorReports(token) {
  const response = await fetch(`${API_BASE_URL}/api/investigator/reports`, {
    headers: investigatorHeaders(token),
  })

  return parseResponse(response)
}

export async function getInvestigatorStats(token) {
  const response = await fetch(`${API_BASE_URL}/api/investigator/stats`, {
    headers: investigatorHeaders(token),
  })

  return parseResponse(response)
}

export async function getInvestigatorReport(token, reportId) {
  const response = await fetch(`${API_BASE_URL}/api/investigator/reports/${encodeURIComponent(reportId)}`, {
    headers: investigatorHeaders(token),
  })

  return parseResponse(response)
}

export async function getReportAuditLogs(token, reportId) {
  const response = await fetch(`${API_BASE_URL}/api/investigator/reports/${encodeURIComponent(reportId)}/audit-logs`, {
    headers: investigatorHeaders(token),
  })

  return parseResponse(response)
}

export async function verifyReportIntegrity(token, reportId) {
  const response = await fetch(`${API_BASE_URL}/api/investigator/reports/${encodeURIComponent(reportId)}/verify`, {
    method: 'POST',
    headers: investigatorHeaders(token),
  })

  return parseResponse(response)
}

export async function updateReportStatus(token, reportId, status) {
  const response = await fetch(`${API_BASE_URL}/api/investigator/reports/${encodeURIComponent(reportId)}/status`, {
    method: 'PATCH',
    headers: {
      ...investigatorHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  })

  return parseResponse(response)
}
