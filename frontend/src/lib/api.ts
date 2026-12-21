// Typed API client for Cognote's FastAPI backend.

export interface User { id: string; email: string; full_name: string | null; created_at: string }
export interface AuthResponse { access_token: string; token_type: string; user: User }
export interface Workspace { id: string; name: string; description: string | null; created_at: string; updated_at: string }
export interface BackendDocument { id: string; original_filename: string; mime_type: string; size_bytes: number; status: string; error_message: string | null; page_count: number; chunk_count: number; embedding_status: string; embedding_error: string | null; vector_status: string; vector_error: string | null; created_at: string; updated_at: string }
export interface BackendDocumentDetail extends BackendDocument { pages: { page_number: number; text: string }[]; chunks: { page_number: number; chunk_index: number; text: string; token_count: number; embedding: number[] | null }[] }
export interface Source { document_id: string; document_name: string; page_number: number; chunk_index: number; score: number }
export interface Conversation { id: string; title: string; created_at: string; updated_at: string }
export interface BackendMessage { id: string; role: "user" | "assistant"; content: string; created_at: string; sources: Source[] }
export interface SearchResult { id: string; score: number; document_name: string; document_id: string; page_number: number; chunk_index: number; text: string }
export interface StudyResponse { feature: string; answer: string; sources: Source[]; flashcards: { question: string; answer: string }[]; quiz: { question: string; options: string[]; answer_index: number; explanation: string }[] }
export interface DependencyHealth { status: string; dependencies: Record<string, string> }

const configuredUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const API_ROOT = configuredUrl.replace(/\/$/, "").replace(/\/api$/, "");
const API_BASE = `${API_ROOT}/api`;
const token = () => localStorage.getItem("cognote_token");
const headers = (extra?: HeadersInit) => ({ "Content-Type": "application/json", ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...extra });

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers: headers(init.headers) });
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try { detail = (await response.json() as { detail?: string }).detail || detail } catch { /* Keep HTTP fallback. */ }
    throw new Error(detail);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const cognoteApi = {
  health: () => fetch(`${API_ROOT}/api/health`).then(async (response) => { if (!response.ok) throw new Error(`Health check failed (${response.status})`); return response.json() as Promise<{ status: string; service: string }> }),
  dependencyHealth: () => fetch(`${API_ROOT}/api/health/dependencies`).then(async (response) => { if (!response.ok) throw new Error(`Dependency check failed (${response.status})`); return response.json() as Promise<DependencyHealth> }),
  register: (payload: { email: string; password: string; full_name?: string }) => request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) => request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request<User>("/auth/me"),
  workspaces: () => request<Workspace[]>("/workspaces"),
  workspace: (id: string) => request<Workspace>(`/workspaces/${id}`),
  createWorkspace: (payload: { name: string; description?: string }) => request<Workspace>("/workspaces", { method: "POST", body: JSON.stringify(payload) }),
  updateWorkspace: (id: string, payload: { name?: string; description?: string }) => request<Workspace>(`/workspaces/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteWorkspace: (id: string) => request<void>(`/workspaces/${id}`, { method: "DELETE" }),
  documents: (workspaceId: string) => request<BackendDocument[]>(`/workspaces/${workspaceId}/documents`),
  document: (id: string) => request<BackendDocumentDetail>(`/documents/${id}`),
  uploadDocument: async (workspaceId: string, file: File) => { const form = new FormData(); form.append("file", file); const response = await fetch(`${API_BASE}/workspaces/${workspaceId}/documents`, { method: "POST", headers: token() ? { Authorization: `Bearer ${token()}` } : {}, body: form }); if (!response.ok) { let detail = `Upload failed (${response.status})`; try { detail = (await response.json() as { detail?: string }).detail || detail } catch { /* Keep HTTP fallback. */ } throw new Error(detail) } return response.json() as Promise<BackendDocument> },
  indexDocument: (id: string) => request<BackendDocument>(`/documents/${id}/index`, { method: "POST" }),
  deleteDocument: (id: string) => request<void>(`/documents/${id}`, { method: "DELETE" }),
  conversations: (workspaceId: string) => request<Conversation[]>(`/workspaces/${workspaceId}/conversations`),
  messages: (conversationId: string) => request<BackendMessage[]>(`/workspaces/conversations/${conversationId}/messages`),
  deleteConversation: (conversationId: string) => request<void>(`/workspaces/conversations/${conversationId}`, { method: "DELETE" }),
  search: (workspaceId: string, query: string, limit = 8) => request<{ results: SearchResult[] }>(`/workspaces/${workspaceId}/search`, { method: "POST", body: JSON.stringify({ query, limit }) }),
  chat: (workspaceId: string, payload: { question: string; conversation_id?: string | null; mode?: string }) => request<{ conversation_id: string; user_message_id: string; assistant_message_id: string; answer: string; sources: Source[] }>(`/workspaces/${workspaceId}/chat`, { method: "POST", body: JSON.stringify(payload) }),
  study: (workspaceId: string, payload: { feature: string; prompt: string; question_count?: number }) => request<StudyResponse>(`/workspaces/${workspaceId}/study`, { method: "POST", body: JSON.stringify({ question_count: 5, ...payload }) }),
};

export async function streamChat(workspaceId: string, payload: { question: string; conversation_id: string | null; mode: string }, onEvent: (event: Record<string, unknown>) => void, signal?: AbortSignal) {
  const response = await fetch(`${API_BASE}/workspaces/${workspaceId}/chat/stream`, { method: "POST", headers: headers(), body: JSON.stringify(payload), signal });
  if (!response.ok) throw new Error(`Chat request failed (${response.status})`);
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The chat stream was empty");
  const decoder = new TextDecoder(); let buffer = "";
  while (true) { const { value, done } = await reader.read(); buffer += decoder.decode(value || new Uint8Array(), { stream: !done }); const events = buffer.split("\n\n"); buffer = events.pop() || ""; events.forEach((event) => { const line = event.split("\n").find((entry) => entry.startsWith("data: ")); if (line) onEvent(JSON.parse(line.slice(6)) as Record<string, unknown>) }); if (done) break }
}
