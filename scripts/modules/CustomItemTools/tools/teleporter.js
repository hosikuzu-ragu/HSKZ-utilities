// @ts-check

import { EntityComponentTypes, EquipmentSlot, ItemStack, Player, system } from "@minecraft/server"
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.js"
import { vec3utils } from "../../../utils/Math/vec3utils.js"

/**
 * @param {Player} player 
 */
const unstuck = (player) => {
    try {
        const topBlock = player.dimension.getBlockAbove(player.location, { maxDistance: 1 })
        const bottomBlock = player.dimension.getBlock(player.location)

        if (topBlock?.isSolid) {
            player.teleport(vec3utils.add(player.location, vec3utils.multiplyScalar(vec3utils.UP, 2)))
            return
        } else if (bottomBlock?.isSolid) {
            player.teleport(vec3utils.add(player.location, vec3utils.UP))
            return
        }
    } catch (e) {
        return
    }
}
const teleporter = new CustomItemBuilder('teleporter', () => new ItemStack('minecraft:compass'))
    .addEventHandler("itemUseBefore", (ev) => {
        ev.cancel = true;
        const player = ev.source;

        let step = 0;
        const maxSteps = 200;

        const move = () => {
            if (step >= maxSteps || !teleporter.is(player.getComponent(EntityComponentTypes.Equippable)?.getEquipment(EquipmentSlot.Mainhand))) {
                return false
            }

            try {
                const blockRaycastHit = player.getBlockFromViewDirection({ maxDistance: 3 });
                if (blockRaycastHit?.block) {
                    return false
                }
            } catch (e) {
                return false
            }

            const pL = player.location;
            const rL = player.getViewDirection();
            const toLocation = vec3utils.add(pL, rL);

            player.teleport(toLocation, { dimension: player.dimension, checkForBlocks: true });
            step++;
            return true
        }

        system.run(() => {
            let flag = true
            while (flag) {
                flag = move()
            }
            system.run(() => {
                unstuck(player)
            })
        })
    })
teleporter.register()