import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  FileText,
  FileType2,
  Loader2,
  MessageSquare,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { z } from "zod";

import { IconButton } from "@/components/common/IconButton";
import { PageShell } from "@/components/common/PageShell";
import { formatDate } from "@/lib/format";
import type { StudyDocument } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCogNote } from "@/store/cognote-store";

const FILTERS = ["All", "PDF", "DOCX"] as const;

export const Route = createFileRoute("/notes")({
  validateSearch: z.object({
    q: z.string().optional(),
    type: z.string().optional(),
    doc: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "My Notes — CogNote" },
      { name: "description", content: "Upload, search and preview the study documents CogNote learns from." },
      { property: "og:title", content: "My Notes — CogNote" },
      { property: "og:description", content: "Upload, search and preview the study documents CogNote learns from." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotesPage,
});

function FileBadge({ doc, large = false }: { doc: StudyDocument; large?: boolean }) {
  const Icon = doc.type === "PDF" ? FileText : FileType2;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground",
        large ? "size-12" : "size-10",
      )}
    >
      <Icon className={large ? "size-6" : "size-5"} />
    </span>
  );
}

function Status({ doc }: { doc: StudyDocument }) {
  return doc.status === "ready" ? (
    <span className="inline-flex items-center gap-1 text-xs text-success">
      <CheckCircle2 className="size-3.5" /> Ready
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-warning">
      <Loader2 className="size-3.5 animate-spin" /> Processing
    </span>
  );
}

function NotesPage() {
  const { documents, uploadDocument, deleteDocument, setActiveDocument, activeDocument } = useCogNote();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const goTo = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);

  const query = search.q ?? "";
  const filter = FILTERS.find((f) => f === search.type) ?? "All";
  const selected = documents.find((d) => d.id === search.doc) ?? null;

  const visible = documents.filter(
    (d) =>
      (filter === "All" || d.type === filter) &&
      `${d.name} ${d.subject}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const select = (id: string | undefined) =>
    void navigate({ to: ".", search: (prev: Record<string, string | undefined>) => ({ ...prev, doc: id }), replace: true });

  const study = (doc: StudyDocument) => {
    setActiveDocument(doc.id);
    void goTo({ to: "/" });
  };

  return (
    <PageShell
      title="My Notes"
      description="The study documents CogNote reads from when it answers you."
      actions={
        <>
          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            aria-label="Upload document file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadDocument(file);
              e.target.value = "";
            }}
          />
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => fileInput.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-soft"
          >
            <Upload className="size-4" /> Upload document
          </motion.button>
        </>
      }
    >
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm transition-[border-color,box-shadow] focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 sm:max-w-xs">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) =>
              void navigate({
                to: ".",
                search: (prev: Record<string, string | undefined>) => ({ ...prev, q: e.target.value || undefined }),
                replace: true,
              })
            }
            placeholder="Search documents"
            aria-label="Search documents"
            className="min-w-0 flex-1 bg-transparent placeholder:text-muted-foreground focus:outline-hidden"
          />
        </label>
        <div role="tablist" aria-label="Filter by file type" className="flex rounded-full bg-muted p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() =>
                void navigate({
                  to: ".",
                  search: (prev: Record<string, string | undefined>) => ({ ...prev, type: f === "All" ? undefined : f }),
                  replace: true,
                })
              }
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-sm transition-colors",
                filter === f ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {filter === f && (
                <motion.span
                  layoutId="notes-filter"
                  className="absolute inset-0 rounded-full bg-background shadow-xs"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <ul className="overflow-hidden rounded-2xl border border-border bg-card">
          <AnimatePresence initial={false}>
            {visible.map((doc) => (
              <motion.li
                key={doc.id}
                layout
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="border-b border-border last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => select(doc.id)}
                  aria-pressed={selected?.id === doc.id}
                  className={cn(
                    "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60 focus-visible:outline-hidden focus-visible:bg-accent",
                    selected?.id === doc.id && "bg-accent/70",
                  )}
                >
                  <FileBadge doc={doc} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{doc.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {doc.type} · {doc.sizeLabel} · Uploaded {formatDate(doc.uploadedAt)}
                    </span>
                  </span>
                  <Status doc={doc} />
                </button>
                {doc.status === "processing" && <div className="shimmer-bar h-0.5 w-full" />}
              </motion.li>
            ))}
          </AnimatePresence>
          {visible.length === 0 && (
            <li className="px-4 py-14 text-center text-sm text-muted-foreground">
              No documents match. Try a different search or upload a new document.
            </li>
          )}
        </ul>

        <AnimatePresence mode="wait">
          {selected ? (
            <motion.aside
              key={selected.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Document preview"
              className="rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-0"
            >
              <div className="flex items-start gap-3">
                <FileBadge doc={selected} large />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold leading-snug">{selected.name}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {selected.subject}
                    {selected.pages ? ` · ${selected.pages} pages` : ""}
                  </p>
                </div>
                <IconButton label="Close preview" onClick={() => select(undefined)}>
                  <X />
                </IconButton>
              </div>

              {selected.status === "processing" ? (
                <div className="mt-5 space-y-2.5">
                  <p className="text-sm text-muted-foreground">CogNote is reading this document…</p>
                  {[100, 92, 96, 70].map((w, i) => (
                    <div key={i} className="shimmer-bar h-3 rounded-full" style={{ width: `${w}%` }} />
                  ))}
                </div>
              ) : (
                <>
                  <div className="mt-5 rounded-xl border border-border bg-background p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Preview
                    </p>
                    <p className="mt-2 text-sm leading-relaxed">
                      {selected.excerpt ||
                        "This document is ready. Ask CogNote about it to get summaries, explanations and practice questions."}
                    </p>
                  </div>
                  {selected.outline.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Contents
                      </p>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {selected.outline.map((line) => (
                          <li key={line} className="text-muted-foreground">
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}

              <div className="mt-5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={selected.status !== "ready"}
                  onClick={() => study(selected)}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                >
                  <MessageSquare className="size-4" />
                  {activeDocument?.id === selected.id ? "Continue studying" : "Study this document"}
                </button>
                <IconButton
                  label="Delete document"
                  className="size-9 border border-border hover:text-destructive"
                  onClick={() => {
                    deleteDocument(selected.id);
                    select(undefined);
                  }}
                >
                  <Trash2 />
                </IconButton>
              </div>
            </motion.aside>
          ) : (
            <motion.aside
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="hidden rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground lg:block"
            >
              <FileText className="mx-auto mb-3 size-6" />
              Select a document to preview it.
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </PageShell>
  );
}
