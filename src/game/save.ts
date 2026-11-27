import type { GameState, Profile } from "./types";

const KEY = "uandi.first-class.v1";
const VERSION = 1;

export interface SaveData {
  version: number;
  /** the chapter you'd resume at (1..5) */
  chapter: number;
  state: GameState;
  profile?: Profile;
  savedAt: number;
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (!data || data.version !== VERSION) return null;
    if (typeof data.chapter !== "number" || data.chapter < 1 || data.chapter > 5) return null;
    if (!data.state) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(chapter: number, state: GameState, profile?: Profile) {
  try {
    const data: SaveData = { version: VERSION, chapter, state, profile, savedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage may be unavailable (private mode) — the game still runs */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function freshState(): GameState {
  return {
    greeted: [],
    approach: {},
    bond: 0,
    score: 0,
    correct: 0,
    rounds: 0,
    lessonChoice: "",
    teachKid: "",
    lessonRight: 0,
    lessonWrong: 0,
    befriended: [],
    debrief: [],
    priorityPick: "",
  };
}
