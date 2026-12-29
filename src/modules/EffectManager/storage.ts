import type { Player } from "@minecraft/server";
import { PlayerDynamicProperty } from "../../utils/DynamicPropertyBuilder/main.ts";
import {
    clampAmplifier,
    DEFAULT_AMPLIFIER,
    EFFECT_CONFIG_KEY,
    normalizeEffectId,
} from "./config.ts";
import type { EffectConfig, EffectId, EffectSetting } from "./types.ts";

const effectConfigProp = new PlayerDynamicProperty(EFFECT_CONFIG_KEY, "string");

export const EffectStorage = {
    getAll(player: Player): EffectConfig | undefined {
        if (!player.isValid) return undefined;
        const rawJson = effectConfigProp.get(player);
        if (!rawJson) return undefined;
        let parsed: unknown;
        try {
            parsed = JSON.parse(rawJson);
        } catch {
            return undefined;
        }
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            return undefined;
        }
        const result: EffectConfig = {};
        for (const [rawKey, rawValue] of Object.entries(parsed as Record<string, unknown>)) {
            const effectId = normalizeEffectId(rawKey);
            if (!effectId) continue;
            if (typeof rawValue !== "object" || rawValue === null || Array.isArray(rawValue)) {
                continue;
            }
            const entry = rawValue as Record<string, unknown>;
            if (typeof entry.enable !== "boolean") continue;
            const amplifier =
                typeof entry.amplifier === "number" && Number.isFinite(entry.amplifier)
                    ? clampAmplifier(entry.amplifier)
                    : DEFAULT_AMPLIFIER;
            if (rawKey === effectId || !(effectId in result)) {
                result[effectId] = { enable: entry.enable, amplifier };
            }
        }
        return Object.keys(result).length > 0 ? result : undefined;
    },

    get(player: Player, effectId: EffectId): EffectSetting | undefined {
        return EffectStorage.getAll(player)?.[effectId];
    },

    setAll(player: Player, config: EffectConfig): void {
        if (!player.isValid) return;
        const compacted: EffectConfig = {};
        for (const [id, setting] of Object.entries(config) as [EffectId, EffectSetting | undefined][]) {
            if (!setting) continue;
            const normalized: EffectSetting = {
                enable: setting.enable,
                amplifier: clampAmplifier(setting.amplifier),
            };
            if (!normalized.enable && normalized.amplifier === DEFAULT_AMPLIFIER) {
                continue;
            }
            compacted[id] = normalized;
        }
        effectConfigProp.set(player, JSON.stringify(compacted));
    },

    set(player: Player, effectId: EffectId, setting: EffectSetting): void {
        const config = EffectStorage.getAll(player) ?? {};
        config[effectId] = {
            enable: setting.enable,
            amplifier: clampAmplifier(setting.amplifier),
        };
        EffectStorage.setAll(player, config);
    },
};
