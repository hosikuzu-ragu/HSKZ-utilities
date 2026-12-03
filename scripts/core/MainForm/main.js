// @ts-check

import { MainFormManager } from "./mainFormManager";
import { CustomCommandBuilder } from "../CustomCommandManager/main.js"
import { CommandPermissionLevel, Player, system } from "@minecraft/server";

export const mainFormManger = new MainFormManager()

new CustomCommandBuilder()
    .setName('mainform')
    .setDescription('show mainform')
    .setPermissionLevel(CommandPermissionLevel.Any)
    .handler(origin => {
        if (origin.sourceEntity instanceof Player) {
            const player = origin.sourceEntity
            system.run(() => {
                mainFormManger.showMainFrom(player)
            })
        }
    })
