import type { Vector3 } from "@babylonjs/core";
import type { Game } from "./game";
import type { Player } from "./player";

export interface Interactable {
  position: Vector3 | (() => Vector3);
  radius: number;
  label: string;
  enabled?: () => boolean;
  onAct: () => Promise<void> | void;
}

/**
 * Finds the nearest thing the player can press E on, keeps the prompt in sync
 * and runs the action exactly once even if the player mashes the key.
 */
export class Interactor {
  private items: Interactable[] = [];
  private acting = false;
  private lastLabel: string | null = null;

  add(item: Interactable) {
    this.items.push(item);
    return item;
  }

  clear() {
    this.items = [];
    this.lastLabel = null;
  }

  private prompt(game: Game, label: string | null) {
    if (label === this.lastLabel) return;
    this.lastLabel = label;
    game.ui.setPrompt(label);
  }

  update(player: Player, game: Game) {
    if (this.acting || game.ui.busy) {
      if (!this.acting) this.prompt(game, null);
      return;
    }

    let best: Interactable | null = null;
    let bestDistance = Infinity;
    for (const item of this.items) {
      if (item.enabled && !item.enabled()) continue;
      const p = typeof item.position === "function" ? item.position() : item.position;
      const d = Math.hypot(p.x - player.position.x, p.z - player.position.z);
      if (d < item.radius && d < bestDistance) {
        best = item;
        bestDistance = d;
      }
    }

    if (!best) {
      this.prompt(game, null);
      return;
    }

    this.prompt(game, best.label);

    if (game.input.pressed("KeyE")) {
      game.input.consume("KeyE");
      this.prompt(game, null);
      const result = best.onAct();
      if (result instanceof Promise) {
        this.acting = true;
        void result.finally(() => {
          this.acting = false;
        });
      }
    }
  }
}
