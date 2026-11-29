import { Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { Stage, type CameraSetup } from "./stage";
import type { Game } from "./game";
import { buildClassroom, type RoomInfo } from "./build/classroom";
import { animateRig, buildCharacter, turnToward, type Rig } from "./build/characters";
import { Player } from "./player";
import { Interactor } from "./interact";
import { KIDS } from "./data/kids";
import { ROUNDS } from "./data/rounds";
import { levelConfidence } from "./data/fl";
import { makeCanvasTexture, redrawTexture, roundRect } from "./build/materials";

const ROUND_TIME = 13;

/** the 30-second cut: three rounds, and a shorter clock so it cannot drag */
const SHORT_ROUNDS = 3;
const SHORT_ROUND_TIME = 9;

export interface PlayOptions {
  short?: boolean;
}

interface Tile {
  root: TransformNode;
  mesh: Mesh;
  mat: StandardMaterial;
  tex: ReturnType<typeof makeCanvasTexture>;
  index: number;
  text: string;
}

type TileState = "idle" | "correct" | "wrong" | "dim";

interface Runner {
  rig: Rig;
  target: Vector3;
  pick: number;
  face: number;
  hopT: number;
}

const MAT_SPOTS: [number, number][] = [
  [-2.3, -2.1],
  [3.0, -2.1],
  [-2.3, 2.2],
  [3.0, 2.2],
];

export class PlayStage extends Stage {
  readonly meta = { index: 4, title: "Answer Dash" };

  private room!: RoomInfo;
  private tiles: Tile[] = [];
  private runners: Runner[] = [];
  private volunteers: Runner[] = [];
  private interactor = new Interactor();
  private timer = ROUND_TIME;
  private active = false;
  private roundDone!: () => void;
  private scoreChip: { setText: (t: string) => void; remove: () => void } | null = null;
  /** index of the mat the player locked this round, -1 if none */
  private lockedTile = -1;
  private rounds = ROUNDS;
  private roundTime = ROUND_TIME;

  constructor(game: Game, private opts: PlayOptions = {}) {
    super(game);
  }

  cameraSetup(): CameraSetup {
    return {
      mode: "follow",
      dist: 9.5,
      pitch: 0.52,
      targetY: 1.40,
      bounds: { minX: -8.4, maxX: 8.6, minZ: -5.9, maxZ: 22 },
    };
  }

  async start() {
    const game = this.game;
    this.room = buildClassroom(game.scene, this.root);
    game.audio.startAmbience();

    if (this.opts.short) {
      this.rounds = ROUNDS.slice(0, SHORT_ROUNDS);
      this.roundTime = SHORT_ROUND_TIME;
    }

    this.player = new Player(game.scene, {
      position: new Vector3(0.4, 0, 0.2),
      onStep: () => game.audio.step(),
      hairStyle: game.playerHair,
    });
    this.player.root.parent = this.root;

    this.buildTiles();
    this.spawnRunners();
    this.spawnVolunteers();

    this.scoreChip = game.ui.addChip("Score 0");

    game.ui.setObjective("**Answer Dash** — run to the mat you believe and press `E`.");
    await game.ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "R",
      accent: "#8ff0e2",
      text: this.opts.short
        ? "'Books down, everyone up. **Answer Dash.**'\n\n" +
          "'Question on the board, answers on the floor. Get to a mat before the timer dies.'"
        : "'Books down, everyone up. **Answer Dash.**'\n\n" +
          "'A question goes on the board, four answers on the floor, and I want to see **legs moving**.'\n\n" +
          "'Volunteers play too. Get to a mat and lock it in before the timer dies.'",
    });

    await this.loopRounds();
    await this.wrapUp();
    // the stage is done when start() resolves — no dangling promise
  }

  /* ------------------------------------------------------------------ setup */

  private buildTiles() {
    MAT_SPOTS.forEach(([x, z], i) => {
      const root = new TransformNode(`tile${i}`, this.game.scene);
      root.parent = this.root;
      root.position.set(x, 0, z);

      const tex = makeCanvasTexture(this.game.scene, {
        width: 2.4,
        height: 2.4,
        density: 110,
        draw: (ctx, w, h) => this.drawTile(ctx, w, h, "", "idle"),
      });

      // The mats lie face-up (mesh.rotation.x = PI/2): the player reads them from
      // the plane's BACK side, with screen-up along world -Z and screen-right
      // along world -X. That means the drawing needs the u mirror only — a v
      // mirror here is what turned the mat text upside down.
      tex.uScale = -1;
      tex.uOffset = 1;
      const mat = new StandardMaterial(`tileM${i}`, this.game.scene);
      // diffuse+emissive is the combination that shows colour unlit
      mat.diffuseTexture = tex;
      mat.emissiveTexture = tex;
      mat.opacityTexture = tex;
      mat.diffuseColor.set(1, 1, 1);
      mat.emissiveColor.set(1, 1, 1);
      mat.specularColor.set(0, 0, 0);
      mat.disableLighting = true;
      mat.backFaceCulling = false;

      const mesh = MeshBuilder.CreatePlane(`tileP${i}`, { width: 2.4, height: 2.4 }, this.game.scene);
      mesh.material = mat;
      mesh.parent = root;
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.03;

      this.tiles.push({ root, mesh, mat, tex, index: i, text: "" });

      this.interactor.add({
        position: () => new Vector3(MAT_SPOTS[i][0], 0, MAT_SPOTS[i][1]),
        radius: 1.75,
        label: `Lock answer ${i + 1}`,
        enabled: () => this.active,
        onAct: () => this.lockTile(i),
      });
    });
  }

  private drawTile(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, state: TileState) {
    const bg = state === "correct" ? "#c9f7e6" : state === "wrong" ? "#ffd9d1" : "#f7f2e6";
    const ring = state === "correct" ? "#12b39f" : state === "wrong" ? "#ef6a4c" : "#2f7ed8";
    const ink = state === "dim" ? "#a8a49b" : "#20262f";

    ctx.globalAlpha = state === "dim" ? 0.55 : 1;
    roundRect(ctx, { x: 4, y: 4, w: w - 8, h: h - 8, r: w * 0.1 });
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = w * 0.035;
    ctx.strokeStyle = ring;
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = Math.min(w * 0.34, (w * 0.86) / Math.max(2, text.length) * 2.1);
    ctx.font = `800 ${size}px ui-rounded, 'Segoe UI', system-ui, sans-serif`;
    ctx.fillText(text, w / 2, h * 0.48);

    ctx.font = `700 ${w * 0.06}px ui-rounded, 'Segoe UI', system-ui, sans-serif`;
    ctx.fillStyle = state === "correct" ? "#0d8a78" : "rgba(70,80,95,0.55)";
    ctx.fillText(state === "correct" ? "CORRECT" : "ANSWER MAT", w / 2, h * 0.79);
    ctx.globalAlpha = 1;
  }

  private setTile(i: number, text: string, state: TileState) {
    const tile = this.tiles[i];
    tile.text = text;
    redrawTexture(tile.tex, (ctx, w, h) => this.drawTile(ctx, w, h, text, state));
  }

  private spawnRunners() {
    KIDS.forEach((def, i) => {
      const rig = buildCharacter(this.game.scene, {
        shirt: def.colour,
        pants: "#2f3a4c",
        skin: def.skin,
        hair: def.hair,
        hairStyle: def.hairStyle,
        height: 0.95 + (def.age - 8) * 0.038,
      });
      rig.root.parent = this.root;
      const b = this.room.bounds;
      rig.root.position.set(
        b.minX + 1 + Math.random() * (b.maxX - b.minX - 2),
        0,
        b.minZ + 1 + Math.random() * (b.maxZ - b.minZ - 2),
      );
      this.runners.push({ rig, target: rig.root.position.clone(), pick: i % 4, face: 0, hopT: 0 });
    });
  }

  /* ----------------------------------------------------------------- rounds */

  /** the other volunteers play too — they are quicker to the right mat */
  private spawnVolunteers() {
    const crew = [
      { name: "Diya", shirt: "#2f7ed8", hair: "cap" as const },
      { name: "Sanju", shirt: "#8a6bd1", hair: "short" as const },
      { name: "Rhea", shirt: "#2e8c80", hair: "bun" as const },
      { name: "Kiran", shirt: "#f2b134", hair: "short" as const },
    ];
    const b = this.room.bounds;

    crew.forEach((who, i) => {
      const rig = buildCharacter(this.game.scene, {
        shirt: who.shirt,
        pants: "#3d4657",
        skin: ["#c98a5e", "#a96b3d", "#b8763f", "#d9a27a"][i % 4],
        hair: "#1b1510",
        hairStyle: who.hair,
        height: 1.58,
        lanyard: true,
      });
      rig.root.parent = this.root;
      rig.root.position.set(
        b.minX + 1.5 + Math.random() * (b.maxX - b.minX - 3),
        0,
        b.minZ + 1.5 + Math.random() * (b.maxZ - b.minZ - 3),
      );
      this.game.labels.add(() => rig.root.position.add(new Vector3(0, 1.95, 0)), `${who.name} · volunteer`, "nameplate", 0);
      this.volunteers.push({ rig, target: rig.root.position.clone(), pick: i % 4, face: 0, hopT: 0 });
    });
  }

  private async loopRounds() {
    for (let r = 0; r < this.rounds.length; r++) {
      await this.playRound(this.rounds[r], r);
    }
  }

  private async playRound(round: (typeof ROUNDS)[number], index: number) {
    const { ui } = this.game;

    this.tiles.forEach((_, i) => this.setTile(i, round.options[i], "idle"));
    ui.setQuiz(`Round ${index + 1} of ${this.rounds.length} · ${round.topic}`, round.prompt);
    ui.showQuiz(true);

    // kids pick a mat, weighted by how confident they are academically
    const aim = (runner: Runner, pCorrect: number) => {
      const pick = Math.random() < pCorrect ? round.answer : (round.answer + 1 + Math.floor(Math.random() * 3)) % 4;
      runner.pick = pick;
      const [tx, tz] = MAT_SPOTS[pick];
      runner.target.set(tx + (Math.random() - 0.5) * 1.5, 0, tz + (Math.random() - 0.5) * 1.5);
      runner.hopT = 0;
    };

    this.runners.forEach((runner, i) => aim(runner, 0.16 + levelConfidence(KIDS[i].level) * 0.62));
    this.volunteers.forEach((v) => aim(v, 0.85));

    this.active = true;
    this.lockedTile = -1;
    this.timer = this.roundTime;

    await new Promise<void>((resolve) => {
      this.roundDone = resolve;
    });

    this.active = false;
    ui.setPrompt(null);

    // reveal
    this.tiles.forEach((_, i) => {
      const state: TileState = i === round.answer ? "correct" : "wrong";
      this.setTile(i, round.options[i], state);
    });

    for (const runner of [...this.runners, ...this.volunteers]) {
      if (runner.pick === round.answer) runner.hopT = 0.45 + Math.random() * 0.25;
    }

    const correctKids = [...this.runners, ...this.volunteers].filter((r) => r.pick === round.answer).length;
    const locked = this.lockedTile;

    let feedback = "";
    if (locked === round.answer) {
      const speedBonus = Math.max(0, Math.round((this.timer / this.roundTime) * 25));
      const crowd = correctKids * 15;
      const gained = 100 + speedBonus + crowd;
      this.game.state.score += gained;
      this.game.state.correct++;
      this.scoreChip?.setText(`Score ${this.game.state.score}`);
      feedback = `+${gained} · correct, ${this.timer.toFixed(1)}s to spare, ${correctKids} with you`;
      this.game.audio.correct();
      this.game.ui.toast(`+${gained}`, "good");
    } else if (this.lockedTile >= 0) {
      feedback = `Not quite — the answer is ${round.options[round.answer]}. ${round.explain}`;
      this.game.audio.wrong();
      this.game.ui.toast("Wrong mat", "bad");
    } else {
      feedback = `Time. The answer is ${round.options[round.answer]}. ${round.explain}`;
      this.game.audio.wrong();
      this.game.ui.toast("Nobody locked in time", "bad");
    }

    this.game.state.rounds++;
    this.game.ui.setQuiz(`Round ${index + 1} of ${this.rounds.length} · ${round.topic}`, round.prompt);
    this.game.ui.setFeedback(feedback);
    this.game.ui.setTimer(0, true);

    await new Promise((r) => window.setTimeout(r, 2900));
    this.game.ui.showQuiz(false);
  }

  private lockTile(i: number) {
    if (!this.active) return;
    this.active = false;
    this.lockedTile = i;
    this.game.audio.pop();
    this.roundDone();
  }

  update(dt: number) {
    if (!this.player) return;
    const game = this.game;

    this.player.update(dt, game.input, game.cam.camera, this.room.bounds, [], game.ui.busy);
    this.room.update(dt);
    this.interactor.update(this.player, game);

    if (this.active) {
      this.timer -= dt;
      game.ui.setTimer(this.timer / this.roundTime, this.timer < 4);
      if (this.timer <= 0) {
        this.lockedTile = -1;
        this.active = false;
        this.roundDone();
      }
    }

    // kids and volunteers sprint to their mat
    for (const runner of [...this.runners, ...this.volunteers]) {
      const pos = runner.rig.root.position;
      const dir = runner.target.subtract(pos);
      dir.y = 0;
      const dist = dir.length();
      let step = 0;
      if (dist > 0.16) {
        dir.scaleInPlace(1 / dist);
        step = Math.min(dist, 3.6 * dt);
        pos.x += dir.x * step;
        pos.z += dir.z * step;
        runner.face = turnToward(runner.face, Math.atan2(dir.x, dir.z), Math.min(1, 12 * dt));
      }
      pos.x = Math.min(this.room.bounds.maxX, Math.max(this.room.bounds.minX, pos.x));
      pos.z = Math.min(this.room.bounds.maxZ, Math.max(this.room.bounds.minZ, pos.z));
      runner.rig.root.rotation.y = runner.face;

      let hopY = 0;
      if (runner.hopT > 0) {
        runner.hopT -= dt;
        hopY = Math.sin((1 - runner.hopT / 0.7) * Math.PI) * 0.3;
      }
      animateRig(runner.rig, dt, { speed: step > 0.001 ? Math.min(1.2, step / (dt * 2)) : 0, hopY, lean: 0.1 });
    }
  }

  /* ----------------------------------------------------------------- wrap up */

  private async wrapUp() {
    const { ui, state } = this.game;
    const accuracy = Math.round((state.correct / Math.max(1, state.rounds)) * 100);
    this.game.audio.cheer();

    // the short cut ends on the campaign popup, not on a stats report
    if (this.opts.short) {
      ui.toast(`${state.score} points · ${accuracy}% of rounds`, "good", 2400);
      return;
    }

    const best = KIDS.reduce((a, b) => (levelConfidence(a.level) > levelConfidence(b.level) ? a : b));
    const worst = KIDS.reduce((a, b) => (levelConfidence(a.level) < levelConfidence(b.level) ? a : b));

    await ui.modal({
      kicker: "Answer Dash · final",
      title: `${state.score} points, ${accuracy}% of rounds`,
      body:
        "Nothing about this game was a break from learning. Running to an answer does more for a restless eight-year-old " +
        "than a worksheet ever will.",
      stats: [
        { label: "Score", value: String(state.score), tone: "good" },
        { label: "Correct rounds", value: `${state.correct} of ${state.rounds}`, tone: accuracy >= 60 ? "good" : "warn" },
        { label: "Kids on the right mat", value: `${best.name} mostly, ${worst.name} rarely` },
      ],
      bullets: [
        `**${best.name}** reached the right mat almost every round. Give that kid a harder job, not a faster one.`,
        `**${worst.name}** is guessing, not playing. A clue whispered at the start of the round changes that.`,
        "The kid who moved the most was the one who answers least in class. Movement is a teaching tool, not a reward.",
      ],
      actions: [{ label: "Pack up the room", value: 0, primary: true }],
    });

    await ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "R",
      accent: "#8ff0e2",
      text:
        "'Books, mats, chairs back.' She hands you a stack. 'Fifteen minutes, then the **debrief** with the volunteers.'\n\n" +
        "'Don't skip it. It's the part where you find out what actually happened in that room today.'",
    });

  }
}
