import { Navigate, createFileRoute } from "@tanstack/react-router";

import { ChatView } from "@/components/chat/ChatView";
import { useCogNote } from "@/store/cognote-store";

export const Route = createFileRoute("/c/$chatId")({
  head: () => ({
    meta: [
      { title: "Conversation — CogNote" },
      { name: "description", content: "A study conversation with CogNote, your AI study companion." },
      { property: "og:title", content: "Conversation — CogNote" },
      { property: "og:description", content: "A study conversation with CogNote, your AI study companion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Conversation,
});

function Conversation() {
  const { chatId } = Route.useParams();
  const { chats } = useCogNote();
  if (!chats.some((c) => c.id === chatId)) return <Navigate to="/" replace />;
  return <ChatView chatId={chatId} />;
}
