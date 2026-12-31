import type { InfoBarSettings } from "./types.ts";

export const INFOBAR_CONFIG_KEY = "INFOBAR_CONFIG";
export const INFOBAR_UPDATE_INTERVAL_TICKS = 4;
export const TARGET_BLOCK_MAX_DISTANCE = 8;

export const DEFAULT_INFOBAR_SETTINGS: Readonly<InfoBarSettings> = {
  enabled: false,
  coords: true,
  facing: true,
  chunk: false,
  heldItem: false,
  tps: true,
  time: true,
  targetBlock: false,
  preciseCoords: false,
  fullItemId: false,
};

export const CONFLICTING_ACTIONBAR_ITEMS = new Set<string>([
  "minecraft:wooden_axe",
  "mc:debug_stick",
]);
