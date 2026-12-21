import { createFileRoute } from "@tanstack/react-router";

import { ChatView } from "@/components/chat/ChatView";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CogNote — What would you like to study today?" },
      {
        name: "description",
        content:
          "Ask CogNote to summarize your notes, explain difficult concepts, generate practice questions and create revision notes.",
      },
      { property: "og:title", content: "CogNote — What would you like to study today?" },
      {
        property: "og:description",
        content:
          "Ask CogNote to summarize your notes, explain difficult concepts, generate practice questions and create revision notes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ChatView chatId={null} />;
}
