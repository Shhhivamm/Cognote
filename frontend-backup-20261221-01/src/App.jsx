import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Activity, BookOpen, Bookmark, ChevronDown, CircleHelp, Clock3, Copy, FileText, GraduationCap, Library, LogOut, Menu, MessageSquarePlus, Mic, Moon, PanelLeft, PanelLeftClose, PanelLeftOpen, Paperclip, Plus, RefreshCw, Search, Send, Settings, Sparkles, Sun, Trash2, UserRound, X } from 'lucide-react'
import api, { streamChat } from './services/api'

const emptyAuth = { email: '', password: '', full_name: '' }
const suggestions = ['Summarize my notes', 'Explain a difficult concept', 'Generate practice questions', 'Create revision notes']
const suggestionCards = [{ title: suggestions[0], description: 'Find the key ideas quickly', icon: Library }, { title: suggestions[1], description: 'Break down a tricky topic', icon: GraduationCap }, { title: suggestions[2], description: 'Test your understanding', icon: Sparkles }, { title: suggestions[3], description: 'Build a focused study guide', icon: Bookmark }]
const studyModes = [{ value: 'default', label: 'Ask normally' }, { value: 'explain', label: 'Explain simply' }, { value: 'summarize', label: 'Summarize' }, { value: 'exam', label: 'Exam answer' }, { value: 'quiz', label: 'Practice quiz' }]

// Convert API failures into a useful message for the interface.
function getError(error) { return error.response?.data?.detail || (error.request ? 'Cannot reach the API server. Start FastAPI and check VITE_API_URL.' : error.message) || 'Something went wrong. Please try again.' }

// Format an API timestamp for the conversation list.
function formatDate(value) { return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value)) }

function Brand() {
  return <div className="flex items-center gap-3"><div className="brand-mark"><Sparkles size={17} /></div><div><p className="text-[15px] font-semibold tracking-tight text-white">Cognote</p><p className="text-[10px] font-medium tracking-[0.18em] text-neutral-500 uppercase">Your knowledge. Your AI.</p></div></div>
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(emptyAuth)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Authenticate the user and persist the returned session token.
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try { const response = await api.post(mode === 'login' ? '/auth/login' : '/auth/register', form); localStorage.setItem('note_ai_token', response.data.access_token); localStorage.setItem('note_ai_user', JSON.stringify(response.data.user)); onAuthenticated(response.data.user) } catch (requestError) { setError(getError(requestError)) } finally { setBusy(false) }
  }

  return <main className="auth-shell"><div className="auth-glow auth-glow-one" /><div className="auth-glow auth-glow-two" /><div className="auth-card"><Brand /><div className="mt-14"><p className="eyebrow">AI study companion</p><h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-white">Make your notes<br /><span className="text-neutral-300">think with you.</span></h1><p className="mt-4 max-w-sm text-sm leading-6 text-neutral-400">Upload your study material, ask better questions, and learn from answers grounded in your own knowledge.</p></div><form onSubmit={submit} className="mt-10 space-y-3">{mode === 'register' && <input className="field" placeholder="Full name" value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />}<input className="field" type="email" placeholder="Email address" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /><input className="field" type="password" placeholder="Password" minLength={8} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />{error && <p className="error-box">{error}</p>}<button className="primary-button w-full" disabled={busy}>{busy ? 'Connecting…' : mode === 'login' ? 'Continue to Cognote' : 'Create your account'}</button></form><button className="mt-5 w-full text-center text-sm text-neutral-500 transition hover:text-neutral-200" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'New to Cognote? Create an account' : 'Already have an account? Sign in'}</button></div></main>
}

function ThemeToggle({ theme, onToggle }) {
  return <button className={`theme-toggle ${theme === 'light' ? 'theme-toggle-light' : ''}`} onClick={onToggle} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} aria-label="Toggle color theme"><span className="theme-toggle-icon">{theme === 'light' ? <Sun size={12} /> : <Moon size={12} />}</span><span className="theme-toggle-knob" /></button>
}

function ProfileMenu({ user, onProfile, onSettings, onHelp, onLogout }) {
  const [open, setOpen] = useState(false)
  return <div className="profile-menu"><button className="profile-trigger" onClick={() => setOpen((current) => !current)}><span className="avatar">{(user?.full_name || user?.email || 'U').slice(0, 1).toUpperCase()}</span><span className="hidden text-left sm:block"><strong>{user?.full_name || 'Student'}</strong><small>{user?.email}</small></span><ChevronDown size={14} /></button>{open && <div className="profile-dropdown"><button onClick={() => { onProfile(); setOpen(false) }}><UserRound size={15} /> Profile</button><button onClick={() => { onSettings(); setOpen(false) }}><Settings size={15} /> Settings</button><button onClick={() => { onHelp(); setOpen(false) }}><CircleHelp size={15} /> Help & guide</button><div className="profile-divider" /><button className="profile-logout" onClick={() => { onLogout(); setOpen(false) }}><LogOut size={15} /> Log out</button></div>}</div>
}

function ProfileModal({ user, onClose }) {
  return <div className="modal-backdrop" onClick={onClose}><section className="profile-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Account profile</p><h2 className="mt-2 text-2xl font-semibold text-white">Your profile</h2></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div><div className="profile-card mt-7"><div className="profile-large-avatar">{(user?.full_name || user?.email || 'U').slice(0, 1).toUpperCase()}</div><div><p className="text-base font-medium text-white">{user?.full_name || 'Student'}</p><p className="mt-1 text-sm text-neutral-500">{user?.email}</p></div></div><div className="settings-section"><div className="settings-row"><span className="settings-key">Account status</span><span className="text-neutral-200">Active</span></div><div className="settings-row"><span className="settings-key">Workspace access</span><span className="text-neutral-200">Personal study spaces</span></div></div></section></div>
}

function HelpModal({ onClose }) {
  return <div className="modal-backdrop" onClick={onClose}><section className="help-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Cognote guide</p><h2 className="mt-2 text-2xl font-semibold text-white">How Cognote works</h2></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div><div className="help-list mt-7"><div><span>01</span><p><strong>Upload your notes</strong><small>Add PDFs, DOCX, or text files to a workspace.</small></p></div><div><span>02</span><p><strong>Ask grounded questions</strong><small>Cognote searches your indexed notes and cites the relevant pages.</small></p></div><div><span>03</span><p><strong>Study actively</strong><small>Use summaries, flashcards, quizzes, and study modes to revise.</small></p></div></div><p className="mt-6 text-xs leading-5 text-neutral-500">Tip: use Shift + Enter to add a new line in the chat composer.</p></section></div>
}

function SettingsModal({ user, onClose, onLogout, theme, onToggleTheme }) {
  const [health, setHealth] = useState('Checking…')

  // Show the live API status inside the application settings.
  useEffect(() => { api.get('/health/dependencies').then((response) => setHealth(response.data.status === 'ok' ? 'All services operational' : 'Some services need attention')).catch(() => setHealth('API unavailable')) }, [])

  return <div className="modal-backdrop" onClick={onClose}><section className="settings-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Cognote settings</p><h2 className="mt-2 text-2xl font-semibold text-white">Settings</h2></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div><div className="settings-section"><p className="settings-label">Account</p><div className="settings-row"><span className="settings-key">Name</span><span>{user?.full_name || 'Student'}</span></div><div className="settings-row"><span className="settings-key">Email</span><span className="truncate">{user?.email}</span></div></div><div className="settings-section"><p className="settings-label">Appearance</p><div className="settings-row"><span className="settings-key">Theme</span><span className="flex items-center gap-3"><span>{theme === 'light' ? 'Light mode' : 'Dark mode'}</span><ThemeToggle theme={theme} onToggle={onToggleTheme} /></span></div></div><div className="settings-section"><p className="settings-label">System</p><div className="settings-row"><span className="settings-key">Backend</span><span className="flex items-center gap-2 text-neutral-200"><Activity size={14} /> {health}</span></div><div className="settings-row"><span className="settings-key">AI model</span><span>Gemini + Qdrant RAG</span></div></div><button className="danger-button mt-3 w-full" onClick={onLogout}><LogOut size={15} /> Log out</button></section></div>
}

function Sidebar({ user, workspaces, selectedWorkspace, conversations, activeConversation, onWorkspaceChange, onConversationChange, onNewChat, onCreateWorkspace, onDeleteWorkspace, onSettings, theme, onToggleTheme, collapsed, onToggleCollapsed, open, onClose }) {
  const [searchTerm, setSearchTerm] = useState('')
  const filteredConversations = conversations.filter((conversation) => conversation.title.toLowerCase().includes(searchTerm.toLowerCase()))
  return <aside className={`sidebar ${open ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}><div className="sidebar-inner"><div className="flex items-center justify-between"><Brand /><button className="sidebar-collapse-button" onClick={onToggleCollapsed} title={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}>{collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}</button><button className="mobile-close" onClick={onClose}><X size={18} /></button></div><button className="new-chat-button mt-8" onClick={onNewChat}><MessageSquarePlus size={17} /> New conversation</button><nav className="sidebar-nav mt-5"><button className="sidebar-nav-item sidebar-nav-item-active"><MessageSquarePlus size={15} /> Chats</button><button className="sidebar-nav-item"><Library size={15} /> My notes</button><button className="sidebar-nav-item"><Bookmark size={15} /> Saved notes</button><button className="sidebar-nav-item"><Clock3 size={15} /> Study history</button></nav><div className="mt-6"><div className="sidebar-label">Study workspace</div><div className="mt-2 flex gap-2"><div className="relative min-w-0 flex-1"><select className="workspace-select" value={selectedWorkspace?.id || ''} onChange={(event) => onWorkspaceChange(event.target.value)}><option value="" disabled>Select workspace</option>{workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-3 text-neutral-500" size={15} /></div><button className="icon-button px-2.5" disabled={!selectedWorkspace} onClick={onDeleteWorkspace} title="Delete workspace"><Trash2 size={15} /></button></div><button className="sidebar-add" onClick={onCreateWorkspace}><Plus size={14} /> New workspace</button></div><div className="mt-6 flex min-h-0 flex-1 flex-col overflow-hidden"><div className="flex items-center justify-between"><div className="sidebar-label">Recent conversations</div><span className="text-[10px] text-neutral-700">{conversations.length}</span></div><label className="sidebar-search mt-3"><Search size={14} /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search conversations" /></label><div className="conversation-list mt-3">{filteredConversations.length === 0 && <p className="px-3 text-xs leading-5 text-neutral-600">No conversations found.</p>}{filteredConversations.map((conversation) => <button key={conversation.id} onClick={() => onConversationChange(conversation.id)} className={`conversation-item ${activeConversation === conversation.id ? 'conversation-item-active' : ''}`}><MessageSquarePlus size={14} /><span className="truncate">{conversation.title}</span><time>{formatDate(conversation.updated_at)}</time></button>)}</div></div><div className="mt-4 border-t border-neutral-800/80 pt-4"><div className="mb-2 flex items-center justify-between px-3"><span className="text-[10px] text-neutral-600">Appearance</span><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div><button className="sidebar-footer-item" onClick={onSettings}><Settings size={16} /> Settings</button><div className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2"><div className="avatar">{(user?.full_name || user?.email || 'U').slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-neutral-300">{user?.full_name || 'Student'}</p><p className="truncate text-[11px] text-neutral-600">{user?.email}</p></div></div></div></div></aside>
}

function FlashcardsModal({ cards, index, revealed, onClose, onNext, onReveal }) {
  const card = cards[index]
  return <div className="modal-backdrop" onClick={onClose}><section className="flashcards-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Active recall</p><h2 className="mt-2 text-2xl font-semibold text-white">Flashcards</h2><p className="mt-1 text-xs text-neutral-500">{index + 1} of {cards.length} · Generated from your notes</p></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div><button className={`flashcard ${revealed ? 'flashcard-revealed' : ''}`} onClick={onReveal}><span className="flashcard-label">{revealed ? 'Answer' : 'Question'}</span><span className="flashcard-content">{revealed ? card.answer : card.question}</span><span className="flashcard-hint">{revealed ? 'Click to hide answer' : 'Click to reveal answer'}</span></button><div className="mt-5 flex items-center justify-between"><span className="text-xs text-neutral-600">Use active recall before revealing.</span><button className="primary-button" onClick={onNext}>{index === cards.length - 1 ? 'Restart cards' : 'Next card'} <span>→</span></button></div></section></div>
}

function QuizModal({ questions, index, answers, score, onClose, onAnswer, onNext }) {
  const question = questions[index]
  const selected = answers[index]
  const finished = index === questions.length - 1 && selected !== undefined
  return <div className="modal-backdrop" onClick={onClose}><section className="flashcards-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Knowledge check</p><h2 className="mt-2 text-2xl font-semibold text-white">Practice quiz</h2><p className="mt-1 text-xs text-neutral-500">{finished ? `Final score: ${score} / ${questions.length}` : `${index + 1} of ${questions.length}`}</p></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div>{finished ? <div className="quiz-result"><p className="text-5xl font-semibold text-white">{Math.round((score / questions.length) * 100)}%</p><p className="mt-3 text-sm text-neutral-400">You answered {score} of {questions.length} correctly.</p><button className="primary-button mt-7" onClick={onClose}>Finish quiz</button></div> : <><div className="quiz-question"><p>{question.question}</p></div><div className="mt-5 space-y-2">{question.options.map((option, optionIndex) => <button key={option} className={`quiz-option ${selected !== undefined ? optionIndex === question.answer_index ? 'quiz-option-correct' : selected === optionIndex ? 'quiz-option-wrong' : '' : ''}`} disabled={selected !== undefined} onClick={() => onAnswer(optionIndex)}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}</button>)}</div>{selected !== undefined && <div className="quiz-explanation"><strong>{selected === question.answer_index ? 'Correct' : 'Not quite'}</strong><span>{question.explanation}</span></div>}<div className="mt-5 flex justify-end">{selected !== undefined && <button className="primary-button" onClick={onNext}>{index === questions.length - 1 ? 'See score' : 'Next question'} →</button>}</div></>}</section></div>
}

function SummaryModal({ summary, onClose }) {
  return <div className="modal-backdrop" onClick={onClose}><section className="summary-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Study brief</p><h2 className="mt-2 text-2xl font-semibold text-white">Notes summary</h2><p className="mt-1 text-xs text-neutral-500">A grounded overview of your workspace material</p></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div><div className="summary-content mt-6"><ReactMarkdown>{summary.answer}</ReactMarkdown></div>{summary.sources?.length > 0 && <div className="sources mt-6"><p className="source-label">Sources</p>{summary.sources.map((source) => <div className="source-chip" key={`${source.document_id}-${source.chunk_index}`}><FileText size={12} /><span>{source.document_name}</span><span className="text-neutral-500">p. {source.page_number}</span></div>)}</div>}</section></div>
}

function SearchNotesModal({ results, query, setQuery, loading, onSearch, onClose }) {
  return <div className="modal-backdrop" onClick={onClose}><section className="search-modal" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="eyebrow">Knowledge search</p><h2 className="mt-2 text-2xl font-semibold text-white">Search your notes</h2><p className="mt-1 text-xs text-neutral-500">Find relevant passages across the selected workspace.</p></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div><form className="search-form mt-6" onSubmit={onSearch}><Search size={16} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search concepts, definitions, or topics…" /><button className="primary-button" disabled={!query.trim() || loading}>{loading ? 'Searching…' : 'Search'}</button></form><div className="search-results mt-5">{!loading && query && results.length === 0 && <p className="py-8 text-center text-sm text-neutral-500">No matching passages found.</p>}{results.map((result) => <article className="search-result" key={result.id}><div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-neutral-200">{result.document_name}</p><span className="text-[10px] text-neutral-600">Page {result.page_number} · {Math.round(result.score * 100)}% match</span></div><p className="mt-2 text-sm leading-6 text-neutral-400">{result.text}</p></article>)}</div></section></div>
}

function DocumentsPanel({ workspace, documents, onUpload, onDelete, onGenerateFlashcards, flashcardsLoading, onGenerateQuiz, quizLoading, onSummarize, summaryLoading }) {
  const inputRef = useRef(null)
  return <section className="documents-panel"><div className="flex items-center justify-between"><div><p className="eyebrow">Knowledge base</p><h2 className="mt-1 text-base font-semibold text-white">{workspace?.name || 'Select a workspace'}</h2></div><button className="icon-button" onClick={() => inputRef.current?.click()} disabled={!workspace}><Paperclip size={15} /> Add files</button><input ref={inputRef} className="hidden" type="file" accept=".pdf,.docx,.txt" onChange={onUpload} /></div><button className="study-tool-button mt-4" onClick={onSummarize} disabled={!workspace || !documents.length || summaryLoading}><Library size={15} /> {summaryLoading ? 'Summarizing notes…' : 'Summarize notes'}</button><button className="study-tool-button mt-2" onClick={onGenerateFlashcards} disabled={!workspace || !documents.length || flashcardsLoading || quizLoading || summaryLoading}><Sparkles size={15} /> {flashcardsLoading ? 'Generating flashcards…' : 'Generate flashcards'}</button><button className="study-tool-button mt-2" onClick={onGenerateQuiz} disabled={!workspace || !documents.length || flashcardsLoading || quizLoading || summaryLoading}><GraduationCap size={15} /> {quizLoading ? 'Preparing quiz…' : 'Practice quiz'}</button><div className="mt-4 space-y-2">{documents.length === 0 && <p className="rounded-xl border border-dashed border-neutral-800 px-4 py-5 text-center text-xs leading-5 text-neutral-600">Upload notes, PDFs, or lecture material to build your knowledge base.</p>}{documents.map((document) => <div className="document-row" key={document.id}><FileText size={16} className="shrink-0 text-neutral-300" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-neutral-300">{document.original_filename}</p><p className="mt-1 text-[10px] text-neutral-600">{document.page_count} pages · {document.chunk_count} chunks</p></div><div className="flex items-center gap-2"><span className={`status-dot ${document.vector_status === 'indexed' ? 'status-good' : 'status-pending'}`} title={`Qdrant: ${document.vector_status}`} /><button className="text-neutral-700 transition hover:text-red-400" onClick={() => onDelete(document.id)} title="Delete document"><Trash2 size={14} /></button></div></div>)}</div></section>
}

function ChatMessage({ message, onCopy, onRegenerate, copied }) {
  const isUser = message.role === 'user'
  return <div className={`message-row ${isUser ? 'message-row-user' : ''}`}><div className={isUser ? 'user-bubble' : 'assistant-bubble'}>{isUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <><div className="markdown-body"><ReactMarkdown>{message.content}</ReactMarkdown></div>{!message.streaming && message.content && <div className="mt-3 flex items-center gap-3 border-t border-neutral-800/70 pt-2"><button className="flex items-center gap-1.5 text-[11px] text-neutral-500 transition hover:text-emerald-400" onClick={() => onCopy(message)} title="Copy answer"><Copy size={12} /> {copied ? 'Copied' : 'Copy'}</button><button className="flex items-center gap-1.5 text-[11px] text-neutral-500 transition hover:text-emerald-400" onClick={() => onRegenerate(message)} title="Regenerate answer"><RefreshCw size={12} /> Regenerate</button></div>}</>}{!isUser && message.sources?.length > 0 && <div className="sources"><p className="source-label">Sources</p>{message.sources.map((source) => <div className="source-chip" key={`${source.document_id}-${source.chunk_index}`}><FileText size={12} /><span>{source.document_name}</span><span className="text-neutral-500">p. {source.page_number}</span></div>)}</div>}</div></div>
}

function ChatArea({ workspace, messages, input, setInput, mode, setMode, onSend, onCopy, onRegenerate, copiedMessageId, sending, onSuggestion, theme, onToggleTheme, onToggleSidebar, user, onProfile, onSettings, onHelp, onLogout }) {
  return <section className="chat-area"><div className="chat-header"><div className="flex items-center gap-3"><div className="workspace-icon"><BookOpen size={17} /></div><div><p className="text-sm font-semibold text-neutral-200">{workspace?.name || 'Cognote'}</p><p className="text-[11px] text-neutral-600">Grounded in your knowledge base</p></div><span className="context-pill"><span className="context-dot" />{workspace ? 'Knowledge active' : 'Choose a workspace'}</span></div><div className="chat-header-actions"><button className="icon-button" onClick={onToggleSidebar} title="Toggle sidebar"><PanelLeft size={15} /></button><ThemeToggle theme={theme} onToggle={onToggleTheme} /><ProfileMenu user={user} onProfile={onProfile} onSettings={onSettings} onHelp={onHelp} onLogout={onLogout} /></div></div><div className="chat-scroll"><div className="mx-auto max-w-3xl px-5 pb-32 pt-10">{messages.length === 0 ? <div className="welcome-state"><div className="welcome-icon"><Sparkles size={22} /></div><p className="eyebrow mt-6">{workspace ? `Ready in ${workspace.name}` : 'Your AI study companion'}</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">What would you like to study today?</h2><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-neutral-500">Your personal AI study companion. Learn smarter with Cognote.</p><div className="suggestion-grid mt-9">{suggestionCards.map(({ title, description, icon: Icon }) => <button key={title} className="suggestion-card" onClick={() => onSuggestion(title)}><span className="suggestion-icon"><Icon size={16} /></span><span className="min-w-0 flex-1"><strong>{title}</strong><small>{description}</small></span><span className="suggestion-arrow">↗</span></button>)}</div></div> : messages.map((message, index) => <ChatMessage key={message.id || `${message.role}-${message.content}`} message={message} copied={copiedMessageId === message.id} onCopy={onCopy} onRegenerate={() => onRegenerate(messages.slice(0, index).reverse().find((item) => item.role === 'user')?.content)} />)}{sending && <div className="message-row"><div className="assistant-bubble typing"><span /><span /><span /></div></div>}</div></div><div className="composer-wrap"><div className="composer-toolbar"><label className="composer-mode"><span>Study mode</span><select value={mode} onChange={(event) => setMode(event.target.value)} disabled={sending}>{studyModes.map((studyMode) => <option key={studyMode.value} value={studyMode.value}>{studyMode.label}</option>)}</select></label><span className="composer-hint">Enter to send · Shift + Enter for a new line</span></div><form className="composer" onSubmit={onSend}><button type="button" className="composer-tool" title="Attach a document"><Paperclip size={16} /></button><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSend(event) } }} placeholder={workspace ? 'Ask Cognote anything about your study material…' : 'Select a workspace to start chatting'} disabled={!workspace || sending} rows={1} /><button type="button" className="composer-tool" title="Voice input coming soon"><Mic size={16} /></button><button className="send-button" disabled={!input.trim() || !workspace || sending} title="Send message"><Send size={17} /></button></form><p className="composer-note">Cognote can make mistakes. Verify important information with your study material.</p></div></section>
}

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('note_ai_user') || 'null'))
  const [workspaces, setWorkspaces] = useState([])
  const [selectedWorkspace, setSelectedWorkspace] = useState(null)
  const [documents, setDocuments] = useState([])
  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [mobileSidebar, setMobileSidebar] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [studyMode, setStudyMode] = useState('default')
  const [theme, setTheme] = useState(() => localStorage.getItem('cognote_theme') || 'dark')
  const [flashcards, setFlashcards] = useState([])
  const [flashcardsOpen, setFlashcardsOpen] = useState(false)
  const [flashcardIndex, setFlashcardIndex] = useState(0)
  const [flashcardRevealed, setFlashcardRevealed] = useState(false)
  const [flashcardsLoading, setFlashcardsLoading] = useState(false)
  const [quizQuestions, setQuizQuestions] = useState([])
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [quizLoading, setQuizLoading] = useState(false)
  const [summary, setSummary] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  // Apply and persist the selected color theme for the entire interface.
  useEffect(() => { document.body.dataset.theme = theme; localStorage.setItem('cognote_theme', theme) }, [theme])

  // Switch themes and trigger the toggle animation.
  const toggleTheme = () => setTheme((current) => current === 'dark' ? 'light' : 'dark')

  // Load the user's workspaces after authentication.
  useEffect(() => { if (!user) return; api.get('/workspaces').then((response) => { setWorkspaces(response.data); if (response.data.length) setSelectedWorkspace(response.data[0]) }).catch((requestError) => setError(getError(requestError))) }, [user])

  // Load documents and conversation history whenever the workspace changes.
  useEffect(() => { if (!selectedWorkspace) return; setActiveConversation(null); setMessages([]); Promise.all([api.get(`/workspaces/${selectedWorkspace.id}/documents`), api.get(`/workspaces/${selectedWorkspace.id}/conversations`)]).then(([documentResponse, conversationResponse]) => { setDocuments(documentResponse.data); setConversations(conversationResponse.data) }).catch((requestError) => setError(getError(requestError))) }, [selectedWorkspace])

  // Load persisted messages when a conversation is selected.
  const selectConversation = async (conversationId) => { setActiveConversation(conversationId); setMobileSidebar(false); try { const response = await api.get(`/workspaces/conversations/${conversationId}/messages`); setMessages(response.data) } catch (requestError) { setError(getError(requestError)) } }

  // Start a fresh conversation without deleting previous history.
  const newChat = () => { setActiveConversation(null); setMessages([]); setError(''); setMobileSidebar(false) }

  // Create a workspace and select it immediately.
  const createWorkspace = async () => { const name = window.prompt('Workspace name'); if (!name?.trim()) return; try { const response = await api.post('/workspaces', { name: name.trim() }); setWorkspaces((current) => [...current, response.data]); setSelectedWorkspace(response.data); newChat() } catch (requestError) { setError(getError(requestError)) } }

  // Delete the selected workspace after explicit confirmation.
  const deleteWorkspace = async () => { if (!selectedWorkspace || !window.confirm(`Delete workspace “${selectedWorkspace.name}” and all its documents?`)) return; try { await api.delete(`/workspaces/${selectedWorkspace.id}`); const remaining = workspaces.filter((workspace) => workspace.id !== selectedWorkspace.id); setWorkspaces(remaining); setSelectedWorkspace(remaining[0] || null); setDocuments([]); setConversations([]); newChat() } catch (requestError) { setError(getError(requestError)) } }

  // Upload a document to the selected workspace and refresh its knowledge base.
  const uploadDocument = async (event) => { const file = event.target.files?.[0]; if (!file || !selectedWorkspace) return; try { const formData = new FormData(); formData.append('file', file); await api.post(`/workspaces/${selectedWorkspace.id}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }); const response = await api.get(`/workspaces/${selectedWorkspace.id}/documents`); setDocuments(response.data) } catch (requestError) { setError(getError(requestError)) } finally { event.target.value = '' } }

  // Delete a document and its Qdrant vectors from the selected workspace.
  const deleteDocument = async (documentId) => { if (!window.confirm('Delete this document and its indexed vectors?')) return; try { await api.delete(`/documents/${documentId}`); setDocuments((current) => current.filter((document) => document.id !== documentId)) } catch (requestError) { setError(getError(requestError)) } }

  // Generate a structured flashcard deck from the selected workspace notes.
  const generateFlashcards = async () => { if (!selectedWorkspace || !documents.length || flashcardsLoading) return; setFlashcardsLoading(true); setError(''); try { const response = await api.post(`/workspaces/${selectedWorkspace.id}/study`, { feature: 'flashcards', prompt: 'Create revision flashcards from the uploaded study material', question_count: 8 }); setFlashcards(response.data.flashcards || []); setFlashcardIndex(0); setFlashcardRevealed(false); setFlashcardsOpen(true) } catch (requestError) { setError(getError(requestError)) } finally { setFlashcardsLoading(false) } }

  // Generate an interactive multiple-choice quiz from the selected workspace notes.
  const generateQuiz = async () => { if (!selectedWorkspace || !documents.length || quizLoading) return; setQuizLoading(true); setError(''); try { const response = await api.post(`/workspaces/${selectedWorkspace.id}/study`, { feature: 'quiz', prompt: 'Create a practice quiz from the uploaded study material', question_count: 5 }); setQuizQuestions(response.data.quiz || []); setQuizAnswers({}); setQuizIndex(0); setQuizScore(0); setQuizOpen(true) } catch (requestError) { setError(getError(requestError)) } finally { setQuizLoading(false) } }

  // Generate a grounded summary and key study points for the selected workspace.
  const summarizeWorkspace = async () => { if (!selectedWorkspace || !documents.length || summaryLoading) return; setSummaryLoading(true); setError(''); try { const response = await api.post(`/workspaces/${selectedWorkspace.id}/study`, { feature: 'summarize', prompt: 'Summarize all important concepts from the uploaded study material with headings, key points, and a short list of revision takeaways', question_count: 5 }); setSummary(response.data); } catch (requestError) { setError(getError(requestError)) } finally { setSummaryLoading(false) } }

  // Search indexed workspace chunks and display matching study passages.
  const searchNotes = async (event) => { event?.preventDefault(); if (!selectedWorkspace || !searchQuery.trim() || searchLoading) return; setSearchLoading(true); setError(''); try { const response = await api.post(`/workspaces/${selectedWorkspace.id}/search`, { query: searchQuery.trim(), limit: 8 }); setSearchResults(response.data.results || []) } catch (requestError) { setError(getError(requestError)) } finally { setSearchLoading(false) } }

  // Record a quiz answer and update the current score immediately.
  const answerQuiz = (optionIndex) => { const question = quizQuestions[quizIndex]; setQuizAnswers((current) => ({ ...current, [quizIndex]: optionIndex })); if (optionIndex === question.answer_index) setQuizScore((current) => current + 1) }

  // Send a question and render each streamed answer chunk inside the assistant bubble.
  const sendMessage = async (event, questionOverride = '') => {
    event?.preventDefault()
    if (!(questionOverride || input).trim() || !selectedWorkspace || sending) return
    const question = (questionOverride || input).trim()
    const userMessageId = `local-user-${Date.now()}`
    const assistantMessageId = `local-assistant-${Date.now()}`
    let streamedAnswer = ''
    setInput('')
    setSending(true)
    setError('')
    setMessages((current) => [...current, { id: userMessageId, role: 'user', content: question }, { id: assistantMessageId, role: 'assistant', content: '', sources: [], streaming: true }])
    try {
      await streamChat(`/workspaces/${selectedWorkspace.id}/chat/stream`, { question, conversation_id: activeConversation, mode: studyMode }, (streamEvent) => {
        if (streamEvent.type === 'meta') setActiveConversation(streamEvent.conversation_id)
        if (streamEvent.type === 'token') {
          streamedAnswer += streamEvent.text
          setMessages((current) => current.map((message) => message.id === assistantMessageId ? { ...message, content: streamedAnswer, streaming: true } : message))
        }
        if (streamEvent.type === 'done') setMessages((current) => current.map((message) => message.id === assistantMessageId ? { ...message, id: streamEvent.assistant_message_id, sources: streamEvent.sources || [], streaming: false } : message))
        if (streamEvent.type === 'error') throw new Error(streamEvent.message)
      })
      const conversationsResponse = await api.get(`/workspaces/${selectedWorkspace.id}/conversations`)
      setConversations(conversationsResponse.data)
    } catch (requestError) {
      setMessages((current) => current.filter((message) => message.id !== assistantMessageId))
      setError(requestError.message || getError(requestError))
    } finally {
      setSending(false)
    }
  }

  // Copy an assistant answer to the clipboard and show brief feedback.
  const copyMessage = async (message) => { await navigator.clipboard.writeText(message.content); setCopiedMessageId(message.id); window.setTimeout(() => setCopiedMessageId(null), 1500) }

  // Regenerate an answer by sending its preceding user question through streaming chat.
  const regenerateAnswer = (question) => { if (question && !sending) sendMessage(null, question) }

  // Clear the local session and return to the branded login screen.
  const logout = () => { localStorage.removeItem('note_ai_token'); localStorage.removeItem('note_ai_user'); setUser(null); setSettingsOpen(false) }

  if (!user || !localStorage.getItem('note_ai_token')) return <AuthScreen onAuthenticated={setUser} />

  return <div className="app-shell"><Sidebar user={user} workspaces={workspaces} selectedWorkspace={selectedWorkspace} conversations={conversations} activeConversation={activeConversation} onWorkspaceChange={(id) => setSelectedWorkspace(workspaces.find((workspace) => workspace.id === id))} onConversationChange={selectConversation} onNewChat={newChat} onCreateWorkspace={createWorkspace} onDeleteWorkspace={deleteWorkspace} onSettings={() => setSettingsOpen(true)} theme={theme} onToggleTheme={toggleTheme} collapsed={sidebarCollapsed} onToggleCollapsed={() => setSidebarCollapsed((current) => !current)} open={mobileSidebar} onClose={() => setMobileSidebar(false)} /><div className="app-main"><button className="search-notes-launcher" onClick={() => { setSearchResults([]); setSearchQuery(''); setSearchOpen(true) }} title="Search notes"><Search size={14} /> Search notes</button><header className="mobile-header"><button className="icon-button" onClick={() => setMobileSidebar(true)}><Menu size={18} /></button><Brand /><ThemeToggle theme={theme} onToggle={toggleTheme} /></header>{error && <div className="global-error"><span>{error}</span><button onClick={() => setError('')}><X size={14} /></button></div>}<ChatArea workspace={selectedWorkspace} messages={messages} input={input} setInput={setInput} mode={studyMode} setMode={setStudyMode} onSend={sendMessage} onCopy={copyMessage} onRegenerate={regenerateAnswer} copiedMessageId={copiedMessageId} sending={sending} onSuggestion={(suggestion) => setInput(suggestion)} theme={theme} onToggleTheme={toggleTheme} onToggleSidebar={() => setSidebarCollapsed((current) => !current)} user={user} onProfile={() => setProfileOpen(true)} onSettings={() => setSettingsOpen(true)} onHelp={() => setHelpOpen(true)} onLogout={logout} /><DocumentsPanel workspace={selectedWorkspace} documents={documents} onUpload={uploadDocument} onDelete={deleteDocument} onGenerateFlashcards={generateFlashcards} flashcardsLoading={flashcardsLoading} onGenerateQuiz={generateQuiz} quizLoading={quizLoading} onSummarize={summarizeWorkspace} summaryLoading={summaryLoading} /></div>{settingsOpen && <SettingsModal user={user} onClose={() => setSettingsOpen(false)} onLogout={logout} theme={theme} onToggleTheme={toggleTheme} />}{profileOpen && <ProfileModal user={user} onClose={() => setProfileOpen(false)} />}{helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}{summary && <SummaryModal summary={summary} onClose={() => setSummary(null)} />}{searchOpen && <SearchNotesModal results={searchResults} query={searchQuery} setQuery={setSearchQuery} loading={searchLoading} onSearch={searchNotes} onClose={() => setSearchOpen(false)} />}{flashcardsOpen && flashcards.length > 0 && <FlashcardsModal cards={flashcards} index={flashcardIndex} revealed={flashcardRevealed} onClose={() => setFlashcardsOpen(false)} onReveal={() => setFlashcardRevealed((current) => !current)} onNext={() => { setFlashcardIndex((current) => (current + 1) % flashcards.length); setFlashcardRevealed(false) }} />}{quizOpen && quizQuestions.length > 0 && <QuizModal questions={quizQuestions} index={quizIndex} answers={quizAnswers} score={quizScore} onClose={() => setQuizOpen(false)} onAnswer={answerQuiz} onNext={() => setQuizIndex((current) => current + 1)} />}</div>
}

export default App
