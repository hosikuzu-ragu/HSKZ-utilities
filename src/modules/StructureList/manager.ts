import { world } from "@minecraft/server";
import type { Player, StructurePlaceOptions, Vector3 } from "@minecraft/server";
import type { ActionResult } from "../../shared/utils/Common/index.ts";
import { Logger } from "../../shared/utils/Logger/index.ts";
import type { StructureDetail, StructureEntry, StructureSource } from "./types.ts";

function getIdsSafe(getter: () => string[], label: string): string[] {
  try {
    return [...getter()].sort((a, b) => a.localeCompare(b));
  } catch (err) {
    Logger.warn(`[StructureList] Failed to list ${label} structures:`, err);
    return [];
  }
}

export const StructureListManager = {
  getCounts(): { world: number; pack: number; all: number } {
    const worldIds = getIdsSafe(() => world.structureManager.getWorldStructureIds(), "world");
    const packIds = getIdsSafe(() => world.structureManager.getPackStructureIds(), "pack");
    const unique = new Set<string>([...worldIds, ...packIds]);
    return {
      world: worldIds.length,
      pack: packIds.length,
      all: unique.size,
    };
  },

  list(source: StructureSource, keyword?: string): StructureEntry[] {
    let entries: StructureEntry[];
    if (source === "world") {
      entries = getIdsSafe(() => world.structureManager.getWorldStructureIds(), "world").map(
        (id) => ({ id, source: "world" }),
      );
    } else if (source === "pack") {
      entries = getIdsSafe(() => world.structureManager.getPackStructureIds(), "pack").map(
        (id) => ({ id, source: "pack" }),
      );
    } else {
      const worldIds = getIdsSafe(() => world.structureManager.getWorldStructureIds(), "world");
      const worldIdSet = new Set(worldIds);
      const packIds = getIdsSafe(() => world.structureManager.getPackStructureIds(), "pack");
      entries = [
        ...worldIds.map((id): StructureEntry => ({ id, source: "world" })),
        ...packIds
          .filter((id) => !worldIdSet.has(id))
          .map((id): StructureEntry => ({ id, source: "pack" })),
      ];
    }

    const normalized = keyword?.trim().toLowerCase() ?? "";
    if (!normalized) return entries;
    return entries.filter((entry) => entry.id.toLowerCase().includes(normalized));
  },

  getDetail(entry: StructureEntry): StructureDetail {
    try {
      const structure = world.structureManager.get(entry.id);
      return {
        ...entry,
        size: structure?.isValid ? structure.size : undefined,
      };
    } catch (err) {
      Logger.warn(`[StructureList] Failed to get structure "${entry.id}":`, err);
      return { ...entry };
    }
  },

  placeAtLocation(
    player: Player,
    id: string,
    location: Vector3,
    options: StructurePlaceOptions,
  ): ActionResult<{ location: Vector3 }> {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    const floored: Vector3 = {
      x: Math.floor(location.x),
      y: Math.floor(location.y),
      z: Math.floor(location.z),
    };
    try {
      world.structureManager.place(id, player.dimension, floored, options);
      return { ok: true, location: floored };
    } catch (err) {
      Logger.warn(`[StructureList] Failed to place structure "${id}":`, err);
      return { ok: false, error: String(err) };
    }
  },

  placeAtPlayer(
    player: Player,
    id: string,
    options: StructurePlaceOptions,
  ): ActionResult<{ location: Vector3 }> {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    return StructureListManager.placeAtLocation(player, id, player.location, options);
  },

  deleteWorldStructure(id: string): ActionResult {
    try {
      const removed = world.structureManager.delete(id);
      if (removed) return { ok: true };
      return { ok: false, error: `Structure "${id}" could not be deleted (not found or read-only).` };
    } catch (err) {
      Logger.warn(`[StructureList] Failed to delete structure "${id}":`, err);
      return { ok: false, error: String(err) };
    }
  },
};
