// @ts-check

import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../core/CustomCommandManager/main";
import { getTPS } from "../utils/getTPS";
import { getStandardFormatedDate } from "../utils/time";

new CustomCommandBuilder()
    .setName('currentTick')
    .setDescription('show currentTick')
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .handler((origin) => {
        if (origin.sourceEntity instanceof Player) {
            origin.sourceEntity.sendMessage(`currentTick : ${system.currentTick}`)
        }
    })
    .register()

new CustomCommandBuilder()
    .setName('tps')
    .setDescription('show current tps')
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .handler((origin) => {
        if (origin.sourceEntity instanceof Player) {
            origin.sourceEntity.sendMessage(`tps: ${getTPS()}`)
        }
    })
    .register()

new CustomCommandBuilder()
    .setName('now')
    .setDescription('show current JST')
    .setPermissionLevel(CommandPermissionLevel.Any)
    .handler((origin) => {
        if (origin.sourceEntity instanceof Player) {
            origin.sourceEntity.sendMessage(`current JST: ${getStandardFormatedDate()}`)
        }
    })
    .register()