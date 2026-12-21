import { BookOpen, Check, ChevronDown, Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCogNote } from "@/store/cognote-store";

/** "Studying from: …" chip shown above the message box. */
export function StudyContext() {
  const { activeDocument, documents, setActiveDocument } = useCogNote();

  return (
    <AnimatePresence initial={false}>
      {activeDocument && (
        <motion.div
          key="context"
          initial={{ opacity: 0, height: 0, y: 6 }}
          animate={{ opacity: 1, height: "auto", y: 0 }}
          exit={{ opacity: 0, height: 0, y: 6 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="mb-2 inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-primary-soft py-1 pl-3 pr-1 text-xs text-primary-soft-foreground">
            {activeDocument.status === "processing" ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin" />
            ) : (
              <BookOpen className="size-3.5 shrink-0" />
            )}
            <span className="ml-1 shrink-0 opacity-80">
              {activeDocument.status === "processing" ? "Reading:" : "Studying from:"}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Switch study document"
                className="inline-flex min-w-0 items-center gap-1 rounded-full px-1.5 py-0.5 font-medium transition-colors hover:bg-background/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="truncate">{activeDocument.name}</span>
                <ChevronDown className="size-3 shrink-0" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                  Switch study document
                </DropdownMenuLabel>
                {documents.map((doc) => (
                  <DropdownMenuItem key={doc.id} onSelect={() => setActiveDocument(doc.id)}>
                    <span className="min-w-0 flex-1 truncate">{doc.name}</span>
                    {doc.id === activeDocument.id && <Check className="size-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              type="button"
              aria-label="Remove study document"
              onClick={() => setActiveDocument(null)}
              className="inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-background/70"
            >
              <X className="size-3" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
