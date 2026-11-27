import type { FlLevel } from "../types";
import { levelInfo } from "./fl";

/** which line-art icon the pouch card draws (see `svgIcon` in ui.ts) */
export type MaterialIcon = "notebook" | "textbook" | "pencil" | "crayons" | "kit";

export interface KitItem {
  title: string;
  detail: string;
  /** line-art icon drawn when there is no photo/cover */
  icon?: MaterialIcon;
  /** real artwork from public/ — the actual U&I textbook cover, per level */
  image?: string;
  /** stroke colour of the icon */
  accent: string;
  /** card art background */
  tint: string;
}

/**
 * The real U&I workbook covers, page 1 of each book as published on
 * trainingandresources.softr.app/foundational-literacy. The covers are the
 * point: a donor sees the actual textbook that goes in the pouch.
 */
const COVERS: Record<FlLevel, string> = {
  letter: "/textbooks/letter.jpg",
  "word-explorer": "/textbooks/word-explorer.jpg",
  "word-navigator": "/textbooks/word-navigator.jpg",
  "sentence-explorer": "/textbooks/sentence-explorer.jpg",
  "sentence-navigator": "/textbooks/sentence-navigator.jpg",
};

export function textbookCover(level: FlLevel | null): string | undefined {
  return level ? COVERS[level] : undefined;
}

/**
 * What is actually inside one child's materials pouch. Shown card by card when
 * the pouch is collected — this is the fundraiser's proof, so it lists real
 * stationery, in the order you'd find it in the pouch, not marketing copy.
 *
 * The textbook depends on the child's FL level: the pouch is assembled per
 * child, so the book inside is never a generic class book.
 */
export function kitContents(level: FlLevel | null): KitItem[] {
  const book = level ? levelInfo(level).label : "their level";

  return [
    {
      title: "Notebook",
      detail: "One ruled notebook, their own. Every session starts on a fresh page.",
      icon: "notebook",
      accent: "#2f9e8f",
      tint: "#e2f4f1",
    },
    {
      title: "U&I Custom textbook",
      detail: `Printed for ${book} — the actual book from the U&I workbook set.`,
      icon: "textbook",
      image: textbookCover(level),
      accent: "#e0533a",
      tint: "#ffe9e3",
    },
    {
      title: "Pencil and pen",
      detail: "A pencil to write with, a pen to mark with.",
      icon: "pencil",
      accent: "#b8860b",
      tint: "#fff3da",
    },
    {
      title: "Wax crayons",
      detail: "Every colour. For the days reading has to become drawing.",
      icon: "crayons",
      accent: "#6a7bd8",
      tint: "#eae8fd",
    },
    {
      title: "Eraser, sharpener, scale",
      detail: "So a mistake costs nothing — you rub it out and go again.",
      icon: "kit",
      accent: "#c85b8e",
      tint: "#fbe6f1",
    },
  ];
}
