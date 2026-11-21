// @ts-check

import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../core/CustomCommandManager/main";
import { showTestActionFormData } from "./oldui/actionFormData";

new CustomCommandBuilder()
    .setName('test')
    .setDescription('none')
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .handler((origin) => {
        if (origin.sourceEntity instanceof Player) {
            const player = origin.sourceEntity
            system.run(() => {
                showTestActionFormData(player)
            })
        }
    })
    .register()
