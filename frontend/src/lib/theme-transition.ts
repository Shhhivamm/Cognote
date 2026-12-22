import type { MouseEvent as ReactMouseEvent } from "react";
import type { Theme } from "@/lib/types";

import { flushSync } from "react-dom";

// Measure the control before a menu closes, including for keyboard activation.
export function changeThemeFromPoint(theme: Theme, event: ReactMouseEvent | Event, setTheme: (theme: Theme) => void) {
  const element = event.currentTarget instanceof Element ? event.currentTarget : null;
  const bounds = element?.getBoundingClientRect();
  const x = bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2;
  const y = bounds ? bounds.top + bounds.height / 2 : window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const root = document.documentElement;
  if (root.classList.contains("dark") === (theme === "dark")) return;
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setTheme(theme);
    return;
  }
  root.style.setProperty("--theme-x", `${x}px`);
  root.style.setProperty("--theme-y", `${y}px`);
  root.style.setProperty("--theme-radius", `${radius}px`);

  // Keep the native method bound to document and commit React before the new snapshot.
  document.startViewTransition(() => {
    root.classList.toggle("dark", theme === "dark");
    flushSync(() => setTheme(theme));
  });
}
