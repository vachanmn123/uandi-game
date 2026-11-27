import { Color3, Color4, Engine, Scene } from "@babylonjs/core";
import { Audio } from "./audio";
import { Input } from "./input";
import { LabelLayer } from "./labels";
import { FollowCamera } from "./camera";
import { UI, setAddressTokens } from "./ui";
import { Stage } from "./stage";
import type { GameState, Grade, KidDef, Profile } from "./types";
import type { HairStyle } from "./build/characters";
import { clearSave, freshState, loadSave, writeSave } from "./save";
import { KIDS, GRADE_LABEL } from "./data/kids";
import { levelInfo } from "./data/fl";
import { ArrivalStage } from "./stage-arrival";
import { MeetStage } from "./stage-meet";
import { SeatingStage } from "./stage-seating";
import { PlayStage } from "./stage-play";
import { DebriefStage } from "./stage-debrief";

const CHAPTERS = ["Showing Up", "Meeting the Kids", "Kits & Seating", "Answer Dash", "The Debrief"];
const LAST_CHAPTER = CHAPTERS.length;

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
  /** the chapter currently being played (1-based) */
  chapter = 1;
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

  private async run() {
    // QA aid: ?stage=meet jumps straight into a chapter for testing.
    const jump = new URLSearchParams(window.location.search).get("stage");
    if (jump) {
      this.ui.dismissTitle();
      const stage = this.debugStage(jump);
      if (stage) await this.playStage(stage);
      return;
    }

    const saved = loadSave();

    if (saved) {
      Object.assign(this.state, saved.state);
      if (saved.profile) {
        this.profile = saved.profile;
        this.syncAddress();
      }
      this.chapter = saved.chapter;

      const choice = await this.ui.showMenu({
        kicker: `Saved progress · chapter ${saved.chapter} of ${LAST_CHAPTER}`,
        title: "Continue where you left off?",
        body: `Chapter ${saved.chapter} — ${CHAPTERS[saved.chapter - 1]}.\n${this.progressSummary()}`,
        buttons: [
          { label: `Continue · ${CHAPTERS[saved.chapter - 1]}`, value: "continue", primary: true },
          { label: "Start over", value: "restart" },
        ],
      });

      if (choice === "restart") {
        clearSave();
        Object.assign(this.state, freshState());
        this.chapter = 1;
      }
    } else {
      this.profile = await this.ui.showTitle();
      this.syncAddress();
      this.chapter = 1;
    }

    await this.ui.fadeOut(420);
    await this.runChapters();
  }

  private async runChapters() {
    for (let c = this.chapter; c <= LAST_CHAPTER; c++) {
      const stage = this.makeStage(c);
      if (!stage) break;
      this.chapter = c;
      await this.playStage(stage);

      // save the chapter you'd resume at, once this one is done
      const next = c + 1;
      if (next <= LAST_CHAPTER) {
        this.chapter = next;
        writeSave(next, this.state, this.profile);
      } else {
        clearSave();
      }
    }
  }

  private makeStage(chapter: number): Stage | null {
    switch (chapter) {
      case 1:
        return new ArrivalStage(this);
      case 2:
        return new MeetStage(this);
      case 3:
        return new SeatingStage(this);
      case 4:
        return new PlayStage(this);
      case 5:
        return new DebriefStage(this);
      default:
        return null;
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
      default:
        return null;
    }
  }

  private pausePromptOpen = false;

  private async openPauseMenu() {
    if (this.menuOpen || this.pausePromptOpen || !this.stage) return;
    this.pausePromptOpen = true;
    const shown = this.stage.meta.index;
    const choice = await this.ui.showMenu({
      kicker: `Chapter ${shown} of ${LAST_CHAPTER} · ${CHAPTERS[shown - 1]}`,
      title: "Paused",
      body: `${this.progressSummary()}\nProgress saves automatically as you play.`,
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
    const met = KIDS.filter((k) => this.state.greeted.includes(k.id));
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
    this.ui.setStage(stage.meta.index, stage.meta.title);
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
    if (this.chapter >= 1 && this.chapter <= LAST_CHAPTER) {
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
