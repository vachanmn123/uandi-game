import type { Input } from "./input";
import type { Audio } from "./audio";
import type { Gender, Profile } from "./types";
import type { Vector3 } from "@babylonjs/core";

/* ------------------------------------------------------------------ helpers */

/** Mini markup parser: **bold**, `key`, *italic-em*. Returns DOM nodes, never HTML strings. */
export function setRich(target: HTMLElement, markup: string) {
  target.replaceChildren(...richNodes(sub(markup)));
}

function richNodes(markup: string): Node[] {
  const out: Node[] = [];
  const tokens = markup.split(/(\*\*[^*]+\*\*|`[^`]+`|__[^_]+__)/g);
  for (const token of tokens) {
    if (!token) continue;
    if (token.startsWith("**") && token.endsWith("**")) {
      const b = document.createElement("b");
      b.textContent = token.slice(2, -2);
      out.push(b);
    } else if (token.startsWith("__") && token.endsWith("__")) {
      const em = document.createElement("em");
      em.textContent = token.slice(2, -2);
      out.push(em);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      const k = document.createElement("span");
      k.className = "k";
      k.textContent = token.slice(1, -1);
      out.push(k);
    } else {
      out.push(document.createTextNode(token));
    }
  }
  return out;
}

/**
 * Words that depend on who the player is. Children address a female volunteer as
 * "akka" and a male one as "anna"; the script carries tokens, not fixed words.
 */
const TOKENS: Record<string, string> = { Address: "Akka", address: "akka" };

export function setAddressTokens(tokens: Record<string, string>) {
  Object.assign(TOKENS, tokens);
}

function sub(text: string) {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => TOKENS[key] ?? whole);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = sub(text);
  return node;
}

/** the real U&I mark, used on the title screen and the menus */
function logoMark() {
  const mark = el("div", "mark logo");
  const img = el("img", "logo-img");
  img.src = "/branding/uandi-logo.png";
  img.alt = "U&I";
  img.decoding = "async";
  mark.appendChild(img);
  return mark;
}

/* -------------------------------------------------------------------- types */

export interface DialogueOptions {
  speaker: string;
  sub?: string;
  initial?: string;
  accent?: string;
  text: string;
  options?: { label: string; hint?: string }[];
  continueLabel?: string;
  /** world position of whoever is speaking — the camera turns toward it */
  focus?: Vector3 | null;
}

export interface ModalOptions {
  kicker?: string;
  title: string;
  body?: string;
  bullets?: string[];
  stats?: { label: string; value: string; tone?: "good" | "warn" }[];
  notes?: string;
  actions: { label: string; value: number; primary?: boolean }[];
}

export interface RosterEntry {
  name: string;
  age: number;
  colour: string;
  tagline: string;
  likes: string[];
  dislikes: string[];
  learning: string;
  strength: string;
  insight: string;
  approach: string;
}

/* ----------------------------------------------------------------------- UI */

export class UI {
  readonly root: HTMLElement;
  private topbar = el("div", "topbar");
  private badgeNum = el("span", "num", "1");
  private badgeLabel = el("span", "label", "Showing Up");
  private dots: HTMLElement[] = [];
  private objective = el("div", "objective");
  private chipRow = el("div", "top-right");
  private labelsLayer = el("div", "labels");
  private promptEl = el("div", "prompt");
  private dialogueEl = el("div", "dialogue");
  private quizEl = el("div", "quizbar");
  private rosterEl = el("aside", "panel roster");
  private rosterList = el("div", "list");
  private rosterCount = el("span", "count", "0 / 15");
  private toasts = el("div", "toasts");
  private scrim = el("div", "scrim");
  private modalEl = el("div", "modal");
  private fadeEl = el("div", "fade");
  private hintEl = el("div", "hintline");

  private timers = new WeakMap<HTMLElement, number>();
  private waiters: (() => void)[] = [];
  private titleScreen: HTMLElement | null = null;
  private pending = 0;
  /** set while a dialogue has a speaker to look at */
  activeFocus: Vector3 | null = null;

  constructor(
    private input: Input,
    private audio: Audio,
  ) {
    this.root = document.getElementById("ui") as HTMLElement;

    const stageBadge = el("div", "stage-badge");
    const dots = el("div", "stage-dots");
    for (let i = 0; i < 5; i++) {
      const dot = el("i");
      this.dots.push(dot);
      dots.appendChild(dot);
    }
    stageBadge.append(this.badgeNum, this.badgeLabel, dots);

    const muteBtn = el("button", "chip clickable", "🔊 Sound");
    muteBtn.onclick = () => {
      const muted = this.audio.toggleMute();
      muteBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
    };

    this.topbar.append(stageBadge, this.objective);
    this.chipRow.append(...this.chipRow.children);
    this.topbar.insertBefore(this.chipRow, this.objective.nextSibling);
    this.chipRow.append(muteBtn);

    const rosterHeader = el("header");
    rosterHeader.append(el("h3", undefined, "My 15 kids"), this.rosterCount);
    this.rosterEl.append(rosterHeader, this.rosterList);
    this.showRosterEmpty();

    this.root.append(
      this.labelsLayer,
      this.topbar,
      this.promptEl,
      this.quizEl,
      this.rosterEl,
      this.toasts,
      this.dialogueEl,
      this.scrim,
      this.modalEl,
      this.hintEl,
      this.fadeEl,
    );

    this.hintEl.append(...richNodes("**WASD** move · **Shift** run · **E** interact · **Tab** kids · **M** mute"));
    this.buildTouchControls();
    this.buildQuizShell();
  }

  /* ---------------------------------------------------------- touch controls */

  /** on-screen stick + action button, so the game is playable without a keyboard */
  private buildTouchControls() {
    const coarse =
      (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) ||
      "ontouchstart" in window;
    if (!coarse) return;

    document.body.classList.add("touch");

    const pad = el("div", "stick");
    const thumb = el("div", "stick-thumb");
    pad.appendChild(thumb);

    const radius = 54;
    let active = false;

    const move = (e: PointerEvent) => {
      if (!active) return;
      const r = pad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy) || 1;
      const clamped = Math.min(len, radius);
      thumb.style.transform = `translate(${(dx / len) * clamped}px, ${(dy / len) * clamped}px)`;

      const mag = clamped / radius;
      // screen up is forward, so invert the vertical axis
      this.input.setStick((dx / len) * mag, -(dy / len) * mag, mag > 0.82);
    };

    pad.addEventListener("pointerdown", (e) => {
      active = true;
      pad.setPointerCapture(e.pointerId);
      move(e);
    });
    pad.addEventListener("pointermove", move);

    const release = () => {
      active = false;
      thumb.style.transform = "translate(0px, 0px)";
      this.input.clearStick();
    };
    pad.addEventListener("pointerup", release);
    pad.addEventListener("pointercancel", release);
    pad.addEventListener("pointerleave", release);

    const action = el("button", "touch-btn");
    action.textContent = "E";
    action.setAttribute("aria-label", "Interact");
    action.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.input.pressVirtual("KeyE");
    });

    this.root.append(pad, action);
  }

  /* ------------------------------------------------------------------ title */

  async showTitle(): Promise<Profile> {
    const screen = el("div", "title-screen");
    const inner = el("div", "title-inner");

    const brand = el("div", "brand");
    const mark = logoMark();
    const brandText = el("div");
    brandText.append(el("div", "name", "U&I · Volunteer Onboarding"), el("div", "sub", "First day walkthrough"));
    brand.append(mark, brandText);

    const h1 = el("h1");
    h1.append(document.createTextNode("Your first "), el("span", undefined, "U&I"), document.createTextNode(" class."));

    const lede = el("p", "lede");
    lede.textContent =
      "You are about to volunteer at a U&I centre. Fifteen kids, ten volunteers, and one child who is yours for the year.";

    // ---- who are you? ----
    const setup = el("div", "setup");

    const nameWrap = el("div", "setup-field");
    nameWrap.appendChild(el("label", "setup-label", "Your name"));
    const nameInput = el("input", "setup-input");
    nameInput.type = "text";
    nameInput.placeholder = "e.g. Meghna";
    nameInput.maxLength = 24;
    nameInput.autocomplete = "off";
    nameInput.spellcheck = false;
    nameWrap.appendChild(nameInput);

    const genderWrap = el("div", "setup-field");
    genderWrap.appendChild(el("div", "setup-label", "You are"));
    const genderRow = el("div", "gender-row");
    let gender: Gender = "female";
    const genderButtons: { key: Gender; node: HTMLButtonElement }[] = [];
    for (const key of ["female", "male"] as Gender[]) {
      const b = el("button", "gender-btn", key === "female" ? "Female" : "Male");
      b.onclick = () => {
        gender = key;
        for (const g of genderButtons) g.node.classList.toggle("on", g.key === gender);
        this.pop();
      };
      genderButtons.push({ key, node: b });
      genderRow.appendChild(b);
    }
    genderButtons[0].node.classList.add("on");
    genderWrap.appendChild(genderRow);

    setup.append(nameWrap, genderWrap);

    const cta = el("div", "cta");
    const start = el("button", "btn primary", "Step into the centre");
    const help = el("div", "keys-help");
    help.append(...richNodes("Move with **WASD** · **Shift** to run\nLook around by dragging the mouse"));
    cta.append(start, help);

    inner.append(brand, h1, lede, setup, cta);
    screen.appendChild(inner);
    this.root.appendChild(screen);
    this.titleScreen = screen;

    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") start.click();
    });
    window.setTimeout(() => nameInput.focus(), 60);

    const profile = await new Promise<Profile>((resolve) => {
      start.onclick = () => {
        this.audio.init().then(() => this.audio.resume());
        screen.classList.add("hidden");
        window.setTimeout(() => {
          screen.remove();
          this.titleScreen = null;
        }, 520);
        this.pop();
        resolve({ name: nameInput.value.trim() || "You", gender });
      };
    });

    return profile;
  }

  dismissTitle() {
    this.titleScreen?.remove();
    this.titleScreen = null;
  }

  private pop() {
    this.audio.pop();
  }

  /* ------------------------------------------------------------- stage info */

  setStage(index: number, title: string) {
    this.badgeNum.textContent = String(index);
    this.badgeLabel.textContent = title;
    this.dots.forEach((d, i) => d.classList.toggle("on", i < index));
  }

  setObjective(markup: string | null) {
    if (!markup) {
      this.objective.style.display = "none";
      return;
    }
    this.objective.style.display = "";
    setRich(this.objective, markup);
  }

  addChip(text: string) {
    const chip = el("div", "chip");
    chip.append(el("span", "dot"), document.createTextNode(text));
    this.chipRow.insertBefore(chip, this.chipRow.firstChild);
    return {
      setText: (next: string) => {
        const dot = chip.querySelector(".dot");
        chip.replaceChildren(...(dot ? [dot] : []), document.createTextNode(next));
      },
      remove: () => chip.remove(),
    };
  }

  /* ----------------------------------------------------------------- prompt */

  setPrompt(label: string | null, key = "E") {
    if (!label) {
      this.promptEl.classList.remove("show");
      return;
    }
    this.promptEl.replaceChildren(el("span", "key", key), document.createTextNode(label));
    this.promptEl.classList.add("show");
  }

  /* --------------------------------------------------------------- dialogue */

  get busy() {
    return this.pending > 0;
  }

  private nextFrame() {
    return new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.waiters = this.waiters.filter((w) => w !== finish);
        resolve();
      };
      this.waiters.push(finish);
      window.setTimeout(finish, 34);
    });
  }

  /** Called once per frame by the game loop so key-driven prompts stay in sync. */
  tick() {
    const waiters = this.waiters;
    this.waiters = [];
    for (const w of waiters) w();
  }

  async dialogue(o: DialogueOptions): Promise<number> {
    this.pending++;
    this.input.clearUiEdges();
    this.activeFocus = o.focus ?? null;
    this.setPrompt(null);
    const head = el("div", "head");
    const avatar = el("div", "avatar", o.initial ?? o.speaker.slice(0, 1).toUpperCase());
    avatar.style.background = o.accent ?? "#ffb020";
    const box = el("div");
    box.append(el("div", "who", o.speaker));
    if (o.sub) box.append(el("div", "sub", o.sub));
    head.append(avatar, box);

    const text = el("div", "text");
    setRich(text, o.text);

    this.dialogueEl.replaceChildren(head, text);
    this.dialogueEl.classList.add("show");

    let result = 0;

    if (o.options?.length) {
      const opts = el("div", "options");
      await new Promise<number>((resolve) => {
        let settled = false;
        const finish = (index: number) => {
          if (settled) return;
          settled = true;
          window.clearInterval(pollId);
          resolve(index);
        };

        o.options!.forEach((opt, i) => {
          const b = el("button", "opt clickable");
          b.append(el("span", "key num", String(i + 1)), document.createTextNode(opt.label));
          if (opt.hint) b.append(el("span", "hint", opt.hint));
          b.onmouseenter = () => this.audio.hover();
          b.onclick = () => {
            this.pop();
            finish(i);
          };
          opts.appendChild(b);
        });
        this.dialogueEl.appendChild(opts);

        const pollId = window.setInterval(() => {
          for (let i = 1; i <= o.options!.length; i++) {
            if (this.input.pressedUi(`Digit${i}`)) {
              this.input.consumeUi(`Digit${i}`);
              this.pop();
              finish(i - 1);
              return;
            }
          }
        }, 40);
      }).then((i) => {
        result = i;
      });
    } else {
      const hint = el("div", "continue-hint", o.continueLabel ?? "press E / click to continue");
      this.dialogueEl.appendChild(hint);
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          this.dialogueEl.onclick = null;
          window.clearInterval(pollId);
          resolve();
        };
        this.dialogueEl.onclick = () => {
          this.pop();
          finish();
        };
        const pollId = window.setInterval(() => {
          if (
            this.input.pressedUi("KeyE") ||
            this.input.pressedUi("Space") ||
            this.input.pressedUi("Enter") ||
            this.input.pressedUi("NumpadEnter")
          ) {
            this.input.consumeUi("KeyE");
            this.input.consumeUi("Space");
            this.pop();
            finish();
          }
        }, 40);
      });
    }

    this.dialogueEl.classList.remove("show");
    this.dialogueEl.replaceChildren();
    this.dialogueEl.onclick = null;
    this.activeFocus = null;
    this.pending--;
    await this.nextFrame();
    return result;
  }

  /* ------------------------------------------------------------------ modal */

  async modal(o: ModalOptions): Promise<number> {
    this.pending++;
    this.input.clearUiEdges();
    this.setPrompt(null);

    const parts: HTMLElement[] = [];
    if (o.kicker) parts.push(el("div", "kicker", o.kicker));
    parts.push(el("h2", undefined, o.title));
    if (o.body) {
      const p = el("p");
      setRich(p, o.body);
      parts.push(p);
    }
    if (o.bullets?.length) {
      const ul = el("ul");
      for (const b of o.bullets) {
        const li = el("li");
        setRich(li, b);
        ul.appendChild(li);
      }
      parts.push(ul);
    }
    if (o.stats?.length) {
      const grid = el("div", "report");
      for (const s of o.stats) {
        const row = el("div", "stat");
        row.append(el("div", "lbl", s.label), el("div", `val ${s.tone ?? ""}`.trim(), s.value));
        grid.appendChild(row);
      }
      parts.push(grid);
    }
    if (o.notes) {
      const n = el("div", "notes");
      setRich(n, o.notes);
      parts.push(n);
    }

    const actions = el("div", "actions");
    const buttons: HTMLButtonElement[] = [];
    o.actions.forEach((a, i) => {
      const b = el("button", `btn clickable ${a.primary ? "primary" : ""}`.trim(), a.label);
      b.onmouseenter = () => this.audio.hover();
      buttons.push(b);
      actions.appendChild(b);
    });
    parts.push(actions);

    this.modalEl.replaceChildren(...parts);
    this.scrim.classList.add("show");
    this.modalEl.classList.add("show");

    const index = await new Promise<number>((resolve) => {
      let settled = false;
      const finish = (i: number) => {
        if (settled) return;
        settled = true;
        window.clearInterval(pollId);
        resolve(i);
      };
      buttons.forEach((b, i) => {
        b.onclick = () => {
          this.pop();
          finish(i);
        };
      });
      const pollId = window.setInterval(() => {
        if (this.input.pressedUi("KeyE") || this.input.pressedUi("Space") || this.input.pressedUi("Enter")) {
          this.input.consumeUi("KeyE");
          this.input.consumeUi("Space");
          this.input.consumeUi("Enter");
          this.pop();
          finish(o.actions.length - 1);
        }
      }, 40);
    });

    this.modalEl.classList.remove("show");
    this.scrim.classList.remove("show");
    window.setTimeout(() => {
      this.modalEl.replaceChildren();
    }, 260);
    this.pending--;
    await this.nextFrame();
    return o.actions[index]?.value ?? index;
  }

  /** A grid of choices that resolves as soon as one is clicked (used to pick a kid). */
  async pickOne(o: {
    kicker?: string;
    title: string;
    body?: string;
    items: { label: string; sub?: string; colour?: string; value: string }[];
  }): Promise<string> {
    this.pending++;
    this.input.clearUiEdges();
    this.setPrompt(null);

    const parts: HTMLElement[] = [];
    if (o.kicker) parts.push(el("div", "kicker", o.kicker));
    parts.push(el("h2", undefined, o.title));
    if (o.body) {
      const p = el("p");
      setRich(p, o.body);
      parts.push(p);
    }

    const grid = el("div", "kidgrid");
    const buttons: HTMLButtonElement[] = [];
    for (const [i, item] of o.items.entries()) {
      const b = el("button", "clickable");
      b.append(el("span", "key num", String(i + 1)));
      const swatch = el("span", "swatch");
      if (item.colour) swatch.style.background = item.colour;
      b.append(swatch, document.createTextNode(item.label));
      if (item.sub) b.append(el("span", "pick-sub", item.sub));
      b.onmouseenter = () => this.audio.hover();
      buttons.push(b);
      grid.appendChild(b);
    }
    parts.push(grid, el("div", "continue-hint", "click a name, or press its number"));

    this.modalEl.replaceChildren(...parts);
    this.scrim.classList.add("show");
    this.modalEl.classList.add("show");

    const value = await new Promise<string>((resolve) => {
      let settled = false;
      let pollId = 0;
      const finish = (v: string) => {
        if (settled) return;
        settled = true;
        window.clearInterval(pollId);
        this.pop();
        resolve(v);
      };
      buttons.forEach((b, i) => {
        b.onclick = () => finish(o.items[i].value);
      });
      pollId = window.setInterval(() => {
        const max = Math.min(9, o.items.length);
        for (let i = 0; i < max; i++) {
          if (this.input.pressedUi(`Digit${i + 1}`)) {
            this.input.consumeUi(`Digit${i + 1}`);
            finish(o.items[i].value);
            return;
          }
        }
      }, 40);
    });

    this.modalEl.classList.remove("show");
    this.scrim.classList.remove("show");
    window.setTimeout(() => this.modalEl.replaceChildren(), 260);
    this.pending--;
    await this.nextFrame();
    return value;
  }

  /* ------------------------------------------------------------------- menu */

  /** Full-screen menu used at boot ("continue / start over") and on Escape. */
  async showMenu(o: {
    kicker?: string;
    title: string;
    body?: string;
    buttons: { label: string; value: string; primary?: boolean }[];
  }): Promise<string> {
    this.pending++;
    const screen = el("div", "title-screen");
    const inner = el("div", "title-inner");

    const brand = el("div", "brand");
    const mark = logoMark();
    const brandText = el("div");
    brandText.append(el("div", "name", "U&I · Volunteer Onboarding"), el("div", "sub", "First Class"));
    brand.append(mark, brandText);
    inner.appendChild(brand);

    if (o.kicker) inner.appendChild(el("div", "kicker", o.kicker));
    inner.appendChild(el("h1", undefined, o.title));
    if (o.body) {
      const p = el("p", "lede");
      p.textContent = o.body;
      inner.appendChild(p);
    }

    const cta = el("div", "cta");
    const buttons = o.buttons.map((b) => {
      const btn = el("button", `btn clickable ${b.primary ? "primary" : ""}`.trim(), b.label);
      cta.appendChild(btn);
      return btn;
    });
    inner.appendChild(cta);
    screen.appendChild(inner);
    this.root.appendChild(screen);

    const value = await new Promise<string>((resolve) => {
      buttons.forEach((b, i) => {
        b.onclick = () => {
          this.audio.init().then(() => this.audio.resume());
          this.pop();
          resolve(o.buttons[i].value);
        };
      });
    });

    screen.remove();
    this.pending--;
    return value;
  }

  /* ----------------------------------------------------------------- toasts */

  toast(text: string, kind: "good" | "bad" | "" = "", ms = 1900) {
    const t = el("div", `toast ${kind}`.trim(), text);
    this.toasts.appendChild(t);
    const existing = this.timers.get(t);
    if (existing) window.clearTimeout(existing);
    const id = window.setTimeout(() => {
      t.classList.add("out");
      window.setTimeout(() => t.remove(), 380);
    }, ms);
    this.timers.set(t, id);
  }

  /* ----------------------------------------------------------------- roster */

  showRosterEmpty() {
    this.rosterList.replaceChildren(el("div", "empty", "Say hi to a kid to add them to your roster."));
    this.rosterCount.textContent = "0 / 15";
  }

  resetRoster() {
    this.showRosterEmpty();
  }

  setRosterCount(n: number, total = 15) {
    this.rosterCount.textContent = `${n} / ${total}`;
  }

  addRoster(entry: RosterEntry) {
    this.rosterList.querySelector(".empty")?.remove();
    const card = el("div", "kcard");
    const row = el("div", "row");
    const swatch = el("div", "swatch");
    swatch.style.background = entry.colour;
    const nm = el("div", "nm", entry.name);
    const age = el("div", "age", `${entry.age} yrs · ${entry.tagline}`);
    row.append(swatch, nm, age);

    const meta = el("div", "meta");
    const likes = el("div");
    setRich(likes, `**Likes** ${entry.likes.join(", ")}`);
    const dislikes = el("div");
    setRich(dislikes, `**Dislikes** ${entry.dislikes.join(", ")}`);
    const learn = el("div");
    setRich(learn, `**Needs** ${entry.learning}`);
    const strength = el("div");
    setRich(strength, `**Good at** ${entry.strength}`);
    const approach = el("div");
    setRich(approach, `**Approach** ${entry.approach}`);
    meta.append(likes, dislikes, learn, strength, approach);

    card.append(row, meta);
    this.rosterList.prepend(card);
  }

  setRosterOpen(open: boolean) {
    this.rosterEl.classList.toggle("open", open);
  }

  toggleRoster() {
    const open = this.rosterEl.classList.toggle("open");
    this.audio.pop();
    return open;
  }

  /* ------------------------------------------------------------------- quiz */

  private quizTopic = el("div", "topic", "");
  private quizPrompt = el("div", "q", "");
  private quizFeedback = el("div", "feedback", "");
  private timerFill = el("i");
  private timerWrap = el("div", "timer");

  private buildQuizShell() {
    this.timerWrap.appendChild(this.timerFill);
    this.quizEl.append(this.quizTopic, this.quizPrompt, this.quizFeedback, this.timerWrap);
  }

  showQuiz(show: boolean) {
    this.quizEl.classList.toggle("show", show);
  }

  setQuiz(topic: string, prompt: string) {
    this.quizTopic.textContent = topic;
    this.quizPrompt.textContent = prompt;
    this.quizFeedback.textContent = "";
    this.timerWrap.style.visibility = "visible";
    this.setTimer(1, false);
  }

  setFeedback(text: string) {
    this.quizFeedback.textContent = text;
  }

  setTimer(fraction: number, low: boolean) {
    this.timerFill.style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`;
    this.timerWrap.classList.toggle("low", low);
  }

  /* ----------------------------------------------------------------- effects */

  async fadeOut(ms = 380) {
    this.fadeEl.classList.add("on");
    await new Promise((r) => window.setTimeout(r, ms));
  }

  async fadeIn(ms = 380) {
    this.fadeEl.classList.remove("on");
    await new Promise((r) => window.setTimeout(r, ms));
  }

  hideHud(visible: boolean) {
    this.topbar.style.opacity = visible ? "1" : "0";
    this.hintEl.style.opacity = visible ? "1" : "0";
  }
}
