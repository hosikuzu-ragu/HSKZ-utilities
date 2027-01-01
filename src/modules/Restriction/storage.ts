import { CachedWorldJsonStore } from "../../shared/utils/DynamicPropertyBuilder/index.ts";
import { DEFAULT_RESTRICTION_SETTINGS, RESTRICTION_CONFIG_KEY } from "./config.ts";
import type { RestrictionSettings } from "./types.ts";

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

const restrictionStore = new CachedWorldJsonStore(RESTRICTION_CONFIG_KEY, sanitizeSettings);

export const RestrictionStorage = {
  get(): RestrictionSettings {
    return restrictionStore.get();
  },

  set(settings: RestrictionSettings): void {
    restrictionStore.set(settings);
  },

  reset(): RestrictionSettings {
    return restrictionStore.reset();
  },
};
