import type { Player } from "@minecraft/server";
import { Logger } from "../../utils/logger.ts";
import {
    clampAmplifier,
    DEFAULT_AMPLIFIER,
    EFFECT_DURATION_TICKS,
    EFFECT_FULL_ID_MAP,
} from "./config.ts";
import { EffectStorage } from "./storage.ts";
import type { EffectConfig, EffectId, EffectSetting } from "./types.ts";

export const EffectManager = {
    applySingle(
        player: Player,
        effectId: EffectId,
        setting: EffectSetting,
        removeWhenDisabled = true,
    ): void {
        if (!player.isValid) return;
        const fullId = EFFECT_FULL_ID_MAP.get(effectId);
        if (!fullId) return;
        try {
            if (setting.enable) {
                player.removeEffect(fullId);
                player.addEffect(fullId, EFFECT_DURATION_TICKS, {
                    amplifier: clampAmplifier(setting.amplifier),
                    showParticles: false,
                });
            } else if (removeWhenDisabled) {
                player.removeEffect(fullId);
            }
        } catch (err) {
            Logger.warn(`[EffectManager] Failed to apply effect "${fullId}":`, err);
        }
    },

    applyAll(player: Player): void {
        if (!player.isValid) return;
        const config = EffectStorage.getAll(player);
        if (!config) return;
        for (const [id, setting] of Object.entries(config) as [EffectId, EffectSetting | undefined][]) {
            if (setting?.enable) {
                EffectManager.applySingle(player, id, setting, false);
            }
        }
    },

    disableAll(player: Player): void {
        if (!player.isValid) return;
        const config = EffectStorage.getAll(player);
        if (!config) return;
        const nextConfig: EffectConfig = {};
        const disabledIds: EffectId[] = [];
        for (const [id, setting] of Object.entries(config) as [EffectId, EffectSetting | undefined][]) {
            if (!setting) continue;
            if (setting.enable) {
                disabledIds.push(id);
                nextConfig[id] = { enable: false, amplifier: setting.amplifier };
            } else {
                nextConfig[id] = setting;
            }
        }
        if (disabledIds.length === 0) return;
        EffectStorage.setAll(player, nextConfig);
        for (const id of disabledIds) {
            EffectManager.applySingle(player, id, { enable: false, amplifier: DEFAULT_AMPLIFIER }, true);
        }
    },
};
