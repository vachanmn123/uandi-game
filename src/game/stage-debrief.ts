import { Vector3 } from "@babylonjs/core";
import { Stage, type CameraSetup } from "./stage";
import { buildClassroom, type RoomInfo } from "./build/classroom";
import { buildCharacter, turnToward, type Rig } from "./build/characters";
import { Player } from "./player";
import { KIDS } from "./data/kids";
import { levelInfo } from "./data/fl";

interface Person {
  rig: Rig;
  at: Vector3;
  name: string;
  /** one good thing from their week, nothing to do with class */
  good: string;
  /** how their own class went */
  klass: string;
}

const CIRCLE = new Vector3(0, 0, 0.2);
const RADIUS = 3.05;

/**
 * Everything at U&I starts with a good thing. Each person says their name, one
 * good thing from their week that has nothing to do with class, and how class
 * went. It exists so nobody walks in cold.
 */
const ROUND: { name: string; shirt: string; hair: "bun" | "cap" | "short" | "long" | "curly"; good: string; klass: string }[] = [
  {
    name: "Diya",
    shirt: "#2f7ed8",
    hair: "cap",
    good: "my old cycle still works and I rode it here",
    klass: "slow. My two are on the same page as last week, and that's fine by me",
  },
  {
    name: "Sanju",
    shirt: "#8a6bd1",
    hair: "short",
    good: "my sister passed her exams",
    klass: "good. One of mine read a whole sentence without stopping",
  },
  {
    name: "Rhea",
    shirt: "#2e8c80",
    hair: "bun",
    good: "I finally slept eight hours",
    klass: "loud, and I loved it",
  },
  {
    name: "Meghna",
    shirt: "#ef6a4c",
    hair: "long",
    good: "my father called me for no reason at all",
    klass: "hard. Mine did not want to sit down, so we did half a page",
  },
  {
    name: "Aarti",
    shirt: "#6a7bd8",
    hair: "bun",
    good: "the rain yesterday",
    klass: "lovely. She wrote her own name without help",
  },
  {
    name: "Vicky",
    shirt: "#4aa06a",
    hair: "short",
    good: "I got the job",
    klass: "a mess, and I am still smiling",
  },
  {
    name: "Tanya",
    shirt: "#c85b8e",
    hair: "curly",
    good: "my dog learned to shake hands",
    klass: "fine. Same page as last week, but fewer tears",
  },
  {
    name: "Kiran",
    shirt: "#f2b134",
    hair: "short",
    good: "I met an old school friend by accident",
    klass: "good. He asked me a question for the first time",
  },
  {
    name: "Josy",
    shirt: "#e07ab0",
    hair: "long",
    good: "I cooked something new and it actually worked",
    klass: "quiet today. Quiet is not always bad",
  },
  {
    name: "Farah",
    shirt: "#5b6472",
    hair: "bun",
    good: "my mother made my favourite thing and I got a second helping",
    klass: "alright. We laughed more than we read, honestly",
  },
];

export class DebriefStage extends Stage {
  readonly meta = { index: 5, title: "The Debrief" };

  private room!: RoomInfo;
  private people: Person[] = [];
  private leader!: Rig;
  private leaderAt = new Vector3();
  private pointerPos = new Vector3();
  private pointerOn = false;

  cameraSetup(): CameraSetup {
    return { mode: "fixed", position: new Vector3(0, 4.5, 10.4), target: new Vector3(0, 1.0, 0.6) };
  }

  focus() {
    return CIRCLE;
  }

  /** show the pointer over whoever is talking, and turn the camera to them */
  private async speak(o: {
    speaker: string;
    sub?: string;
    accent: string;
    text: string;
    head: Vector3 | null;
    options?: { label: string; hint?: string }[];
  }): Promise<number> {
    this.pointerOn = o.head !== null;
    if (o.head) this.pointerPos.copyFrom(o.head.add(new Vector3(0, 1.2, 0)));

    const result = await this.game.ui.dialogue({
      speaker: o.speaker,
      sub: o.sub,
      initial: o.speaker[0],
      accent: o.accent,
      text: o.text,
      options: o.options,
      focus: o.head,
    });

    this.pointerOn = false;
    return result;
  }

  async start() {
    const game = this.game;
    this.room = buildClassroom(game.scene, this.root);

    this.player = new Player(game.scene, {
      position: new Vector3(0, 0, CIRCLE.z + RADIUS),
      onStep: () => game.audio.step(),
      hairStyle: game.playerHair,
    });
    this.player.root.parent = this.root;
    this.player.facing = Math.PI;

    this.buildCircle();
    await game.ui.fadeIn(300);

    const kid = KIDS.find((k) => k.id === game.state.teachKid) ?? KIDS[0];
    const info = levelInfo(kid.level);

    const anuHead = () => this.leaderAt.add(new Vector3(0, 1.1, 0));
    const headOf = (at: Vector3) => at.add(new Vector3(0, 1.1, 0));

    await this.speak({
      speaker: "Anu",
      sub: "class leader",
      accent: "#8ff0e2",
      head: anuHead(),
      text:
        "'Right, circle up. Before we talk about anything — **a good thing.**'\n\n" +
        "'You know how it works. **Everything at U&I starts with a good thing.** Something from your week that made you happy. " +
        "It does not have to be about class. It should not be about class, actually.'",
    });

    await this.speak({
      speaker: "Anu",
      sub: "class leader",
      accent: "#8ff0e2",
      head: anuHead(),
      text:
        "'Go round. Name, good thing, then how your class went. I'll start.'\n\n" +
        "'Hi, I am Anu. My good thing is that I met an old friend and we ate golgappa till we were sick. Class today was chaos — the good kind.'",
    });

    // round the room, pointer hopping to each speaker
    for (const person of this.people) {
      await this.speak({
        speaker: person.name,
        sub: "volunteer",
        accent: "#ffb020",
        head: headOf(person.at),
        text: `'Hi, I am ${person.name}. My good thing is ${person.good}. Class today was ${person.klass}.'`,
      });
    }

    const goodPick = await this.speak({
      speaker: "Anu",
      sub: "your turn",
      accent: "#8ff0e2",
      head: anuHead(),
      text: "'And you? Good thing first.'",
      options: [
        { label: "'I finished a book I'd been stuck in for months.'" },
        { label: "'A friend called me out of nowhere.'" },
        { label: "'I got through a really hard week.'" },
      ],
    });
    game.audio.pop();
    game.state.debrief.push(["book", "friend", "week"][goodPick] ?? "book");

    const classPick = await this.speak({
      speaker: "Anu",
      sub: "your turn",
      accent: "#8ff0e2",
      head: anuHead(),
      text: `'And ${kid.name}? How did your class go?'`,
      options: [
        { label: "'Loud, but they were with me.'" },
        { label: "'I couldn't tell if it was landing.'" },
        { label: "'Better than I expected — they got it.'" },
      ],
    });
    game.audio.pop();
    game.state.debrief.push(["loud", "unsure", "landed"][classPick] ?? "loud");

    const replies = [
      "'Loud is fine.' Anu nods. 'You got through. Do the same thing next Saturday.'",
      "'You won't know for weeks.' Diya shrugs. 'That's the job. Keep going and the assessment will tell you.'",
      `'Then don't change anything.' Anu points at you. 'Same book, next page, same time next week.'`,
    ];
    await this.speak({
      speaker: "Anu",
      sub: "class leader",
      accent: "#8ff0e2",
      head: anuHead(),
      text: replies[classPick] ?? replies[0],
    });

    await this.speak({
      speaker: "Anu",
      sub: "class leader",
      accent: "#8ff0e2",
      head: anuHead(),
      text:
        "'That's it. **Same child, next Saturday.** Nobody else is teaching them this year — that's the whole point.'\n\n" +
        "'Chai's outside.'",
    });

    this.pointerOn = false;
    await this.reportCard(kid.name, info.label);
  }

  private buildCircle() {
    const scene = this.game.scene;

    // leader sits just off the circle
    this.leaderAt = new Vector3(-RADIUS - 0.5, 0, CIRCLE.z + 0.6);
    this.leader = buildCharacter(scene, {
      shirt: "#2e8c80",
      pants: "#33404f",
      skin: "#c98a5e",
      hair: "#221a16",
      hairStyle: "bun",
      height: 1.58,
      lanyard: true,
      glasses: true,
    });
    this.leader.root.parent = this.root;
    this.leader.root.position.copyFrom(this.leaderAt);
    this.leader.root.rotation.y = Math.atan2(CIRCLE.x - this.leaderAt.x, CIRCLE.z - this.leaderAt.z);
    this.game.labels.add(() => this.leaderAt.add(new Vector3(0, 1.95, 0)), "Anu · class leader", "nameplate", 0);

    // bobbing pointer above whoever has the floor
    this.game.labels.add(() => (this.pointerOn ? this.pointerPos : null), "▼", "nameplate pointer", 0);

    // 10 volunteers around the circle, player takes the slot nearest the camera
    const slots = ROUND.length + 1;
    ROUND.forEach((person, i) => {
      const angle = ((i + 1) / slots) * Math.PI * 2;
      const at = new Vector3(
        CIRCLE.x + Math.sin(angle) * RADIUS,
        0,
        CIRCLE.z + Math.cos(angle) * RADIUS,
      );
      const rig = buildCharacter(scene, {
        shirt: person.shirt,
        pants: "#3d4657",
        skin: ["#c98a5e", "#a96b3d", "#b8763f", "#d9a27a"][i % 4],
        hair: "#1b1510",
        hairStyle: person.hair,
        height: 1.56 + (i % 3) * 0.04,
        lanyard: true,
      });
      rig.root.parent = this.root;
      rig.root.position.copyFrom(at);
      rig.root.rotation.y = Math.atan2(CIRCLE.x - at.x, CIRCLE.z - at.z);
      this.people.push({ rig, at, name: person.name, good: person.good, klass: person.klass });
      this.game.labels.add(() => at.add(new Vector3(0, 1.9, 0)), person.name, "nameplate", 0);
    });
  }

  update(dt: number) {
    const player = this.player;
    if (!player) return;
    const game = this.game;

    player.update(dt, game.input, game.cam.camera, this.room.bounds, [], game.ui.busy);
    this.room.update(dt);

    // everyone keeps their eyes on whoever is speaking: you
    const look = (rig: Rig, at: Vector3) => {
      const wanted = Math.atan2(player.position.x - at.x, player.position.z - at.z);
      rig.root.rotation.y = turnToward(rig.root.rotation.y, wanted, Math.min(1, 1.4 * dt));
      rig.phase += dt;
      rig.bob.position.y = Math.sin(rig.phase) * 0.004;
    };

    look(this.leader, this.leaderAt);
    for (const person of this.people) look(person.rig, person.at);
  }

  private async reportCard(kid: string, level: string) {
    const { ui, state } = this.game;

    const matched = KIDS.filter((k) => state.approach[k.id] === "best").length;
    const accuracy = Math.round((state.correct / Math.max(1, state.rounds)) * 100);
    const lessonTotal = state.lessonRight + state.lessonWrong;

    const choice = await ui.modal({
      kicker: "U&I · week one, done",
      title: "You showed up. That's the whole trick.",
      body:
        `You met fifteen children and you leave responsible for **${kid}** — ${level} — every Saturday until March. ` +
        "Nobody else teaches them this year. That continuity is the whole model.",
      stats: [
        {
          label: "Children met",
          value: `${state.greeted.length} / ${KIDS.length}`,
          tone: state.greeted.length === KIDS.length ? "good" : "warn",
        },
        { label: "Read the kid right, first try", value: `${matched} / ${KIDS.length}`, tone: matched >= 9 ? "good" : "warn" },
        { label: "Your child", value: `${kid} · ${level}`, tone: "good" },
        { label: "1:1 session", value: lessonTotal > 0 ? `${state.lessonRight} of ${lessonTotal} right` : "not run", tone: state.lessonRight >= state.lessonWrong ? "good" : "warn" },
        { label: "Answer Dash", value: `${state.score} pts · ${accuracy}%`, tone: accuracy >= 60 ? "good" : "warn" },
        { label: "Next Saturday", value: `You and ${kid}, same time` },
      ],
      notes:
        `${kid} is re-assessed mid-year and again at the end, and moves up the ladder when the assessment says so. ` +
        "U&I volunteers commit **2.5 hours a week**, June to March, teaching English, Math or Life Skills at a centre near them.",
      actions: [{ label: "Play again", value: 1, primary: true }],
    });

    this.game.audio.cheer();
    if (choice === 1) window.location.reload();
  }
}
