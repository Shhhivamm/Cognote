import type { Chat } from "./types";

const DAY = 86_400_000;

function startOfDay(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export const DATE_GROUPS = ["Today", "Yesterday", "Previous 7 Days", "Older"] as const;
export type DateGroup = (typeof DATE_GROUPS)[number];

export function dateGroup(ts: number, now: number): DateGroup {
  const days = Math.round((startOfDay(now) - startOfDay(ts)) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days <= 7) return "Previous 7 Days";
  return "Older";
}

export function groupChats(chats: Chat[], now: number) {
  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);
  return DATE_GROUPS.map((label) => ({
    label,
    chats: sorted.filter((c) => dateGroup(c.updatedAt, now) === label),
  })).filter((g) => g.chats.length > 0);
}

export function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export function formatRelative(ts: number, now: number) {
  const group = dateGroup(ts, now);
  if (group === "Today") return `Today, ${formatTime(ts)}`;
  if (group === "Yesterday") return `Yesterday, ${formatTime(ts)}`;
  return formatDate(ts);
}

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function titleFromPrompt(prompt: string) {
  const clean = prompt.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? `${clean.slice(0, 42).trimEnd()}…` : clean;
}
