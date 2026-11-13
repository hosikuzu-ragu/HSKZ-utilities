// @ts-check

import { CommandPermissionLevel, CustomCommandStatus, GameMode, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../core/CustomCommandManager/main.js";
import { SpectatingManager } from "./manager.js";
import { spectatingForm } from "./form.js";

new CustomCommandBuilder()
    .details({
        name: 'setspectating',
        description: 'spectating',
        permissionLevel: CommandPermissionLevel.Admin
    })
    .playerSelector('player', true)
    .handler((origin, selectedPlayers) => {
        if (!(origin.sourceEntity instanceof Player)) {
            return { message: 'this can only be called by the player', status: CustomCommandStatus.Failure }
        }
        const player = origin.sourceEntity
        if (selectedPlayers === undefined) {
            system.run(() => { SpectatingManager.setSpectatingState(player) })
            return { status: CustomCommandStatus.Success }
        }
        if (selectedPlayers && selectedPlayers[0] instanceof Player) {
            const targetPlayer = selectedPlayers[0]
            if (player === targetPlayer) {
                return { message: 'the target is oneself', status: CustomCommandStatus.Failure }
            }
            system.run(() => { SpectatingManager.setSpectatingState(player, targetPlayer) })
            return { status: CustomCommandStatus.Success }
        }
    })
    .register()

new CustomCommandBuilder()
    .details({
        name: 'spectating',
        description: 'spectating',
        permissionLevel: CommandPermissionLevel.Admin
    })
    .handler((origin) => {
        if (!(origin.sourceEntity instanceof Player)) {
            return { message: 'this can only be called by the player', status: CustomCommandStatus.Failure }
        }
        const player = origin.sourceEntity
        system.run(() => {
            spectatingForm(player)
        })
    })
    .register()