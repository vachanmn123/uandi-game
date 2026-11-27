import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  Texture,
  TransformNode,
  type Scene,
} from "@babylonjs/core";

/* ------------------------------------------------------- shared materials */

const caches = new WeakMap<Scene, Map<string, StandardMaterial>>();

export function colorMat(scene: Scene, hex: string, opts?: { emissive?: number; rough?: number }): StandardMaterial {
  let cache = caches.get(scene);
  if (!cache) {
    cache = new Map();
    caches.set(scene, cache);
  }
  const key = `${hex}|${opts?.emissive ?? 0}|${opts?.rough ?? 0}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const m = new StandardMaterial(`m_${hex}_${opts?.emissive ?? 0}`, scene);
  const c = Color3.FromHexString(hex);
  m.diffuseColor = c;
  m.ambientColor = c.scale(0.2);
  m.specularColor = new Color3(0.05, 0.05, 0.06);
  m.specularPower = 24;
  if (opts?.emissive) m.emissiveColor = c.scale(opts.emissive);
  cache.set(key, m);
  return m;
}

export function glowMat(scene: Scene, hex: string, intensity = 0.6): StandardMaterial {
  const m = colorMat(scene, hex);
  const clone = m.clone(`glow_${hex}_${intensity}`) as StandardMaterial;
  clone.emissiveColor = Color3.FromHexString(hex).scale(intensity);
  return clone;
}

export function alphaMat(scene: Scene, hex: string, alpha: number): StandardMaterial {
  const m = colorMat(scene, hex).clone(`alpha_${hex}_${alpha}`) as StandardMaterial;
  m.alpha = alpha;
  m.backFaceCulling = false;
  m.disableLighting = true;
  m.emissiveColor = Color3.FromHexString(hex);
  m.diffuseColor = Color3.Black();
  return m;
}

/* ------------------------------------------------------------ canvas signs */

function ctx2d(tex: DynamicTexture): CanvasRenderingContext2D {
  // SAFETY: DynamicTexture always wraps a real HTMLCanvasElement-owned 2D context;
  // Babylon's ICanvasRenderingContext interface just under-declares the DOM methods.
  return tex.getContext() as unknown as CanvasRenderingContext2D;
}

export interface SignOptions {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  /** pixels per world unit for the backing texture */
  density?: number;
  unlit?: boolean;
}

export function makeCanvasTexture(scene: Scene, opts: SignOptions): DynamicTexture {
  const d = opts.density ?? 110;
  const w = Math.max(32, Math.round(opts.width * d));
  const h = Math.max(32, Math.round(opts.height * d));
  const tex = new DynamicTexture(`tex_${Math.random().toString(36).slice(2)}`, { width: w, height: h }, scene, true);
  tex.hasAlpha = true;
  const ctx = ctx2d(tex);
  ctx.clearRect(0, 0, w, h);
  opts.draw(ctx, w, h);
  tex.update(false);
  tex.updateSamplingMode(Texture.BILINEAR_SAMPLINGMODE);
  return tex;
}

/** A flat plane showing a canvas drawing (posters, board writing, mat labels). */
/** A flat plane showing a canvas drawing (posters, board writing, mat labels).
 *
 *  The drawing is mirrored on BOTH axes, which is what a canvas texture needs:
 *  a plane's u axis runs opposite to what a viewer on its +Z side expects, and
 *  `update(false)` below also skips the v flip that file textures get from
 *  `invertY`. Measured by rendering the same drawing as none / u / v / u+v.
 *
 *  Consequence: **the sign reads correctly only from its local +Z**, so pass the
 *  `rotationY` that turns that face into the room — 0 for the back wall, +PI/2
 *  for the left wall, -PI/2 for the right, PI for the front. Getting this
 *  backwards shows the mirrored back of the plane, which reads as upside down
 *  AND back to front. */
export function signPlane(
  scene: Scene,
  name: string,
  opts: SignOptions & { parent?: TransformNode; position?: [number, number, number]; rotationY?: number; rotationX?: number },
): Mesh {
  const tex = makeCanvasTexture(scene, opts);
  tex.uScale = -1;
  tex.uOffset = 1;
  tex.vScale = -1;
  tex.vOffset = 1;
  const m = new StandardMaterial(`${name}_m`, scene);
  // Verified variants: emissive-only renders white; diffuse+emissive is the
  // only combination that shows the texture's colour unlit.
  m.diffuseTexture = tex;
  m.emissiveTexture = tex;
  m.diffuseColor = Color3.White();
  m.emissiveColor = Color3.White();
  m.opacityTexture = tex;
  m.specularColor = Color3.Black();
  m.disableLighting = true;
  m.backFaceCulling = false;

  const plane = MeshBuilder.CreatePlane(name, { width: opts.width, height: opts.height }, scene);
  plane.material = m;
  if (opts.parent) plane.parent = opts.parent;
  if (opts.position) plane.position.set(...opts.position);
  // Plane front face is -Z with u increasing along local +X, so a wall sign is
  // readable when its local +Z points at the viewer (verified against
  // planeBuilder's UV layout, not guesswork).
  if (opts.rotationY !== undefined) plane.rotation.y = opts.rotationY;
  if (opts.rotationX !== undefined) plane.rotation.x = opts.rotationX;
  return plane;
}

/* --------------------------------------------------------- drawing helpers */

export function roundRect(ctx: CanvasRenderingContext2D, rect: { x: number; y: number; w: number; h: number; r: number }) {
  const { x, y, w, h } = rect;
  const radius = Math.min(rect.r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function boardText(
  ctx: CanvasRenderingContext2D,
  text: string,
  at: { x: number; y: number; size: number; colour?: string; weight?: number; font?: string; align?: CanvasTextAlign },
) {
  ctx.save();
  ctx.font = `${at.weight ?? 600} ${at.size}px ${at.font ?? "ui-rounded, 'Segoe UI', system-ui, sans-serif"}`;
  ctx.fillStyle = at.colour ?? "rgba(240,244,238,0.94)";
  ctx.textAlign = at.align ?? "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, at.x, at.y);
  ctx.restore();
}

/** Repaint an existing canvas texture in place (used by the answer mats). */
export function redrawTexture(tex: DynamicTexture, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const { width, height } = tex.getSize();
  const ctx = ctx2d(tex);
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  tex.update(false);
}
