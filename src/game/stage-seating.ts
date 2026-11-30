import { MeshBuilder, Vector3 } from "@babylonjs/core";
import { Stage, type CameraSetup } from "./stage";
import type { Game } from "./game";
import { buildClassroom, type RoomInfo } from "./build/classroom";
import { animateRig, buildCharacter, turnToward, type Rig } from "./build/characters";
import { Player } from "./player";
import { Interactor } from "./interact";
import { KIDS } from "./data/kids";
import { levelInfo } from "./data/fl";
import { lessonFor } from "./data/kid-lessons";
import { kitContents } from "./data/materials";
import type { KidLesson, TeachQuestion } from "./types";
import type { KidDef } from "./types";
import { boardText, colorMat, signPlane } from "./build/materials";
import type { LabelHandle } from "./labels";

interface Seated {
  def: KidDef;
  rig: Rig;
  seat: Vector3;
  face: number;
  phase: number;
  hopT: number;
  settling: boolean;
  /** where the kid is running to while the room is still milling about */
  wander: Vector3;
  retarget: number;
  speed: number;
}

/** floor-sitting pose: hips down, legs folded forward */
function sitPose(rig: Rig, dt: number, phase: number, hopT: number) {
  const sway = Math.sin(phase * 1.1) * 0.02;
  rig.root.position.y = -0.28;
  rig.bob.rotation.x = 0.05;
  rig.bob.rotation.z = sway;
  rig.head.rotation.z = sway * 1.4;
  rig.legL.rotation.x = -1.3;
  rig.legR.rotation.x = -1.16;
  rig.armL.rotation.x = 0.2 + sway;
  rig.armR.rotation.x = 0.2 - sway;
  rig.armL.rotation.z = 0.1;
  rig.armR.rotation.z = -0.1;
  rig.bob.position.y = Math.sin(phase * 0.8) * 0.007;
  if (hopT > 0) rig.bob.position.y += Math.sin((1 - hopT / 0.4) * Math.PI) * 0.1;
  void dt;
}

const HAIR = ["bun", "cap", "short", "long", "curly"] as const;

export interface SeatingOptions {
  /**
   * The 30-second cut: you walk in and meet the kids where they're playing, and
   * the first one you talk to is the one you teach. No picker menu, no dash.
   */
  short?: boolean;
}

export class SeatingStage extends Stage {
  readonly meta: { index: number; title: string };

  private room!: RoomInfo;
  private kids: Seated[] = [];
  private interactor = new Interactor();
  private step = 0;
  private chosen: Seated | null = null;
  /** the kid you're mid-conversation with, so they stop and face you */
  private talkingTo: Seated | null = null;
  private tmp = new Vector3();
  private kitTable = new Vector3(-1.0, 0, -4.4);
  private myTable = new Vector3(4.6, 0, 1.2);
  private playerSpot = new Vector3(4.6, 0, 0.15);
  private kidSpot = new Vector3(4.6, 0, 2.25);
  private volunteers: Rig[] = [];
  private everyoneSettled = false;
  private playerSeated = false;
  private finish!: () => void;
  /** the bobbing "go here" marker above whatever you should walk to next */
  private marker: LabelHandle | null = null;
  private markerAt = new Vector3();
  private markerOn = false;

  constructor(game: Game, private opts: SeatingOptions = {}) {
    super(game);
    // the short cut opens with meeting a kid, not with the kits table
    this.meta = { index: 3, title: opts.short ? "Meet Your Child" : "Kits & Seating" };
  }

  cameraSetup(): CameraSetup {
    return {
      mode: "follow",
      dist: 8.4,
      pitch: 0.46,
      targetY: 1.1,
      bounds: { minX: -8.4, maxX: 8.6, minZ: -5.9, maxZ: 22 },
    };
  }

  async start() {
    const game = this.game;
    this.room = buildClassroom(game.scene, this.root);
    game.audio.startAmbience();

    // The short cut starts at the door, like walking into a real centre: the
    // kids are already playing and you go and find one. The full game has you
    // walk in during chapter 2, so it starts you by the kits instead.
    this.player = new Player(game.scene, {
      position: this.opts.short
        ? new Vector3(this.room.door.x, 0, this.room.door.z - 1.6)
        : new Vector3(5.2, 0, 3.4),
      onStep: () => game.audio.step(),
      hairStyle: game.playerHair,
    });
    this.player.root.parent = this.root;
    this.player.facing = Math.PI;

    this.buildKitTable();
    this.buildMyTable();
    this.seatKids();
    this.buildLeaders();

    // sitting down is the same gesture in both cuts
    this.interactor.add({
      position: this.myTable,
      radius: 2.0,
      label: "Sit down and start",
      enabled: () => this.step === 2,
      onAct: () => this.startSession(),
    });

    if (this.opts.short) {
      // every child is approachable, and the first one you talk to is yours
      for (const kid of this.kids) {
        this.interactor.add({
          position: () => kid.rig.root.position,
          radius: 2.15,
          label: `Say hi to ${kid.def.name}`,
          enabled: () => this.chosen === null,
          onAct: () => this.meetKid(kid),
        });
      }

      game.ui.setObjective("**Go and meet a kid.** Walk up to someone and press `E`.");
      game.ui.toast("Fifteen kids. One room.", "");
    } else {
      this.pointAt(this.kitTable, "Kits");

      this.interactor.add({
        position: this.kitTable,
        radius: 2.3,
        label: "Collect the kits",
        enabled: () => this.step === 0,
        onAct: () => this.collectKits(),
      });

      game.ui.setObjective("Anu is handing out **kits** at the back.");
      game.ui.toast("Kits: textbook, pencil, notebook, eraser", "");
    }

    await new Promise<void>((resolve) => {
      this.finish = resolve;
    });
  }

  /* ------------------------------------------------------------------ props */

  /**
   * A small marker over the thing you're meant to walk to. The objective bar
   * says what to do; this says where — in a room with fifteen children in it,
   * "the kits table" is not obvious.
   */
  private pointAt(at: Vector3, text: string) {
    this.markerAt.copyFrom(at).addInPlace(new Vector3(0, 1.15, 0));
    this.markerOn = true;
    if (this.marker) this.marker.setText(text);
    else this.marker = this.game.labels.add(() => (this.markerOn ? this.markerAt : null), text, "nameplate waypoint", 0);
  }

  private hideMarker() {
    this.markerOn = false;
  }

  private buildKitTable() {
    const scene = this.game.scene;
    const top = MeshBuilder.CreateBox("kitTop", { width: 1.7, height: 0.07, depth: 0.9 }, scene);
    top.parent = this.root;
    top.position.set(this.kitTable.x, 0.74, this.kitTable.z);
    top.material = colorMat(scene, "#a97752");
    for (const [dx, dz] of [
      [-0.7, -0.35],
      [0.7, -0.35],
      [-0.7, 0.35],
      [0.7, 0.35],
    ]) {
      const leg = MeshBuilder.CreateBox("kitLeg", { width: 0.06, height: 0.74, depth: 0.06 }, scene);
      leg.parent = this.root;
      leg.position.set(this.kitTable.x + dx, 0.37, this.kitTable.z + dz);
      leg.material = colorMat(scene, "#8a5f3b");
    }
    // a stack of kits
    for (let i = 0; i < 4; i++) {
      const kit = MeshBuilder.CreateBox("kit", { width: 0.42, height: 0.06, depth: 0.3 }, scene);
      kit.parent = this.root;
      kit.position.set(this.kitTable.x - 0.3 + i * 0.05, 0.81 + i * 0.062, this.kitTable.z + 0.1);
      kit.rotation.y = 0.12 * i;
      kit.material = colorMat(scene, ["#ef6a4c", "#2f9e8f", "#f2b134", "#6a7bd8"][i]);
    }
    signPlane(scene, "kitLabel", {
      width: 1.2,
      height: 0.34,
      density: 190,
      parent: this.root,
      position: [this.kitTable.x, 0.74, this.kitTable.z + 0.46],
      // readable +Z faces the room (the table sits near the back wall)
      rotationY: 0,
      draw: (ctx, w, h) => {
        ctx.fillStyle = "#fdf6e3";
        ctx.fillRect(0, 0, w, h);
        boardText(ctx, "KITS", { x: w / 2, y: h / 2, size: h * 0.5, colour: "#c0432c", weight: 800, align: "center" });
      },
    });
  }

  private buildMyTable() {
    const scene = this.game.scene;
    const c = this.myTable;

    const mat = MeshBuilder.CreateBox("myMat", { width: 2.4, height: 0.02, depth: 3.1 }, scene);
    mat.parent = this.root;
    mat.position.set(c.x, 0.014, c.z);
    mat.material = colorMat(scene, "#cfe0c7");

    // low table for the book, between volunteer and child
    const top = MeshBuilder.CreateBox("bookTable", { width: 0.95, height: 0.06, depth: 0.64 }, scene);
    top.parent = this.root;
    top.position.set(c.x, 0.28, c.z);
    top.material = colorMat(scene, "#a97752");
    for (const [dx, dz] of [
      [-0.38, -0.24],
      [0.38, -0.24],
      [-0.38, 0.24],
      [0.38, 0.24],
    ]) {
      const leg = MeshBuilder.CreateBox("bookLeg", { width: 0.05, height: 0.28, depth: 0.05 }, scene);
      leg.parent = this.root;
      leg.position.set(c.x + dx, 0.14, c.z + dz);
      leg.material = colorMat(scene, "#8a5f3b");
    }

    const book = MeshBuilder.CreateBox("book", { width: 0.36, height: 0.03, depth: 0.26 }, scene);
    book.parent = this.root;
    book.position.set(c.x - 0.15, 0.33, c.z);
    book.rotation.y = 0.18;
    book.material = colorMat(scene, "#f2b134");

    const pencil = MeshBuilder.CreateBox("pencil", { width: 0.17, height: 0.02, depth: 0.025 }, scene);
    pencil.parent = this.root;
    pencil.position.set(c.x + 0.24, 0.33, c.z + 0.13);
    pencil.rotation.y = -0.4;
    pencil.material = colorMat(scene, "#c0432c");

    // two floor cushions, one for you and one for your child
    for (const z of [this.playerSpot.z, this.kidSpot.z]) {
      const cushion = MeshBuilder.CreateBox("cushion", { width: 0.72, height: 0.12, depth: 0.72 }, scene);
      cushion.parent = this.root;
      cushion.position.set(c.x, 0.06, z);
      cushion.material = colorMat(scene, "#e08a5d");
    }
  }

  private seatKids() {
    const scene = this.game.scene;

    // 10 volunteers for 15 kids — some volunteers take two
    const groups: { at: Vector3; kids: Vector3[] }[] = [];
    for (let i = 0; i < 10; i++) {
      const gx = -6.4 + (i % 5) * 2.4;
      const gz = -3.3 + Math.floor(i / 5) * 2.9;
      groups.push({
        at: new Vector3(gx, 0, gz),
        kids: [new Vector3(gx, 0, gz + 0.95), new Vector3(gx + 0.5, 0, gz + 1.45)],
      });
    }

    const shirts = ["#2f7ed8", "#8a6bd1", "#2e8c80", "#ef6a4c", "#6a7bd8", "#c85b8e", "#4aa06a", "#f2b134", "#5b6472", "#e07ab0"];
    const skins = ["#c98a5e", "#a96b3d", "#b8763f", "#d9a27a"];
    groups.forEach((group, i) => {
      const rig = buildCharacter(scene, {
        shirt: shirts[i % shirts.length],
        pants: "#33404f",
        skin: skins[i % skins.length],
        hair: "#241a14",
        hairStyle: HAIR[i % HAIR.length],
        height: 1.54 + (i % 3) * 0.04,
        lanyard: true,
      });
      rig.root.parent = this.root;
      rig.root.position.copyFrom(group.at);
      rig.root.rotation.y = 0;
      this.volunteers.push(rig);
    });

    KIDS.forEach((def, i) => {
      const rig = buildCharacter(scene, {
        shirt: def.colour,
        pants: "#2f3a4c",
        skin: def.skin,
        hair: def.hair,
        hairStyle: def.hairStyle,
        height: 0.95 + (def.age - 8) * 0.038,
      });
      rig.root.parent = this.root;

      // two kids per volunteer for the first five, then one each
      const groupIndex = Math.min(groups.length - 1, Math.floor(i / 1.5));
      const slot = i % 2;
      const seat = groups[groupIndex].kids[slot].clone();

      // they start milled about, and walk to their seat once kits are out
      rig.root.position.set(
        seat.x + (Math.random() - 0.5) * 2.0,
        0,
        seat.z + (Math.random() - 0.5) * 1.5,
      );

      this.kids.push({
        def,
        rig,
        seat,
        face: Math.PI,
        phase: Math.random() * 6,
        hopT: Math.random() * 2,
        settling: false,
        wander: rig.root.position.clone(),
        retarget: Math.random() * 1.5,
        speed: 1.8 * def.energy,
      });
    });
  }

  private buildLeaders() {
    const scene = this.game.scene;
    for (const [i, who] of [
      { shirt: "#2e8c80", hair: "#221a16", skin: "#c98a5e", x: -1.0, z: -3.5 },
      { shirt: "#2f7ed8", hair: "#1b1510", skin: "#a96b3d", x: 0.6, z: -3.6 },
    ].entries()) {
      const rig = buildCharacter(scene, {
        shirt: who.shirt,
        pants: "#33404f",
        skin: who.skin,
        hair: who.hair,
        hairStyle: i === 0 ? "bun" : "cap",
        height: 1.58,
        lanyard: true,
        glasses: i === 0,
      });
      rig.root.parent = this.root;
      rig.root.position.set(who.x, 0, who.z);
      rig.root.rotation.y = Math.PI;
    }
  }

  /* ------------------------------------------------------------------ flow */

  /**
   * Take a child on. They are bonded to you for the year, so their name goes on
   * the roster, their kit is yours to carry, and they walk to the sitting corner.
   */
  private adopt(kid: Seated) {
    const { ui, state, audio } = this.game;

    this.chosen = kid;
    state.teachKid = kid.def.id;
    audio.pop();

    const info = levelInfo(kid.def.level);
    const name = kid.def.name;

    ui.addRoster({
      name,
      age: kid.def.age,
      colour: kid.def.colour,
      tagline: info.label,
      likes: kid.def.likes,
      dislikes: kid.def.dislikes,
      learning: info.summary,
      strength: kid.def.strength,
      insight: kid.def.topic,
      approach: "your child for the year",
    });

    // the child walks over to your corner and sits down facing you
    kid.seat.copyFrom(this.kidSpot);
    kid.face = Math.PI;
    kid.settling = true;

    this.everyoneSettled = true;
    this.kids.forEach((k) => {
      k.settling = true;
    });

    return { info, name };
  }

  /** put the volunteer on their cushion, sitting opposite the child */
  private seatPlayer() {
    if (!this.player) return;
    this.playerSeated = true;
    this.player.setPosition(this.playerSpot);
    this.player.facing = 0;
  }

  /**
   * The 30-second cut's way in: you walk up to a kid in the middle of the room
   * and say hi. The first child you speak to is the one you teach — there is no
   * menu, because choosing by walking is the point of a game and not a form.
   */
  private async meetKid(kid: Seated) {
    const { ui } = this.game;
    if (this.chosen) return;

    const def = kid.def;
    // the kid stops, turns to you, and answers in their own voice
    this.talkingTo = kid;
    await ui.dialogue({
      speaker: def.name,
      sub: `${def.age} years old · ${def.tagline}`,
      initial: def.name[0],
      accent: def.accent,
      text: def.greet,
      focus: kid.rig.root.position.add(new Vector3(0, 1.05, 0)),
    });
    this.talkingTo = null;

    const { info, name } = this.adopt(kid);

    // the leader finds their pouch and it is yours — the child walks to the
    // sitting corner while you look through it
    await ui.pouch({
      kicker: "U&I · the materials pouch",
      title: `${name}'s pouch`,
      body: `${name}'s name is written on it in marker. **One pouch, one child, the whole year.**`,
      owner: name,
      items: kitContents(def.level),
      cta: `Sit down with ${name}`,
    });

    this.step = 2;
    this.pointAt(this.playerSpot, `Sit with ${name}`);
    ui.setObjective(`Walk to the mat and **sit down with ${name}**.`);
    ui.toast(`${name} · ${info.label}`, "good");
  }

  /** pick a new place for a still-unclaimed kid to run to */
  private pickWander(kid: Seated) {
    const b = this.room.bounds;
    const pos = kid.rig.root.position;
    // runners cross the room; everyone else mills about close by
    const span = kid.def.behaviour === "runner" ? 6 : 2.6;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

    kid.wander.set(
      clamp(pos.x + (Math.random() - 0.5) * span * 2, b.minX + 0.6, b.maxX - 0.6),
      0,
      clamp(pos.z + (Math.random() - 0.5) * span * 2, b.minZ + 0.6, b.maxZ - 0.6),
    );
    kid.retarget = 1.2 + Math.random() * 1.8;
  }

  private async collectKits() {
    const { ui, state } = this.game;

    await ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "R",
      accent: "#8ff0e2",
      text:
        "'Kits are **one per child**, not one per volunteer.' She lifts the lid of the crate.\n\n" +
        "'Every pouch has the book for THAT child's level in it, plus a pencil, a notebook and an eraser. " +
        "So — **whose kit are you taking?**'",
    });

    // you can only take a child you actually introduced yourself to
    const met = KIDS.filter((k) => state.greeted.includes(k.id));
    const eligible = met.length > 0 ? met : KIDS;

    // one child, one kit: you pick the child, the leader hands you their pouch
    const id = await ui.pickOne({
      kicker: "U&I · your child",
      title: "Whose kit will you take?",
      body:
        eligible.length < KIDS.length
          ? `You can only take a child you've actually spoken to — that's ${eligible.length} of ${KIDS.length}.`
          : "You take one child today. Their pouch has their level's book, their pencil and their notebook.",
      items: eligible.map((k) => ({
        label: k.name,
        sub: levelInfo(k.level).short,
        colour: k.colour,
        value: k.id,
      })),
    });

    const kid = this.kids.find((k) => k.def.id === id);
    if (!kid) {
      // never fail silently — a dead end here strands the player
      ui.toast("Couldn't find that child in the room. Try again.", "bad", 2600);
      return;
    }

    const { info, name } = this.adopt(kid);

    await ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "R",
      accent: "#8ff0e2",
      text:
        `'${name}.' She finds the pouch with the name written on it in marker and puts it in your hands.\n\n` +
        `'**${info.label}.** ${info.summary} ${name} was assessed in June and that's where they landed.'\n\n` +
        `'So: this is your book for the year, and ${name} is **your child**. Same one every week, till March.'`,
    });

    // the pouch is in your hands now — open it and see what a donation bought.
    // This is the fundraiser's beat: the contents are shown, not described.
    await ui.pouch({
      kicker: "U&I · the materials pouch",
      title: `${name}'s pouch`,
      body: `${name}'s name is written on it in marker. **One pouch, one child, the whole year.**`,
      owner: name,
      items: kitContents(kid.def.level),
      cta: "Close the pouch",
    });

    await ui.modal({
      kicker: "U&I · how a class actually works",
      title: "One volunteer. One to three children.",
      bullets: [
        "There is no whole-class lesson. Each volunteer sits with **their own children** and teaches **1:1**.",
        "Kits are handed out **per child**, because each level has its own textbook.",
        "Assessment happens **before the year starts**, twice mid-year and once at the end — that's what puts a child on a level.",
        "**2–3 leaders** run the room. They're volunteers too: they don't teach a batch, they help wherever it's needed.",
      ],
      actions: [{ label: "Sit down with my child", value: 0, primary: true }],
    });

    // the child you picked walks over to your corner and sits down facing you
    this.step = 2;
    this.pointAt(this.playerSpot, "Sit here");
    ui.setObjective(`Walk to your table and **sit down with ${name}**.`);
    ui.toast(`${name} · ${info.label}`, "good");
  }

  /** ask the child's question; you pick the correct answer to guide them */
  private async askQuestion(q: TeachQuestion, kidName: string): Promise<boolean> {
    const { ui, state, audio } = this.game;

    // look at the child while they work it out
    const head = this.chosen
      ? this.chosen.rig.root.position.add(new Vector3(0, 1.05, 0))
      : null;

    const pick = await ui.dialogue({
      speaker: kidName,
      sub: "working it out",
      initial: kidName[0],
      accent: this.chosen?.def.accent ?? "#ffb020",
      text: q.prompt,
      options: q.options.map((label) => ({ label })),
      focus: head,
    });

    const correct = pick === q.answer;

    if (correct) {
      state.lessonRight++;
      audio.correct();
      ui.toast("+1 correct", "good");
    } else {
      state.lessonWrong++;
      audio.wrong();
      ui.toast(`The answer was "${q.options[q.answer]}"`, "bad", 2400);
    }

    await ui.dialogue({
      speaker: kidName,
      sub: "working it out",
      initial: kidName[0],
      accent: this.chosen?.def.accent ?? "#ffb020",
      text: correct ? q.right : q.wrong,
      focus: head,
    });

    return correct;
  }

  private async startSession() {
    const { ui, state } = this.game;
    const kid = this.chosen;
    if (!kid) return;

    this.hideMarker();

    const name = kid.def.name;
    const info = levelInfo(kid.def.level);
    const lesson = lessonFor(kid.def.id);

    kid.hopT = 0.4;
    this.game.audio.pop();

    // sit down opposite the child
    this.seatPlayer();

    if (!lesson) {
      await ui.dialogue({
        speaker: this.game.you,
        initial: "→",
        accent: "#ef6a4c",
        text: `You open the ${info.label} book and pick up where the pencil marks stop. ${name} leans in.`,
      });
      this.finish();
      return;
    }

    // The short cut is a taster, not a lesson plan: one recall question, one
    // concept, one worksheet question, bye. Everything else is the full game.
    if (this.opts.short) {
      await this.shortSession(kid, name, info.label, lesson);
      return;
    }

    await ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "R",
      accent: "#8ff0e2",
      text:
        "'One thing before you start.' She crouches down. 'Normally you **plan this class in advance** — you read the book, choose the concept, print the worksheet.'\n\n" +
        "'But it's day one of the year. Nobody has taught this child yet — **that's you, every week, till March.** So today you find out what they can do.'",
    });

    ui.setObjective(`Teach ${name} — **${info.label}**.`);

    /* ---------------------------------------------------------------- recap */
    await ui.dialogue({
      speaker: this.game.you,
      initial: "→",
      accent: "#ef6a4c",
      text: `You open the ${info.label} book to the marked page.\n\n'Before anything new — let's see what stuck from last week.'`,
    });
    await this.askQuestion(lesson.recap, name);

    /* -------------------------------------------------------------- concept */
    ui.setObjective(`New concept: **${lesson.concept.title}**`);
    for (const beat of lesson.concept.beats) {
      await ui.dialogue({
        speaker: this.game.you,
        sub: lesson.concept.title,
        initial: "→",
        accent: "#ef6a4c",
        text: beat,
      });
    }

    /* ------------------------------------------------------------ worksheet */
    ui.setObjective(`Worksheet — two questions with ${name}.`);
    await ui.dialogue({
      speaker: this.game.you,
      initial: "→",
      accent: "#ef6a4c",
      text: `You turn to the worksheet page and put the pencil in ${name}'s hand.\n\n'Your turn. Take your time.'`,
    });
    for (const q of lesson.worksheet) {
      await this.askQuestion(q, name);
    }

    /* ----------------------------------------------------------------- wrap */
    await ui.dialogue({
      speaker: name,
      sub: `${info.label}`,
      initial: name[0],
      accent: kid.def.accent,
      text: lesson.bye,
    });

    const total = state.lessonRight + state.lessonWrong;
    const pct = total > 0 ? Math.round((state.lessonRight / total) * 100) : 0;

    await ui.modal({
      kicker: "Chapter 3 · session done",
      title: `That was your first class with ${name}.`,
      body:
        "A U&I session is a sitting, not a lecture: recap, one new thing, a worksheet, a game, then a recap. " +
        "You just did three of those five.",
      stats: [
        { label: "Answers you guided right", value: `${state.lessonRight} of ${total}`, tone: pct >= 60 ? "good" : "warn" },
        { label: "Level", value: info.label, tone: "good" },
        { label: "Next Saturday", value: pct >= 60 ? "move to the next page" : "re-do this page" },
      ],
      notes:
        `${name} is assessed again mid-year and at the end of the year — and moves up the ladder when the assessment says so, not when the book does.`,
      actions: [{ label: "Play the game beat", value: 0, primary: true }],
    });

    await ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "R",
      accent: "#8ff0e2",
      text: "'Books down, everyone up.'\n\n'They've been sitting for twenty minutes — **time to run it off**.'",
    });

    this.finish();
  }

  /** the trimmed 1:1 session used by the 30-second cut */
  private async shortSession(kid: Seated, name: string, level: string, lesson: KidLesson) {
    const { ui } = this.game;

    ui.setObjective(`Teach ${name} — **${level}**.`);

    // recap: what stuck from last week
    await this.askQuestion(lesson.recap, name);

    // the one new thing, cut to its two strongest beats
    for (const beat of lesson.concept.beats.slice(0, 2)) {
      await ui.dialogue({
        speaker: this.game.you,
        sub: lesson.concept.title,
        initial: "→",
        accent: "#ef6a4c",
        text: beat,
      });
    }

    // one worksheet question — the child's turn, in their voice
    await this.askQuestion(lesson.worksheet[0], name);

    await ui.dialogue({
      speaker: name,
      sub: level,
      initial: name[0],
      accent: kid.def.accent,
      text: lesson.bye,
    });

    this.finish();
  }

  /* ----------------------------------------------------------------- update */

  update(dt: number) {
    const player = this.player;
    if (!player) return;
    const game = this.game;

    if (this.playerSeated) {
      // hold the seated pose while the session runs
      player.setPosition(this.playerSpot);
      player.facing = 0;
      player.root.rotation.y = 0;
      sitPose(player.rig, dt, performance.now() / 1000, 0);
    } else {
      player.update(dt, game.input, game.cam.camera, this.room.bounds, [], game.ui.busy);
    }

    this.room.update(dt);
    this.interactor.update(player, game);

    // once the kits are out, every volunteer sits down with their kids
    if (this.everyoneSettled) {
      this.volunteers.forEach((rig, i) => sitPose(rig, dt, i * 1.3, 0));
    }

    const paused = game.ui.busy;

    for (const kid of this.kids) {
      const pos = kid.rig.root.position;
      kid.phase += dt;

      // while a dialogue is open the room holds still; the kid you're talking to
      // turns to you, everyone else just breathes
      if (paused) {
        if (kid.settling) {
          sitPose(kid.rig, dt, kid.phase, 0);
        } else {
          animateRig(kid.rig, dt, { speed: 0 });
          if (kid === this.talkingTo) {
            const dx = player.position.x - pos.x;
            const dz = player.position.z - pos.z;
            kid.rig.root.rotation.y = turnToward(
              kid.rig.root.rotation.y,
              Math.atan2(dx, dz),
              Math.min(1, 6 * dt),
            );
          }
        }
        continue;
      }

      if (kid.settling) {
        const d = kid.seat.subtract(pos);
        d.y = 0;
        const dist = d.length();
        if (dist > 0.06) {
          d.scaleInPlace(1 / dist);
          const stepLen = Math.min(dist, 2.4 * dt);
          pos.x += d.x * stepLen;
          pos.z += d.z * stepLen;
          kid.rig.root.rotation.y = turnToward(kid.rig.root.rotation.y, Math.atan2(d.x, d.z), Math.min(1, 10 * dt));
          kid.rig.bob.position.y = Math.abs(Math.sin(kid.phase * 9)) * 0.05;
          kid.rig.legL.rotation.x = Math.sin(kid.phase * 9) * 0.7;
          kid.rig.legR.rotation.x = -Math.sin(kid.phase * 9) * 0.7;
          kid.rig.root.position.y = 0;
        } else {
          pos.copyFrom(kid.seat);
          kid.rig.root.rotation.y = turnToward(kid.rig.root.rotation.y, kid.face, Math.min(1, 6 * dt));
          if (kid.hopT > 0) kid.hopT -= dt;
          sitPose(kid.rig, dt, kid.phase, kid.hopT);
        }
      } else if (this.opts.short) {
        // still playing: the room is full of kids running about until one of
        // them is picked. They never track you — a child on a leash was
        // explicitly rejected in chapter 2 and reads just as wrong here.
        kid.retarget -= dt;
        const dir = this.tmp.copyFrom(kid.wander).subtractInPlace(pos);
        dir.y = 0;
        const dist = dir.length();
        if (dist < 0.15 || kid.retarget <= 0) this.pickWander(kid);

        let step = 0;
        if (dist > 0.12) {
          dir.scaleInPlace(1 / dist);
          step = Math.min(dist, kid.speed * dt);
          pos.x += dir.x * step;
          pos.z += dir.z * step;
          kid.rig.root.rotation.y = turnToward(
            kid.rig.root.rotation.y,
            Math.atan2(dir.x, dir.z),
            Math.min(1, 10 * dt),
          );
        }

        // a little personal space from the volunteer
        const dx = pos.x - player.position.x;
        const dz = pos.z - player.position.z;
        const pd = Math.hypot(dx, dz);
        if (pd < 0.65 && pd > 0.001) {
          pos.x += (dx / pd) * (0.65 - pd);
          pos.z += (dz / pd) * (0.65 - pd);
        }
        pos.x = Math.min(this.room.bounds.maxX, Math.max(this.room.bounds.minX, pos.x));
        pos.z = Math.min(this.room.bounds.maxZ, Math.max(this.room.bounds.minZ, pos.z));

        // the occasional jump — these are children, after all
        if (kid.hopT <= 0 && Math.random() < dt * 0.3) kid.hopT = 0.42;
        let hopY = 0;
        if (kid.hopT > 0) {
          kid.hopT -= dt;
          // only a short countdown is a real hop; the initial random one is a
          // stagger and must not push the rig through the floor
          if (kid.hopT > 0 && kid.hopT < 0.42) {
            hopY = Math.sin((1 - kid.hopT / 0.42) * Math.PI) * 0.3;
          }
        }

        animateRig(kid.rig, dt, {
          speed: step > 0.001 ? Math.min(1.3, step / (dt * 1.8)) : 0,
          hopY,
          lean: 0.08,
        });
      } else {
        // still standing around, waiting for the kits
        kid.rig.root.rotation.y = Math.sin(kid.phase * 0.7) * 0.6 + kid.face;
        kid.rig.bob.position.y = Math.sin(kid.phase * 1.6) * 0.01;
        kid.rig.legL.rotation.x *= 0.9;
        kid.rig.legR.rotation.x *= 0.9;
        kid.rig.root.position.y = 0;
      }
    }
  }
}
