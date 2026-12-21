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

