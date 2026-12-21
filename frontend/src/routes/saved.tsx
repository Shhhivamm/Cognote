import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownUp,
  Bookmark,
  Check,
  ChevronDown,
  Folder,
  FolderInput,
  FolderPlus,
  MoreHorizontal,
  Search,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { z } from "zod";

import { Markdown } from "@/components/chat/Markdown";
import { PageShell } from "@/components/common/PageShell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCogNote } from "@/store/cognote-store";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "az", label: "Title A–Z" },
] as const;

export const Route = createFileRoute("/saved")({
  validateSearch: z.object({
    q: z.string().optional(),
    folder: z.string().optional(),
    sort: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Saved Notes — CogNote" },
      { name: "description", content: "Your saved CogNote explanations, organized into subjects and folders." },
      { property: "og:title", content: "Saved Notes — CogNote" },
      { property: "og:description", content: "Your saved CogNote explanations, organized into subjects and folders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const { saved, folders, now, deleteSaved, moveSaved, addFolder } = useCogNote();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [folderName, setFolderName] = useState("");

  const query = search.q ?? "";
  const folder = folders.includes(search.folder ?? "") ? search.folder : undefined;
  const sort = SORTS.find((s) => s.value === search.sort) ?? SORTS[0];

  const visible = saved
    .filter(
      (n) =>
        (!folder || n.subject === folder) &&
        `${n.title} ${n.content}`.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort.value === "az"
        ? a.title.localeCompare(b.title)
        : sort.value === "oldest"
          ? a.savedAt - b.savedAt
          : b.savedAt - a.savedAt,
    );

  const pickFolder = (name: string | undefined) =>
    void navigate({ to: ".", search: (prev: Record<string, string | undefined>) => ({ ...prev, folder: name }), replace: true });

  const createFolder = () => {
    if (folderName.trim()) {
      addFolder(folderName);
      pickFolder(folderName.trim());
    }
    setFolderName("");
    setAdding(false);
  };

  return (
    <PageShell
      title="Saved Notes"
      description="Explanations you saved from your conversations, organized by subject."
    >
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {[undefined, ...folders].map((name) => {
          const active = folder === name;
          const count = name ? saved.filter((n) => n.subject === name).length : saved.length;
          return (
            <button
              key={name ?? "__all"}
              type="button"
              aria-pressed={active}
              onClick={() => pickFolder(name)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-all duration-150 active:scale-95",
                active
                  ? "border-primary/30 bg-primary-soft text-primary-soft-foreground"
                  : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {name ? <Folder className="size-3.5" /> : <Bookmark className="size-3.5" />}
              {name ?? "All notes"}
              <span className="text-xs tabular-nums opacity-70">{count}</span>
            </button>
          );
        })}
        {adding ? (
          <input
            autoFocus
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onBlur={createFolder}
            onKeyDown={(e) => {
              if (e.key === "Enter") createFolder();
              if (e.key === "Escape") {
                setFolderName("");
                setAdding(false);
              }
            }}
            placeholder="Folder name"
            aria-label="New folder name"
            className="h-8 w-36 rounded-full border border-ring bg-background px-3 text-sm focus:outline-hidden"
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-border px-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <FolderPlus className="size-3.5" /> New folder
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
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
            placeholder="Search saved notes"
            aria-label="Search saved notes"
            className="min-w-0 flex-1 bg-transparent placeholder:text-muted-foreground focus:outline-hidden"
          />
        </label>
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <ArrowDownUp className="size-4 text-muted-foreground" />
            {sort.label}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Sort by</DropdownMenuLabel>
            {SORTS.map((s) => (
              <DropdownMenuItem
                key={s.value}
                onSelect={() =>
                  void navigate({
                    to: ".",
                    search: (prev: Record<string, string | undefined>) => ({ ...prev, sort: s.value === "newest" ? undefined : s.value }),
                    replace: true,
                  })
                }
              >
                <span className="flex-1">{s.label}</span>
                {s.value === sort.value && <Check className="size-4 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ul className="mt-5 space-y-3">
        <AnimatePresence initial={false}>
          {visible.map((note) => {
            const open = openId === note.id;
            return (
              <motion.li
                key={note.id}
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.22 }}
                className="rounded-2xl border border-border bg-card transition-shadow hover:shadow-soft"
              >
                <div className="flex items-center gap-2 p-2 pl-4">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : note.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{note.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {note.subject} · Saved {formatRelative(note.savedAt, now)} · From “{note.source}”
                      </span>
                    </span>
                    <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
                      <ChevronDown className="size-4 text-muted-foreground" />
                    </motion.span>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`Options for ${note.title}`}
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <FolderInput className="size-4" /> Move to folder
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          {folders.map((f) => (
                            <DropdownMenuItem key={f} onSelect={() => moveSaved(note.id, f)}>
                              <span className="flex-1">{f}</span>
                              {f === note.subject && <Check className="size-4 text-primary" />}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => deleteSaved(note.id)}
                      >
                        <Trash2 className="size-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-border px-4 py-5 sm:px-6">
                        <Markdown content={note.content} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {visible.length === 0 && (
        <div className="mt-2 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <Bookmark className="mx-auto mb-3 size-6 text-muted-foreground" />
          <p className="text-sm font-medium">No saved notes here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Use the bookmark under any CogNote answer to keep it for revision.
          </p>
        </div>
      )}
    </PageShell>
  );
}
