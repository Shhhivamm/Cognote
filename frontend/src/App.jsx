import { useEffect, useState } from 'react'
import { FileUp, LogOut, Plus, RefreshCw } from 'lucide-react'
import api from './services/api'

const emptyAuth = { email: '', password: '', full_name: '' }

// Convert API errors into messages that are useful during local testing.
function getError(error) {
  return error.response?.data?.detail || 'Something went wrong. Check the API server.'
}

function App() {
  // Keep authentication and selected workspace state in the browser for fast local testing.
  const [token, setToken] = useState(() => localStorage.getItem('note_ai_token'))
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('note_ai_user') || 'null'))
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState(emptyAuth)
  const [workspaces, setWorkspaces] = useState([])
  const [selectedWorkspace, setSelectedWorkspace] = useState(null)
  const [documents, setDocuments] = useState([])
  const [workspaceName, setWorkspaceName] = useState('')
  const [workspaceDescription, setWorkspaceDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Load the authenticated user's workspaces.
  const loadWorkspaces = async () => {
    const response = await api.get('/workspaces')
    setWorkspaces(response.data)
    if (!selectedWorkspace && response.data.length) setSelectedWorkspace(response.data[0])
  }

  // Load documents for the selected workspace without requiring a copied ID.
  const loadDocuments = async (workspaceId) => {
    const response = await api.get(`/workspaces/${workspaceId}/documents`)
    setDocuments(response.data)
  }

  useEffect(() => {
    if (token) loadWorkspaces().catch((requestError) => setError(getError(requestError)))
  }, [token])

  useEffect(() => {
    if (selectedWorkspace) loadDocuments(selectedWorkspace.id).catch((requestError) => setError(getError(requestError)))
  }, [selectedWorkspace])

  // Register or log in and persist the returned JWT for later API calls.
  const submitAuth = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register'
      const response = await api.post(endpoint, authForm)
      localStorage.setItem('note_ai_token', response.data.access_token)
      localStorage.setItem('note_ai_user', JSON.stringify(response.data.user))
      setToken(response.data.access_token)
      setUser(response.data.user)
      setAuthForm(emptyAuth)
    } catch (requestError) {
      setError(getError(requestError))
    } finally {
      setBusy(false)
    }
  }

  // Create a workspace and select it immediately.
  const createWorkspace = async (event) => {
    event.preventDefault()
    if (!workspaceName.trim()) return
    setBusy(true)
    setError('')
    try {
      const response = await api.post('/workspaces', { name: workspaceName, description: workspaceDescription || null })
      setWorkspaceName('')
      setWorkspaceDescription('')
      await loadWorkspaces()
      setSelectedWorkspace(response.data)
      setMessage('Workspace created.')
    } catch (requestError) {
      setError(getError(requestError))
    } finally {
      setBusy(false)
    }
  }

  // Upload and process a document in the currently selected workspace.
  const uploadDocument = async (event) => {
    const file = event.target.files?.[0]
    if (!file || !selectedWorkspace) return
    setBusy(true)
    setError('')
    setMessage('Uploading and extracting document…')
    try {
      const formData = new FormData()
      formData.append('file', file)
      await api.post(`/workspaces/${selectedWorkspace.id}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      await loadDocuments(selectedWorkspace.id)
      setMessage('Document processed.')
    } catch (requestError) {
      setError(getError(requestError))
      setMessage('')
    } finally {
      event.target.value = ''
      setBusy(false)
    }
  }

  // Clear the local session and return to the authentication screen.
  const logout = () => {
    localStorage.removeItem('note_ai_token')
    localStorage.removeItem('note_ai_user')
    setToken(null)
    setUser(null)
    setWorkspaces([])
    setSelectedWorkspace(null)
    setDocuments([])
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
        <form onSubmit={submitAuth} className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
          <p className="text-sm font-medium text-cyan-400">Chat With Your Notes</p>
          <h1 className="mt-2 text-3xl font-semibold">{authMode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-2 text-sm text-slate-400">Use the browser UI to test authentication and document processing.</p>
          {authMode === 'register' && <input className="field mt-6" placeholder="Full name" value={authForm.full_name} onChange={(event) => setAuthForm({ ...authForm, full_name: event.target.value })} />}
          <input className="field mt-6" type="email" placeholder="Email" required value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} />
          <input className="field mt-3" type="password" placeholder="Password" required minLength={8} value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} />
          {error && <p className="mt-4 rounded-lg bg-rose-950 p-3 text-sm text-rose-300">{error}</p>}
          <button className="button mt-6 w-full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Log in' : 'Register'}</button>
          <button type="button" className="mt-4 w-full text-sm text-cyan-400" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError('') }}>
            {authMode === 'login' ? 'Need an account? Register' : 'Already registered? Log in'}
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between border-b border-slate-800 pb-6">
          <div><p className="text-sm font-medium text-cyan-400">Chat With Your Notes</p><h1 className="mt-1 text-2xl font-semibold">Testing workspace</h1></div>
          <button className="icon-button" onClick={logout} title="Log out"><LogOut size={18} /> {user?.email}</button>
        </header>
        <div className="grid gap-6 py-8 lg:grid-cols-[280px_1fr]">
          <aside className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Workspaces</h2><button className="icon-button" onClick={() => loadWorkspaces()} title="Refresh"><RefreshCw size={16} /></button></div>
            <div className="mt-4 space-y-2">{workspaces.map((workspace) => <button key={workspace.id} className={`workspace-item ${selectedWorkspace?.id === workspace.id ? 'workspace-item-active' : ''}`} onClick={() => setSelectedWorkspace(workspace)}><span>{workspace.name}</span><small>{workspace.id.slice(0, 8)}</small></button>)}</div>
            <form onSubmit={createWorkspace} className="mt-6 border-t border-slate-800 pt-5"><input className="field" placeholder="Workspace name" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} /><input className="field mt-2" placeholder="Description (optional)" value={workspaceDescription} onChange={(event) => setWorkspaceDescription(event.target.value)} /><button className="button mt-3 w-full" disabled={busy}><Plus size={16} /> Create workspace</button></form>
          </aside>
          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            {!selectedWorkspace ? <div className="py-16 text-center text-slate-400">Create a workspace to begin testing.</div> : <><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-slate-400">Workspace</p><h2 className="text-2xl font-semibold">{selectedWorkspace.name}</h2><p className="mt-1 text-sm text-slate-400">{selectedWorkspace.description || 'No description'}</p></div><label className="button cursor-pointer"><FileUp size={16} /> Upload document<input className="hidden" type="file" accept=".pdf,.docx,.txt" onChange={uploadDocument} /></label></div><div className="mt-8"><div className="flex items-center justify-between"><h3 className="font-semibold">Documents</h3><span className="text-sm text-slate-400">{documents.length} total</span></div><div className="mt-3 space-y-3">{documents.length === 0 && <p className="rounded-lg border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">Upload a PDF, DOCX, or TXT file.</p>}{documents.map((document) => <div key={document.id} className="rounded-lg border border-slate-800 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><span className="font-medium">{document.original_filename}</span><div className="flex gap-2"><span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-cyan-300">embedding: {document.embedding_status}</span><span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-emerald-300">qdrant: {document.vector_status}</span></div></div><p className="mt-2 text-sm text-slate-400">{document.page_count} pages · {document.chunk_count} chunks · {document.status}</p>{(document.embedding_error || document.vector_error) && <p className="mt-2 text-xs text-amber-300">{document.embedding_error || document.vector_error}</p>}</div>)}</div></div></>}
            {(message || error) && <p className={`mt-6 rounded-lg p-3 text-sm ${error ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'}`}>{error || message}</p>}
          </section>
        </div>
      </div>
    </main>
  )
}

export default App
