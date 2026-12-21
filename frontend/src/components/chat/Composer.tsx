import { ArrowUp, Mic, Paperclip, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { IconButton } from "@/components/common/IconButton";
import { cn } from "@/lib/utils";
import { useCogNote } from "@/store/cognote-store";

import { StudyContext } from "./StudyContext";

export function Composer({ onSend, autoFocus }: { onSend: (text: string) => void; autoFocus: boolean }) {
  const { streamingChatId, stopStreaming, uploadDocument } = useCogNote();
  const [value, setValue] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = streamingChatId !== null;
  const canSend = value.trim().length > 0 && !busy;

  useEffect(() => {
    const el = textarea.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  useEffect(() => {
    if (autoFocus) textarea.current?.focus();
  }, [autoFocus]);

  const submit = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="shrink-0 px-3 pb-3 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <StudyContext />
        <div className="rounded-[1.75rem] border border-border bg-card px-3 pb-2 pt-3 shadow-composer transition-[border-color,box-shadow] duration-200 focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10">
          <textarea
            ref={textarea}
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Message CogNote"
            placeholder="Ask CogNote anything about your study material..."
            className="scroll-thin block max-h-[220px] w-full resize-none bg-transparent px-2 py-1 text-[0.9675rem] leading-relaxed placeholder:text-muted-foreground focus:outline-hidden"
          />
          <div className="mt-1.5 flex items-center justify-between">
            <div className="flex items-center gap-0.5">
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx"
                className="hidden"
                aria-label="Upload a study document"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadDocument(file);
                  e.target.value = "";
                }}
              />
              <IconButton
                label="Attach PDF or DOCX"
                side="top"
                className="size-9 rounded-full"
                onClick={() => fileInput.current?.click()}
              >
                <Paperclip />
              </IconButton>
              <IconButton
                label="Voice input"
                side="top"
                className="size-9 rounded-full"
                onClick={() => toast("Voice input is coming soon")}
              >
                <Mic />
              </IconButton>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {busy ? (
                <motion.button
                  key="stop"
                  type="button"
                  aria-label="Stop generating"
                  onClick={stopStreaming}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  whileTap={{ scale: 0.9 }}
                  className="inline-flex size-9 items-center justify-center rounded-full bg-foreground text-background"
                >
                  <Square className="size-3.5 fill-current" />
                </motion.button>
              ) : (
                <motion.button
                  key="send"
                  type="button"
                  aria-label="Send message"
                  disabled={!canSend}
                  onClick={submit}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  whileHover={canSend ? { scale: 1.06 } : {}}
                  whileTap={canSend ? { scale: 0.9 } : {}}
                  className={cn(
                    "inline-flex size-9 items-center justify-center rounded-full transition-colors duration-200",
                    canSend
                      ? "bg-primary text-primary-foreground shadow-soft"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <ArrowUp className="size-[18px]" strokeWidth={2.4} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          CogNote can make mistakes. Verify important information with your study material.
        </p>
      </div>
    </div>
  );
}
