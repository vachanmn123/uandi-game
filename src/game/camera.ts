import { FreeCamera, Vector3, type Scene } from "@babylonjs/core";
import type { CameraSetup } from "./stage";

const TAU = Math.PI * 2;

function shortestAngle(from: number, to: number) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/**
 * Proper third-person follow camera: sits behind the player, swings round as
 * they turn, and is clamped inside the room so it never ends up outside a wall
 * in a space this small. Mouse drag orbits, wheel zooms.
 */
export class FollowCamera {
  readonly camera: FreeCamera;

  private yaw = Math.PI;
  private userYaw = 0;
  private dist = 6.5;
  private pitch = 0.44;
  private smoothPos = new Vector3(0, 6, 12);
  private smoothTarget = new Vector3(0, 1, 0);
  private dragging = false;
  private lastX = 0;
  private initialized = false;

  constructor(
    scene: Scene,
    canvas: HTMLCanvasElement,
  ) {
    this.camera = new FreeCamera("cam", new Vector3(0, 6, 12), scene);
    this.camera.minZ = 0.15;
    this.camera.fov = 0.95;
    this.camera.setTarget(new Vector3(0, 1, 0));

    canvas.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      this.userYaw -= (e.clientX - this.lastX) * 0.006;
      this.lastX = e.clientX;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", endDrag);

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.dist = Math.min(12, Math.max(3.4, this.dist + Math.sign(e.deltaY) * 0.6));
      },
      { passive: false },
    );
  }

  /** forget where we were, so the next update snaps to the new stage */
  reset() {
    this.initialized = false;
    this.userYaw = 0;
  }

  /** snap straight to the desired framing (used when a stage begins) */
  snapTo(target: Vector3, facing: number, setup: CameraSetup) {
    this.applySetup(setup);
    this.yaw = facing;
    this.userYaw = 0;
    this.initialized = false;
    this.update(1, target, facing, false, setup, true);
  }

  private applySetup(setup: CameraSetup) {
    if (setup.dist !== undefined) this.dist = setup.dist;
    if (setup.pitch !== undefined) this.pitch = setup.pitch;
  }

  update(
    dt: number,
    target: Vector3,
    facing: number,
    moving: boolean,
    setup: CameraSetup,
    snap = false,
    lookOverride: Vector3 | null = null,
  ) {
    if (setup.mode === "fixed" && setup.position && setup.target) {
      this.camera.position.copyFrom(setup.position);
      const want = lookOverride ?? setup.target;
      if (!this.initialized || snap) this.smoothTarget.copyFrom(want);
      else Vector3.LerpToRef(this.smoothTarget, want, Math.min(1, 4 * dt), this.smoothTarget);
      this.smoothPos.copyFrom(setup.position);
      this.initialized = true;
      this.camera.setTarget(this.smoothTarget);
      return;
    }

    this.applySetup(setup);

    const lookAt = new Vector3(target.x, target.y + (setup.targetY ?? 1.05), target.z);

    // swing behind the player, but only while they're actually moving and
    // roughly forward — otherwise strafing whips the camera around
    if (moving) {
      const rate = snap ? 1 : Math.min(1, 2.6 * dt);
      this.yaw += shortestAngle(this.yaw, facing) * rate;
      // a manual orbit eases back to centre once you start walking again
      if (!this.dragging) this.userYaw += (0 - this.userYaw) * Math.min(1, 1.1 * dt);
    } else {
      this.userYaw += (0 - this.userYaw) * 0;
    }

    const yaw = this.yaw + this.userYaw;
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    // When somebody is speaking, cut to a reverse shot: the camera moves
    // BEHIND them (away from you) so you are looking over their shoulder.
    const shot = lookOverride
      ? (() => {
          const away = new Vector3(lookOverride.x - target.x, 0, lookOverride.z - target.z);
          if (away.lengthSquared() < 0.01) away.set(0, 0, 1);
          away.normalize();
          const side = new Vector3(-away.z, 0, away.x);
          return new Vector3(
            lookOverride.x + away.x * 2.3 + side.x * 0.85,
            lookOverride.y + 0.7,
            lookOverride.z + away.z * 2.3 + side.z * 0.85,
          );
        })()
      : null;

    const desired =
      shot ??
      new Vector3(
        lookAt.x - Math.sin(yaw) * cosP * this.dist,
        lookAt.y + sinP * this.dist,
        lookAt.z - Math.cos(yaw) * cosP * this.dist,
      );

    // keep the camera inside the room so walls never swallow the view
    const b = setup.bounds;
    if (b) {
      desired.x = Math.min(b.maxX, Math.max(b.minX, desired.x));
      desired.z = Math.min(b.maxZ, Math.max(b.minZ, desired.z));
    }
    desired.y = Math.min(9, Math.max(0.9, desired.y));

    const aim = lookOverride ?? lookAt;
    // a speaker cut should land quickly; ordinary following stays soft
    const posRate = shot ? 4.5 : 7;
    const aimRate = shot ? 6 : 6;

    if (!this.initialized || snap) {
      this.smoothPos.copyFrom(desired);
      this.smoothTarget.copyFrom(aim);
      this.initialized = true;
    } else {
      Vector3.LerpToRef(this.smoothPos, desired, Math.min(1, posRate * dt), this.smoothPos);
      Vector3.LerpToRef(this.smoothTarget, aim, Math.min(1, aimRate * dt), this.smoothTarget);
    }

    this.camera.position.copyFrom(this.smoothPos);
    this.camera.setTarget(this.smoothTarget);
  }
}
