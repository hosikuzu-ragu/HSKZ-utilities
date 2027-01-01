import { DebugBox, debugDrawer } from "@minecraft/debug-utilities";
import type { DebugShape } from "@minecraft/debug-utilities";
import type { Player, Vector3 } from "@minecraft/server";
import { eventManager } from "../../../shared/core/EventManager/beta.ts";
import { vec3utils } from "../../../shared/utils/Math/index.ts";

export interface SelectionBounds {
  min: Vector3;
  max: Vector3;
  size: Vector3;
}

export function getSelectionBounds(pos1: Vector3, pos2: Vector3): SelectionBounds {
  const min: Vector3 = {
    x: Math.min(pos1.x, pos2.x),
    y: Math.min(pos1.y, pos2.y),
    z: Math.min(pos1.z, pos2.z),
  };
  const max: Vector3 = {
    x: Math.max(pos1.x, pos2.x),
    y: Math.max(pos1.y, pos2.y),
    z: Math.max(pos1.z, pos2.z),
  };
  const size: Vector3 = {
    x: max.x - min.x + 1,
    y: max.y - min.y + 1,
    z: max.z - min.z + 1,
  };
  return { min, max, size };
}

export interface TwoPointState {
  dimensionId: string | null;
  pos1: Vector3 | null;
  pos2: Vector3 | null;
  pos1Shape: DebugShape | null;
  pos2Shape: DebugShape | null;
  extraShapes: DebugShape[];
}

function safeRemoveShape(shape: DebugShape | null): void {
  if (!shape) return;
  try {
    shape.remove();
  } catch {
    // 既に削除済み・期限切れの場合は無視
  }
}

export class TwoPointSelectionManager {
  #posScale: number;
  #states = new WeakMap<Player, TwoPointState>();
  #activePlayers = new Set<Player>();

  constructor(options?: { posScale?: number }) {
    this.#posScale = options?.posScale ?? 1.05;
    eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
      this.clearAll(ev.player);
    });
  }

  get(player: Player): TwoPointState {
    let state = this.#states.get(player);
    if (!state) {
      state = {
        dimensionId: null,
        pos1: null,
        pos2: null,
        pos1Shape: null,
        pos2Shape: null,
        extraShapes: [],
      };
      this.#states.set(player, state);
    }
    return state;
  }

  #resetIfDimensionChanged(state: TwoPointState, dimensionId: string): void {
    if (state.dimensionId === null || state.dimensionId === dimensionId) {
      state.dimensionId = dimensionId;
      return;
    }
    safeRemoveShape(state.pos1Shape);
    safeRemoveShape(state.pos2Shape);
    for (const shape of state.extraShapes) {
      safeRemoveShape(shape);
    }
    state.pos1 = null;
    state.pos2 = null;
    state.pos1Shape = null;
    state.pos2Shape = null;
    state.extraShapes = [];
    state.dimensionId = dimensionId;
  }

  setPos1(player: Player, pos: Vector3): TwoPointState {
    const state = this.get(player);
    this.#resetIfDimensionChanged(state, player.dimension.id);
    safeRemoveShape(state.pos1Shape);

    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos, 0.5),
    });
    box.color = { red: 0, green: 1, blue: 0, alpha: 1 };
    box.scale = this.#posScale;
    debugDrawer.addShape(box, player.dimension);

    state.pos1 = pos;
    state.pos1Shape = box;
    this.#activePlayers.add(player);
    return state;
  }

  setPos2(player: Player, pos: Vector3): TwoPointState {
    const state = this.get(player);
    this.#resetIfDimensionChanged(state, player.dimension.id);
    safeRemoveShape(state.pos2Shape);

    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos, 0.5),
    });
    box.color = { red: 1, green: 0, blue: 0, alpha: 1 };
    box.scale = this.#posScale;
    debugDrawer.addShape(box, player.dimension);

    state.pos2 = pos;
    state.pos2Shape = box;
    this.#activePlayers.add(player);
    return state;
  }

  addExtraShape(player: Player, shape: DebugShape): void {
    const state = this.get(player);
    state.extraShapes.push(shape);
    this.#activePlayers.add(player);
  }

  clearExtraShapes(player: Player): void {
    const state = this.#states.get(player);
    if (!state) return;
    for (const shape of state.extraShapes) {
      safeRemoveShape(shape);
    }
    state.extraShapes = [];
  }

  clearAll(player: Player): void {
    const state = this.#states.get(player);
    this.#activePlayers.delete(player);
    if (!state) return;
    safeRemoveShape(state.pos1Shape);
    safeRemoveShape(state.pos2Shape);
    for (const shape of state.extraShapes) {
      safeRemoveShape(shape);
    }
    this.#states.delete(player);
  }
}
