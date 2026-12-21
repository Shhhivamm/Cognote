import { sampleReply } from "./sample-replies";
import type { Chat, Message, SavedNote, StudyDocument } from "./types";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const DEFAULT_FOLDERS = ["Computer Networks", "Databases", "Mathematics", "General"];

export function seedDocuments(now: number): StudyDocument[] {
  return [
    {
      id: "doc-networks",
      name: "Computer Networks.pdf",
      type: "PDF",
      subject: "Computer Networks",
      sizeLabel: "2.4 MB",
      pages: 48,
      uploadedAt: now - 3 * HOUR,
      status: "ready",
      outline: [
        "1. Introduction to layered architectures",
        "2. The physical and data link layers",
        "3. IP addressing and routing",
        "4. Transport layer: TCP and UDP",
        "5. Congestion control",
        "6. Application layer protocols",
      ],
      excerpt:
        "A computer network is a collection of autonomous devices interconnected by a single technology. To reduce design complexity, networks are organised as a stack of layers, each one built upon the one below it. The purpose of each layer is to offer services to the higher layers while shielding them from the details of how those services are implemented.",
    },
    {
      id: "doc-dbms",
      name: "Database Systems – Unit 3.pdf",
      type: "PDF",
      subject: "Databases",
      sizeLabel: "1.1 MB",
      pages: 22,
      uploadedAt: now - 1 * DAY - 2 * HOUR,
      status: "ready",
      outline: [
        "1. Functional dependencies",
        "2. First, second and third normal form",
        "3. Boyce–Codd normal form",
        "4. Lossless decomposition",
      ],
      excerpt:
        "Normalization is the process of organising the attributes of a relation to reduce redundancy and avoid update anomalies. A relation is in third normal form when every non-key attribute depends on the key, the whole key, and nothing but the key.",
    },
    {
      id: "doc-linalg",
      name: "Linear Algebra Lecture Notes.docx",
      type: "DOCX",
      subject: "Mathematics",
      sizeLabel: "640 KB",
      pages: 31,
      uploadedAt: now - 3 * DAY,
      status: "ready",
      outline: [
        "1. Vector spaces and subspaces",
        "2. Linear transformations",
        "3. Eigenvalues and eigenvectors",
        "4. Diagonalisation",
      ],
      excerpt:
        "An eigenvector of a square matrix A is a non-zero vector v whose direction is unchanged when A is applied to it. The transformation merely scales v by a factor λ, called the eigenvalue: Av = λv.",
    },
    {
      id: "doc-os",
      name: "Operating Systems Midterm Review.pdf",
      type: "PDF",
      subject: "Operating Systems",
      sizeLabel: "3.8 MB",
      pages: 64,
      uploadedAt: now - 5 * DAY,
      status: "ready",
      outline: [
        "1. Processes and threads",
        "2. CPU scheduling algorithms",
        "3. Synchronisation and deadlocks",
        "4. Virtual memory and paging",
      ],
      excerpt:
        "A process is a program in execution. The operating system keeps a process control block for each one, recording its state, program counter, registers and memory limits so that execution can be suspended and resumed transparently.",
    },
    {
      id: "doc-chem",
      name: "Organic Chemistry Reactions.docx",
      type: "DOCX",
      subject: "Chemistry",
      sizeLabel: "910 KB",
      pages: 18,
      uploadedAt: now - 9 * DAY,
      status: "ready",
      outline: [
        "1. Nucleophilic substitution (SN1 and SN2)",
        "2. Elimination reactions",
        "3. Addition to alkenes",
        "4. Oxidation and reduction",
      ],
      excerpt:
        "In an SN2 reaction the nucleophile attacks the carbon from the side opposite the leaving group, in a single concerted step. The rate depends on the concentration of both the substrate and the nucleophile.",
    },
  ];
}

function exchange(id: string, prompt: string, doc: string | null, at: number): Message[] {
  return [
    { id: `${id}-u`, role: "user", content: prompt, createdAt: at, status: "done", feedback: null },
    {
      id: `${id}-a`,
      role: "assistant",
      content: sampleReply(prompt, doc),
      createdAt: at + 8_000,
      status: "done",
      feedback: null,
    },
  ];
}

export function seedChats(now: number): Chat[] {
  const rows: [string, string, string, string, string | null, string | null, number][] = [
    ["tcp-udp", "TCP vs UDP explained", "Computer Networks", "Explain the difference between TCP and UDP in simple terms", "doc-networks", "Computer Networks.pdf", 35 * MIN],
    ["osi-summary", "Summary of the OSI model", "Computer Networks", "Summarize the chapter on layered architectures", "doc-networks", "Computer Networks.pdf", 2 * HOUR],
    ["normalization", "Practice questions on normalization", "Databases", "Generate practice questions on normalization", "doc-dbms", "Database Systems – Unit 3.pdf", 1 * DAY + HOUR],
    ["checksum", "Checksum algorithm in Python", "Computer Networks", "Show me code for the internet checksum algorithm", "doc-networks", "Computer Networks.pdf", 1 * DAY + 4 * HOUR],
    ["eigen", "Eigenvalues intuition", "Mathematics", "Explain eigenvalues and eigenvectors intuitively", "doc-linalg", "Linear Algebra Lecture Notes.docx", 3 * DAY],
    ["scheduling", "CPU scheduling revision notes", "Operating Systems", "Create revision notes for CPU scheduling", "doc-os", "Operating Systems Midterm Review.pdf", 4 * DAY],
    ["sn2", "SN1 vs SN2 reactions", "Chemistry", "Explain when a reaction follows SN1 instead of SN2", "doc-chem", "Organic Chemistry Reactions.docx", 6 * DAY],
  ];

  return rows.map(([id, title, subject, prompt, documentId, docName, ago]) => ({
    id,
    title,
    subject,
    createdAt: now - ago,
    updatedAt: now - ago,
    documentId,
    messages: exchange(id, prompt, docName, now - ago),
  }));
}

export function seedSaved(now: number): SavedNote[] {
  return [
    {
      id: "saved-1",
      title: "TCP vs UDP at a glance",
      subject: "Computer Networks",
      content: sampleReply("revision notes", "Computer Networks.pdf"),
      savedAt: now - 30 * MIN,
      source: "TCP vs UDP explained",
    },
    {
      id: "saved-2",
      title: "Layered architecture summary",
      subject: "Computer Networks",
      content: sampleReply("summarize", "Computer Networks.pdf"),
      savedAt: now - 2 * HOUR,
      source: "Summary of the OSI model",
    },
    {
      id: "saved-3",
      title: "Normalization practice set",
      subject: "Databases",
      content: sampleReply("practice questions", "Database Systems – Unit 3.pdf"),
      savedAt: now - 1 * DAY,
      source: "Practice questions on normalization",
    },
    {
      id: "saved-4",
      title: "Eigenvalues, explained simply",
      subject: "Mathematics",
      content: sampleReply("Explain eigenvalues intuitively", "Linear Algebra Lecture Notes.docx"),
      savedAt: now - 3 * DAY,
      source: "Eigenvalues intuition",
    },
  ];
}
