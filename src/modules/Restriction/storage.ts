import { world } from "@minecraft/server";
import { WorldDynamicProperty } from "../../utils/DynamicPropertyBuilder/main.ts";
import { DEFAULT_RESTRICTION_SETTINGS, RESTRICTION_CONFIG_KEY } from "./config.ts";
import type { RestrictionSettings } from "./types.ts";

const restrictionProp = new WorldDynamicProperty(RESTRICTION_CONFIG_KEY, "string");
let cached: RestrictionSettings | null = null;

function sanitizeSettings(raw: unknown): RestrictionSettings {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_RESTRICTION_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    preventExplosionBlocks:
      typeof obj.preventExplosionBlocks === "boolean"
        ? obj.preventExplosionBlocks
        : DEFAULT_RESTRICTION_SETTINGS.preventExplosionBlocks,
    cancelExplosion:
      typeof obj.cancelExplosion === "boolean"
        ? obj.cancelExplosion
        : DEFAULT_RESTRICTION_SETTINGS.cancelExplosion,
    notifyExplosion:
      typeof obj.notifyExplosion === "boolean"
        ? obj.notifyExplosion
        : DEFAULT_RESTRICTION_SETTINGS.notifyExplosion,
    preventWeatherChange:
      typeof obj.preventWeatherChange === "boolean"
        ? obj.preventWeatherChange
        : DEFAULT_RESTRICTION_SETTINGS.preventWeatherChange,
    preventHazardUseForNonAdmin:
      typeof obj.preventHazardUseForNonAdmin === "boolean"
        ? obj.preventHazardUseForNonAdmin
        : DEFAULT_RESTRICTION_SETTINGS.preventHazardUseForNonAdmin,
    invisibilityMode:
      obj.invisibilityMode === "reveal" || obj.invisibilityMode === "block"
        ? obj.invisibilityMode
        : DEFAULT_RESTRICTION_SETTINGS.invisibilityMode,
    revealSpectator:
      typeof obj.revealSpectator === "boolean"
        ? obj.revealSpectator
        : DEFAULT_RESTRICTION_SETTINGS.revealSpectator,
  };
}

export const RestrictionStorage = {
  get(): RestrictionSettings {
    if (cached) return cached;
    const raw = restrictionProp.get(world);
    let parsed: unknown;
    if (raw) {
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = undefined;
      }
    }
    cached = sanitizeSettings(parsed);
    return cached;
  },

  set(settings: RestrictionSettings): void {
    const normalized = sanitizeSettings(settings);
    cached = normalized;
    restrictionProp.set(world, JSON.stringify(normalized));
  },

  reset(): RestrictionSettings {
    const defaults = { ...DEFAULT_RESTRICTION_SETTINGS };
    cached = defaults;
    restrictionProp.delete(world);
    return defaults;
  },
};
