// @ts-check

import { ItemStack } from "@minecraft/server"
import { CustomItemBuilder } from "../../../core/CustomItemManager/main"
import { messageBuilder } from "../../../utils/logger"

const blockStateChecker = new CustomItemBuilder(
    'blockStateChecker',
    () => new ItemStack("minecraft:stick")
)
    .addEventHandler("playerInteractWithBlockBefore", (ev) => {
        ev.cancel = true
        if (!ev.isFirstEvent) return
        const element = []
        element.push(`${ev.block.typeId} | ${Object.values(ev.block.location)}`)
        element.push(JSON.stringify(ev.block.permutation.getAllStates(), null, 1))
        ev.player.sendMessage(messageBuilder(element.join('\n'), blockStateChecker.name))
    })
blockStateChecker.register()