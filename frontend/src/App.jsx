import { useEffect, useState } from 'react'
import api from './services/api'

function App() {
  const [status, setStatus] = useState('Checking API…')

  useEffect(() => {
    api.get('/health')
      .then(({ data }) => setStatus(`${data.service} is ${data.status}`))
      .catch(() => setStatus('API unavailable'))
  }, [])

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <p className="mb-3 text-sm font-medium text-cyan-400">Chat With Your Notes</p>
        <h1 className="text-4xl font-semibold tracking-tight">Your study workspace is ready.</h1>
        <p className="mt-4 max-w-xl text-slate-400">Phase 1 infrastructure is running. Workspace and RAG features will be added in later phases.</p>
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <span className="text-sm text-slate-400">Backend connection</span>
          <p className="mt-2 font-medium text-emerald-400">{status}</p>
        </div>
      </div>
    </main>
  )
}

export default App

