// @ts-check

import { CommandPermissionLevel, CustomCommandStatus, Player } from "@minecraft/server"
import { CustomCommandBuilder } from "../../core/CustomCommandManager/main"

new CustomCommandBuilder()
    .details(
        {
            name: 'flyspeed',
            description: 'change fly speed',
            permissionLevel: CommandPermissionLevel.Any
        }
    )
    .integer('speed')
    .handler(
        (origin, flyspeed) => {
            if (origin.sourceEntity instanceof Player) {
                const player = origin.sourceEntity
                player.setDynamicProperty('flyspeed', flyspeed)
                return { message: `set flyspeed to ${flyspeed ? flyspeed : 'default'}`, status: CustomCommandStatus.Success }
            }
        }
    )
    .register()