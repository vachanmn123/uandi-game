import { Matrix, Vector3, type Camera, type Scene } from "@babylonjs/core";

interface Entry {
  el: HTMLDivElement;
  label: HTMLSpanElement;
  get: () => Vector3 | null;
  offsetY: number;
}

export interface LabelHandle {
  setText: (next: string) => void;
  setClass: (next: string) => void;
  remove: () => void;
}

/**
 * Projects world positions into DOM labels. Much crisper than in-scene GUI text
 * and costs nothing on the GPU. Built purely with DOM nodes — no HTML strings.
 */
export class LabelLayer {
  private entries: Entry[] = [];
  private tmp = new Vector3();

  constructor(
    private container: HTMLElement,
    private scene: Scene,
    private camera: Camera,
  ) {}

  add(get: () => Vector3 | null, text: string, className = "nameplate", offsetY = 1.6): LabelHandle {
    const el = document.createElement("div");
    el.className = className;
    const pip = document.createElement("i");
    pip.className = "pip";
    const label = document.createElement("span");
    label.textContent = text;
    el.append(pip, label);
    this.container.appendChild(el);

    const entry: Entry = { el, label, get, offsetY };
    this.entries.push(entry);

    return {
      setText: (next: string) => {
        label.textContent = next;
      },
      setClass: (next: string) => {
        el.className = next;
      },
      remove: () => {
        el.remove();
        this.entries = this.entries.filter((e) => e !== entry);
      },
    };
  }

  clear() {
    for (const e of this.entries) e.el.remove();
    this.entries = [];
  }

  update() {
    const engine = this.scene.getEngine();
    const w = engine.getRenderWidth();
    const h = engine.getRenderHeight();
    const viewport = this.camera.viewport.toGlobal(w, h);
    const forward = this.camera.getForwardRay().direction;
    const eye = this.camera.globalPosition;

    for (const entry of this.entries) {
      const pos = entry.get();
      if (!pos) {
        entry.el.style.opacity = "0";
        continue;
      }
      this.tmp.set(pos.x, pos.y + entry.offsetY, pos.z);
      if (Vector3.Dot(this.tmp.subtract(eye), forward) <= 0.2) {
        entry.el.style.opacity = "0";
        continue;
      }
      const p = Vector3.Project(this.tmp, Matrix.IdentityReadOnly, this.scene.getTransformMatrix(), viewport);
      if (p.x < -80 || p.y < -80 || p.x > w + 80 || p.y > h + 80) {
        entry.el.style.opacity = "0";
        continue;
      }
      const scale = Math.min(1, Math.max(0.72, 1.35 - p.z * 0.02));
      entry.el.style.opacity = "1";
      entry.el.style.left = `${p.x}px`;
      entry.el.style.top = `${p.y}px`;
      entry.el.style.fontSize = `${11.5 * scale}px`;
    }
  }
}
