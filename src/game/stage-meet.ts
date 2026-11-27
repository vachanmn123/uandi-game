import { MeshBuilder, Vector3 } from "@babylonjs/core";
import { Stage, type CameraSetup } from "./stage";
import { buildClassroom, type RoomInfo } from "./build/classroom";
import { animateRig, buildCharacter, turnToward, type Rig } from "./build/characters";
import { Player } from "./player";
import { Interactor } from "./interact";
import { KIDS, GRADE_LABEL } from "./data/kids";
import { levelInfo } from "./data/fl";
import { boardText, colorMat, signPlane } from "./build/materials";
import type { KidDef } from "./types";
import type { LabelHandle } from "./labels";

type Mood = "roam" | "swarm" | "show";

interface Agent {
  def: KidDef;
  rig: Rig;
  label: LabelHandle;
  mood: Mood;
  target: Vector3;
  hopT: number;
  hopDir: number;
  retarget: number;
  face: number;
  angle: number;
  radius: number;
  leader: number;
  burst: number;
  speed: number;
}

export class MeetStage extends Stage {
  readonly meta = { index: 2, title: "Meeting the Kids" };

  private room!: RoomInfo;
  private agents: Agent[] = [];
  private interactor = new Interactor();
  private greeted = 0;
  private milestone = 0;
  private canStart = false;
  private readonly cratePos = new Vector3(-1.2, 0, -3.2);
  private talkingTo: Agent | null = null;
  private volunteers: { rig: Rig; name: string; at: Vector3; phase: number; met: boolean }[] = [];
  private finish!: () => void;
  private tmp = new Vector3();

  cameraSetup(): CameraSetup {
    return {
      mode: "follow",
      dist: 9.5,
      pitch: 0.5,
      targetY: 1.45,
      bounds: { minX: -8.4, maxX: 8.6, minZ: -5.9, maxZ: 22 },
    };
  }

  async start() {
    const game = this.game;
    this.room = buildClassroom(game.scene, this.root);
    game.audio.startAmbience();

    this.player = new Player(game.scene, {
      position: new Vector3(this.room.door.x, 0, this.room.door.z - 1.6),
      onStep: () => game.audio.step(),
      hairStyle: game.playerHair,
    });
    this.player.root.parent = this.root;
    this.player.facing = Math.PI;

    this.buildCrate();
    this.buildVolunteers();
    this.spawnKids();
    this.restoreGreeted();

    this.interactor.add({
      position: this.cratePos,
      radius: 2.4,
      label: "Open the crate of kits",
      enabled: () => this.canStart,
      onAct: () => this.beginClass(),
    });

    game.ui.setObjective("**Meet all fifteen kids.** Walk up to someone and press `E`.");
    game.ui.toast("Fifteen kids. One room.", "");
    this.updateCounter();

    await new Promise<void>((resolve) => {
      this.finish = resolve;
    });
  }

  /* --------------------------------------------------------------- spawning */

  private spawnKids() {
    const b = this.room.bounds;
    const spanX = b.maxX - b.minX - 3;
    const spanZ = b.maxZ - b.minZ - 3.2;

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

      const col = i % 5;
      const row = Math.floor(i / 5);
      rig.root.position.set(b.minX + 1.5 + (col / 4) * spanX, 0, b.minZ + 1.7 + (row / 2) * spanZ);
      rig.root.rotation.y = Math.random() * Math.PI * 2;

      const label = this.game.labels.add(
        () => rig.root.position.clone().add(new Vector3(0, 1.45, 0)),
        def.name,
        "nameplate",
        0,
      );

      const agent: Agent = {
        def,
        rig,
        label,
        mood: "roam",
        target: rig.root.position.clone(),
        hopT: 0,
        hopDir: Math.random() > 0.5 ? 1 : -1,
        retarget: Math.random() * 0.8,
        face: rig.root.rotation.y,
        angle: Math.random() * Math.PI * 2,
        radius: 2.1 + (i % 4) * 0.62,
        leader: (i + 1) % KIDS.length,
        burst: 0,
        speed: 1.9 * def.energy,
      };

      this.agents.push(agent);
      this.pickTarget(agent, true);

      this.interactor.add({
        position: () => rig.root.position,
        radius: 2.15,
        label: `Say hi to ${def.name}`,
        enabled: () => agent.mood !== "swarm",
        onAct: () => this.greet(agent),
      });
    });
  }

  /* ------------------------------------------------------------- behaviour */

  private pickTarget(agent: Agent, initial = false) {
    const b = this.room.bounds;
    const pos = agent.rig.root.position;
    const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

    switch (agent.def.behaviour) {
      case "runner": {
        // deep runs across the room, occasionally with a burst of speed
        for (let i = 0; i < 6; i++) {
          const x = rnd(b.minX, b.maxX);
          const z = rnd(b.minZ, b.maxZ);
          if (Math.hypot(x - pos.x, z - pos.z) > 4 || i === 5) {
            agent.target.set(x, 0, z);
            break;
          }
        }
        agent.burst = Math.random() < 0.35 ? 1.5 : 0;
        break;
      }
      case "orbiter": {
        agent.angle += rnd(1.4, 2.4);
        const cx = (b.minX + b.maxX) / 2 + Math.cos(agent.angle * 0.7) * 2.2;
        const cz = (b.minZ + b.maxZ) / 2 + Math.sin(agent.angle * 0.7) * 1.6;
        const r = rnd(2.2, 3.4);
        agent.target.set(
          Math.max(b.minX, Math.min(b.maxX, cx + Math.cos(agent.angle) * r)),
          0,
          Math.max(b.minZ, Math.min(b.maxZ, cz + Math.sin(agent.angle) * r)),
        );
        break;
      }
      case "shy": {
        const player = this.player!;
        const away = pos.subtract(player.position);
        away.y = 0;
        if (away.length() < 3.4 && player.speedNorm > 0.4) {
          away.normalize().scaleInPlace(3.2);
          agent.target.set(
            Math.max(b.minX, Math.min(b.maxX, pos.x + away.x)),
            0,
            Math.max(b.minZ, Math.min(b.maxZ, pos.z + away.z)),
          );
        } else {
          agent.target.set(
            Math.max(b.minX, Math.min(b.maxX, pos.x + rnd(-2.4, 2.4))),
            0,
            Math.max(b.minZ, Math.min(b.maxZ, pos.z + rnd(-2.4, 2.4))),
          );
        }
        break;
      }
      case "showoff": {
        const player = this.player!;
        const d = player.position.subtract(pos);
        d.y = 0;
        if (!initial && d.length() < 5.5 && Math.random() < 0.45) {
          d.normalize().scaleInPlace(Math.max(0, d.length() - 1.7));
          agent.target.set(
            Math.max(b.minX, Math.min(b.maxX, pos.x + d.x)),
            0,
            Math.max(b.minZ, Math.min(b.maxZ, pos.z + d.z)),
          );
          agent.mood = "show";
        } else {
          agent.mood = "roam";
          agent.target.set(rnd(b.minX, b.maxX), 0, rnd(b.minZ, b.maxZ));
        }
        break;
      }
      case "copycat": {
        // free wander: mirroring the volunteer made this kid look tethered
        agent.target.set(rnd(b.minX, b.maxX), 0, rnd(b.minZ, b.maxZ));
        break;
      }
      case "shadow": {
        const friend = this.agents[agent.leader];
        const base = friend ? friend.rig.root.position : pos;
        agent.target.set(
          Math.max(b.minX, Math.min(b.maxX, base.x + rnd(-1.3, 1.3))),
          0,
          Math.max(b.minZ, Math.min(b.maxZ, base.z + rnd(-1.3, 1.3))),
        );
        break;
      }
    }
  }

  private swarmTarget(agent: Agent) {
    // mostly play wherever they like; now and then one comes to check on you
    const b = this.room.bounds;
    const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
    const player = this.player;

    if (player && Math.random() < 0.22) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * 1.5;
      agent.target.set(
        Math.max(b.minX, Math.min(b.maxX, player.position.x + Math.cos(a) * r)),
        0,
        Math.max(b.minZ, Math.min(b.maxZ, player.position.z + Math.sin(a) * r)),
      );
    } else {
      agent.target.set(rnd(b.minX, b.maxX), 0, rnd(b.minZ, b.maxZ));
    }
  }

  update(dt: number) {
    if (!this.player) return;
    const game = this.game;

    this.player.update(dt, game.input, game.cam.camera, this.room.bounds, [], game.ui.busy);
    this.room.update(dt);
    this.interactor.update(this.player, game);

    // while a dialogue is open the room holds still so you can actually talk
    const paused = game.ui.busy;

    for (const agent of this.agents) {
      const pos = agent.rig.root.position;

      if (paused) {
        animateRig(agent.rig, dt, { speed: 0 });
        if (agent === this.talkingTo) {
          const dx = this.player.position.x - pos.x;
          const dz = this.player.position.z - pos.z;
          agent.face = turnToward(agent.face, Math.atan2(dx, dz), Math.min(1, 6 * dt));
          agent.rig.root.rotation.y = agent.face;
        }
        continue;
      }

      agent.retarget -= dt;
      const reached = this.tmp.copyFrom(agent.target).subtractInPlace(pos).lengthSquared() < 0.09;
      if (agent.retarget <= 0 || reached) {
        agent.retarget = 1.1 + Math.random() * 1.9;
        if (agent.mood === "swarm") this.swarmTarget(agent);
        else this.pickTarget(agent);
      }
      if (agent.mood === "swarm") agent.burst = 0.9;

      // steer toward the target
      const dir = this.tmp.copyFrom(agent.target).subtractInPlace(pos);
      dir.y = 0;
      const dist = dir.length();
      let step = 0;
      if (dist > 0.12) {
        dir.scaleInPlace(1 / dist);
        const speed = agent.speed * (1 + agent.burst) * (agent.mood === "show" && dist < 0.4 ? 0 : 1);
        step = Math.min(dist, speed * dt);
        pos.x += dir.x * step;
        pos.z += dir.z * step;
        agent.face = turnToward(agent.face, Math.atan2(dir.x, dir.z), Math.min(1, 11 * dt));
      }

      // keep a little personal space from each other and from the volunteer
      for (const other of this.agents) {
        if (other === agent) continue;
        const dx = pos.x - other.rig.root.position.x;
        const dz = pos.z - other.rig.root.position.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 0.42 && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (0.65 - d) * 0.5;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      }
      const pdx = pos.x - this.player.position.x;
      const pdz = pos.z - this.player.position.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < 0.6 && pd > 0.001) {
        pos.x += (pdx / pd) * (0.6 - pd);
        pos.z += (pdz / pd) * (0.6 - pd);
      }

      pos.x = Math.min(this.room.bounds.maxX, Math.max(this.room.bounds.minX, pos.x));
      pos.z = Math.min(this.room.bounds.maxZ, Math.max(this.room.bounds.minZ, pos.z));
      agent.rig.root.rotation.y = agent.face;

      // the occasional jump — these are children, after all
      if (agent.hopT <= 0 && Math.random() < dt * 0.35 && agent.mood !== "swarm") {
        agent.hopT = 0.42;
        agent.hopDir = Math.random() > 0.5 ? 1 : -1;
      }
      let hopY = 0;
      if (agent.hopT > 0) {
        agent.hopT -= dt;
        hopY = Math.sin((1 - agent.hopT / 0.42) * Math.PI) * 0.34;
      }

      const animSpeed = step > 0.001 ? Math.min(1.35, step / (dt * 1.8)) : 0;
      animateRig(agent.rig, dt, { speed: animSpeed, hopY, lean: 0.09 });
    }

    for (const v of this.volunteers) {
      v.phase += dt;
      v.rig.root.rotation.y = Math.sin(v.phase * 0.5) * 0.5;
      v.rig.bob.position.y = Math.sin(v.phase * 1.3) * 0.006;
      v.rig.legL.rotation.x *= 0.9;
      v.rig.legR.rotation.x *= 0.9;
    }

    this.game.labels.update();
  }

  /* --------------------------------------------------------------- greeting */

  private async greet(agent: Agent) {
    const { ui, audio, state } = this.game;
    const def = agent.def;

    // the kid stops dead and turns to you — you're having a conversation
    this.talkingTo = agent;

    const pick = await ui.dialogue({
      speaker: def.name,
      sub: `${def.age} years old · ${def.tagline}`,
      initial: def.name[0],
      accent: def.accent,
      text: def.greet,
      options: def.options.map((o) => ({ label: o.label })),
    });

    const chosen = def.options[pick] ?? def.options[0];

    await ui.dialogue({
      speaker: def.name,
      sub: `${def.age} years old · ${def.tagline}`,
      initial: def.name[0],
      accent: def.accent,
      text: chosen.reply,
    });

    // the kid attaches to you from here on
    agent.mood = "swarm";
    agent.radius = 1.9 + Math.random() * 1.5;
    agent.label.setClass("nameplate done");
    agent.label.setText(`${def.name} ✓`);
    agent.hopT = 0.5;
    this.greeted++;
    this.game.recordGreeting(def, chosen.grade);
    this.talkingTo = null;

    if (chosen.grade === "best") audio.cheer();
    else audio.pop();

    this.addRosterCard(def, GRADE_LABEL[chosen.grade] ?? chosen.grade);

    if (chosen.grade === "best") {
      ui.toast(`${def.name} is yours — you read that right`, "good");
      state.bond += 1;
    } else if (chosen.grade === "bad") {
      ui.toast(`${def.name} closed up a little`, "bad", 2300);
    } else {
      ui.toast(`${def.name} let you in, mostly`, "");
    }

    this.updateCounter();

    if (this.greeted >= 4 && this.milestone === 0) {
      this.milestone = 1;
      // you can stop meeting kids and go and teach now, if you want
      this.canStart = true;
      this.updateCounter();
      await ui.modal({
        kicker: "U&I · the only real rule",
        title: "There is no average kid",
        body:
          "Four kids in, and no two of them responded to the same thing. " +
          "The loud joke that made Kabir adore you made Arjun go quiet and Sana's eyes go shiny.",
        bullets: [
          "**Learn the names first.** A kid who is called by name behaves differently.",
          "**You won't teach this room.** You'll take one of them, one to one, all year.",
          "Each one is on their own level — **Letter, Word or Sentence** — with their own textbook.",
          "**You can only take a child you've actually spoken to.** Keep meeting them, or go and teach whenever you like.",
        ],
        actions: [{ label: "Got it", value: 0, primary: true }],
      });
    }

    if (this.greeted === KIDS.length) {
      this.canStart = true;
      ui.setObjective("All fifteen met. **Anu is dragging out the kits.**");
      await ui.dialogue({
        speaker: "Anu",
        sub: "class leader",
        initial: "R",
        accent: "#8ff0e2",
        text:
          "'Fifteen out of fifteen on day one. Good.' She is already dragging a crate across the floor.\n\n" +
          "'Right — **sit them down, one book each.** You'll take one of them from here.'",
      });
      ui.setObjective("Go to the **kits table** and collect one child's kit.");
    }
  }

  /** the crate Anu drags out when everyone has been met */
  private buildCrate() {
    const scene = this.game.scene;
    const at = this.cratePos;

    const body = MeshBuilder.CreateBox("crate", { width: 1.0, height: 0.66, depth: 0.76 }, scene);
    body.parent = this.root;
    body.position.set(at.x, 0.33, at.z);
    body.rotation.y = 0.18;
    body.material = colorMat(scene, "#b98455");

    const trim = colorMat(scene, "#8a5f3b");
    for (const y of [0.08, 0.33, 0.58]) {
      const slat = MeshBuilder.CreateBox("slat", { width: 1.03, height: 0.07, depth: 0.79 }, scene);
      slat.parent = this.root;
      slat.position.set(at.x, y, at.z);
      slat.rotation.y = 0.18;
      slat.material = trim;
    }

    // kit pouches poking out of the top
    const colours = ["#ef6a4c", "#2f9e8f", "#f2b134", "#6a7bd8", "#c85b8e", "#4aa06a"];
    colours.forEach((c, i) => {
      const kit = MeshBuilder.CreateBox("kitPouch", { width: 0.34, height: 0.1, depth: 0.24 }, scene);
      kit.parent = this.root;
      kit.position.set(at.x - 0.28 + (i % 3) * 0.28, 0.68 + Math.floor(i / 3) * 0.07, at.z + (i % 2 ? 0.1 : -0.08));
      kit.rotation.y = 0.18 + i * 0.12;
      kit.material = colorMat(scene, c);
    });

    signPlane(scene, "crateLabel", {
      width: 0.5,
      height: 0.26,
      density: 190,
      parent: this.root,
      position: [at.x, 0.36, at.z + 0.4],
      rotationY: 0,
      draw: (ctx, w, h) => {
        ctx.fillStyle = "#fdf6e3";
        ctx.fillRect(0, 0, w, h);
        boardText(ctx, "KITS", { x: w / 2, y: h / 2, size: h * 0.48, colour: "#c0432c", weight: 800, align: "center" });
      },
    });
  }

  /** the other volunteers — you can and should talk to them */
  private buildVolunteers() {
    const scene = this.game.scene;
    const roster = [
      { name: "Diya", shirt: "#2f7ed8", hair: "cap" as const, at: new Vector3(6.6, 0, 3.1) },
      { name: "Sanju", shirt: "#8a6bd1", hair: "short" as const, at: new Vector3(-5.7, 0, 2.6) },
      { name: "Rhea", shirt: "#2e8c80", hair: "bun" as const, at: new Vector3(3.2, 0, -3.5) },
    ];

    for (const [i, v] of roster.entries()) {
      const rig = buildCharacter(scene, {
        shirt: v.shirt,
        pants: "#3d4657",
        skin: ["#a96b3d", "#c98a5e", "#d9a27a"][i % 3],
        hair: "#1b1510",
        hairStyle: v.hair,
        height: 1.58,
        lanyard: true,
      });
      rig.root.parent = this.root;
      rig.root.position.copyFrom(v.at);

      this.volunteers.push({ rig, name: v.name, at: v.at, phase: Math.random() * 6, met: false });
      this.game.labels.add(() => v.at.add(new Vector3(0, 1.9, 0)), `${v.name} · volunteer`, "nameplate", 0);

      this.interactor.add({
        position: () => rig.root.position,
        radius: 2.1,
        label: `Talk to ${v.name}`,
        onAct: () => this.befriend(v.name),
      });
    }
  }

  private async befriend(name: string) {
    const { ui, state, audio } = this.game;

    const lines: Record<string, string> = {
      Diya: "'You're new.' She doesn't look up from sorting the kits. 'Don't worry about being good today. Worry about coming back next week. That is the whole job.'",
      Sanju: "'First rule — learn the names before the books.' He grins. 'Second rule — there is no second rule. That's it.'",
      Rhea: "'If a kid shuts down, don't push.' She nods at the room. 'Sit next to them and do your own work. They come back on their own.'",
    };

    await ui.dialogue({
      speaker: name,
      sub: "volunteer · been here a while",
      initial: name[0],
      accent: "#9dc6f5",
      text: lines[name] ?? "'Good luck today.'",
    });

    const volunteer = this.volunteers.find((v) => v.name === name);
    if (volunteer) volunteer.met = true;
    if (!state.befriended.includes(name)) state.befriended.push(name);
    this.game.saveNow();

    audio.pop();
    ui.toast(`${name} — one friendly face on the team`, "good");
  }

  private addRosterCard(def: KidDef, approach: string) {
    this.game.ui.addRoster({
      name: def.name,
      age: def.age,
      colour: def.colour,
      tagline: def.tagline,
      likes: def.likes,
      dislikes: def.dislikes,
      learning: `${levelInfo(def.level).label} — ${def.topic}`,
      strength: def.strength,
      insight: def.insight,
      approach,
    });
  }

  /** re-apply kids you already met in an earlier sitting */
  private restoreGreeted() {
    const done = new Set(this.game.state.greeted);
    if (done.size === 0) return;

    for (const agent of this.agents) {
      if (!done.has(agent.def.id)) continue;
      agent.mood = "swarm";
      agent.label.setClass("nameplate done");
      agent.label.setText(`${agent.def.name} ✓`);
      this.greeted++;
      const grade = this.game.state.approach[agent.def.id];
      this.addRosterCard(agent.def, grade ? GRADE_LABEL[grade] ?? grade : "met earlier");
    }

    if (this.greeted >= KIDS.length) this.canStart = true;
    this.game.ui.toast(`Welcome back — ${this.greeted} of ${KIDS.length} already met`, "good");
  }

  private updateCounter() {
    const n = this.greeted;
    const total = KIDS.length;

    if (n >= total) {
      this.game.ui.setObjective("All fifteen met. Get to the **crate of kits**.");
    } else if (n >= 4) {
      this.game.ui.setObjective(
        `**Keep meeting kids** — or head to the **crate of kits** when you're ready. ` +
          `(${n} of ${total} met)`,
      );
    } else {
      this.game.ui.setObjective(`**Meet the kids.** ${n} of ${total} so far — walk up and press ` + "`E`.");
    }
  }

  private async beginClass() {
    await this.game.ui.dialogue({
      speaker: this.game.you,
      initial: "→",
      accent: "#ef6a4c",
      text:
        "The crate lands on the floor with a plastic thud. Fifteen kits, one per child.\n\n" +
        "Each one has a different book in it — because each one of them is in a different place.",
    });
    this.finish();
  }
}
