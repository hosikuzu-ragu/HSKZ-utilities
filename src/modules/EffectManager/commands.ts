import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../shared/core/CustomCommandManager/index.ts";
import {
    DEFAULT_AMPLIFIER,
    EFFECT_IDS,
    isValidAmplifier,
    MAX_AMPLIFIER,
    MIN_AMPLIFIER,
    normalizeEffectId,
} from "./config.ts";
import { effectManagerForm } from "./form.ts";
import { EffectManager } from "./manager.ts";
import { EffectStorage } from "./storage.ts";
import type { EffectSetting } from "./types.ts";

new CustomCommandBuilder()
    .setName("effectmanager")
    .setDescription("Manage persistent player effects")
    .setPermissionLevel(CommandPermissionLevel.Any)
    .enum("effectid", EFFECT_IDS, true)
    .boolean("enable", true)
    .integer("amplifier", true)
    .handler((origin, rawEffectId, rawEnable, rawAmplifier) => {
        if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure("This command can only be executed by a player.");
        }
        const player = origin.sourceEntity;

        if (rawEffectId === undefined) {
            system.run(() => {
                if (!player.isValid) return;
                void effectManagerForm(player);
            });
            return CustomCommandBuilder.success();
        }

        const effectId = typeof rawEffectId === "string" ? normalizeEffectId(rawEffectId) : undefined;
        if (!effectId) {
            return CustomCommandBuilder.failure(`Unknown effect id: ${String(rawEffectId)}`);
        }

        if (rawEnable === undefined && rawAmplifier === undefined) {
            const current = EffectStorage.get(player, effectId);
            const enabled = current?.enable ?? false;
            const amp = current?.amplifier ?? DEFAULT_AMPLIFIER;
            return CustomCommandBuilder.success(`${effectId}: enable=${enabled}, amplifier=${amp}`);
        }

        if (rawAmplifier !== undefined && !isValidAmplifier(rawAmplifier)) {
            return CustomCommandBuilder.failure(
                `amplifier must be an integer between ${MIN_AMPLIFIER} and ${MAX_AMPLIFIER}.`,
            );
        }

        const prev = EffectStorage.get(player, effectId);
        const nextSetting: EffectSetting = {
            enable: typeof rawEnable === "boolean" ? rawEnable : (prev?.enable ?? true),
            amplifier: rawAmplifier !== undefined ? rawAmplifier : (prev?.amplifier ?? DEFAULT_AMPLIFIER),
        };

        system.run(() => {
            if (!player.isValid) return;
            EffectStorage.set(player, effectId, nextSetting);
            EffectManager.applySingle(player, effectId, nextSetting, true);
        });

        return CustomCommandBuilder.success(
            `${effectId}: enable=${nextSetting.enable}, amplifier=${nextSetting.amplifier}`,
        );
    })
    .register();
