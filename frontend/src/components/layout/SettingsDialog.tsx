import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Theme } from "@/lib/types";
import { cn } from "@/lib/utils";
import { changeThemeFromPoint } from "@/lib/theme-transition";
import { useCogNote } from "@/store/cognote-store";

const OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { theme, setTheme, chats, documents, saved } = useCogNote();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Adjust how CogNote looks for you.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Appearance</p>
              <p className="text-sm text-muted-foreground">Choose a light or dark look.</p>
            </div>
            <div role="radiogroup" aria-label="Appearance" className="flex rounded-full bg-muted p-1">
              {OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={theme === option.value}
                  onClick={(event) => changeThemeFromPoint(option.value, event, setTheme)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors",
                    theme === option.value ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {theme === option.value && (
                    <motion.span
                      layoutId="theme-pill"
                      className="absolute inset-0 rounded-full bg-background shadow-xs"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <option.icon className="relative size-3.5" />
                  <span className="relative">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
            {[
              ["Conversations", chats.length],
              ["Documents", documents.length],
              ["Saved notes", saved.length],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl bg-muted px-2 py-3">
                <p className="text-lg font-semibold tabular-nums">{count}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
