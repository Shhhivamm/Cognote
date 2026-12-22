import { useNavigate } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { useIsMobile } from "@/hooks/use-mobile";
import { useCogNote } from "@/store/cognote-store";

import { Composer } from "./Composer";
import { MessageItem } from "./MessageItem";
import { WelcomeScreen } from "./WelcomeScreen";

export function ChatView({ chatId }: { chatId: string | null }) {
  const { chats, sendMessage, streamingChatId } = useCogNote();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const chat = chatId ? chats.find((c) => c.id === chatId) : undefined;
  const messages = chat?.messages ?? [];

  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [showJump, setShowJump] = useState(false);

  const scrollToBottom = useCallback((behavior: ScrollBehavior) => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    pinned.current = distance < 80;
    setShowJump(distance > 240);
  };

  // Open a conversation at its latest message.
  useLayoutEffect(() => {
    pinned.current = true;
    if (chatId) scrollToBottom("instant");
    else scroller.current?.scrollTo({ top: 0 });
  }, [chatId, scrollToBottom]);

  // Follow the answer as it is written, unless the reader scrolled up.
  const last = messages[messages.length - 1];
  useEffect(() => {
    if (pinned.current && messages.length > 0) scrollToBottom("instant");
  }, [messages.length, last?.content, last?.status, scrollToBottom]);

  const handleSend = (text: string) => {
    pinned.current = true;
    const id = sendMessage(chatId, text);
    if (id && !chat) void navigate({ to: "/c/$chatId", params: { chatId: id } });
  };

  return (
    <div className="relative flex h-full flex-col">
      <div ref={scroller} onScroll={onScroll} className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        {chat && messages.length > 0 ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-10 pt-6 sm:px-6">
            {messages.map((m) => (
              <MessageItem key={m.id} chat={chat} message={m} busy={streamingChatId !== null} />
            ))}
          </div>
        ) : (
          <WelcomeScreen onPick={handleSend} />
        )}
      </div>

      <div className="relative">
        <AnimatePresence>
          {showJump && (
            <motion.button
              type="button"
              aria-label="Scroll to latest message"
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={{ duration: 0.18 }}
              onClick={() => scrollToBottom("smooth")}
              className="absolute -top-12 left-1/2 z-10 inline-flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-soft hover:text-foreground"
            >
              <ArrowDown className="size-4" />
            </motion.button>
          )}
        </AnimatePresence>
        <Composer onSend={handleSend} autoFocus={!isMobile} />
      </div>
    </div>
  );
}
