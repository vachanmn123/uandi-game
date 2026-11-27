import { Mesh, MeshBuilder, TransformNode, Vector3, type Scene } from "@babylonjs/core";
import { colorMat } from "./materials";

export type HairStyle = "short" | "bun" | "long" | "curly" | "cap";

export interface CharStyle {
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  /** total height in world units */
  height: number;
  glasses?: boolean;
  lanyard?: boolean;
  bag?: boolean;
  shoes?: string;
}

export interface Rig {
  root: TransformNode;
  bob: TransformNode;
  head: TransformNode;
  headMesh: Mesh;
  armL: TransformNode;
  armR: TransformNode;
  legL: TransformNode;
  legR: TransformNode;
  phase: number;
  height: number;
}

/** Geometry is authored at this height, then the root is uniformly scaled. */
const NOMINAL = 1.26;

const HIP_Y = 0.36;
const SHOULDER_Y = 0.8;
const HEAD_Y = 1.05;

function node(name: string, scene: Scene, parent: TransformNode, pos?: [number, number, number]) {
  const n = new TransformNode(name, scene);
  n.parent = parent;
  if (pos) n.position.set(...pos);
  return n;
}

export function buildCharacter(scene: Scene, style: CharStyle): Rig {
  const root = new TransformNode("char", scene);
  const s = style.height / NOMINAL;
  root.scaling.setAll(s);

  const bob = node("bob", scene, root);

  const matSkin = colorMat(scene, style.skin);
  const matShirt = colorMat(scene, style.shirt);
  const matPants = colorMat(scene, style.pants);
  const matHair = colorMat(scene, style.hair);
  const matShoes = colorMat(scene, style.shoes ?? "#22262e");
  const matDark = colorMat(scene, "#1b1f27");

  /* ---------------------------------------------------------------- torso */
  const torso = MeshBuilder.CreateCapsule(
    "torso",
    { height: 0.5, radius: 0.185, radiusTop: 0.165, tessellation: 14, subdivisions: 2 },
    scene,
  );
  torso.parent = bob;
  torso.position.y = 0.61;
  torso.material = matShirt;

  // collar
  const collar = MeshBuilder.CreateCylinder("collar", { diameter: 0.19, height: 0.05, tessellation: 12 }, scene);
  collar.parent = bob;
  collar.position.y = 0.86;
  collar.material = matShirt;

  /* ----------------------------------------------------------------- head */
  const head = node("head", scene, bob, [0, HEAD_Y, 0]);
  const headMesh = MeshBuilder.CreateSphere("head", { diameter: 0.42, segments: 14 }, scene);
  headMesh.parent = head;
  headMesh.material = matSkin;

  const eyeGeo = { diameter: 0.078, segments: 8 };
  for (const x of [-0.075, 0.075]) {
    const eye = MeshBuilder.CreateSphere("eye", eyeGeo, scene);
    eye.parent = head;
    eye.position.set(x, 0.012, 0.188);
    eye.material = matDark;
  }
  const mouth = MeshBuilder.CreateBox("mouth", { width: 0.072, height: 0.02, depth: 0.02 }, scene);
  mouth.parent = head;
  mouth.position.set(0, -0.088, 0.186);
  mouth.material = matDark;

  // ears
  for (const x of [-0.205, 0.205]) {
    const ear = MeshBuilder.CreateSphere("ear", { diameter: 0.07, segments: 6 }, scene);
    ear.parent = head;
    ear.position.set(x, -0.01, 0);
    ear.material = matSkin;
  }

  /* ----------------------------------------------------------------- hair */
  const hairParts: Mesh[] = [];
  const cap = MeshBuilder.CreateSphere("hairCap", { diameter: 0.422, segments: 14 }, scene);
  cap.parent = head;
  cap.scaling.set(1.012, 0.58, 1.012);
  cap.position.set(0, 0.095, -0.012);
  cap.material = matHair;
  hairParts.push(cap);

  const addHair = (mesh: Mesh) => {
    mesh.parent = head;
    mesh.material = matHair;
    hairParts.push(mesh);
  };

  switch (style.hairStyle) {
    case "bun": {
      const bun = MeshBuilder.CreateSphere("bun", { diameter: 0.15, segments: 10 }, scene);
      bun.position.set(0, 0.205, -0.135);
      addHair(bun);
      break;
    }
    case "long": {
      for (const x of [-0.172, 0.172]) {
        const side = MeshBuilder.CreateBox("side", { width: 0.07, height: 0.30, depth: 0.15 }, scene);
        side.position.set(x, -0.075, -0.03);
        addHair(side);
      }
      const back = MeshBuilder.CreateBox("back", { width: 0.30, height: 0.28, depth: 0.11 }, scene);
      back.position.set(0, -0.045, -0.155);
      addHair(back);
      break;
    }
    case "curly": {
      const spots: [number, number, number][] = [
        [-0.12, 0.19, 0.06],
        [0.12, 0.19, 0.06],
        [0, 0.22, -0.06],
        [-0.15, 0.14, -0.12],
        [0.15, 0.14, -0.12],
        [0, 0.15, 0.14],
      ];
      for (const [x, y, z] of spots) {
        const tuft = MeshBuilder.CreateSphere("tuft", { diameter: 0.13, segments: 7 }, scene);
        tuft.position.set(x, y, z);
        addHair(tuft);
      }
      break;
    }
    case "cap": {
      const crown = MeshBuilder.CreateCylinder("cap", { diameter: 0.44, height: 0.12, tessellation: 16 }, scene);
      crown.position.set(0, 0.185, 0);
      addHair(crown);
      const brim = MeshBuilder.CreateBox("brim", { width: 0.34, height: 0.03, depth: 0.16 }, scene);
      brim.position.set(0, 0.145, 0.21);
      addHair(brim);
      break;
    }
    default:
      break;
  }

  /* ----------------------------------------------------------------- face */
  if (style.glasses) {
    const frame = colorMat(scene, "#2b3444");
    for (const x of [-0.075, 0.075]) {
      const ring = MeshBuilder.CreateTorus("lens", { diameter: 0.13, thickness: 0.012, tessellation: 12 }, scene);
      ring.parent = head;
      ring.position.set(x, 0.012, 0.205);
      ring.rotation.x = Math.PI / 2;
      ring.material = frame;
    }
    const bridge = MeshBuilder.CreateBox("bridge", { width: 0.06, height: 0.012, depth: 0.012 }, scene);
    bridge.parent = head;
    bridge.position.set(0, 0.012, 0.206);
    bridge.material = frame;
  }

  /* ----------------------------------------------------------------- limbs */
  const armGeo = { height: 0.33, radius: 0.052, tessellation: 8, subdivisions: 1 };
  const armL = node("armL", scene, bob, [-0.2, SHOULDER_Y, 0]);
  const armR = node("armR", scene, bob, [0.2, SHOULDER_Y, 0]);
  for (const [pivot, side] of [
    [armL, -1],
    [armR, 1],
  ] as const) {
    const arm = MeshBuilder.CreateCapsule(`arm${side}`, armGeo, scene);
    arm.parent = pivot;
    arm.position.y = -0.15;
    arm.material = matSkin;
    const sleeve = MeshBuilder.CreateCapsule("sleeve", { height: 0.14, radius: 0.062, tessellation: 8 }, scene);
    sleeve.parent = pivot;
    sleeve.position.y = -0.02;
    sleeve.material = matShirt;
    const hand = MeshBuilder.CreateSphere("hand", { diameter: 0.085, segments: 6 }, scene);
    hand.parent = pivot;
    hand.position.y = -0.315;
    hand.material = matSkin;
    pivot.rotation.z = side * -0.12;
  }

  const legL = node("legL", scene, bob, [-0.086, HIP_Y, 0]);
  const legR = node("legR", scene, bob, [0.086, HIP_Y, 0]);
  for (const [pivot, side] of [
    [legL, -1],
    [legR, 1],
  ] as const) {
    const leg = MeshBuilder.CreateCapsule(`leg${side}`, { height: 0.34, radius: 0.062, tessellation: 8 }, scene);
    leg.parent = pivot;
    leg.position.y = -0.17;
    leg.material = matPants;
    const shoe = MeshBuilder.CreateBox("shoe", { width: 0.135, height: 0.075, depth: 0.2 }, scene);
    shoe.parent = pivot;
    shoe.position.set(0, -0.315, 0.025);
    shoe.material = matShoes;
  }

  /* ------------------------------------------------------------- accessories */
  if (style.lanyard) {
    const strapMat = colorMat(scene, "#ef6a4c");
    for (const x of [-0.055, 0.055]) {
      const strap = MeshBuilder.CreateBox("strap", { width: 0.028, height: 0.2, depth: 0.014 }, scene);
      strap.parent = bob;
      strap.position.set(x, 0.72, 0.19);
      strap.rotation.z = x > 0 ? 0.16 : -0.16;
      strap.material = strapMat;
    }
    const card = MeshBuilder.CreateBox("badge", { width: 0.11, height: 0.15, depth: 0.012 }, scene);
    card.parent = bob;
    card.position.set(0, 0.6, 0.198);
    card.material = colorMat(scene, "#f6f2e8");
    const stripe = MeshBuilder.CreateBox("badgeStripe", { width: 0.11, height: 0.035, depth: 0.016 }, scene);
    stripe.parent = bob;
    stripe.position.set(0, 0.645, 0.2);
    stripe.material = colorMat(scene, "#ef6a4c");
  }

  if (style.bag) {
    const bag = MeshBuilder.CreateBox("bag", { width: 0.28, height: 0.3, depth: 0.13 }, scene);
    bag.parent = bob;
    bag.position.set(0, 0.63, -0.2);
    bag.material = colorMat(scene, "#3c6e9c");
    for (const x of [-0.11, 0.11]) {
      const strap = MeshBuilder.CreateBox("bagStrap", { width: 0.035, height: 0.34, depth: 0.02 }, scene);
      strap.parent = bob;
      strap.position.set(x, 0.72, 0.16);
      strap.material = colorMat(scene, "#2f587d");
    }
  }

  return {
    root,
    bob,
    head,
    headMesh,
    armL,
    armR,
    legL,
    legR,
    phase: Math.random() * Math.PI * 2,
    height: style.height,
  };
}

export interface AnimateOptions {
  /** 0 = standing still, 1 = full sprint */
  speed: number;
  /** vertical hop offset in local units */
  hopY?: number;
  /** lean forward while running */
  lean?: number;
  /** wave an arm instead of swinging it */
  wave?: boolean;
}

export function animateRig(rig: Rig, dt: number, o: AnimateOptions) {
  const s = Math.max(0, Math.min(1, o.speed));
  rig.phase += dt * (3.4 + s * 10.5);
  const p = rig.phase;

  if (s > 0.02) {
    const swing = Math.sin(p) * (0.22 + 0.78 * s);
    rig.legL.rotation.x = swing * 1.0;
    rig.legR.rotation.x = -swing * 1.0;
    rig.armL.rotation.x = -swing * 0.85;
    rig.armR.rotation.x = swing * 0.85;
    rig.bob.rotation.x = (o.lean ?? 0.05) * s;
    rig.bob.rotation.z = Math.sin(p * 0.5) * 0.04 * s;
    rig.head.rotation.z = -Math.sin(p * 0.5) * 0.05 * s;
  } else {
    const breathe = Math.sin(p * 0.55);
    rig.legL.rotation.x *= 0.86;
    rig.legR.rotation.x *= 0.86;
    rig.armL.rotation.x = breathe * 0.045;
    rig.armR.rotation.x = breathe * 0.045;
    rig.bob.rotation.x *= 0.9;
    rig.bob.rotation.z = breathe * 0.012;
    rig.head.rotation.z = breathe * 0.03;
  }

  if (o.wave) {
    rig.armR.rotation.x = 0;
    rig.armR.rotation.z = -2.25 + Math.sin(p * 2.2) * 0.35;
    rig.armL.rotation.z = -0.12;
  } else {
    const side = 0.12;
    rig.armR.rotation.z = -side;
    rig.armL.rotation.z = side;
  }

  const bobY = s > 0.02 ? Math.abs(Math.sin(p)) * (0.012 + 0.055 * s) : Math.sin(p * 0.55) * 0.007;
  rig.bob.position.y = bobY + (o.hopY ?? 0);
}

/** Shortest-path angle lerp so characters don't spin the long way round. */
export function turnToward(current: number, target: number, amount: number) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, amount);
}

export function flatDistance(a: Vector3, b: Vector3) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}
