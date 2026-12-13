async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  });
  if (response.status === 204) return null;
  let payload;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok) {
    const message = payload?.error || 'Request failed';
    const error = new Error(`${message} (HTTP ${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function listIncidents(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== '') query.set(key, String(value)); });
  return request(`/api/incidents${query.size ? `?${query}` : ''}`);
}

export async function getIncidentStats() {
  const result = await request('/api/incidents/stats');
  return result.data;
}

export async function createIncident(data) {
  const result = await request('/api/incidents', { method: 'POST', body: JSON.stringify(data) });
  return result.data;
}

export async function getIncident(id) {
  const result = await request(`/api/incidents/${encodeURIComponent(id)}`);
  return result.data;
}

export async function postIncidentUpdate(id, data) {
  const result = await request(`/api/incidents/${encodeURIComponent(id)}/updates`, { method: 'POST', body: JSON.stringify(data) });
  return result.data;
}
