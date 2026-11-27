import "./styles.css";
import { Game } from "./game/game";

const canvas = document.getElementById("canvas") as HTMLCanvasElement | null;

if (!canvas) {
  throw new Error("Missing #canvas element");
}

const game = new Game(canvas);
game.start();

// handy for poking at the scene from the console
// SAFETY: diagnostics-only escape hatch. The window global has no declared
// `uandi` property, and this is a dev convenience so the scene can be poked
// from the console; nothing in the game reads it.
(window as unknown as { uandi: Game }).uandi = game;
