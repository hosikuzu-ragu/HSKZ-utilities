import type { WorldBorderSettings } from "./types.ts";

export const WORLD_BORDER_CONFIG_KEY = "WORLD_BORDER_CONFIG";
export const WORLD_BORDER_CHECK_INTERVAL_TICKS = 4;

export const MIN_RADIUS = 10;
export const MAX_RADIUS = 1_000_000;
export const MIN_HARD_MARGIN = 5;
export const MAX_HARD_MARGIN = 500;

export const DEFAULT_WORLD_BORDER_SETTINGS: WorldBorderSettings = {
  enabled: false,
  shape: "circle",
  centerX: 0,
  centerZ: 0,
  radius: 1000,
  hardMargin: 20,
  exemptAdmins: true,
};
