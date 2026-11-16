// @ts-check

import { ItemStack, system } from "@minecraft/server";
import { CustomItemBuilder } from "../../../core/CustomItemManager/main";

const ironDoorUnlocker = new CustomItemBuilder('ironDoorUnlocker', () => new ItemStack('minecraft:tripwire_hook'))
    .addEventHandler("playerInteractWithBlockBefore", (ev) => {
        if (!ev.isFirstEvent) return
        let { block } = ev
        if (["minecraft:iron_door", "minecraft:iron_trapdoor"].includes(block.typeId)) {
            if (block.permutation.getState('upper_block_bit')) {
                // @ts-ignore
                block = block.dimension.getBlock({ x: block.location.x, y: block.location.y - 1, z: block.location.z })
            }
            const updated = block.permutation.withState('open_bit', !block.permutation.getState('open_bit'))
            system.run(() => {
                block.setPermutation(updated)
            })
        }
    })
    .register()