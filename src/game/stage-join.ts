import { Vector3 } from "@babylonjs/core";
import { Stage, type CameraSetup } from "./stage";
import type { Game } from "./game";
import { buildClassroom, type RoomInfo } from "./build/classroom";
import { animateRig, buildCharacter, type Rig } from "./build/characters";
import { Player } from "./player";
import { KIDS } from "./data/kids";
import { CAMPAIGN } from "./data/campaign";
import { levelInfo } from "./data/fl";

/**
 * The last screen of the 30-second cut: the ask.
 *
 * It is a stage rather than a plain modal because it needs the classroom behind
 * it — you end standing next to the child you just taught — and because its
 * buttons are real links out to the fundraiser and the volunteer page.
 */
export class CampaignStage extends Stage {
  readonly meta = { index: 3, title: "Join In" };

  private room: RoomInfo | null = null;
  private kidRig: Rig | null = null;
  private camPos = new Vector3(7.2, 3.1, 8.2);
  private camTarget = new Vector3(4.7, 1.0, 1.0);

  constructor(game: Game) {
    super(game);
  }

  cameraSetup(): CameraSetup {
    return { mode: "fixed", position: this.camPos, target: this.camTarget };
  }

  focus(): Vector3 | null {
    return this.camTarget;
  }

  async start() {
    const game = this.game;
    this.room = buildClassroom(game.scene, this.root);
    game.audio.startAmbience();

    // the child you taught is standing with you, not off in a corner
    const def = KIDS.find((k) => k.id === game.state.teachKid) ?? KIDS[0];
    const info = levelInfo(def.level);

    this.player = new Player(game.scene, {
      position: new Vector3(4.1, 0, 0.5),
      onStep: () => game.audio.step(),
      hairStyle: game.playerHair,
    });
    this.player.root.parent = this.root;
    this.player.facing = 0.55;

    const rig = buildCharacter(game.scene, {
      shirt: def.colour,
      pants: "#2f3a4c",
      skin: def.skin,
      hair: def.hair,
      hairStyle: def.hairStyle,
      height: 0.95 + (def.age - 8) * 0.038,
    });
    rig.root.parent = this.root;
    rig.root.position.set(5.35, 0, 1.25);
    rig.root.rotation.y = -0.7;
    this.kidRig = rig;

    game.labels.clear();
    game.ui.setObjective(null);
    game.ui.showQuiz(false);
    game.ui.hideHud(false);

    const action = await game.ui.campaign({
      kicker: "U&I · join the movement",
      title: "One child, one volunteer, every Saturday.",
      body:
        `You just did a sitting with **${def.name}** — their book, their level, a question at a time. ` +
        "That is what a U&I class is. There is no lecture, no board, no batch.\n\n" +
        "The pouches, the books and the assessments are paid for by donations. " +
        "The teaching is paid for by people who give up 2.5 hours a week.",
      stats: [
        { value: "2.5 hrs", label: "a week, June to March" },
        { value: "1:1", label: `${def.name} · ${info.short}` },
        { value: "15 kids", label: "to every 10 volunteers" },
      ],
      links: [
        {
          label: "Support the campaign",
          note: "The U&I fundraiser — this is what pays for the pouches, the books and the assessments.",
          href: CAMPAIGN.fundraiser,
          primary: true,
        },
        {
          label: "Become a volunteer",
          note: "2.5 hours a week, teaching one to three children at a centre near you.",
          href: CAMPAIGN.volunteer,
        },
        {
          label: "See what U&I does",
          note: "The charity behind this demo, and the literacy levels you just taught at.",
          href: CAMPAIGN.site,
        },
      ],
      footnote:
        "A fan-made demo, not an official U&I product. U&I is a volunteer-run Indian charity " +
        "teaching underprivileged children, one child at a time.",
    });

    // "play it again" reloads the short cut; a plain reload would land on the title
    if (action === "replay") this.replay();
  }

  private replay() {
    // rebuild the query by hand: the short cut is the whole URL's mode
    const { origin, pathname } = window.location;
    window.location.assign(`${origin}${pathname}?mode=short`);
  }

  update(dt: number) {
    // tick() runs before start() has finished building — no room yet
    if (!this.room) return;
    this.room.update(dt);
    if (this.kidRig) animateRig(this.kidRig, dt, { speed: 0, hopY: 0, lean: 0 });
  }
}
