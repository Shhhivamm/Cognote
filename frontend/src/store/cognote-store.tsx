import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { cognoteApi, streamChat, type BackendDocument, type BackendMessage, type User, type Workspace } from "@/lib/api";
import type { Chat, DocType, Feedback, Message, SavedNote, StudyDocument, Theme } from "@/lib/types";

interface Store {
  now: number;
  user: User | null;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  selectWorkspace: (workspace: Workspace | null) => Promise<void>;
  createWorkspace: (name: string) => Promise<void>;
  renameWorkspace: (id: string, name: string) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  chats: Chat[];
  documents: StudyDocument[];
  saved: SavedNote[];
  folders: string[];
  activeDocument: StudyDocument | null;
  streamingChatId: string | null;
  theme: Theme;
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  authLoading: boolean;
  authenticate: (user: User, accessToken: string) => void;
  logout: () => void;
  sendMessage: (chatId: string | null, text: string) => string;
  regenerate: (chatId: string, messageId: string) => void;
  stopStreaming: () => void;
  renameChat: (chatId: string, title: string) => void;
  deleteChat: (chatId: string) => void;
  setFeedback: (chatId: string, messageId: string, feedback: Feedback) => void;
  uploadDocument: (file: File) => void;
  deleteDocument: (id: string) => void;
  setActiveDocument: (id: string | null) => void;
  saveNote: (chat: Chat, message: Message) => void;
  isSaved: (messageId: string) => boolean;
  deleteSaved: (id: string) => void;
  moveSaved: (id: string, subject: string) => void;
  addFolder: (name: string) => void;
  setTheme: (theme: Theme) => void;
  setSidebarOpen: (open: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
}

const StoreContext = createContext<Store | null>(null);
const newId = () => crypto.randomUUID();

function mapDocument(document: BackendDocument): StudyDocument {
  const extension = document.original_filename.split(".").pop()?.toUpperCase() || "TXT";
  return {
    id: document.id,
    name: document.original_filename,
    type: extension === "PDF" || extension === "DOCX" ? extension : "TXT",
    subject: "Workspace notes",
    sizeLabel: `${Math.max(1, Math.round(document.size_bytes / 1024))} KB`,
    pages: document.page_count,
    uploadedAt: new Date(document.created_at).getTime(),
    status: document.vector_status === "indexed" ? "ready" : document.status === "failed" ? "failed" : "processing",
    outline: [],
    excerpt: document.error_message || "This document is ready to study from the Cognote knowledge base.",
    backend: document,
  };
}

function mapMessage(message: BackendMessage): Message {
  return { id: message.id, role: message.role, content: message.content, createdAt: new Date(message.created_at).getTime(), status: "done", feedback: null, sources: message.sources || [] };
}

export function CogNoteProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now());
  const [user, setUser] = useState<User | null>(() => { try { return JSON.parse(localStorage.getItem("cognote_user") || "null") as User | null } catch { return null } });
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [saved, setSaved] = useState<SavedNote[]>(() => { try { return JSON.parse(localStorage.getItem("cognote_saved") || "[]") as SavedNote[] } catch { return [] } });
  const [folders, setFolders] = useState<string[]>(["General"]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [streaming, setStreaming] = useState<{ chatId: string; messageId: string } | null>(null);
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem("cognote-theme") as Theme) || "light");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem("cognote_token")));
  const chatsRef = useRef(chats); chatsRef.current = chats;
  const stopRef = useRef<AbortController | null>(null);
  const workspaceVersion = useRef(0);

  // Clear scoped state immediately and ignore responses from superseded loads.
  const selectWorkspace = useCallback(async (workspace: Workspace | null) => {
    const version = ++workspaceVersion.current;
    stopRef.current?.abort();
    setStreaming(null);
    setActiveWorkspace(null);
    setActiveDocId(null);
    setDocuments([]);
    setChats([]);
    if (!workspace) return;
    const [docs, conversations] = await Promise.all([cognoteApi.documents(workspace.id), cognoteApi.conversations(workspace.id)]);
    const hydrated = await Promise.all(conversations.map(async (conversation) => ({ conversation, messages: await cognoteApi.messages(conversation.id) })));
    if (version !== workspaceVersion.current) return;
    setDocuments(docs.map(mapDocument));
    setChats(hydrated.map(({ conversation, messages }) => ({ id: conversation.id, backendId: conversation.id, title: conversation.title, subject: workspace.name, createdAt: new Date(conversation.created_at).getTime(), updatedAt: new Date(conversation.updated_at).getTime(), documentId: null, messages: messages.map(mapMessage) })));
    setActiveWorkspace(workspace);
  }, []);

  async function createWorkspace(name: string) {
    const version = workspaceVersion.current;
    const created = await cognoteApi.createWorkspace({ name });
    if (version !== workspaceVersion.current) return;
    setWorkspaces((items) => [created, ...items]);
    await selectWorkspace(created).catch((error: Error) => toast.error(error.message));
  }

  async function renameWorkspace(id: string, name: string) {
    const version = workspaceVersion.current;
    const updated = await cognoteApi.updateWorkspace(id, { name });
    if (version !== workspaceVersion.current) return;
    setWorkspaces((items) => items.map((item) => item.id === id ? updated : item));
    setActiveWorkspace((current) => current?.id === id ? updated : current);
    setChats((items) => items.map((chat) => ({ ...chat, subject: updated.name })));
  }

  async function deleteWorkspace(id: string) {
    const version = workspaceVersion.current;
    await cognoteApi.deleteWorkspace(id);
    if (version !== workspaceVersion.current) return;
    const remaining = workspaces.filter((item) => item.id !== id);
    setWorkspaces(remaining);
    await selectWorkspace(remaining[0] ?? null).catch((error: Error) => toast.error(error.message));
  }

  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(timer) }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); localStorage.setItem("cognote-theme", theme) }, [theme]);
  useEffect(() => {
    if (!user) { setAuthLoading(false); return }
    let cancelled = false;
    setAuthLoading(true);
    void cognoteApi.workspaces().then(async (items) => {
      if (cancelled) return;
      // Give new accounts a usable study workspace so upload and chat work immediately.
      const available = items.length ? items : [await cognoteApi.createWorkspace({ name: "My Study Space", description: "Your Cognote knowledge base" })]
      if (cancelled) return;
      setWorkspaces(available)
      const next = available[0]
      await selectWorkspace(next)
    }).catch((error: Error) => {
      if (!cancelled) toast.error(error.message);
    }).finally(() => {
      if (!cancelled) setAuthLoading(false);
    });
    return () => { cancelled = true; };
  }, [user, selectWorkspace]);
  useEffect(() => { localStorage.setItem("cognote_saved", JSON.stringify(saved)) }, [saved]);

  const authenticate = useCallback((nextUser: User, accessToken: string) => { localStorage.setItem("cognote_token", accessToken); localStorage.setItem("cognote_user", JSON.stringify(nextUser)); setUser(nextUser) }, []);
  const logout = useCallback(() => { workspaceVersion.current++; stopRef.current?.abort(); setStreaming(null); setActiveDocId(null); localStorage.removeItem("cognote_token"); localStorage.removeItem("cognote_user"); setUser(null); setWorkspaces([]); setChats([]); setDocuments([]); setActiveWorkspace(null) }, []);
  const patchMessage = useCallback((chatId: string, messageId: string, patch: Partial<Message>) => setChats((items) => items.map((chat) => chat.id === chatId ? { ...chat, messages: chat.messages.map((message) => message.id === messageId ? { ...message, ...patch } : message) } : chat)), []);

  const sendMessage = useCallback((chatId: string | null, text: string) => {
    if (!activeWorkspace) { toast.error("Select a workspace first"); return "" }
    const at = Date.now(); const userMessage: Message = { id: newId(), role: "user", content: text, createdAt: at, status: "done", feedback: null, sources: [] }; const reply: Message = { id: newId(), role: "assistant", content: "", createdAt: at, status: "thinking", feedback: null, sources: [] };
    const existing = chatId ? chatsRef.current.find((chat) => chat.id === chatId) : undefined; const localId = existing?.id || newId();
    setChats((items) => existing ? items.map((chat) => chat.id === localId ? { ...chat, updatedAt: at, messages: [...chat.messages, userMessage, reply] } : chat) : [{ id: localId, backendId: undefined, title: text.slice(0, 80), subject: activeWorkspace.name, createdAt: at, updatedAt: at, documentId: activeDocId, messages: [userMessage, reply] }, ...items]);
    const controller = new AbortController(); stopRef.current = controller; setStreaming({ chatId: localId, messageId: reply.id });
    void streamChat(activeWorkspace.id, { question: text, conversation_id: existing?.backendId || existing?.id || null, mode: "default" }, (event) => {
      if (controller.signal.aborted) return;
      if (event.type === "meta") { const backendId = String(event.conversation_id); setChats((items) => items.map((chat) => chat.id === localId ? { ...chat, backendId } : chat)) }
      if (event.type === "token") patchMessage(localId, reply.id, { content: `${chatsRef.current.find((chat) => chat.id === localId)?.messages.find((message) => message.id === reply.id)?.content || ""}${String(event.text || "")}`, status: "streaming" });
      if (event.type === "done") { patchMessage(localId, reply.id, { status: "done", sources: (event.sources as Message["sources"]) || [] }); setStreaming(null); stopRef.current = null }
      if (event.type === "error") { patchMessage(localId, reply.id, { status: "done", content: String(event.message || "The response failed") }); setStreaming(null) }
    }, controller.signal).catch((error: Error) => { if (!controller.signal.aborted) { patchMessage(localId, reply.id, { status: "done", content: `> ${error.message}` }); setStreaming(null); toast.error(error.message) } });
    return localId;
  }, [activeWorkspace, activeDocId, patchMessage]);

  const regenerate = useCallback((chatId: string, messageId: string) => { const chat = chatsRef.current.find((item) => item.id === chatId); const index = chat?.messages.findIndex((item) => item.id === messageId) ?? -1; const prompt = chat?.messages.slice(0, index).reverse().find((item) => item.role === "user"); if (prompt) { setChats((items) => items.map((item) => item.id === chatId ? { ...item, messages: item.messages.filter((message) => message.id !== messageId) } : item)); sendMessage(chatId, prompt.content) } }, [sendMessage]);
  const stopStreaming = useCallback(() => { stopRef.current?.abort(); setStreaming(null) }, []);
  const renameChat = useCallback((chatId: string, title: string) => { setChats((items) => items.map((chat) => chat.id === chatId ? { ...chat, title } : chat)) }, []);
  const deleteChat = useCallback((chatId: string) => { const chat = chatsRef.current.find((item) => item.id === chatId); if (chat?.backendId) void cognoteApi.deleteConversation(chat.backendId); setChats((items) => items.filter((item) => item.id !== chatId)); toast("Conversation deleted") }, []);
  const setFeedback = useCallback((_chatId: string, _messageId: string, _feedback: Feedback) => toast("Feedback noted"), []);
  const uploadDocument = useCallback((file: File) => { if (!activeWorkspace) return; const version = workspaceVersion.current; void cognoteApi.uploadDocument(activeWorkspace.id, file).then((document) => { if (version !== workspaceVersion.current) return; setDocuments((items) => [mapDocument(document), ...items]); setActiveDocId(document.id); toast.success(`${file.name} uploaded`) }).catch((error: Error) => toast.error(error.message)) }, [activeWorkspace]);
  const deleteDocument = useCallback((id: string) => { void cognoteApi.deleteDocument(id).then(() => { setDocuments((items) => items.filter((doc) => doc.id !== id)); if (activeDocId === id) setActiveDocId(null); toast("Document deleted") }).catch((error: Error) => toast.error(error.message)) }, [activeDocId]);
  const saveNote = useCallback((chat: Chat, message: Message) => { const note = { id: newId(), title: chat.title, subject: chat.subject, content: message.content, savedAt: Date.now(), source: chat.title }; setSaved((items) => [note, ...items]); toast.success("Saved to your notes") }, []);
  const value: Store = { now, user, workspaces, activeWorkspace, selectWorkspace, createWorkspace, renameWorkspace, deleteWorkspace, chats, documents, saved, folders, activeDocument: documents.find((doc) => doc.id === activeDocId) || null, streamingChatId: streaming?.chatId || null, theme, sidebarOpen, mobileSidebarOpen, authLoading, authenticate, logout, sendMessage, regenerate, stopStreaming, renameChat, deleteChat, setFeedback, uploadDocument, deleteDocument, setActiveDocument: setActiveDocId, saveNote, isSaved: (id) => saved.some((note) => note.id === id), deleteSaved: (id) => setSaved((items) => items.filter((note) => note.id !== id)), moveSaved: (id, subject) => setSaved((items) => items.map((note) => note.id === id ? { ...note, subject } : note)), addFolder: (name) => setFolders((items) => items.includes(name) ? items : [...items, name]), setTheme: setThemeState, setSidebarOpen, setMobileSidebarOpen };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useCogNote() { const store = useContext(StoreContext); if (!store) throw new Error("useCogNote must be used inside CogNoteProvider"); return store }
