import type { QuizRound } from "../types";

/** Answer Dash rounds — mixed arithmetic, language and patterns, ages 8–12. */
export const ROUNDS: QuizRound[] = [
  {
    topic: "Numbers · class warm-up",
    prompt: "6 + 7 = ?",
    options: ["11", "12", "13", "14"],
    answer: 2,
    explain: "Most of the room can do this on their fingers. The trick is a timer, not the sum.",
  },
  {
    topic: "Nouns · this week",
    prompt: "Which word is a NOUN?",
    options: ["run", "apple", "quickly", "jump"],
    answer: 1,
    explain: "A noun names a person, place or thing. Apple. Ask them to point at one in the room.",
  },
  {
    topic: "Patterns",
    prompt: "What comes next?  2, 4, 6, 8, __",
    options: ["9", "10", "12", "14"],
    answer: 1,
    explain: "Counting in twos. Imran can do this at speed if you let him move while he counts.",
  },
  {
    topic: "Numbers · halves",
    prompt: "What is half of 18?",
    options: ["6", "8", "9", "10"],
    answer: 2,
    explain: "Halves land hard. Share the 18 out loud, in pairs, before you ask for the answer.",
  },
  {
    topic: "Nouns · spotting them",
    prompt: "In 'The dog ran fast', which word is the noun?",
    options: ["the", "dog", "ran", "fast"],
    answer: 1,
    explain: "'Dog' is the thing. Dev will get this every time and will not want to say it aloud.",
  },
];

/** The lesson beat in step 3 — how do you explain "noun" to a mixed-level room? */
export const LESSON_CHOICES = [
  {
    id: "board",
    label: "Write the definition on the board and read it out",
    short: "Definition on the board",
    feedback:
      "Clear and quick — but half the room stopped listening at the word 'definition'. Aarav is already upside down behind Fatima.",
    quality: "ok" as const,
  },
  {
    id: "point",
    label: "Point at things in the room and name them together",
    short: "Point-and-name in the room",
    feedback:
      "Everyone who can see your finger is in. Imran copies you, Gopal lifts his head for the first time. Meera draws the chair you named.",
    quality: "great" as const,
  },
  {
    id: "test",
    label: "Ask who already knows what a noun is",
    short: "Ask who already knows",
    feedback:
      "Six hands go up, Sana's highest. The seven kids who don't know quietly learn that today isn't for them.",
    quality: "bad" as const,
  },
];
