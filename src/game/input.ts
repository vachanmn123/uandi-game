/**
 * Tiny keyboard/mouse input layer with per-frame edge detection.
 * While a dialogue/modal is open the game sets `blocked` so the player stops
 * walking but the UI can still read keys itself.
 */
export class Input {
  private down = new Set<string>();
  private justDown = new Set<string>();
  private justUp = new Set<string>();
  /**
   * Presses that survive until a UI element consumes them. The per-frame
   * `justDown` set is cleared every render frame, which is far faster than the
   * UI's poll interval — so polling `justDown` silently dropped key presses.
   */
  private uiDown = new Set<string>();

  /** on-screen stick, for touch devices */
  private stick = { x: 0, z: 0, run: false };
  blocked = false;

  constructor() {
    window.addEventListener("keydown", this.onKeyDown, { passive: false });
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    if (e.code === "Tab" || e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (!this.down.has(e.code)) {
      this.justDown.add(e.code);
      this.uiDown.add(e.code);
    }
    this.down.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (this.down.has(e.code)) this.justUp.add(e.code);
    this.down.delete(e.code);
  };

  private onBlur = () => {
    this.down.clear();
    this.justDown.clear();
    this.uiDown.clear();
  };

  isDown(code: string) {
    return !this.blocked && this.down.has(code);
  }

  /** true only on the frame the key went down */
  pressed(code: string) {
    return this.justDown.has(code);
  }

  /** consume a press so nobody else reads it this frame */
  consume(code: string) {
    this.justDown.delete(code);
  }

  /** UI-level press detection that ignores `blocked` and survives frames. */
  pressedUi(code: string) {
    return this.uiDown.has(code);
  }

  consumeUi(code: string) {
    this.uiDown.delete(code);
  }

  /** drop anything pressed before a new UI element opened */
  clearUiEdges() {
    this.uiDown.clear();
  }

  /** virtual joystick: x right, z forward, magnitude 0..1 */
  setStick(x: number, z: number, run: boolean) {
    this.stick.x = x;
    this.stick.z = z;
    this.stick.run = run;
  }

  clearStick() {
    this.stick.x = 0;
    this.stick.z = 0;
    this.stick.run = false;
  }

  /** a tap on an on-screen button behaves like one key press */
  pressVirtual(code: string) {
    if (!this.down.has(code)) {
      this.justDown.add(code);
      this.uiDown.add(code);
    }
    this.down.add(code);
    window.setTimeout(() => this.down.delete(code), 90);
  }

  vector() {
    let x = 0;
    let z = 0;
    if (this.isDown("KeyW") || this.isDown("ArrowUp")) z += 1;
    if (this.isDown("KeyS") || this.isDown("ArrowDown")) z -= 1;
    if (this.isDown("KeyD") || this.isDown("ArrowRight")) x += 1;
    if (this.isDown("KeyA") || this.isDown("ArrowLeft")) x -= 1;

    if (!this.blocked && (this.stick.x !== 0 || this.stick.z !== 0)) {
      x += this.stick.x;
      z += this.stick.z;
    }

    return { x, z };
  }

  running() {
    return this.isDown("ShiftLeft") || this.isDown("ShiftRight") || (!this.blocked && this.stick.run);
  }

  endFrame() {
    this.justDown.clear();
    this.justUp.clear();
  }
}
