// Shared Axios client used by frontend features to communicate with FastAPI.
import axios from 'axios'

const api = axios.create({
  // Vite exposes only VITE_* variables; the fallback keeps local development simple.
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
})

export default api

