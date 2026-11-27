import { Vector3 } from "@babylonjs/core";
import { Stage, type CameraSetup } from "./stage";
import { buildCorridor, type CorridorInfo } from "./build/corridor";
import { animateRig, buildCharacter, type Rig } from "./build/characters";
import { Player } from "./player";
import { Interactor } from "./interact";

export class ArrivalStage extends Stage {
  readonly meta = { index: 1, title: "Showing Up" };

  private info!: CorridorInfo;
  private rigs: Rig[] = [];
  private interactor = new Interactor();
  private step = 0;
  private finish!: () => void;

  cameraSetup(): CameraSetup {
    return {
      mode: "follow",
      dist: 7.2,
      pitch: 0.46,
      targetY: 1.30,
      bounds: { minX: -4.3, maxX: 4.3, minZ: -3.9, maxZ: 12 },
    };
  }

  async start() {
    const game = this.game;
    this.info = buildCorridor(game.scene, this.root);

    this.player = new Player(game.scene, {
      position: this.info.spawn.clone(),
      onStep: () => game.audio.step(),
      hairStyle: game.playerHair,
    });
    this.player.root.parent = this.root;
    this.player.facing = Math.PI;

    // the centre leader, waiting by the classroom door
    const leader = buildCharacter(game.scene, {
      shirt: "#2e8c80",
      pants: "#33404f",
      skin: "#c98a5e",
      hair: "#221a16",
      hairStyle: "bun",
      height: 1.58,
      lanyard: true,
      glasses: true,
    });
    leader.root.parent = this.root;
    leader.root.position.copyFrom(this.info.leader);
    leader.root.rotation.y = 0.15;

    // a volunteer from last week
    const peer = buildCharacter(game.scene, {
      shirt: "#2f7ed8",
      pants: "#3d4657",
      skin: "#a96b3d",
      hair: "#1b1510",
      hairStyle: "cap",
      height: 1.6,
      lanyard: true,
    });
    peer.root.parent = this.root;
    peer.root.position.copyFrom(this.info.peer);
    peer.root.rotation.y = Math.PI * 1.15;

    this.rigs.push(leader, peer);

    game.labels.add(() => leader.root.position.add(new Vector3(0, 1.95, 0)), "Anu · class leader");
    game.labels.add(() => peer.root.position.add(new Vector3(0, 1.95, 0)), "Diya · volunteer", "nameplate");

    game.audio.startAmbience();

    this.interactor.add({
      position: this.info.peer,
      radius: 2.0,
      label: "Talk to Diya",
      enabled: () => this.step === 0,
      onAct: () => this.talkToPeer(),
    });
    this.interactor.add({
      position: this.info.leader,
      radius: 2.0,
      label: "Talk to Anu",
      enabled: () => this.step === 1,
      onAct: () => this.talkToLeader(),
    });
    this.interactor.add({
      position: this.info.door,
      radius: 2.3,
      label: "Enter Class 3",
      enabled: () => this.step === 2,
      onAct: () => this.enterClass(),
    });

    game.ui.setObjective("Diya is by the notice board. **Go and say hello.**");
    game.ui.toast("9:47 am — 13 minutes early", "good");

    await new Promise<void>((resolve) => {
      this.finish = resolve;
    });
  }

  update(dt: number) {
    if (!this.player) return;
    this.player.update(dt, this.game.input, this.game.cam.camera, this.info.bounds, [], this.game.ui.busy);
    this.interactor.update(this.player, this.game);
    for (const rig of this.rigs) animateRig(rig, dt, { speed: 0 });
    this.info.update(dt);
  }

  /* ------------------------------------------------------------- story beats */

  private async talkToPeer() {
    const { ui, audio } = this.game;

    const pick = await ui.dialogue({
      speaker: "Diya",
      sub: "volunteer · second year here",
      initial: "D",
      accent: "#9dc6f5",
      text:
        "'First day?' She nods at the door. 'You picked a loud one. They're already in there, climbing the walls.'\n\n" +
        "'Here's what actually happens. Anu will give you a kit — a book, a pencil, a notebook. Then you pick one child. And that child is **yours** — same one, every Saturday, till March.'",
      options: [
        { label: "'I'm a bit nervous.'", hint: "honest" },
        { label: "'What do I actually teach them?'", hint: "practical" },
      ],
    });

    if (pick === 0) {
      await ui.dialogue({
        speaker: "Diya",
        sub: "volunteer · second year here",
        initial: "D",
        accent: "#9dc6f5",
        text:
          "'Everyone is. Nobody's first class is good — mine definitely wasn't.' She shrugs. 'You know what they remember? Whether you came back the next week.'\n\n" +
          "'One warning. **Gopal** is brand new — eight years old, hasn't said a word all morning. Don't crowd him. Sit near him and let him come to you.'",
      });
    } else {
      await ui.dialogue({
        speaker: "Diya",
        sub: "volunteer · second year here",
        initial: "D",
        accent: "#9dc6f5",
        text:
          "'Whatever's in their book. Every child is on a level — **letter, word, sentence** — and the level decides the book. That book is your whole syllabus.'\n\n" +
          "'**Fatima** is reading full sentences. **Gopal** is still on the letter a. Same room. You're not teaching a class — you're teaching one child.'",
      });
    }

    audio.pop();
    this.step = 1;
    this.game.ui.setObjective("Anu, the **class leader**, is by the door. Get your briefing.");
    this.game.ui.toast("+1 ally · Diya has your back", "good");
  }

  private async talkToLeader() {
    const { ui, audio } = this.game;

    await ui.dialogue({
      speaker: "Anu",
      sub: "class leader · runs this centre",
      initial: "A",
      accent: "#8ff0e2",
      text:
        "'You must be the new one. Anu — I run this centre.' She hands you a plastic pouch. 'This is a kit. Book, pencil, notebook, eraser.'\n\n" +
        "'And before you go in, the thing that surprises every new volunteer: **there is no class in the usual sense.** No board, no lecture. Ten of us, fifteen kids, one-to-one.'",
    });

    const pick = await ui.dialogue({
      speaker: "Anu",
      sub: "class leader",
      initial: "A",
      accent: "#8ff0e2",
      text: "'Each child was assessed before the year started and put on a level. That level decides their book, and their book decides what you teach.'\n\n'Anything you want to ask before I open that door?'",
      options: [
        { label: "'How do I know which child to take?'", hint: "picking" },
        { label: "'What if I get it wrong?'", hint: "fear" },
        { label: "'What happens at the end of class?'", hint: "debrief" },
      ],
    });

    if (pick === 0) {
      await ui.dialogue({
        speaker: "Anu",
        sub: "class leader",
        initial: "A",
        accent: "#8ff0e2",
        text:
          "'You don't pick the one who looks easiest.' She nods at the door. 'Go in, sit with a few of them, talk to them first. Then take the one you can be patient with every single week. That matters more than the level.'",
      });
    } else if (pick === 1) {
      await ui.dialogue({
        speaker: "Anu",
        sub: "class leader",
        initial: "A",
        accent: "#8ff0e2",
        text:
          "'Then you come back next Saturday and try again.' She says it like it's obvious, because it is. 'We are not looking for perfect classes. We are looking for the same face, every week, till March.'",
      });
    } else {
      await ui.dialogue({
        speaker: "Anu",
        sub: "class leader",
        initial: "A",
        accent: "#8ff0e2",
        text:
          "'After the kids go, we sit in a circle — volunteers and leaders — and we do a **debrief**.'\n\n" +
          "'Everybody says a good thing first. Something from your week that made you happy, nothing to do with class. Then how your class actually went. Even if it went badly. **Especially** if it went badly.'",
      });
    }

    await ui.modal({
      kicker: "U&I · how a centre runs",
      title: "Showing up is the first lesson",
      bullets: [
        "U&I is a **volunteer-run charity** — about 30,000 volunteers across 39 cities, teaching Foundational Literacy and Numeracy at a centre near you.",
        "There is **no whole-class lesson**. Roughly **ten volunteers take fifteen kids, one to one**, each with their own book.",
        "Every child is **assessed** before the year starts, twice mid-year and once at the end, and sits at one level — **Letter, Word or Sentence**.",
        "Once a child is assigned to you, **nobody else teaches them**. You are their volunteer for the whole year.",
        "Everything at U&I **starts with a good thing** — you'll do it at the debrief, when class is over.",
      ],
      actions: [{ label: "Let's go in", value: 0, primary: true }],
    });

    audio.pop();
    this.step = 2;
    this.game.ui.setObjective("The door to **Class 3** is open. Walk in.");
  }

  private async enterClass() {
    const { ui, audio } = this.game;
    audio.pop();
    await ui.dialogue({
      speaker: this.game.you,
      initial: "→",
      accent: "#ef6a4c",
      text: "You push the door open.\n\nThe sound hits first — **fifteen kids, one room, no volume control.**",
    });
    this.finish();
  }
}
