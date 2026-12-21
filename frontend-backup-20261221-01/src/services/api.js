// Shared Axios client used by frontend features to communicate with FastAPI.
import axios from 'axios'

// Vite exposes only VITE_* variables; the fallback keeps local development simple.
const configuredApiUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const apiBaseUrl = configuredApiUrl.replace(/\/$/, '').endsWith('/api')
  ? configuredApiUrl.replace(/\/$/, '')
  : `${configuredApiUrl.replace(/\/$/, '')}/api`

const api = axios.create({
  // The deployed backend origin is supplied through VITE_API_URL.
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
})

// Attach the saved JWT to every protected API request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('note_ai_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

// Stream newline-delimited server-sent events from a protected FastAPI endpoint.
export async function streamChat(path, payload, onEvent) {
  const token = localStorage.getItem('note_ai_token')
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    let message = 'Unable to stream the answer.'
    try {
      const body = await response.json()
      message = body.detail || message
    } catch {
      // Keep the fallback message when the server did not return JSON.
    }
    throw new Error(message)
  }
  const reader = response.body?.getReader()
  if (!reader) throw new Error('The browser could not open the response stream.')
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done })
    const events = buffer.split('\n\n')
    buffer = events.pop() || ''
    events.forEach((event) => {
      const dataLine = event.split('\n').find((line) => line.startsWith('data: '))
      if (dataLine) onEvent(JSON.parse(dataLine.slice(6)))
    })
    if (done) break
  }
}

