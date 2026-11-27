import { TransformNode, Vector3 } from "@babylonjs/core";
import type { Game } from "./game";
import type { Player } from "./player";
import type { Bounds, StageMeta } from "./types";

export interface CameraSetup {
  /** "follow" trails the player; "fixed" pins the camera to a given framing */
  mode: "follow" | "fixed";
  /** follow distance in world units */
  dist?: number;
  /** camera height angle above the horizon, radians */
  pitch?: number;
  /** how far above the focus point the camera looks */
  targetY?: number;
  /** region the follow camera may occupy (keeps it inside the room) */
  bounds?: Bounds;
  /** fixed mode only */
  position?: Vector3;
  target?: Vector3;
}

let stageCounter = 0;

export abstract class Stage {
  readonly root: TransformNode;
  protected player: Player | null = null;
  abstract readonly meta: StageMeta;

  constructor(protected game: Game) {
    this.root = new TransformNode(`stage_${++stageCounter}`, game.scene);
  }

  abstract start(): Promise<void>;

  update(_dt: number): void {}

  /** default: trail the player at a comfortable distance */
  cameraSetup(): CameraSetup {
    return { mode: "follow", dist: 6.8, pitch: 0.46, targetY: 1.05 };
  }

  /** world point the camera should look at */
  focus(): Vector3 | null {
    return this.player ? this.player.position : null;
  }

  /** the player, when the stage has one (used for camera facing) */
  get playerFacing(): number {
    return this.player?.facing ?? 0;
  }

  get playerMoving(): boolean {
    return (this.player?.speedNorm ?? 0) > 0.12;
  }

  dispose() {
    this.game.audio.stopAmbience();
    this.root.dispose(false, false);
  }
}
