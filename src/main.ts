import "./styles.css";
import { Game } from "./game/game";

interface FatalHandler {
  (title: string, detail?: string): void;
}

declare global {
  interface Window {
    __uandiFatal?: FatalHandler;
  }
}

const fatal: FatalHandler =
  window.__uandiFatal ??
  ((title, detail) => {
    console.error(title, detail);
  });

/** WebGL is the one hard requirement; in-app browsers often block it. */
function hasWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Never let the canvas be zero-sized — a 0x0 canvas breaks WebGL init. */
function sizeCanvas(canvas: HTMLCanvasElement) {
  const w = Math.max(1, Math.floor(canvas.clientWidth || window.innerWidth));
  const h = Math.max(1, Math.floor(canvas.clientHeight || window.innerHeight));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
}

const canvas = document.getElementById("canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  fatal("This page is missing its canvas element.");
} else if (!hasWebGL()) {
  fatal(
    "This browser can't run WebGL.",
    "The game needs WebGL. In-app browsers (Instagram, WhatsApp, Facebook) usually block it — " +
      "open this link in Safari or Chrome directly, and make sure hardware acceleration is on.",
  );
} else {
  sizeCanvas(canvas);
  window.addEventListener("resize", () => sizeCanvas(canvas));
  window.addEventListener("orientationchange", () => window.setTimeout(() => sizeCanvas(canvas), 250));

  try {
    const game = new Game(canvas);
    game.start();
    // SAFETY: dev convenience only; the window global has no declared `uandi`.
    (window as unknown as { uandi: Game }).uandi = game;
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    fatal("The game could not start.", `${error.message}\n\n${error.stack ?? ""}`);
  }
}
