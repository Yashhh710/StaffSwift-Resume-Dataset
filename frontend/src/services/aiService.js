const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000/api'

export async function generateAiJobContent(task, job) {
  const response = await fetch(`${API_BASE_URL}/ai/job-tools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, ...job })
  })
  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok) {
    throw new Error(payload?.error || `AI request failed (${response.status}).`)
  }
  if (!payload?.result || payload.task !== task) {
    throw new Error('The AI service returned an unexpected response.')
  }
  return payload.result
}
