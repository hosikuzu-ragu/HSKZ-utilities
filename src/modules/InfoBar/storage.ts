import type { Player } from "@minecraft/server";
import { CachedPlayerJsonStore } from "../../shared/utils/DynamicPropertyBuilder/index.ts";
import { DEFAULT_INFOBAR_SETTINGS, INFOBAR_CONFIG_KEY } from "./config.ts";
import type { InfoBarSettings } from "./types.ts";

function sanitizeSettings(raw: unknown): InfoBarSettings {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_INFOBAR_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_INFOBAR_SETTINGS.enabled,
    coords: typeof obj.coords === "boolean" ? obj.coords : DEFAULT_INFOBAR_SETTINGS.coords,
    facing: typeof obj.facing === "boolean" ? obj.facing : DEFAULT_INFOBAR_SETTINGS.facing,
    chunk: typeof obj.chunk === "boolean" ? obj.chunk : DEFAULT_INFOBAR_SETTINGS.chunk,
    heldItem:
      typeof obj.heldItem === "boolean" ? obj.heldItem : DEFAULT_INFOBAR_SETTINGS.heldItem,
    tps: typeof obj.tps === "boolean" ? obj.tps : DEFAULT_INFOBAR_SETTINGS.tps,
    time: typeof obj.time === "boolean" ? obj.time : DEFAULT_INFOBAR_SETTINGS.time,
    targetBlock:
      typeof obj.targetBlock === "boolean"
        ? obj.targetBlock
        : DEFAULT_INFOBAR_SETTINGS.targetBlock,
    preciseCoords:
      typeof obj.preciseCoords === "boolean"
        ? obj.preciseCoords
        : DEFAULT_INFOBAR_SETTINGS.preciseCoords,
    fullItemId:
      typeof obj.fullItemId === "boolean"
        ? obj.fullItemId
        : DEFAULT_INFOBAR_SETTINGS.fullItemId,
  };
}

const infoBarStore = new CachedPlayerJsonStore(INFOBAR_CONFIG_KEY, sanitizeSettings);

export const InfoBarStorage = {
  get(player: Player): InfoBarSettings {
    return infoBarStore.get(player);
  },

  set(player: Player, settings: InfoBarSettings): void {
    infoBarStore.set(player, settings);
  },
};
