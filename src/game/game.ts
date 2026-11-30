import { Color3, Color4, Engine, Scene } from "@babylonjs/core";
import { Audio } from "./audio";
import { Input } from "./input";
import { LabelLayer } from "./labels";
import { FollowCamera } from "./camera";
import { UI, setAddressTokens } from "./ui";
import { Stage } from "./stage";
import type { GameMode, GameState, Grade, KidDef, Profile } from "./types";
import type { HairStyle } from "./build/characters";
import { clearSave, freshState, loadSave, writeSave } from "./save";
import { KIDS, GRADE_LABEL } from "./data/kids";
import { levelInfo } from "./data/fl";
import { ArrivalStage } from "./stage-arrival";
import { MeetStage } from "./stage-meet";
import { SeatingStage } from "./stage-seating";
import { PlayStage } from "./stage-play";
import { DebriefStage } from "./stage-debrief";
import { CampaignStage } from "./stage-join";

interface ChapterDef {
  title: string;
  make: (game: Game) => Stage;
}

/**
 * Links that start the 30-second cut.
 *
 * `?qr` is the one to print: a bare flag needs no value, so the URL a phone has
 * to scan stays short enough for a poster or a table card. The others are
 * conveniences — `?mode=short` reads better in prose, `?short` in a hurry.
 */
const SHORT_CUT_FLAGS = ["qr", "short"] as const;

function isShortCutLink(params: URLSearchParams): boolean {
  if (params.get("mode") === "short") return true;
  return SHORT_CUT_FLAGS.some((flag) => params.has(flag));
}

const FULL_CHAPTERS: ChapterDef[] = [
  { title: "Showing Up", make: (g) => new ArrivalStage(g) },
  { title: "Meeting the Kids", make: (g) => new MeetStage(g) },
  { title: "Kits & Seating", make: (g) => new SeatingStage(g) },
  { title: "Answer Dash", make: (g) => new PlayStage(g) },
  { title: "The Debrief", make: (g) => new DebriefStage(g) },
];

/**
 * The 30-second cut: no corridor, no introductions, no dash, no debrief. Walk
 * into the room, meet a kid where they're playing, open their kit, teach one
 * sitting — then the ask.
 */
const SHORT_CHAPTERS: ChapterDef[] = [
  { title: "Meet Your Child", make: (g) => new SeatingStage(g, { short: true }) },
  { title: "Join In", make: (g) => new CampaignStage(g) },
];

export class Game {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly cam: FollowCamera;
  readonly input = new Input();
  readonly audio = new Audio();
  readonly ui: UI;
  readonly labels: LabelLayer;
  readonly canvas: HTMLCanvasElement;

  readonly state: GameState = freshState();
  profile: Profile = { name: "You", gender: "female" };

  stage: Stage | null = null;
  /** which chapter of the current mode is being played (1-based) */
  chapter = 1;
  /** full walkthrough or the 30-second campaign cut — chosen at the title */
  mode: GameMode = "full";
  private running = false;
  private menuOpen = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.engine = new Engine(canvas, true, { stencil: true, antialias: true, powerPreference: "high-performance" }, false);
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.043, 0.05, 0.07, 1);
    this.scene.ambientColor = new Color3(0.2, 0.2, 0.22);

    this.cam = new FollowCamera(this.scene, canvas);

    this.ui = new UI(this.input, this.audio);
    this.syncAddress();
    this.labels = new LabelLayer(this.ui.root.querySelector(".labels") as HTMLElement, this.scene, this.cam.camera);

    window.addEventListener("resize", () => this.engine.resize());
    window.addEventListener("keydown", (e) => {
      if (e.code === "Escape") {
        e.preventDefault();
        void this.openPauseMenu();
        return;
      }
      if (e.code === "KeyM") {
        const muted = this.audio.toggleMute();
        this.ui.toast(muted ? "Sound off" : "Sound on", "");
      }
      if (e.code === "Tab") {
        e.preventDefault();
        this.ui.toggleRoster();
      }
    });
  }

  /* ---------------------------------------------------------------- lifecycle */

  start() {
    if (this.running) return;
    this.running = true;
    this.engine.runRenderLoop(() => this.tick());
    void this.run();
  }

  private tick() {
    const dt = Math.min(0.05, this.engine.getDeltaTime() / 1000);

    if (this.stage) {
      this.stage.update(dt);
      const focus = this.stage.focus();
      if (focus) {
        this.cam.update(
          dt,
          focus,
          this.stage.playerFacing,
          this.stage.playerMoving,
          this.stage.cameraSetup(),
          false,
          this.ui.activeFocus,
        );
      }
    }

    this.labels.update();
    this.ui.tick();
    this.scene.render();
    this.input.endFrame();
  }

  /** the chapter list for the mode being played */
  private get chapters(): ChapterDef[] {
    return this.mode === "short" ? SHORT_CHAPTERS : FULL_CHAPTERS;
  }

  private async run() {
    const params = new URLSearchParams(window.location.search);

    // QA aid: ?stage=meet jumps straight into a chapter for testing.
    const jump = params.get("stage");
    if (jump) {
      this.ui.dismissTitle();
      const stage = this.debugStage(jump);
      if (stage) {
        this.chapter = stage.meta.index;
        await this.playStage(stage);
      }
      return;
    }

    // Campaign / QR link: ?qr (or ?short, or ?mode=short) runs the 30-second
    // cut with a default profile and never reads or writes the save file.
    // Straight in, no title — the whole point of a 30-second link is that it
    // does not open with a form.
    if (isShortCutLink(params)) {
      this.mode = "short";
      this.chapter = 1;
      this.syncAddress();
      await this.runChapters();
      return;
    }

    const saved = loadSave();
    const chapters = this.chapters;

    if (saved) {
      Object.assign(this.state, saved.state);
      if (saved.profile) {
        this.profile = saved.profile;
        this.syncAddress();
      }
      this.chapter = saved.chapter;

      const choice = await this.ui.showMenu({
        kicker: `Saved progress · chapter ${saved.chapter} of ${chapters.length}`,
        title: "Continue where you left off?",
        body: `Chapter ${saved.chapter} — ${chapters[saved.chapter - 1].title}.\n${this.progressSummary()}`,
        buttons: [
          { label: `Continue · ${chapters[saved.chapter - 1].title}`, value: "continue", primary: true },
          { label: "30-second version", value: "short" },
          { label: "Start over", value: "restart" },
        ],
      });

      if (choice === "restart") {
        clearSave();
        Object.assign(this.state, freshState());
        this.chapter = 1;
      } else if (choice === "short") {
        // leave the save alone — the short cut must not overwrite a walkthrough
        this.mode = "short";
        Object.assign(this.state, freshState());
        this.chapter = 1;
      }
    } else {
      const start = await this.ui.showTitle();
      this.profile = start.profile;
      this.mode = start.mode;
      this.syncAddress();
      this.chapter = 1;
    }

    await this.ui.fadeOut(420);
    await this.runChapters();
  }

  private async runChapters() {
    const chapters = this.chapters;
    for (let c = this.chapter; c <= chapters.length; c++) {
      const stage = chapters[c - 1].make(this);
      this.chapter = c;
      await this.playStage(stage);

      // only the walkthrough saves: the 30-second cut is a one-sitting demo
      if (this.mode !== "full") continue;

      // save the chapter you'd resume at, once this one is done
      const next = c + 1;
      if (next <= chapters.length) {
        this.chapter = next;
        writeSave(next, this.state, this.profile);
      } else {
        clearSave();
      }
    }
  }

  private debugStage(name: string): Stage | null {
    switch (name) {
      case "arrival":
        return new ArrivalStage(this);
      case "meet":
        return new MeetStage(this);
      case "seating":
      case "lesson":
        return new SeatingStage(this);
      case "play":
        return new PlayStage(this);
      case "debrief":
        return new DebriefStage(this);
      case "campaign":
        return new CampaignStage(this);
      default:
        return null;
    }
  }

  private pausePromptOpen = false;

  private async openPauseMenu() {
    if (this.menuOpen || this.pausePromptOpen || !this.stage) return;
    // never stack the pause menu on top of the pouch / campaign popup
    if (this.ui.busy) return;
    this.pausePromptOpen = true;
    const chapters = this.chapters;
    const shown = Math.min(chapters.length, Math.max(1, this.chapter));
    const choice = await this.ui.showMenu({
      kicker: `Chapter ${shown} of ${chapters.length} · ${chapters[shown - 1].title}`,
      title: "Paused",
      body: `${this.progressSummary()}\n${this.mode === "full" ? "Progress saves automatically as you play." : "The 30-second version doesn't save — it's a taster."}`,
      buttons: [
        { label: "Resume", value: "resume", primary: true },
        { label: "Restart from the beginning", value: "restart" },
      ],
    });
    this.pausePromptOpen = false;

    if (choice === "restart") {
      clearSave();
      window.location.reload();
    }
  }

  /** rebuild the kids roster from saved state so later chapters aren't empty */
  private restoreRoster() {
    this.ui.resetRoster();
    // the child you're teaching belongs on the roster even if you met them by
    // picking their kit rather than by saying hello in chapter 2
    const met = KIDS.filter(
      (k) => this.state.greeted.includes(k.id) || k.id === this.state.teachKid,
    );
    for (const k of met) {
      const grade = this.state.approach[k.id];
      this.ui.addRoster({
        name: k.name,
        age: k.age,
        colour: k.colour,
        tagline: k.tagline,
        likes: k.likes,
        dislikes: k.dislikes,
        learning: `${levelInfo(k.level).label} — ${k.topic}`,
        strength: k.strength,
        insight: k.insight,
        approach: grade ? GRADE_LABEL[grade] ?? grade : "met earlier",
      });
    }
    this.ui.setRosterCount(met.length, KIDS.length);
  }

  private async playStage(stage: Stage) {
    this.stage = stage;
    this.ui.setStage(
      Math.min(this.chapters.length, Math.max(1, this.chapter)),
      stage.meta.title,
      this.chapters.length,
    );
    this.ui.setPrompt(null);
    this.ui.setObjective(null);
    this.labels.clear();
    this.restoreRoster();
    this.cam.reset();
    await this.ui.fadeIn(360);
    await stage.start();
    await this.ui.fadeOut(400);
    stage.dispose();
    this.labels.clear();
    this.ui.setPrompt(null);
    this.stage = null;
  }

  /* -------------------------------------------------------------- game state */

  /** one-line progress readout for the menus */
  progressSummary(): string {
    const met = this.state.greeted.length;
    const kid = KIDS.find((k) => k.id === this.state.teachKid);
    const bits = [`Kids met: ${met} of ${KIDS.length}`];
    if (kid) bits.push(`Teaching ${kid.name}`);
    if (this.state.rounds > 0) bits.push(`Answer Dash: ${this.state.score} pts`);
    return bits.join("  ·  ");
  }

  /** write the current progress right away (not just at chapter boundaries) */
  saveNow() {
    if (this.mode !== "full") return;
    if (this.chapter >= 1 && this.chapter <= this.chapters.length) {
      writeSave(this.chapter, this.state, this.profile);
    }
  }

  /** the player's chosen name, used as a dialogue speaker */
  get you(): string {
    return this.profile.name;
  }

  /** children call a female volunteer "akka" and a male one "anna" */
  private syncAddress() {
    const sister = this.profile.gender === "female";
    setAddressTokens({ Address: sister ? "Akka" : "Anna", address: sister ? "akka" : "anna" });
  }

  get playerHair(): HairStyle {
    return this.profile.gender === "female" ? "long" : "short";
  }

  recordGreeting(kid: KidDef, grade: Grade) {
    if (!this.state.greeted.includes(kid.id)) this.state.greeted.push(kid.id);
    this.state.approach[kid.id] = grade;
    const bondPoints: Record<Grade, number> = { best: 2, ok: 1, bad: 0 };
    this.state.bond += bondPoints[grade];
    this.saveNow();
  }

  get greetedCount() {
    return this.state.greeted.length;
  }
}
