import {
    Bookmark,
    BookmarkCheck,
    Check,
    Copy,
    RefreshCw,
    ThumbsDown,
    ThumbsUp,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { memo, useState } from "react";

import { IconButton } from "@/components/common/IconButton";
import { LogoMark } from "@/components/common/Logo";
import { formatTime } from "@/lib/format";
import type { Chat, Message } from "@/lib/types";
import { useCogNote } from "@/store/cognote-store";

import { Markdown } from "./Markdown";

function ThinkingDots() {
    return (
        <div className="flex h-7 items-center gap-1.5" role="status" aria-label="CogNote is thinking">
            {[0, 1, 2].map((i) => (
                <motion.span
                    key={i}
                    className="size-2 rounded-full bg-primary"
                    animate={{ y: [0, -5, 0], opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
                />
            ))}
        </div>
    );
}

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <IconButton
            label={copied ? "Copied" : "Copy"}
            onClick={async () => {
                await navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
            }}
        >
            <AnimatePresence mode="wait" initial={false}>
                <motion.span
                    key={copied ? "check" : "copy"}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ duration: 0.12 }}
                >
                    {copied ? <Check /> : <Copy />}
                </motion.span>
            </AnimatePresence>
        </IconButton>
    );
}

export const MessageItem = memo(function MessageItem({
    chat,
    message,
    busy,
}: {
    chat: Chat;
    message: Message;
    busy: boolean;
}) {
    const { regenerate, setFeedback, saveNote, isSaved } = useCogNote();
    const saved = isSaved(message.id);

    if (message.role === "user") {
        return (
            <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="group flex flex-col items-end"
            >
                <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-lg bg-muted px-4 py-2.5 text-[0.9675rem] leading-relaxed sm:max-w-[75%]">
                    {message.content}
                </div>
                <span className="mt-1 pr-1 text-[11px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    {formatTime(message.createdAt)}
                </span>
            </motion.div>
        );
    }

    const done = message.status === "done";

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="group flex gap-3 sm:gap-4"
        >
            <LogoMark className="mt-0.5 size-7 rounded-lg" />
            <div className="min-w-0 flex-1">
                {message.status === "thinking" ? (
                    <ThinkingDots />
                ) : (
                    <Markdown content={message.content} streaming={message.status === "streaming"} />
                )}

                {done && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                        className="mt-2 flex items-center gap-0.5 -ml-1.5"
                    >
                        <CopyButton text={message.content} />
                        <IconButton label="Regenerate" disabled={busy} onClick={() => regenerate(chat.id, message.id)}>
                            <RefreshCw />
                        </IconButton>
                        <IconButton
                            label="Good response"
                            active={message.feedback === "up"}
                            onClick={() => setFeedback(chat.id, message.id, message.feedback === "up" ? null : "up")}
                        >
                            <ThumbsUp className={message.feedback === "up" ? "fill-current" : ""} />
                        </IconButton>
                        <IconButton
                            label="Bad response"
                            active={message.feedback === "down"}
                            onClick={() =>
                                setFeedback(chat.id, message.id, message.feedback === "down" ? null : "down")
                            }
                        >
                            <ThumbsDown className={message.feedback === "down" ? "fill-current" : ""} />
                        </IconButton>
                        <IconButton
                            label={saved ? "Saved to notes" : "Save to notes"}
                            active={saved}
                            disabled={saved}
                            className="disabled:opacity-100"
                            onClick={() => saveNote(chat, message)}
                        >
                            {saved ? <BookmarkCheck /> : <Bookmark />}
                        </IconButton>
                        <span className="ml-2 text-[11px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                            {formatTime(message.createdAt)}
                        </span>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
});
