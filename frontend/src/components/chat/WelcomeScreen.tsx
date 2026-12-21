import { FileText, HelpCircle, Lightbulb, NotebookPen, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";

import { LogoMark } from "@/components/common/Logo";
import { useCogNote } from "@/store/cognote-store";

interface Suggestion {
  icon: LucideIcon;
  title: string;
  description: string;
  prompt: (doc: string | null) => string;
}

const suggestions: Suggestion[] = [
  {
    icon: FileText,
    title: "Summarize My Notes",
    description: "Get the key ideas of a chapter in a few clear points.",
    prompt: (doc) => (doc ? `Summarize the key points of ${doc}` : "Summarize my notes into the key points"),
  },
  {
    icon: Lightbulb,
    title: "Explain a Difficult Concept",
    description: "Break a tough topic down with simple steps and analogies.",
    prompt: (doc) =>
      doc
        ? `Explain the most difficult concept in ${doc} in simple terms`
        : "Explain a difficult concept from my course in simple terms",
  },
  {
    icon: HelpCircle,
    title: "Generate Practice Questions",
    description: "Test yourself with questions and a worked answer key.",
    prompt: (doc) => (doc ? `Generate practice questions from ${doc}` : "Generate practice questions for my exam"),
  },
  {
    icon: NotebookPen,
    title: "Create Revision Notes",
    description: "Turn long material into a compact sheet for exam day.",
    prompt: (doc) => (doc ? `Create revision notes for ${doc}` : "Create revision notes for my next exam"),
  },
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
};

export function WelcomeScreen({ onPick }: { onPick: (prompt: string) => void }) {
  const { activeDocument } = useCogNote();
  const docName = activeDocument?.status === "ready" ? activeDocument.name : null;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center px-4 py-6 text-center sm:py-10"
    >
      <motion.div variants={item}>
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="rounded-2xl shadow-soft"
        >
          <LogoMark className="size-12" />
        </motion.div>
      </motion.div>

      <motion.h1
        variants={item}
        className="mt-5 text-balance text-2xl font-semibold tracking-tight sm:text-4xl"
      >
        What would you like to study today?
      </motion.h1>
      <motion.p variants={item} className="mt-3 max-w-md text-pretty text-muted-foreground">
        Your personal AI study companion. Learn smarter with CogNote.
      </motion.p>

      <div className="mt-7 grid w-full gap-2.5 sm:mt-10 sm:grid-cols-2 sm:gap-3">
        {suggestions.map((s) => (
          <motion.button
            key={s.title}
            type="button"
            variants={item}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onPick(s.prompt(docName))}
            className="group flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-soft focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
              <s.icon className="size-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{s.title}</span>
              <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                {s.description}
              </span>
            </span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
