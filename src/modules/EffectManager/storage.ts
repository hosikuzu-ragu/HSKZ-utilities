import type { Player } from "@minecraft/server";
import { isRecord } from "../../shared/utils/Common/index.ts";
import { CachedPlayerJsonStore } from "../../shared/utils/DynamicPropertyBuilder/index.ts";
import {
  clampAmplifier,
  DEFAULT_AMPLIFIER,
  EFFECT_CONFIG_KEY,
  normalizeEffectId,
} from "./config.ts";
import type { EffectConfig, EffectId, EffectSetting } from "./types.ts";

function sanitizeEffectConfig(raw: unknown): EffectConfig {
  if (!isRecord(raw)) return {};
  const result: EffectConfig = {};
  for (const [rawKey, rawValue] of Object.entries(raw)) {
    const effectId = normalizeEffectId(rawKey);
    if (!effectId || !isRecord(rawValue)) continue;
    if (typeof rawValue.enable !== "boolean") continue;
    const amplifier =
      typeof rawValue.amplifier === "number" && Number.isFinite(rawValue.amplifier)
        ? clampAmplifier(rawValue.amplifier)
        : DEFAULT_AMPLIFIER;
    if (!rawValue.enable && amplifier === DEFAULT_AMPLIFIER) continue;
    if (rawKey === effectId || !(effectId in result)) {
      result[effectId] = { enable: rawValue.enable, amplifier };
    }
  }
  return result;
}

const effectStore = new CachedPlayerJsonStore<EffectConfig>(
  EFFECT_CONFIG_KEY,
  sanitizeEffectConfig,
);

export const EffectStorage = {
  getAll(player: Player): EffectConfig | undefined {
    if (!player.isValid) return undefined;
    const config = effectStore.get(player);
    return Object.keys(config).length > 0 ? config : undefined;
  },

  get(player: Player, effectId: EffectId): EffectSetting | undefined {
    return EffectStorage.getAll(player)?.[effectId];
  },

  setAll(player: Player, config: EffectConfig): void {
    if (!player.isValid) return;
    effectStore.set(player, config);
  },

  set(player: Player, effectId: EffectId, setting: EffectSetting): void {
    const config: EffectConfig = { ...(EffectStorage.getAll(player) ?? {}) };
    config[effectId] = {
      enable: setting.enable,
      amplifier: clampAmplifier(setting.amplifier),
    };
    EffectStorage.setAll(player, config);
  },
};
