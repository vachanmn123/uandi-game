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
import { boardText, colorMat, glowMat, makeCanvasTexture, roundRect } from "./materials";
import {
  makeLevelWall,
  makeLogo,
  makeBookshelf,
  makeClock,
  makeDesk,
  makeFan,
  makeMats,
  makePoster,
  makeTable,
  makeWindow,
} from "./props";
import type { Bounds } from "../types";

export interface RoomInfo {
  bounds: Bounds;
  door: Vector3;
  doorMat: TransformNode;
  board: Vector3;
  spawns: Vector3[];
  update: (dt: number) => void;
}

const W = 18;
const D = 13;
const H = 3.25;

function floorTexture(scene: Scene) {
  const tex = makeCanvasTexture(scene, {
    width: 1,
    height: 1,
    density: 256,
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#e3d7bf";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#dcccc1";
      ctx.fillRect(w * 0.5, 0, w * 0.5, h * 0.5);
      ctx.fillRect(0, h * 0.5, w * 0.5, h * 0.5);
      ctx.strokeStyle = "rgba(120,104,84,0.35)";
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(140,120,96,${Math.random() * 0.07})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 8, 3);
      }
    },
  });
  tex.uScale = W / 2;
  tex.vScale = D / 2;
  return tex;
}

export function buildClassroom(scene: Scene, parent: TransformNode): RoomInfo {
  const g = new TransformNode("classroom", scene);
  g.parent = parent;

  /* ------------------------------------------------------------------ light */
  const hemi = new HemisphericLight("hemi", new Vector3(0.25, 1, 0.15), scene);
  hemi.intensity = 0.86;
  hemi.diffuse = new Color3(1, 0.97, 0.92);
  hemi.groundColor = new Color3(0.42, 0.39, 0.36);

  const dir = new DirectionalLight("dir", new Vector3(-0.55, -1, 0.42), scene);
  dir.intensity = 0.55;
  dir.diffuse = new Color3(1, 0.96, 0.88);
  dir.position = new Vector3(6, 9, -5);

  const warmA = new PointLight("warmA", new Vector3(-3.5, 3, 1.5), scene);
  warmA.intensity = 0.32;
  warmA.range = 10;
  warmA.diffuse = new Color3(1, 0.9, 0.76);
  const warmB = new PointLight("warmB", new Vector3(4.5, 3, -2), scene);
  warmB.intensity = 0.26;
  warmB.range = 10;
  warmB.diffuse = new Color3(1, 0.93, 0.82);

  /* ------------------------------------------------------------------ shell */
  const floorMat = colorMat(scene, "#ffffff");
  floorMat.diffuseTexture = floorTexture(scene);
  const floor = MeshBuilder.CreateGround("floor", { width: W, height: D }, scene);
  floor.parent = g;
  floor.material = floorMat;

  const wallMat = colorMat(scene, "#f4efe4");
  const wainMat = colorMat(scene, "#2e8c80");

  const wall = (name: string, w: number, d: number, x: number, z: number) => {
    const upper = MeshBuilder.CreateBox(name, { width: w, height: H - 1.15, depth: d }, scene);
    upper.parent = g;
    upper.position.set(x, 1.15 + (H - 1.15) / 2, z);
    upper.material = wallMat;
    const lower = MeshBuilder.CreateBox(`${name}_w`, { width: w + 0.03, height: 1.15, depth: d + 0.03 }, scene);
    lower.parent = g;
    lower.position.set(x, 1.15 / 2, z);
    lower.material = wainMat;
  };

  wall("wallBack", W, 0.3, 0, -D / 2 - 0.15);
  wall("wallLeft", 0.3, D, -W / 2 - 0.15, 0);
  wall("wallRight", 0.3, D, W / 2 + 0.15, 0);

  // The camera orbits outside the room, so a full-height front wall (and any
  // ceiling) would hide the kids. Front wall is a low parapet and the room is
  // left open-topped — a cutaway diorama.
  const doorX = 6;
  const doorW = 1.3;
  const parapetH = 0.85;
  const leftW = doorX - doorW / 2 + W / 2;
  const rightW = W / 2 - (doorX + doorW / 2);
  const parapet = (name: string, w: number, x: number) => {
    const p = MeshBuilder.CreateBox(name, { width: w, height: parapetH, depth: 0.3 }, scene);
    p.parent = g;
    p.position.set(x, parapetH / 2, D / 2 + 0.15);
    p.material = wainMat;
  };
  parapet("parapetA", leftW, -W / 2 + leftW / 2);
  parapet("parapetB", rightW, W / 2 - rightW / 2);

  /* ------------------------------------------------------------------ door */
  const doorGroup = new TransformNode("doorGroup", scene);
  doorGroup.parent = g;
  doorGroup.position.set(doorX, 0, D / 2 + 0.1);
  // door left open: a closed panel would sit between the follow camera and the
  // player every time you stand near the entrance
  const doorJamb = MeshBuilder.CreateBox("doorJamb", { width: 0.08, height: 2.15, depth: 0.1 }, scene);
  doorJamb.parent = doorGroup;
  doorJamb.position.set(-(doorW / 2 - 0.02), 1.07, 0);
  doorJamb.material = colorMat(scene, "#8a5f3b");
  const doorJamb2 = MeshBuilder.CreateBox("doorJamb2", { width: 0.08, height: 2.15, depth: 0.1 }, scene);
  doorJamb2.parent = doorGroup;
  doorJamb2.position.set(doorW / 2 - 0.02, 1.07, 0);
  doorJamb2.material = colorMat(scene, "#8a5f3b");
  // an opened door resting against the wall, out of the sightline
  const doorPanel = MeshBuilder.CreateBox("door", { width: doorW - 0.1, height: 2.05, depth: 0.06 }, scene);
  doorPanel.parent = doorGroup;
  doorPanel.position.set(doorW / 2 + 0.5, 1.02, 0.55);
  doorPanel.rotation.y = -0.28;
  doorPanel.material = colorMat(scene, "#9a6b46");
  const handle = MeshBuilder.CreateSphere("handle", { diameter: 0.09, segments: 8 }, scene);
  handle.parent = doorGroup;
  handle.position.set(-0.42, 1.05, -0.08);
  handle.material = colorMat(scene, "#d9c07a");

  /* ---------------------------------------------------------------- windows */
  for (const z of [-3.4, -0.4, 2.6]) {
    makeWindow(scene, g, [W / 2 + 0.02, 1.95, z], Math.PI / 2);
    // soft light pool on the floor
    const pool = MeshBuilder.CreateGround("pool", { width: 2.6, height: 2.6 }, scene);
    pool.parent = g;
    pool.position.set(W / 2 - 1.7, 0.015, z);
    pool.material = glowMat(scene, "#ffe9c0", 0.22);
    pool.material.alpha = 0.3;
  }

  /* ----------------------------------------------------------- blackboard */
  // the level wall on the back wall, facing into the room
  makeLevelWall(scene, g, { at: [0, 1.95, -D / 2 + 0.2], width: 5.6, height: 1.9 });

  // U&I mark beside it
  makeLogo(scene, g, { at: [4.0, 2.3, -D / 2 + 0.16], rotationY: 0, width: 0.95 });

  /* --------------------------------------------------------------- posters */
  makePoster(scene, g, {
    width: 1.1,
    height: 1.5,
    position: [-W / 2 + 0.06, 1.95, -2.2],
    // left wall: turn the readable +Z face into the room (+X)
    rotationY: Math.PI / 2,
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#fffaf0";
      roundRect(ctx, { x: 0, y: 0, w, h, r: 12 });
      ctx.fill();
      ctx.fillStyle = "#ef6a4c";
      ctx.fillRect(0, 0, w, h * 0.16);
      boardText(ctx, "READ", { x: w / 2, y: h * 0.09, size: h * 0.055, colour: "#fff", weight: 800, align: "center" });
      // stack of books
      const cols = ["#2f9e8f", "#f2b134", "#6a7bd8", "#c85b8e"];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        roundRect(ctx, { x: w * 0.2, y: h * (0.3 + i * 0.15), w: w * 0.6, h: h * 0.11, r: 4 });
        ctx.fill();
      });
      boardText(ctx, "every day", { x: w / 2, y: h * 0.93, size: h * 0.055, colour: "#6b7280", weight: 700, align: "center" });
    },
  });

  makePoster(scene, g, {
    width: 1.3,
    height: 1.0,
    position: [-W / 2 + 0.06, 2.3, 3.0],
    rotationY: Math.PI / 2,
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, { x: 0, y: 0, w, h, r: 12 });
      ctx.fill();
      boardText(ctx, "123", { x: w * 0.14, y: h * 0.34, size: h * 0.3, colour: "#2e8c80", weight: 900 });
      boardText(ctx, "ABC", { x: w * 0.56, y: h * 0.34, size: h * 0.3, colour: "#ef6a4c", weight: 900 });
      boardText(ctx, "count & spell", { x: w / 2, y: h * 0.76, size: h * 0.12, colour: "#6b7280", weight: 700, align: "center" });
    },
  });

  // kids' artwork on the back wall right of the board
  const art = ["sun", "house", "tree", "bus"];
  art.forEach((label, i) => {
    makePoster(scene, g, {
      width: 0.62,
      height: 0.62,
      position: [3.6 + i * 0.72, 1.55 + (i % 2) * 0.18, -D / 2 + 0.06],
      // back wall: readable +Z already points into the room
      rotationY: 0,
      draw: (ctx, w, h) => {
        ctx.fillStyle = "#fffdf5";
        ctx.fillRect(0, 0, w, h);
        const cols = ["#ffd166", "#8ecae6", "#a7c957", "#ef6a4c"];
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.42, w * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#5b6472";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * 0.2, h * 0.78);
        ctx.lineTo(w * 0.8, h * 0.78);
        ctx.stroke();
        boardText(ctx, label, { x: w / 2, y: h * 0.92, size: h * 0.1, colour: "#6b7280", align: "center" });
      },
    });
  });

  makeClock(scene, g, [-2.9, 2.72, -D / 2 + 0.08], Math.PI);

  /* ------------------------------------------------------------- furniture */
  // stacked desks along the left wall
  for (let i = 0; i < 6; i++) {
    makeDesk(scene, g, [-7.85, 0, -3.4 + i * 1.28], Math.PI / 2);
  }
  // a few desks along the front wall, left of the door
  for (let i = 0; i < 3; i++) {
    makeDesk(scene, g, [-5.6 + i * 1.35, 0, 5.4], Math.PI);
  }

  makeTable(scene, g, [-4.5, 0, -5.62], 2.5, 1.0);
  makeBookshelf(scene, g, [5.6, 0, -6.0]);
  makeBookshelf(scene, g, [7.4, 0, -6.0]);

  // reading corner rug
  makeMats(scene, g, [5.6, 0, 2.6], { w: 3.2, d: 2.4, colours: ["#ef6a4c", "#f4a259", "#f7c59f", "#f4a259", "#ef6a4c"] });

  // desks reshaped into a big play rug in the middle
  makeMats(scene, g, [0, 0, 0.6], { w: 6.4, d: 4.2, colours: ["#7fa8cc", "#6f9bc4", "#7fa8cc"] });

  /* ------------------------------------------------------------------ fans */
  const fanA = makeFan(scene, g, [-3.2, H - 0.45, -1.6]);
  const fanB = makeFan(scene, g, [3.2, H - 0.45, 1.6]);

  // strip lights
  for (const x of [-4.8, 0, 4.8]) {
    const tube = MeshBuilder.CreateBox("tube", { width: 1.9, height: 0.08, depth: 0.16 }, scene);
    tube.parent = g;
    tube.position.set(x, H - 0.1, 0.2);
    tube.material = glowMat(scene, "#fff3d6", 0.75);
  }

  /* --------------------------------------------------------------- bounds */
  const bounds: Bounds = { minX: -6.9, maxX: 8.3, minZ: -4.85, maxZ: 4.25 };

  const spawns: Vector3[] = [];
  for (let i = 0; i < 15; i++) {
    spawns.push(
      new Vector3(
        bounds.minX + 1 + Math.random() * (bounds.maxX - bounds.minX - 2),
        0,
        bounds.minZ + 1 + Math.random() * (bounds.maxZ - bounds.minZ - 2),
      ),
    );
  }

  return {
    bounds,
    door: new Vector3(doorX, 0, D / 2 - 0.9),
    doorMat: doorGroup,
    board: new Vector3(0, 1.2, -D / 2 + 1.4),
    spawns,
    update: (dt) => {
      fanA.blades.rotation.y += dt * 3.2;
      fanB.blades.rotation.y += dt * 2.6;
    },
  };
}
