// Shared Axios client used by frontend features to communicate with FastAPI.
import axios from 'axios'

const api = axios.create({
  // Vite exposes only VITE_* variables; the fallback keeps local development simple.
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach the saved JWT to every protected API request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('note_ai_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

