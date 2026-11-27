import { Color3, Mesh, MeshBuilder, StandardMaterial, Texture, TransformNode, type Scene } from "@babylonjs/core";
import { boardText, colorMat, signPlane } from "./materials";

const WOOD = "#b98455";
const WOOD_DARK = "#8a5f3b";
const METAL = "#9aa6b4";

export function makeDesk(scene: Scene, parent: TransformNode, at: [number, number, number], rotationY = 0) {
  const g = new TransformNode("desk", scene);
  g.parent = parent;
  g.position.set(...at);
  g.rotation.y = rotationY;

  const wood = colorMat(scene, WOOD);
  const woodDark = colorMat(scene, WOOD_DARK);
  const metal = colorMat(scene, METAL);

  const top = MeshBuilder.CreateBox("top", { width: 1.0, height: 0.055, depth: 0.52 }, scene);
  top.parent = g;
  top.position.y = 0.66;
  top.material = wood;

  for (const [x, z] of [
    [-0.44, -0.2],
    [0.44, -0.2],
    [-0.44, 0.2],
    [0.44, 0.2],
  ]) {
    const leg = MeshBuilder.CreateBox("leg", { width: 0.045, height: 0.64, depth: 0.045 }, scene);
    leg.parent = g;
    leg.position.set(x, 0.32, z);
    leg.material = metal;
  }

  // small open shelf under the top
  const shelf = MeshBuilder.CreateBox("shelf", { width: 0.92, height: 0.03, depth: 0.46 }, scene);
  shelf.parent = g;
  shelf.position.y = 0.5;
  shelf.material = woodDark;

  // chair tucked in
  const seat = MeshBuilder.CreateBox("seat", { width: 0.38, height: 0.045, depth: 0.36 }, scene);
  seat.parent = g;
  seat.position.set(0, 0.42, -0.46);
  seat.material = woodDark;
  const back = MeshBuilder.CreateBox("back", { width: 0.38, height: 0.34, depth: 0.045 }, scene);
  back.parent = g;
  back.position.set(0, 0.62, -0.63);
  back.material = woodDark;
  for (const x of [-0.16, 0.16]) {
    const leg = MeshBuilder.CreateBox("chairLeg", { width: 0.035, height: 0.42, depth: 0.035 }, scene);
    leg.parent = g;
    leg.position.set(x, 0.21, -0.46);
    leg.material = metal;
  }

  return g;
}

export function makeBookshelf(scene: Scene, parent: TransformNode, at: [number, number, number], rotationY = 0) {
  const g = new TransformNode("shelf", scene);
  g.parent = parent;
  g.position.set(...at);
  g.rotation.y = rotationY;

  const frame = colorMat(scene, "#8f6a4a");
  const body = MeshBuilder.CreateBox("body", { width: 1.5, height: 1.9, depth: 0.38 }, scene);
  body.parent = g;
  body.position.y = 0.95;
  body.material = frame;

  const bookColours = ["#ef6a4c", "#2f9e8f", "#f2b134", "#6a7bd8", "#c85b8e", "#4aa06a"];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 0.42 + shelf * 0.56;
    let x = -0.66;
    while (x < 0.6) {
      const w = 0.06 + Math.random() * 0.05;
      const h = 0.3 + Math.random() * 0.14;
      const book = MeshBuilder.CreateBox("book", { width: w, height: h, depth: 0.24 }, scene);
      book.parent = g;
      book.position.set(x, y + h / 2, 0.03);
      book.material = colorMat(scene, bookColours[Math.floor(Math.random() * bookColours.length)]);
      x += w + 0.015;
    }
    const lip = MeshBuilder.CreateBox("lip", { width: 1.42, height: 0.03, depth: 0.34 }, scene);
    lip.parent = g;
    lip.position.set(0, y - 0.02, 0.02);
    lip.material = colorMat(scene, "#7a5940");
  }

  return g;
}

export function makeTable(scene: Scene, parent: TransformNode, at: [number, number, number], w = 2.0, d = 0.95) {
  const g = new TransformNode("table", scene);
  g.parent = parent;
  g.position.set(...at);
  const wood = colorMat(scene, "#a97752");
  const top = MeshBuilder.CreateBox("top", { width: w, height: 0.07, depth: d }, scene);
  top.parent = g;
  top.position.y = 0.75;
  top.material = wood;
  for (const [x, z] of [
    [-w / 2 + 0.12, -d / 2 + 0.1],
    [w / 2 - 0.12, -d / 2 + 0.1],
    [-w / 2 + 0.12, d / 2 - 0.1],
    [w / 2 - 0.12, d / 2 - 0.1],
  ]) {
    const leg = MeshBuilder.CreateBox("leg", { width: 0.07, height: 0.75, depth: 0.07 }, scene);
    leg.parent = g;
    leg.position.set(x, 0.375, z);
    leg.material = colorMat(scene, "#8a5f3b");
  }
  return g;
}

export function makeFan(scene: Scene, parent: TransformNode, at: [number, number, number]) {
  const g = new TransformNode("fan", scene);
  g.parent = parent;
  g.position.set(...at);

  const rod = MeshBuilder.CreateCylinder("rod", { diameter: 0.05, height: 0.35, tessellation: 8 }, scene);
  rod.parent = g;
  rod.position.y = 0.15;
  rod.material = colorMat(scene, METAL);

  const blades = new TransformNode("blades", scene);
  blades.parent = g;
  for (let i = 0; i < 3; i++) {
    const blade = MeshBuilder.CreateBox("blade", { width: 0.72, height: 0.015, depth: 0.16 }, scene);
    blade.parent = blades;
    blade.rotation.y = (i / 3) * Math.PI * 2;
    blade.position.set(Math.cos(blade.rotation.y) * 0.34, 0, -Math.sin(blade.rotation.y) * 0.34);
    blade.material = colorMat(scene, "#dfe6ee");
  }
  const hub = MeshBuilder.CreateCylinder("hub", { diameter: 0.16, height: 0.09, tessellation: 10 }, scene);
  hub.parent = blades;
  hub.material = colorMat(scene, "#cfd8e2");

  return { root: g, blades };
}

export function makeClock(scene: Scene, parent: TransformNode, at: [number, number, number], rotationY: number) {
  const g = new TransformNode("clock", scene);
  g.parent = parent;
  g.position.set(...at);
  g.rotation.y = rotationY;

  const face = MeshBuilder.CreateCylinder("face", { diameter: 0.62, height: 0.06, tessellation: 24 }, scene);
  face.parent = g;
  face.rotation.x = Math.PI / 2;
  face.material = colorMat(scene, "#f4f1e8");

  const rim = MeshBuilder.CreateTorus("rim", { diameter: 0.64, thickness: 0.04, tessellation: 22 }, scene);
  rim.parent = g;
  rim.rotation.x = Math.PI / 2;
  rim.material = colorMat(scene, "#39424f");

  const hand = (len: number, angle: number, thick: number) => {
    const h = MeshBuilder.CreateBox("hand", { width: thick, height: len, depth: 0.02 }, scene);
    h.parent = g;
    h.position.z = -0.045;
    h.rotation.z = angle;
    h.position.y = Math.cos(angle) * (len / 2);
    h.position.x = -Math.sin(angle) * (len / 2);
    h.material = colorMat(scene, "#2a3240");
  };
  hand(0.2, -0.6, 0.035);
  hand(0.26, 1.9, 0.025);
  return g;
}

export function makePoster(
  scene: Scene,
  parent: TransformNode,
  opts: { width: number; height: number; position: [number, number, number]; rotationY: number; draw: Parameters<typeof signPlane>[2]["draw"] },
): Mesh {
  // rotationY must turn the sign's readable (+Z) face into the room — see signPlane
  return signPlane(scene, "poster", {
    width: opts.width,
    height: opts.height,
    density: 150,
    draw: opts.draw,
    parent,
    position: opts.position,
    rotationY: opts.rotationY,
  });
}

export function makeNoticeBoard(scene: Scene, parent: TransformNode, at: [number, number, number], rotationY: number) {
  const g = new TransformNode("notice", scene);
  g.parent = parent;
  g.position.set(...at);
  g.rotation.y = rotationY;

  const frame = MeshBuilder.CreateBox("frame", { width: 2.3, height: 1.5, depth: 0.08 }, scene);
  frame.parent = g;
  frame.position.y = 0;
  frame.material = colorMat(scene, "#8a5f3b");

  const cork = MeshBuilder.CreateBox("cork", { width: 2.14, height: 1.34, depth: 0.02 }, scene);
  cork.parent = g;
  cork.position.set(0, 0, 0.05);
  cork.material = colorMat(scene, "#c89a6b");

  signPlane(scene, "noticeText", {
    width: 2.1,
    height: 1.3,
    density: 140,
    parent: g,
    position: [0, 0, 0.07],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#fdf6e3";
      ctx.fillRect(w * 0.05, h * 0.08, w * 0.4, h * 0.36);
      ctx.fillStyle = "#f6f0e0";
      ctx.fillRect(w * 0.52, h * 0.06, w * 0.4, h * 0.28);
      ctx.fillStyle = "#fffdf6";
      ctx.fillRect(w * 0.1, h * 0.55, w * 0.36, h * 0.34);
      ctx.fillStyle = "#f3f7ff";
      ctx.fillRect(w * 0.55, h * 0.44, w * 0.34, h * 0.46);

      boardText(ctx, "U&I CENTRE", { x: w * 0.08, y: h * 0.2, size: h * 0.08, colour: "#2b3242", weight: 800 });
      boardText(ctx, "Sat 10:00 – 12:00", { x: w * 0.08, y: h * 0.31, size: h * 0.05, colour: "#4a5568", weight: 600 });
      boardText(ctx, "Register in", { x: w * 0.12, y: h * 0.62, size: h * 0.055, colour: "#4a5568" });
      boardText(ctx, "before class!", { x: w * 0.12, y: h * 0.72, size: h * 0.055, colour: "#4a5568" });
      boardText(ctx, "15 kids today", { x: w * 0.57, y: h * 0.5, size: h * 0.055, colour: "#c0432c", weight: 800 });

      // pins
      ctx.fillStyle = "#d34a37";
      for (const [px, py] of [
        [0.1, 0.1],
        [0.55, 0.08],
        [0.12, 0.58],
        [0.58, 0.47],
      ]) {
        ctx.beginPath();
        ctx.arc(w * px, h * py, h * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });

  return g;
}

export function makeMats(scene: Scene, parent: TransformNode, at: [number, number, number], opts: { w: number; d: number; colours: string[] }) {
  const g = new TransformNode("rug", scene);
  g.parent = parent;
  g.position.set(...at);
  opts.colours.forEach((c, i) => {
    const plane = MeshBuilder.CreateBox("matStrip", { width: opts.w / opts.colours.length, height: 0.02, depth: opts.d }, scene);
    plane.parent = g;
    plane.position.set(-opts.w / 2 + (opts.w / opts.colours.length) * (i + 0.5), 0.012, 0);
    plane.material = colorMat(scene, c);
  });
  return g;
}

/**
 * The wall display behind the room: the three Foundational Literacy levels as
 * coloured bands, with name cards. No chalk — these classes are 1:1 and nobody
 * teaches from a board.
 */
export function makeLevelWall(
  scene: Scene,
  parent: TransformNode,
  opts: { at: [number, number, number]; width?: number; height?: number },
) {
  const w = opts.width ?? 5.6;
  const h = opts.height ?? 1.9;
  const g = new TransformNode("levelWall", scene);
  g.parent = parent;
  g.position.set(...opts.at);

  const frame = MeshBuilder.CreateBox("lwFrame", { width: w + 0.16, height: h + 0.16, depth: 0.07 }, scene);
  frame.parent = g;
  frame.material = colorMat(scene, "#7c5a3c");

  const panel = MeshBuilder.CreateBox("lwPanel", { width: w, height: h, depth: 0.03 }, scene);
  panel.parent = g;
  panel.position.z = 0.055;
  panel.material = colorMat(scene, "#f6f1e6");

  const bands: { colour: string; y: number; hgt: number; cards: number }[] = [
    { colour: "#f2b134", y: 0.56, hgt: 0.34, cards: 5 },
    { colour: "#2e8c80", y: 0.06, hgt: 0.34, cards: 6 },
    { colour: "#7b6ff0", y: -0.44, hgt: 0.34, cards: 4 },
  ];

  for (const band of bands) {
    const strip = MeshBuilder.CreateBox("lwBand", { width: w * 0.86, height: band.hgt, depth: 0.02 }, scene);
    strip.parent = g;
    strip.position.set(0, band.y, 0.075);
    strip.material = colorMat(scene, band.colour);

    // little name cards lined up under each band
    for (let i = 0; i < band.cards; i++) {
      const card = MeshBuilder.CreateBox("lwCard", { width: 0.26, height: 0.1, depth: 0.02 }, scene);
      card.parent = g;
      card.position.set(-w * 0.36 + i * 0.33, band.y - 0.02, 0.095);
      card.material = colorMat(scene, "#fffdf6");
    }
  }

  return g;
}

/** The U&I mark as a wall sign. See makeLogo's flip note for the measured UV
 *  convention on these planes. */
export function makeLogo(
  scene: Scene,
  parent: TransformNode,
  opts: { width?: number; at: [number, number, number]; rotationY: number },
) {
  const size = opts.width ?? 0.95;
  const tex = new Texture("/branding/uandi-logo.png", scene);
  tex.hasAlpha = true;
  // A Babylon plane's u axis runs opposite to what a viewer standing on the
  // plane's +Z side expects, so a texture on it reads left-right mirrored and
  // needs the u flip. (Measured by rendering this same PNG with none / u / v /
  // u+v and comparing: u alone is the one that reads correctly. The canvas
  // signs need u AND v because DynamicTexture.update(false) also skips the
  // usual v flip that file textures get from invertY.)
  tex.uScale = -1;
  tex.uOffset = 1;

  const m = new StandardMaterial("uandiLogo", scene);
  m.diffuseTexture = tex;
  m.emissiveTexture = tex;
  m.opacityTexture = tex;
  m.diffuseColor = Color3.White();
  m.emissiveColor = Color3.White();
  m.specularColor = Color3.Black();
  m.disableLighting = true;
  m.backFaceCulling = false;

  const plane = MeshBuilder.CreatePlane("uandiLogo", { width: size, height: size }, scene);
  plane.material = m;
  plane.parent = parent;
  plane.position.set(...opts.at);
  plane.rotation.y = opts.rotationY;
  return plane;
}

export function makeWindow(scene: Scene, parent: TransformNode, at: [number, number, number], rotationY: number) {
  const g = new TransformNode("window", scene);
  g.parent = parent;
  g.position.set(...at);
  g.rotation.y = rotationY;

  const glass = MeshBuilder.CreatePlane("glass", { width: 1.9, height: 1.35 }, scene);
  glass.parent = g;
  glass.material = colorMat(scene, "#bfe6f5", { emissive: 0.75 });

  const frameMat = colorMat(scene, "#f3efe6");
  for (const [w, h, x, y] of [
    [2.05, 0.09, 0, 0.71],
    [2.05, 0.09, 0, -0.71],
    [0.09, 1.5, -1.0, 0],
    [0.09, 1.5, 1.0, 0],
    [0.06, 1.42, 0, 0],
    [1.95, 0.06, 0, 0],
  ]) {
    const bar = MeshBuilder.CreateBox("bar", { width: w, height: h, depth: 0.08 }, scene);
    bar.parent = g;
    bar.position.set(x, y, 0.02);
    bar.material = frameMat;
  }
  return g;
}
