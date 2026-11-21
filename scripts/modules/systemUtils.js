// @ts-check

import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../core/CustomCommandManager/main";

new CustomCommandBuilder()
    .details(
        {
            name: 'currentTick',
            description: 'show currentTick',
            permissionLevel: CommandPermissionLevel.Admin
        }
    )
    .handler((origin) => {
        if (origin.sourceEntity instanceof Player) {
            origin.sourceEntity.sendMessage(`currentTick : ${system.currentTick}`)
        }
    })
    .register()
