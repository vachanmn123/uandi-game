import {
  Color3,
  DirectionalLight,
  HemisphericLight,
  MeshBuilder,
  PointLight,
  TransformNode,
  Vector3,
  type Scene,
} from "@babylonjs/core";
import { boardText, colorMat, glowMat, makeCanvasTexture, roundRect, signPlane } from "./materials";
import { makeClock, makeNoticeBoard, makeTable } from "./props";
import type { Bounds } from "../types";

export interface CorridorInfo {
  bounds: Bounds;
  door: Vector3;
  spawn: Vector3;
  register: Vector3;
  leader: Vector3;
  peer: Vector3;
  update: (dt: number) => void;
}

const W = 9;
const D = 8;
const H = 3.0;

export function buildCorridor(scene: Scene, parent: TransformNode): CorridorInfo {
  const g = new TransformNode("corridor", scene);
  g.parent = parent;

  const hemi = new HemisphericLight("hemiC", new Vector3(0.2, 1, 0.2), scene);
  hemi.intensity = 0.9;
  hemi.diffuse = new Color3(0.96, 0.98, 1);
  hemi.groundColor = new Color3(0.45, 0.47, 0.52);

  const dir = new DirectionalLight("dirC", new Vector3(-0.4, -1, 0.35), scene);
  dir.intensity = 0.45;

  const tubeLight = new PointLight("tubeC", new Vector3(0, 2.7, 0), scene);
  tubeLight.intensity = 0.5;
  tubeLight.range = 9;
  tubeLight.diffuse = new Color3(0.92, 0.96, 1);

  /* ------------------------------------------------------------------ shell */
  const tex = makeCanvasTexture(scene, {
    width: 1,
    height: 1,
    density: 200,
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#d8dde5";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#cdd3dd";
      ctx.fillRect(0, 0, w * 0.5, h);
      ctx.strokeStyle = "rgba(120,130,145,0.4)";
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, w, h);
    },
  });
  tex.uScale = W / 1.5;
  tex.vScale = D / 1.5;

  const floorMat = colorMat(scene, "#ffffff");
  floorMat.diffuseTexture = tex;
  const floor = MeshBuilder.CreateGround("cfloor", { width: W, height: D }, scene);
  floor.parent = g;
  floor.material = floorMat;

  const wallMat = colorMat(scene, "#eef1f5");
  const bandMat = colorMat(scene, "#3a7ca5");

  const wall = (name: string, w: number, d: number, x: number, z: number) => {
    const upper = MeshBuilder.CreateBox(name, { width: w, height: H - 1.0, depth: d }, scene);
    upper.parent = g;
    upper.position.set(x, 1.0 + (H - 1.0) / 2, z);
    upper.material = wallMat;
    const band = MeshBuilder.CreateBox(`${name}_b`, { width: w + 0.02, height: 1.0, depth: d + 0.02 }, scene);
    band.parent = g;
    band.position.set(x, 0.5, z);
    band.material = bandMat;
  };

  wall("cWallBack", W, 0.25, 0, -D / 2 - 0.12);
  wall("cWallLeft", 0.25, D, -W / 2 - 0.12, 0);
  wall("cWallRight", 0.25, D, W / 2 + 0.12, 0);

  // open-topped cutaway, same as the classroom: the camera sits outside the room
  const parapet = MeshBuilder.CreateBox("cParapet", { width: W, height: 0.85, depth: 0.25 }, scene);
  parapet.parent = g;
  parapet.position.set(0, 0.85 / 2, D / 2 + 0.12);
  parapet.material = bandMat;

  for (const z of [-2.2, 1.2]) {
    const tube = MeshBuilder.CreateBox("tube", { width: 2.0, height: 0.07, depth: 0.15 }, scene);
    tube.parent = g;
    tube.position.set(0, H - 0.08, z);
    tube.material = glowMat(scene, "#eef6ff", 0.85);
  }

  /* ------------------------------------------------------------ class door */
  const doorX = 2.2;
  const doorGroup = new TransformNode("classDoor", scene);
  doorGroup.parent = g;
  doorGroup.position.set(doorX, 0, -D / 2 + 0.02);

  const frame = MeshBuilder.CreateBox("doorFrame", { width: 1.7, height: 2.4, depth: 0.1 }, scene);
  frame.parent = doorGroup;
  frame.position.y = 1.2;
  frame.material = colorMat(scene, "#8d99a8");

  const panel = MeshBuilder.CreateBox("doorPanel", { width: 1.4, height: 2.2, depth: 0.08 }, scene);
  panel.parent = doorGroup;
  panel.position.set(0, 1.1, 0.07);
  panel.material = colorMat(scene, "#9a6b46");

  const glass = MeshBuilder.CreateBox("doorGlass", { width: 0.85, height: 0.9, depth: 0.02 }, scene);
  glass.parent = doorGroup;
  glass.position.set(0, 1.55, 0.12);
  glass.material = colorMat(scene, "#cfeaf5", { emissive: 0.55 });

  const knob = MeshBuilder.CreateSphere("knob", { diameter: 0.1, segments: 8 }, scene);
  knob.parent = doorGroup;
  knob.position.set(0.52, 1.0, 0.14);
  knob.material = colorMat(scene, "#d9c07a");

  signPlane(scene, "roomLabel", {
    width: 1.5,
    height: 0.5,
    density: 200,
    parent: doorGroup,
    position: [0, 2.62, 0.02],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#f2b134";
      roundRect(ctx, { x: 0, y: 0, w, h, r: 10 });
      ctx.fill();
      boardText(ctx, "CLASS 3 · U&I", { x: w / 2, y: h * 0.42, size: h * 0.3, colour: "#231f18", weight: 800, align: "center" });
      boardText(ctx, "volunteers welcome", { x: w / 2, y: h * 0.76, size: h * 0.16, colour: "#3a3325", align: "center" });
    },
  });

  /* ---------------------------------------------------------- noticeboard */
  const board = makeNoticeBoard(scene, g, [W / 2 - 0.16, 1.75, -1.0], -Math.PI / 2);
  board.rotation.y = -Math.PI / 2;

  signPlane(scene, "arrowSign", {
    width: 1.9,
    height: 0.34,
    density: 200,
    parent: g,
    position: [-1.4, 2.3, -D / 2 + 0.16],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      roundRect(ctx, { x: 0, y: 0, w, h, r: 8 });
      ctx.fill();
      boardText(ctx, "→ Sign in, then say hello", { x: w * 0.05, y: h / 2, size: h * 0.42, colour: "#3a7ca5", weight: 700 });
    },
  });

  // the clock's dial + hands are on its local -Z, so this is PI, not 0
  makeClock(scene, g, [-2.4, 2.45, -D / 2 + 0.14], Math.PI);

  /* ------------------------------------------------------------ furniture */
  // sign-in table with the register
  const table = makeTable(scene, g, [-2.3, 0, 1.4], 1.9, 0.9);
  table.rotation.y = 0.06;

  const register = MeshBuilder.CreateBox("register", { width: 0.42, height: 0.06, depth: 0.52 }, scene);
  register.parent = g;
  register.position.set(-2.3, 0.82, 1.4);
  register.rotation.y = 0.3;
  register.material = colorMat(scene, "#f7f3e6");
  const pen = MeshBuilder.CreateCylinder("pen", { diameter: 0.035, height: 0.28, tessellation: 6 }, scene);
  pen.parent = g;
  pen.position.set(-2.0, 0.84, 1.25);
  pen.rotation.z = 1.2;
  pen.rotation.y = 0.4;
  pen.material = colorMat(scene, "#2f3b4a");

  // plants + chairs to make the lobby feel lived in
  const potColours = ["#c96b4a", "#4a7c96"];
  [
    [-3.4, -2.4],
    [3.6, 2.6],
  ].forEach(([x, z], i) => {
    const pot = MeshBuilder.CreateCylinder("pot", { diameterTop: 0.42, diameterBottom: 0.3, height: 0.4, tessellation: 10 }, scene);
    pot.parent = g;
    pot.position.set(x, 0.2, z);
    pot.material = colorMat(scene, potColours[i % 2]);
    for (let b = 0; b < 5; b++) {
      const leaf = MeshBuilder.CreateSphere("leaf", { diameter: 0.3, segments: 6 }, scene);
      leaf.parent = g;
      leaf.position.set(x + (Math.random() - 0.5) * 0.35, 0.6 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.35);
      leaf.scaling.set(1, 0.55, 0.8);
      leaf.material = colorMat(scene, "#4f8f5b");
    }
  });

  for (const [x, z, ry] of [
    [-3.3, 0.2, Math.PI / 2],
    [3.3, 0.4, -Math.PI / 2],
  ]) {
    const seat = MeshBuilder.CreateBox("benchSeat", { width: 1.1, height: 0.08, depth: 0.42 }, scene);
    seat.parent = g;
    seat.position.set(x, 0.45, z);
    seat.rotation.y = ry;
    seat.material = colorMat(scene, "#4a7c96");
    for (const dx of [-0.45, 0.45]) {
      const leg = MeshBuilder.CreateBox("benchLeg", { width: 0.06, height: 0.45, depth: 0.34 }, scene);
      leg.parent = g;
      leg.position.set(x + dx * Math.cos(ry), 0.22, z + dx * -Math.sin(ry));
      leg.rotation.y = ry;
      leg.material = colorMat(scene, "#6f7b88");
    }
  }

  // entrance door behind the player
  const backDoor = MeshBuilder.CreateBox("backDoor", { width: 1.6, height: 2.2, depth: 0.1 }, scene);
  backDoor.parent = g;
  backDoor.position.set(-2.4, 1.1, D / 2 - 0.02);
  backDoor.material = colorMat(scene, "#7d8896");

  return {
    bounds: { minX: -3.6, maxX: 3.6, minZ: -3.1, maxZ: 3.2 },
    door: new Vector3(doorX, 0, -D / 2 + 1.1),
    spawn: new Vector3(-0.6, 0, 2.4),
    register: new Vector3(-2.3, 0, 1.85),
    leader: new Vector3(0.6, 0, -1.9),
    peer: new Vector3(1.9, 0, 1.5),
    update: () => {},
  };
}
