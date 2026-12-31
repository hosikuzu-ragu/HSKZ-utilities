import { world } from "@minecraft/server";
import { WorldDynamicProperty } from "../../utils/DynamicPropertyBuilder/main.ts";
import {
  DEFAULT_WORLD_BORDER_SETTINGS,
  MAX_HARD_MARGIN,
  MAX_RADIUS,
  MIN_HARD_MARGIN,
  MIN_RADIUS,
  WORLD_BORDER_CONFIG_KEY,
} from "./config.ts";
import type { WorldBorderSettings } from "./types.ts";

const worldBorderProp = new WorldDynamicProperty(WORLD_BORDER_CONFIG_KEY, "string");
let cached: WorldBorderSettings | null = null;

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeSettings(raw: unknown): WorldBorderSettings {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_WORLD_BORDER_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;

  const shape = obj.shape === "square" ? "square" : "circle";
  const centerX =
    typeof obj.centerX === "number" && Number.isFinite(obj.centerX)
      ? obj.centerX
      : DEFAULT_WORLD_BORDER_SETTINGS.centerX;
  const centerZ =
    typeof obj.centerZ === "number" && Number.isFinite(obj.centerZ)
      ? obj.centerZ
      : DEFAULT_WORLD_BORDER_SETTINGS.centerZ;
  const radius =
    typeof obj.radius === "number" && Number.isFinite(obj.radius)
      ? clampNumber(obj.radius, MIN_RADIUS, MAX_RADIUS)
      : DEFAULT_WORLD_BORDER_SETTINGS.radius;
  const hardMargin =
    typeof obj.hardMargin === "number" && Number.isFinite(obj.hardMargin)
      ? clampNumber(obj.hardMargin, MIN_HARD_MARGIN, MAX_HARD_MARGIN)
      : DEFAULT_WORLD_BORDER_SETTINGS.hardMargin;

  return {
    enabled:
      typeof obj.enabled === "boolean"
        ? obj.enabled
        : DEFAULT_WORLD_BORDER_SETTINGS.enabled,
    shape,
    centerX,
    centerZ,
    radius,
    hardMargin,
    exemptAdmins:
      typeof obj.exemptAdmins === "boolean"
        ? obj.exemptAdmins
        : DEFAULT_WORLD_BORDER_SETTINGS.exemptAdmins,
  };
}

export const WorldBorderStorage = {
  get(): WorldBorderSettings {
    if (cached) return cached;
    const raw = worldBorderProp.get(world);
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

  set(settings: WorldBorderSettings): WorldBorderSettings {
    const normalized = sanitizeSettings(settings);
    cached = normalized;
    worldBorderProp.set(world, JSON.stringify(normalized));
    return normalized;
  },

  reset(): WorldBorderSettings {
    const defaults = { ...DEFAULT_WORLD_BORDER_SETTINGS };
    cached = defaults;
    worldBorderProp.delete(world);
    return defaults;
  },
};
