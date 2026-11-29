import type { Input } from "./input";
import type { Audio } from "./audio";
import type { Gender, GameMode, Profile } from "./types";
import type { KitItem, MaterialIcon } from "./data/materials";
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

/* --------------------------------------------------------- pouch drawings */

/** rounded-rectangle path — every pouch icon is one flat list of path data */
function rr(x: number, y: number, w: number, h: number, r: number) {
  return (
    `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}` +
    `a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
    `v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
  );
}

function dot(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
}

/** the five things in the pouch, drawn as flat line art on a 46-unit grid */
const ICONS: Record<MaterialIcon, string[]> = {
  notebook: [rr(11.5, 6, 23, 34, 3.5), "M18.5 6v34", "M23 15h7", "M23 21h7", "M23 27h4"],
  textbook: [
    "M23 15c-4.5-3-9.5-3.8-14-2.8v24c4.5-1 9.5 0 14 2.8",
    "M23 15c4.5-3 9.5-3.8 14-2.8v24c-4.5-1-9.5 0-14 2.8",
    "M23 15v24",
  ],
  pencil: ["M15 7h7v24l-3.5 6-3.5-6z", "M15 12.5h7", "M26 11h5v22l-2.5 5-2.5-5z", "M26 16.5h5"],
  crayons: [
    "M11 15h7v21l-3.5 6-3.5-6z",
    "M19.5 9h7v27l-3.5 6-3.5-6z",
    "M28 15h7v21l-3.5 6-3.5-6z",
    "M11 20h7",
    "M19.5 14h7",
    "M28 20h7",
  ],
  kit: [
    rr(11, 6, 8, 34, 2.5),
    "M13.5 12h3",
    "M13.5 18h3",
    "M13.5 24h3",
    "M13.5 30h3",
    rr(24, 8, 14, 9.5, 3),
    "M24 13.5h14",
    rr(24, 24, 13, 13, 3.5),
    dot(30.5, 30.5, 3),
  ],
};

function svgIcon(kind: MaterialIcon) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 46 46");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.3");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  for (const d of ICONS[kind]) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  return svg;
}

/** one dealt card in the pouch reveal */
function materialCard(item: KitItem, tilt: number) {
  const card = el("div", "pcard");
  card.style.setProperty("--tilt", `${tilt.toFixed(2)}deg`);
  card.style.setProperty("--accent", item.accent);
  card.style.setProperty("--tint", item.tint);

  const art = el("div", item.image ? "art cover" : "art");
  if (item.image) {
    // real artwork: the actual U&I workbook cover, straight from the PDF
    const img = el("img", "cover-img");
    img.src = item.image;
    img.alt = item.title;
    img.decoding = "async";
    art.appendChild(img);
  } else {
    art.appendChild(svgIcon(item.icon ?? "textbook"));
  }
  card.append(art, el("div", "pcard-title", item.title), el("div", "pcard-detail", item.detail));
  return card;
}

/* -------------------------------------------------------------------- types */

export interface CampaignOptions {
  kicker: string;
  title: string;
  body: string;
  stats?: { label: string; value: string }[];
  links: CampaignLink[];
  footnote?: string;
}

export interface CampaignLink {
  label: string;
  note: string;
  href: string;
  /** the one link we actually want them to take */
  primary?: boolean;
}

/** what the start screen hands back: who you are and which cut you want */
export interface StartChoice {
  profile: Profile;
  mode: GameMode;
}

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

export interface PouchOptions {
  kicker?: string;
  title: string;
  body?: string;
  /** the name written on the pouch in marker */
  owner?: string;
  items: KitItem[];
  cta?: string;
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
  private dotsEl = el("div", "stage-dots");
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
    for (let i = 0; i < 5; i++) {
      const dot = el("i");
      this.dots.push(dot);
      this.dotsEl.appendChild(dot);
    }
    stageBadge.append(this.badgeNum, this.badgeLabel, this.dotsEl);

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

  async showTitle(): Promise<StartChoice> {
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
    const quick = el("button", "btn quick", "⏱ 30-second version");
    const help = el("div", "keys-help");
    help.append(...richNodes("Move with **WASD** · **Shift** to run\nLook around by dragging the mouse"));
    cta.append(start, quick, help);

    const modes = el("div", "mode-note");
    modes.append(
      ...richNodes(
        "**Full walkthrough** — five chapters, about 20 minutes.\n" +
          "**30-second version** — pick a child, open their kit, teach one question, play one round, then how to join in.",
      ),
    );

    inner.append(brand, h1, lede, setup, cta, modes);
    screen.appendChild(inner);
    this.root.appendChild(screen);
    this.titleScreen = screen;

    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") start.click();
    });
    window.setTimeout(() => nameInput.focus(), 60);

    return new Promise<StartChoice>((resolve) => {
      const begin = (mode: GameMode) => {
        this.audio.init().then(() => this.audio.resume());
        screen.classList.add("hidden");
        window.setTimeout(() => {
          screen.remove();
          this.titleScreen = null;
        }, 520);
        this.pop();
        resolve({ profile: { name: nameInput.value.trim() || "You", gender }, mode });
      };
      start.onclick = () => begin("full");
      quick.onclick = () => begin("short");
    });
  }

  dismissTitle() {
    this.titleScreen?.remove();
    this.titleScreen = null;
  }

  private pop() {
    this.audio.pop();
  }

  /* ------------------------------------------------------------- stage info */

  setStage(index: number, title: string, total = 5) {
    this.badgeNum.textContent = String(index);
    this.badgeLabel.textContent = title;
    // the short cut only has three chapters, so the dot row is rebuilt for it
    if (this.dots.length !== total) {
      this.dots = [];
      this.dotsEl.replaceChildren();
      for (let i = 0; i < total; i++) {
        const dot = el("i");
        this.dots.push(dot);
        this.dotsEl.appendChild(dot);
      }
    }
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
    o.actions.forEach((a) => {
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
      // name over level, so a long level name never squeezes the child's name
      const text = el("span", "pick-text");
      text.append(el("span", "pick-name", item.label));
      if (item.sub) text.append(el("span", "pick-sub", item.sub));
      b.append(swatch, text);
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

  /* ------------------------------------------------------------------ pouch */

  /**
   * The materials pouch beat. The pouch comes up in the middle of the screen
   * with one big OPEN button; opening it deals the contents out one card at a
   * time, like a hand of cards. Every card is a deliberate click — this is the
   * moment a donor sees what a child actually gets, so nothing is on a timer.
   */
  async pouch(o: PouchOptions): Promise<void> {
    this.pending++;
    this.input.clearUiEdges();
    this.setPrompt(null);

    const layer = el("div", "pouch-layer");
    const scene = el("div", "pouch-scene");

    // the pouch itself: a wrapper for the entrance (animations own `transform`)
    const wrap = el("div", "pouch-wrap");
    const bag = el("div", "pouch-bag");
    const body = el("div", "pouch-body");
    body.append(el("div", "pouch-tag", o.owner ?? "U&I"), el("div", "pouch-mark", "U&I"));
    bag.append(el("div", "pouch-flap"), body);
    wrap.appendChild(bag);

    const intro = el("div", "pouch-intro");
    if (o.kicker) intro.appendChild(el("div", "kicker", o.kicker));
    intro.appendChild(el("h2", undefined, o.title));
    if (o.body) {
      const p = el("p");
      setRich(p, o.body);
      intro.appendChild(p);
    }

    const openBtn = el("button", "pouch-open clickable", "OPEN");
    openBtn.onmouseenter = () => this.audio.hover();

    const deal = el("div", "pouch-deal");
    const counter = el("div", "pouch-counter");
    // one big card at a time, then the whole pouch at the end
    const stage = el("div", "pouch-stage");
    const headline = el("div", "pouch-headline");
    const deck = el("div", "pdeck");
    const hint = el("div", "pouch-hint");
    const foot = el("div", "pouch-foot");
    const cta = el("button", "btn primary clickable", o.cta ?? "Close the pouch");
    cta.onmouseenter = () => this.audio.hover();
    foot.appendChild(cta);
    deal.append(counter, stage, headline, deck, hint, foot);

    scene.append(wrap, intro, openBtn, deal);
    layer.appendChild(scene);
    this.root.appendChild(layer);

    // a frame apart from the append, or the fade-in transition never runs
    await new Promise<void>((r) => window.setTimeout(r, 20));
    layer.classList.add("show");

    const total = o.items.length;
    let phase: "closed" | "dealing" | "finale" = "closed";
    let shown = 0;
    /** one card per deliberate click — a double-tap must not skip ahead */
    let nextAt = 0;
    /** the finale needs a moment on screen before a click can close it */
    let readyAt = 0;

    const renderCounter = () => {
      counter.textContent = `${Math.min(shown, total)} of ${total}`;
      hint.textContent = shown > 0 ? "Click anywhere for the next one" : "Click anywhere to untie the pouch";
    };
    renderCounter();

    const dealOne = () => {
      if (phase !== "dealing" || Date.now() < nextAt) return;
      const item = o.items[shown];
      if (!item) return;
      nextAt = Date.now() + 320;

      // the card on screen leaves first, so the new one lands alone in the middle
      const old = stage.firstElementChild as HTMLElement | null;
      if (old) {
        old.classList.add("out");
        window.setTimeout(() => old.remove(), 240);
      }
      const card = materialCard(item, 0);
      card.classList.add("big");
      stage.appendChild(card);
      this.audio.pop();
      shown++;
      renderCounter();

      if (shown >= total) {
        // hold the last card for a beat, then fan the whole pouch out at once
        window.setTimeout(showAll, 700);
      }
    };

    /** the payoff: every card at once */
    const showAll = () => {
      if (phase !== "dealing") return;
      phase = "finale";

      const last = stage.firstElementChild as HTMLElement | null;
      if (last) last.classList.add("out");
      stage.classList.add("gone");
      counter.classList.add("gone");
      hint.classList.add("gone");

      o.items.forEach((item, i) => {
        const card = materialCard(item, (i % 2 === 0 ? -1 : 1) * (1.1 + i * 0.22));
        card.classList.add("all");
        card.style.animationDelay = `${i * 95}ms`;
        deck.appendChild(card);
      });
      deck.classList.add("show");
      headline.textContent = o.owner ? `Everything in ${o.owner}'s pouch` : "Everything in the pouch";
      headline.classList.add("show");
      foot.classList.add("show");
      this.audio.pop();
      readyAt = Date.now() + 900;
    };

    const startOpening = () => {
      if (phase !== "closed") return;
      phase = "dealing";
      this.audio.pop();
      scene.classList.add("opened");
      intro.classList.add("gone");
      openBtn.classList.add("gone");
      deal.classList.add("show");
      // the copy only fades — it has to leave the flow too or the card sits
      // half a screen below the pouch
      window.setTimeout(() => {
        intro.style.display = "none";
        openBtn.style.display = "none";
      }, 300);
      // OPEN is itself the first click, so the first thing comes straight out
      dealOne();
    };

    let pollId = 0;
    const done = new Promise<void>((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished || phase !== "finale" || Date.now() < readyAt) return;
        finished = true;
        resolve();
      };
      const advance = () => {
        if (finished) return;
        if (phase === "closed") startOpening();
        else if (phase === "dealing") dealOne();
        else finish();
      };

      layer.onclick = advance;
      openBtn.onclick = (e) => {
        e.stopPropagation();
        startOpening();
      };
      cta.onclick = (e) => {
        e.stopPropagation();
        finish();
      };

      pollId = window.setInterval(() => {
        const keys = ["KeyE", "Space", "Enter", "NumpadEnter"] as const;
        if (!keys.some((k) => this.input.pressedUi(k))) return;
        for (const k of keys) this.input.consumeUi(k);
        advance();
      }, 40);
    });

    await done;
    window.clearInterval(pollId);
    layer.classList.remove("show");
    layer.classList.add("gone");
    window.setTimeout(() => layer.remove(), 280);
    this.pending--;
    await this.nextFrame();
  }

  /* ---------------------------------------------------------------- camppaign */

  /**
   * The last screen of the 30-second cut. Unlike `modal`, the buttons here are
   * real links — the campaign page wants a donation, the volunteer page wants a
   * person — so they are anchors the browser can open in a new tab.
   */
  async campaign(o: CampaignOptions): Promise<"replay"> {
    this.pending++;
    this.input.clearUiEdges();
    this.setPrompt(null);

    const layer = el("div", "campaign-layer");
    const card = el("div", "campaign-card");

    const head = el("div", "campaign-head");
    const mark = el("div", "campaign-mark");
    mark.appendChild(logoMark());
    head.append(mark, el("div", "campaign-kicker", o.kicker));

    const title = el("h2");
    setRich(title, o.title);
    card.append(head, title);

    const body = el("p", "campaign-body");
    setRich(body, o.body);
    card.appendChild(body);

    if (o.stats?.length) {
      const row = el("div", "campaign-stats");
      for (const s of o.stats) {
        const cell = el("div", "campaign-stat");
        cell.append(el("div", "val", s.value), el("div", "lbl", s.label));
        row.appendChild(cell);
      }
      card.appendChild(row);
    }

    const links = el("div", "campaign-links");
    for (const l of o.links) {
      const a = el("a", `campaign-link${l.primary ? " primary" : ""}`.trim());
      a.href = l.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.onmouseenter = () => this.audio.hover();
      a.onclick = () => this.pop();
      const text = el("div", "txt");
      text.append(el("div", "label", l.label), el("div", "note", l.note));
      a.append(text, el("span", "arrow", "→"));
      links.appendChild(a);
    }
    card.appendChild(links);

    if (o.footnote) {
      const note = el("div", "campaign-footnote");
      setRich(note, o.footnote);
      card.appendChild(note);
    }

    const foot = el("div", "campaign-foot");
    const replay = el("button", "btn clickable", "↻ Play it again");
    replay.onmouseenter = () => this.audio.hover();
    foot.appendChild(replay);
    card.appendChild(foot);

    layer.appendChild(card);
    this.root.appendChild(layer);
    // a frame apart from the append, or the fade-in transition never runs
    await new Promise<void>((r) => window.setTimeout(r, 20));
    layer.classList.add("show");

    await new Promise<void>((resolve) => {
      replay.onclick = () => {
        this.pop();
        resolve();
      };
    });

    layer.classList.remove("show");
    layer.classList.add("gone");
    window.setTimeout(() => layer.remove(), 300);
    this.pending--;
    await this.nextFrame();
    return "replay";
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
