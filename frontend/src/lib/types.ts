import type { BackendDocument, Conversation, Source, User, Workspace } from "@/lib/api";

export type Role = "user" | "assistant";
export type MessageStatus = "thinking" | "streaming" | "done";
export type Feedback = "up" | "down" | null;
export type Theme = "light" | "dark";

export interface Message { id: string; role: Role; content: string; createdAt: number; status: MessageStatus; feedback: Feedback; sources: Source[] }
export interface Chat { id: string; backendId?: string; title: string; subject: string; createdAt: number; updatedAt: number; documentId: string | null; messages: Message[] }
export type DocType = "PDF" | "DOCX" | "TXT";
export type DocStatus = "processing" | "ready" | "failed";
export interface StudyDocument { id: string; name: string; type: DocType; subject: string; sizeLabel: string; pages: number | null; uploadedAt: number; status: DocStatus; outline: string[]; excerpt: string; backend: BackendDocument }
export interface SavedNote { id: string; title: string; subject: string; content: string; savedAt: number; source: string }
export type CurrentUser = User;
export type CurrentWorkspace = Workspace;
export type BackendConversation = Conversation;
