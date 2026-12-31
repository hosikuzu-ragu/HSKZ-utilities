import { MinecraftBlockTypes, MinecraftItemTypes } from "@minecraft/vanilla-data";
import type { RestrictionSettings } from "./types.ts";

export const RESTRICTION_CONFIG_KEY = "RESTRICTION_CONFIG";
export const RESTRICTION_LOOP_INTERVAL_TICKS = 5;
export const INVISIBILITY_NOTIFY_COOLDOWN_MS = 3000;
export const REVEAL_PARTICLE_ID = "minecraft:small_flame_particle";

export const DEFAULT_RESTRICTION_SETTINGS: Readonly<RestrictionSettings> = {
  preventExplosionBlocks: true,
  cancelExplosion: false,
  notifyExplosion: true,
  preventWeatherChange: false,
  preventHazardUseForNonAdmin: false,
  invisibilityMode: "off",
  revealSpectator: false,
};

export const HAZARD_ITEM_IDS = new Set<string>([
  MinecraftItemTypes.Tnt,
  MinecraftItemTypes.FlintAndSteel,
  MinecraftItemTypes.FireCharge,
  MinecraftItemTypes.LavaBucket,
  MinecraftItemTypes.EndCrystal,
]);

export const HAZARD_BLOCK_IDS = new Set<string>([
  MinecraftBlockTypes.Tnt,
  MinecraftBlockTypes.Fire,
]);
