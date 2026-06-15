// Thin API client.
async function req(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}`)
  return res.json()
}

export const api = {
  getCatalog: () => req('GET', '/api/catalog'),
  getState: () => req('GET', '/api/state'),
  savePlan: (plan) => req('PUT', '/api/plan', { plan }),
  addCustom: (payload) => req('POST', '/api/custom-supplements', payload),
  deleteCustom: (id) => req('DELETE', `/api/custom-supplements/${id}`),
  saveReminders: (reminders) => req('PUT', '/api/reminders', reminders),
  autofill: () => req('POST', '/api/autofill'),
  testNotification: () => req('POST', '/api/test-notification'),
}
