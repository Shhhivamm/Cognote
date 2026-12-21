import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Search } from "lucide-react";
import { motion } from "motion/react";
import { z } from "zod";

import { PageShell } from "@/components/common/PageShell";
import { formatTime, formatDate, groupChats } from "@/lib/format";
import { useCogNote } from "@/store/cognote-store";

export const Route = createFileRoute("/history")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Study History — CogNote" },
      { name: "description", content: "Look back at every study session you have had with CogNote." },
      { property: "og:title", content: "Study History — CogNote" },
      { property: "og:description", content: "Look back at every study session you have had with CogNote." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { chats, documents, now } = useCogNote();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const query = search.q ?? "";

  const q = query.trim().toLowerCase();
  const groups = groupChats(
    q ? chats.filter((c) => `${c.title} ${c.subject}`.toLowerCase().includes(q)) : chats,
    now,
  );

  return (
    <PageShell title="Study History" description="Every session you have studied with CogNote, most recent first.">
      <label className="mt-6 flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm transition-[border-color,box-shadow] focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 sm:max-w-xs">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) =>
            void navigate({ to: ".", search: { q: e.target.value || undefined }, replace: true })
          }
          placeholder="Search by topic or subject"
          aria-label="Search study history"
          className="min-w-0 flex-1 bg-transparent placeholder:text-muted-foreground focus:outline-hidden"
        />
      </label>

      {groups.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">No study sessions match your search.</p>
      )}

      <div className="mt-6 space-y-8">
        {groups.map((group, gi) => (
          <section key={group.label}>
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{group.label}</h2>
            <ol className="relative mt-3 space-y-2 border-l border-border pl-5">
              {group.chats.map((chat, i) => {
                const doc = documents.find((d) => d.id === chat.documentId);
                return (
                  <motion.li
                    key={chat.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: Math.min(0.4, gi * 0.08 + i * 0.04) }}
                    className="relative"
                  >
                    <span className="absolute -left-[25px] top-5 size-2 rounded-full bg-primary ring-4 ring-background" />
                    <Link
                      to="/c/$chatId"
                      params={{ chatId: chat.id }}
                      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-transparent px-4 py-3 transition-all duration-200 hover:border-border hover:bg-card hover:shadow-soft focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{chat.title}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-primary-soft-foreground">
                            {chat.subject}
                          </span>
                          <span>
                            {group.label === "Today" || group.label === "Yesterday"
                              ? formatTime(chat.updatedAt)
                              : formatDate(chat.updatedAt)}
                          </span>
                          <span>· {chat.messages.length} messages</span>
                          {doc && (
                            <span className="inline-flex min-w-0 items-center gap-1">
                              · <BookOpen className="size-3 shrink-0" />
                              <span className="truncate">{doc.name}</span>
                            </span>
                          )}
                        </span>
                      </span>
                      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                    </Link>
                  </motion.li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
