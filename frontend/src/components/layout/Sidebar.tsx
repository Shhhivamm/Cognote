import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  FolderOpen,
  History,
  MessageSquare,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import { IconButton } from "@/components/common/IconButton";
import { LogoMark } from "@/components/common/Logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { groupChats } from "@/lib/format";
import type { Chat } from "@/lib/types";
import { cn } from "@/lib/utils";
import { changeThemeFromPoint } from "@/lib/theme-transition";
import { useCogNote } from "@/store/cognote-store";

import { SettingsDialog } from "./SettingsDialog";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

const NAV: { to: "/" | "/notes" | "/saved" | "/history"; label: string; icon: LucideIcon }[] = [
  { to: "/", label: "Chats", icon: MessageSquare },
  { to: "/notes", label: "My Notes", icon: FolderOpen },
  { to: "/saved", label: "Saved Notes", icon: Bookmark },
  { to: "/history", label: "Study History", icon: History },
];

function ConversationRow({ chat, active, onNavigate }: { chat: Chat; active: boolean; onNavigate: () => void }) {
  const { renameChat, deleteChat } = useCogNote();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(chat.title);
  const [menuOpen, setMenuOpen] = useState(false);

  const commit = () => {
    renameChat(chat.id, draft);
    setEditing(false);
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, height: 0, x: -12 }}
      transition={{ duration: 0.2 }}
      className="group/row relative"
    >
      {editing ? (
        <input
          autoFocus
          value={draft}
          aria-label="Conversation name"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          className="h-9 w-full rounded-lg border border-ring bg-background px-2.5 text-sm focus:outline-hidden"
        />
      ) : (
        <>
          <Link
            to="/c/$chatId"
            params={{ chatId: chat.id }}
            onClick={onNavigate}
            className={cn(
              "flex h-9 items-center rounded-lg pl-2.5 pr-9 text-sm transition-colors duration-150 hover:bg-sidebar-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              active && "bg-sidebar-accent font-medium",
            )}
          >
            <span className="truncate">{chat.title}</span>
          </Link>
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              aria-label={`Options for ${chat.title}`}
              className={cn(
                "absolute right-1 top-1 inline-flex size-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover/row:opacity-100",
                (menuOpen || active) && "opacity-100",
              )}
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              <DropdownMenuItem
                onSelect={() => {
                  setDraft(chat.title);
                  setEditing(true);
                }}
              >
                <Pencil className="size-4" /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => {
                  deleteChat(chat.id);
                  if (active) void navigate({ to: "/" });
                }}
              >
                <Trash2 className="size-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </motion.li>
  );
}

/** Sidebar contents; the shell decides whether it is docked or a drawer. */
export function Sidebar({ onCollapse, onNavigate }: { onCollapse: () => void; onNavigate: () => void }) {
  const { chats, now, theme, setTheme } = useCogNote();
  const { pathname } = useLocation();
  const [query, setQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupChats(q ? chats.filter((c) => c.title.toLowerCase().includes(q)) : chats, now);
  }, [chats, now, query]);

  const activeChatId = pathname.startsWith("/c/") ? decodeURIComponent(pathname.slice(3)) : null;
  const isActive = (to: string) => (to === "/" ? pathname === "/" || pathname.startsWith("/c/") : pathname === to);

  return (
    <div className="flex h-full w-[280px] flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 shrink-0 items-center justify-between px-3">
        <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">CogNote</span>
        </Link>
        <IconButton label="Close sidebar" side="right" onClick={onCollapse} className="hover:bg-sidebar-accent">
          <PanelLeftClose />
        </IconButton>
      </div>

      <div className="shrink-0 space-y-2 px-3">
        <WorkspaceSwitcher onNavigate={onNavigate} />
        <Link
          to="/"
          onClick={onNavigate}
          className="group flex h-10 items-center gap-2.5 rounded-xl border border-sidebar-border bg-background px-3 text-sm font-medium shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-soft active:scale-[0.98]"
        >
          <Plus className="size-4 text-primary transition-transform duration-300 group-hover:rotate-90" />
          New Chat
        </Link>
        <label className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors focus-within:bg-sidebar-accent hover:bg-sidebar-accent">
          <Search className="size-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="min-w-0 flex-1 bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-hidden"
          />
        </label>
      </div>

      <nav aria-label="Main" className="mt-2 shrink-0 space-y-0.5 px-3">
        {NAV.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-lg bg-sidebar-accent"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <item.icon className={cn("relative size-4", active && "text-primary")} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="scroll-thin mt-4 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {groups.length === 0 ? (
          <p className="px-2.5 py-6 text-center text-sm text-muted-foreground">
            {query ? "No conversations match your search." : "Your conversations will appear here."}
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="mb-4">
              <h2 className="px-2.5 pb-1.5 text-xs font-medium text-muted-foreground">{group.label}</h2>
              <ul className="space-y-0.5">
                <AnimatePresence initial={false}>
                  {group.chats.map((chat) => (
                    <ConversationRow
                      key={chat.id}
                      chat={chat}
                      active={chat.id === activeChatId}
                      onNavigate={onNavigate}
                    />
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          ))
        )}
      </div>

      <div className="shrink-0 border-t border-sidebar-border p-2">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              S
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">Shivam</span>
              <span className="block truncate text-xs text-muted-foreground">Student</span>
            </span>
            <Settings className="size-4 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-[256px]">
            <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
              <Settings className="size-4" /> Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(event) =>
                changeThemeFromPoint(theme === "dark" ? "light" : "dark", event, setTheme)
              }
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              {theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
