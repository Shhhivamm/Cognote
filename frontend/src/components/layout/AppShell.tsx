// Main authenticated application shell.

import { Link, useLocation } from "@tanstack/react-router";
import { Moon, PanelLeft, SquarePen, Sun } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, type ReactNode } from "react";

import { IconButton } from "@/components/common/IconButton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCogNote } from "@/store/cognote-store";
import { changeThemeFromPoint } from "@/lib/theme-transition";

import { Sidebar } from "./Sidebar";

const TITLES: Record<string, string> = {
  "/notes": "My Notes",
  "/saved": "Saved Notes",
  "/history": "Study History",
};

const spring = { type: "spring", stiffness: 380, damping: 38 } as const;

export function AppShell({ children }: { children: ReactNode }) {
  const {
    chats,
    theme,
    setTheme,
    sidebarOpen,
    setSidebarOpen,
    mobileSidebarOpen,
    setMobileSidebarOpen,
  } = useCogNote();
  const isMobile = useIsMobile();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isMobile) setMobileSidebarOpen(false);
  }, [isMobile, setMobileSidebarOpen]);

  const chatTitle = pathname.startsWith("/c/")
    ? chats.find((c) => c.id === decodeURIComponent(pathname.slice(3)))?.title
    : undefined;
  const title = chatTitle ?? TITLES[pathname] ?? "CogNote";
  const sidebarVisible = isMobile ? mobileSidebarOpen : sidebarOpen;
  const openSidebar = () => (isMobile ? setMobileSidebarOpen(true) : setSidebarOpen(true));

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={300}>
        <div className="flex h-dvh overflow-hidden bg-background text-foreground">
          {/* Docked sidebar (desktop) */}
          <motion.aside
            initial={false}
            animate={{ width: !isMobile && sidebarOpen ? 280 : 0 }}
            transition={spring}
            className="hidden shrink-0 overflow-hidden border-r border-sidebar-border md:block"
            aria-hidden={!sidebarOpen}
          >
            <Sidebar onCollapse={() => setSidebarOpen(false)} onNavigate={() => {}} />
          </motion.aside>

          {/* Drawer sidebar (mobile) */}
          <AnimatePresence>
            {isMobile && mobileSidebarOpen && (
              <>
                <motion.div
                  key="backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setMobileSidebarOpen(false)}
                  className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-[2px]"
                />
                <motion.aside
                  key="drawer"
                  initial={{ x: -290 }}
                  animate={{ x: 0 }}
                  exit={{ x: -290 }}
                  transition={spring}
                  className="fixed inset-y-0 left-0 z-50 shadow-2xl"
                >
                  <Sidebar
                    onCollapse={() => setMobileSidebarOpen(false)}
                    onNavigate={() => setMobileSidebarOpen(false)}
                  />
                </motion.aside>
              </>
            )}
          </AnimatePresence>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex h-14 shrink-0 items-center gap-1 px-3">
              <AnimatePresence initial={false}>
                {!sidebarVisible && (
                  <motion.div
                    key="open"
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-1 overflow-hidden"
                  >
                    <IconButton label="Open sidebar" onClick={openSidebar}>
                      <PanelLeft />
                    </IconButton>
                    <Link
                      to="/"
                      aria-label="New chat"
                      className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <SquarePen className="size-4" />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait" initial={false}>
                <motion.h1
                  key={title}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="min-w-0 flex-1 truncate px-2 text-sm font-medium"
                >
                  {title}
                </motion.h1>
              </AnimatePresence>

              <IconButton
                label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                onClick={(event) =>
                  changeThemeFromPoint(theme === "dark" ? "light" : "dark", event, setTheme)
                }
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    {theme === "dark" ? <Sun /> : <Moon />}
                  </motion.span>
                </AnimatePresence>
              </IconButton>
            </header>

            <main className="min-h-0 flex-1">{children}</main>
          </div>
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}
