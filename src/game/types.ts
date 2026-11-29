/** How well a player response landed with a particular kid. */
export type Grade = "best" | "ok" | "bad";

/** who the player is: they choose this once, at the door */
export type Gender = "male" | "female";

/**
 * "full" is the five-chapter onboarding walkthrough. "short" is the 30-second
 * campaign cut: pick a child, open their pouch, teach one sitting, dash, then
 * the "join the movement" popup. It never touches the save file.
 */
export type GameMode = "full" | "short";

export interface Profile {
  name: string;
  gender: Gender;
}

/**
 * A hand-written response the player can give this specific kid. Every kid gets
 * their own three, because the whole point is that they are not interchangeable.
 */
export interface KidOption {
  label: string;
  reply: string;
  grade: Grade;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** A circular obstacle used for cheap steering avoidance. */
export interface AvoidCircle {
  x: number;
  z: number;
  r: number;
}

export type KidBehaviour = "runner" | "orbiter" | "shy" | "showoff" | "copycat" | "shadow";

/**
 * U&I teaches Foundational Literacy (and Numeracy) one-to-one. Each child is
 * assessed at the start of the academic year, twice mid-year and once at the end,
 * and sits at exactly one level with its own textbook.
 */
export type FlLevel = "letter" | "word-explorer" | "word-navigator" | "sentence-explorer" | "sentence-navigator";

export interface KidDef {
  id: string;
  name: string;
  age: number;
  behaviour: KidBehaviour;
  /** movement multiplier, 1 = baseline */
  energy: number;
  /** their assessed Foundational Literacy level for this year */
  level: FlLevel;
  /** the placeholder textbook topic for that level */
  topic: string;
  colour: string;
  accent: string;
  skin: string;
  hair: string;
  hairStyle: "short" | "bun" | "long" | "curly" | "cap";
  tagline: string;
  likes: string[];
  dislikes: string[];
  learning: string;
  strength: string;
  greet: string;
  /** three responses tailored to this kid: one great, one fine, one costly */
  options: KidOption[];
  /** revealed in the roster once greeted */
  insight: string;
  /** flag used by the debrief */
  flag?: "priority" | "also-watch";
}

/** A question you ask your child during their 1:1 session. */
export interface TeachQuestion {
  prompt: string;
  options: string[];
  /** index into options */
  answer: number;
  /** how the child reacts when they get it right */
  right: string;
  /** how the child reacts when they get it wrong */
  wrong: string;
}

/** Everything unique to one child's session. */
export interface KidLesson {
  /** must match a KidDef id */
  id: string;
  /** check what they remember from last week */
  recap: TeachQuestion;
  /** the one new thing you teach today */
  concept: { title: string; beats: string[] };
  /** two worksheet questions, in their voice */
  worksheet: TeachQuestion[];
  /** what they say at the end */
  bye: string;
}

export interface GameState {
  greeted: string[];
  approach: Record<string, Grade>;
  bond: number;
  score: number;
  correct: number;
  rounds: number;
  lessonChoice: string;
  /** the child the volunteer is assigned for the year */
  teachKid: string;
  /** worksheet results in the 1:1 session */
  lessonRight: number;
  lessonWrong: number;
  /** volunteers you actually talked to */
  befriended: string[];
  debrief: string[];
  priorityPick: string;
}

export interface StageMeta {
  index: number;
  title: string;
}

export interface QuizRound {
  prompt: string;
  options: string[];
  answer: number;
  topic: string;
  explain: string;
}
