// @ts-check

import { CommandPermissionLevel, CustomCommandStatus, Player } from "@minecraft/server"
import { CustomCommandBuilder } from "../../core/CustomCommandManager/main"
import { setFlySpeed } from "./dp"

new CustomCommandBuilder()
    .setName('flyspeed')
    .setDescription('change fly speed')
    .setPermissionLevel(CommandPermissionLevel.Any)
    .integer('speed')
    .handler(
        (origin, flyspeed) => {
            if (origin.sourceEntity instanceof Player) {
                const player = origin.sourceEntity
                setFlySpeed(player, flyspeed)
                return CustomCommandBuilder.success(`set flyspeed to ${flyspeed || 'default'}`)
            }
        }
    )
    .register()