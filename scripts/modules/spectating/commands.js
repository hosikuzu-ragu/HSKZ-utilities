// @ts-check

import { CommandPermissionLevel, CustomCommandStatus, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../core/CustomCommandManager/main.js";
import { SpectatingManager } from "./manager.js";
import { spectatingForm } from "./form.js";

new CustomCommandBuilder()
    .setName('setspectating')
    .setDescription('setspectating')
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .playerSelector('player', true)
    .handler((origin, selectedPlayers) => {
        if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure('this can only be called by the player')
        }
        const player = origin.sourceEntity
        if (selectedPlayers === undefined) {
            system.run(() => { SpectatingManager.setSpectatingState(player) })
            return CustomCommandBuilder.success()
        }
        if (selectedPlayers && selectedPlayers[0] instanceof Player) {
            const targetPlayer = selectedPlayers[0]
            if (player === targetPlayer) {
                return CustomCommandBuilder.failure('the target is oneself')
            }
            system.run(() => { SpectatingManager.setSpectatingState(player, targetPlayer) })
            return CustomCommandBuilder.success()
        }
    })
    .register()

new CustomCommandBuilder()
    .setName('spectating')
    .setDescription('spectating')
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .handler((origin) => {
        if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure('this can only be called by the player')
        }
        const player = origin.sourceEntity
        system.run(() => {
            spectatingForm(player)
        })
    })
    .register()