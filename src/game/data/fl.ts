import type { FlLevel } from "../types";

export interface FlLevelInfo {
  id: FlLevel;
  /** how it's said in a U&I classroom */
  label: string;
  /** short form for chips and rosters */
  short: string;
  /** 0..1 — used to weight how likely the child lands on a correct answer */
  confidence: number;
  summary: string;
}

/**
 * U&I's Foundational Literacy ladder. Children are assessed before the year
 * starts, twice in the middle and once at the end, and sit at exactly one level
 * with its own textbook. These topic blurbs are placeholders.
 */
export const FL_LEVELS: Record<FlLevel, FlLevelInfo> = {
  letter: {
    id: "letter",
    label: "Letter Level",
    short: "Letters",
    confidence: 0.22,
    summary: "Recognising letters and their sounds. Starting from a–z.",
  },
  "word-explorer": {
    id: "word-explorer",
    label: "Word Level · Explorer",
    short: "Word · Exp",
    confidence: 0.4,
    summary: "Blending sounds into short words, and matching words to pictures.",
  },
  "word-navigator": {
    id: "word-navigator",
    label: "Word Level · Navigator",
    short: "Word · Nav",
    confidence: 0.58,
    summary: "Longer words, spelling patterns, and reading them in phrases.",
  },
  "sentence-explorer": {
    id: "sentence-explorer",
    label: "Sentence Level · Explorer",
    short: "Sentence · Exp",
    confidence: 0.74,
    summary: "Reading whole sentences with punctuation and expression.",
  },
  "sentence-navigator": {
    id: "sentence-navigator",
    label: "Sentence Level · Navigator",
    short: "Sentence · Nav",
    confidence: 0.9,
    summary: "Longer passages, inference, and writing their own sentences.",
  },
};

export function levelInfo(level: FlLevel): FlLevelInfo {
  return FL_LEVELS[level];
}

export function levelConfidence(level: FlLevel): number {
  return FL_LEVELS[level].confidence;
}
