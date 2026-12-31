import type { InfoBarSettings } from "./types.ts";

export const INFOBAR_CONFIG_KEY = "INFOBAR_CONFIG";
export const INFOBAR_UPDATE_INTERVAL_TICKS = 4;
export const TARGET_BLOCK_MAX_DISTANCE = 8;

export const DEFAULT_INFOBAR_SETTINGS: Readonly<InfoBarSettings> = {
  enabled: false,
  coords: true,
  facing: true,
  tps: true,
  time: true,
  targetBlock: false,
};
