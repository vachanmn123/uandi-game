import { Vector3, type Camera, type Scene, type TransformNode } from "@babylonjs/core";
import { animateRig, buildCharacter, turnToward, type Rig } from "./build/characters";
import type { AvoidCircle, Bounds } from "./types";
import type { Input } from "./input";
import type { HairStyle } from "./build/characters";

export interface PlayerOptions {
  position: Vector3;
  shirt?: string;
  pants?: string;
  skin?: string;
  hair?: string;
  height?: number;
  hairStyle?: HairStyle;
  /** called on each footstep so the stage can play a sound */
  onStep?: () => void;
}

export class Player {
  readonly rig: Rig;
  readonly root: TransformNode;
  readonly position: Vector3;
  facing = 0;
  /** 0..1 normalised current speed, handy for anim */
  speedNorm = 0;

  private vel = new Vector3();
  private stepTimer = 0;
  private walk = 3.15;
  private run = 5.9;

  constructor(scene: Scene, opts: PlayerOptions) {
    this.rig = buildCharacter(scene, {
      shirt: opts.shirt ?? "#ef6a4c",
      pants: opts.pants ?? "#39445a",
      skin: opts.skin ?? "#c98a5e",
      hair: opts.hair ?? "#241d18",
      hairStyle: opts.hairStyle ?? "short",
      height: opts.height ?? 1.62,
      lanyard: true,
      bag: true,
    });
    this.root = this.rig.root;
    this.position = this.root.position;
    this.position.copyFrom(opts.position);
    this.onStep = opts.onStep;
  }

  private onStep?: () => void;

  setPosition(v: Vector3) {
    this.position.copyFrom(v);
    this.vel.setAll(0);
  }

  update(dt: number, input: Input, camera: Camera, bounds: Bounds, avoid: AvoidCircle[], frozen = false) {
    const v = frozen ? { x: 0, z: 0 } : input.vector();
    const wantsRun = !frozen && input.running();

    const fwd = camera.getForwardRay().direction.clone();
    fwd.y = 0;
    if (fwd.lengthSquared() < 1e-6) fwd.set(0, 0, 1);
    fwd.normalize();
    const right = Vector3.Cross(Vector3.Up(), fwd).normalize();

    const desired = new Vector3();
    desired.addInPlace(fwd.scale(v.z));
    desired.addInPlace(right.scale(v.x));
    if (desired.lengthSquared() > 1e-6) desired.normalize();

    const targetSpeed = desired.lengthSquared() > 0 ? (wantsRun ? this.run : this.walk) : 0;
    const target = desired.scale(targetSpeed);

    // accelerate / decelerate smoothly
    const accel = targetSpeed > 0 ? 14 : 20;
    this.vel.x += (target.x - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (target.z - this.vel.z) * Math.min(1, accel * dt);

    this.position.x += this.vel.x * dt;
    this.position.z += this.vel.z * dt;

    // soft push away from furniture
    for (const c of avoid) {
      const dx = this.position.x - c.x;
      const dz = this.position.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r && d > 0.0001) {
        const push = (c.r - d) / d;
        this.position.x += dx * push;
        this.position.z += dz * push;
      }
    }

    this.position.x = Math.min(bounds.maxX, Math.max(bounds.minX, this.position.x));
    this.position.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, this.position.z));

    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.speedNorm = Math.min(1.4, speed / this.run);

    if (speed > 0.25) {
      this.facing = turnToward(this.facing, Math.atan2(this.vel.x, this.vel.z), Math.min(1, 14 * dt));
      this.stepTimer -= dt * (wantsRun ? 1.7 : 1);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.34;
        this.onStep?.();
      }
    }
    this.root.rotation.y = this.facing;

    animateRig(this.rig, dt, { speed: this.speedNorm, lean: 0.07 });
  }
}
