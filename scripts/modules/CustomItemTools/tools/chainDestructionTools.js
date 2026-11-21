// @ts-check

import { CommandPermissionLevel, EntityComponentTypes, EquipmentSlot, ItemStack, ItemUseBeforeEvent, Player, system, world } from '@minecraft/server';
import { CustomItemBuilder } from '../../../core/CustomItemManager/main';
import { messageBuilder } from '../../../utils/logger';
import { vec3utils } from '../../../utils/Math/vec3utils';

/**
 * @param {import('@minecraft/server').PlayerBreakBlockAfterEvent} ev - プレイヤーがブロックを破壊した後のイベントオブジェクト。
 * @param {string[] | null} allowedBlockTypeIds - 連鎖破壊の対象となるブロックIDの配列。 nullを指定すると無制限
 * @param {CustomItemBuilder} customItem - この機能を発動させるために使用されるべき特定のItemUtilityインスタンス。
 * @param {number | null} [maxDistance=16] - 連鎖して破壊するブロックの最大数。最初のブロックは含みません。nullを指定すると無制限
 */
const chainDestruction = (ev, allowedBlockTypeIds, customItem, maxDistance = 16) => {
    const blockTypeId = ev.brokenBlockPermutation.type.id;
    const playerItem = ev.player.getComponent(EntityComponentTypes.Equippable)?.getEquipment(EquipmentSlot.Mainhand)
    if (!playerItem
        || !customItem.is(playerItem)
        || (!allowedBlockTypeIds?.includes(blockTypeId) && allowedBlockTypeIds !== null)
    ) return
    const dimension = ev.block.dimension
    /** @type {number} */
    let jobId

    const targets = new Set()
    const firstLocation = ev.block.location
    /**
     * @param {ItemUseBeforeEvent} interruptEv 
     */
    const interrupt = (interruptEv) => {
        if (interruptEv.source instanceof Player) {
            const tempInterrupter = interruptEv.source
            if (tempInterrupter.id === ev.player.id) {
                if (jobId !== undefined) {
                    system.clearJob(jobId)
                    system.run(() => {
                        tempInterrupter.sendMessage(messageBuilder('interrupted', customItem.name))
                        world.beforeEvents.itemUse.unsubscribe(interrupt)
                    })
                }
            }
        }
    }
    jobId = system.runJob(
        (function* () {
            world.beforeEvents.itemUse.subscribe(interrupt)
            const blockQueue = [ev.block]

            while (blockQueue.length > 0) {
                const block = blockQueue.shift()
                if (block === undefined) continue
                const locationStr = vec3utils.toString(block.location)
                if (targets.has(locationStr)) continue
                const distance = vec3utils.length(vec3utils.sub(block.location, firstLocation))
                if (distance >= Number(maxDistance) && maxDistance !== null) continue

                block.setType("minecraft:air")
                targets.add(locationStr)

                const nextTargets = []
                for (let i = -1; i <= 1; i++) {
                    for (let j = -1; j <= 1; j++) {
                        for (let k = -1; k <= 1; k++) {
                            nextTargets.push(dimension.getBlock(vec3utils.add(block.location, { x: i, y: j, z: k })),)
                        }
                    }
                }

                for (const nextblock of nextTargets) {
                    if (nextblock?.typeId === blockTypeId) {
                        const nextLocationStr = vec3utils.toString(nextblock.location)
                        if (!targets.has(nextLocationStr)) {
                            blockQueue.push(nextblock)
                        }
                    }
                }
                yield
            }
            ev.player.sendMessage(messageBuilder('finished', customItem.name))
            world.beforeEvents.itemUse.unsubscribe(interrupt)
        })())
};

const superAxe = new CustomItemBuilder('supreAxe', () => {
    const itemStack = new ItemStack('minecraft:stone_axe')
    itemStack.setLore(['右クリックで中断'])
    return itemStack
}).addEventHandler("playerBreakBlockAfter", (ev) => {
    const allowedBlockTypeId = [
        'minecraft:oak_log',
        'minecraft:spruce_log',
        'minecraft:birch_log',
        'minecraft:jungle_log',
        'minecraft:acacia_log',
        'minecraft:dark_oak_log',
        'minecraft:mangrove_log',
        'minecraft:cherry_log',
        'minecraft:pale_oak_log',
        'minecraft:crimson_stem',
        'minecraft:warped_stem',
        'minecraft:oak_leaves',
        'minecraft:spruce_leaves',
        'minecraft:birch_leaves',
        'minecraft:jungle_leaves',
        'minecraft:acacia_leaves',
        'minecraft:dark_oak_leaves',
        'minecraft:mangrove_leaves',
        'minecraft:cherry_leaves',
        'minecraft:pale_oak_leaves',
        'minecraft:azalea_leaves',
        'minecraft:azalea_leaves_flowered',
        'minecraft:nether_wart_block',
        'minecraft:warped_wart_block',
        'minecraft:leaf_litter'
    ];

    chainDestruction(ev, allowedBlockTypeId, superAxe);
})
superAxe.register()

const superPickaxe = new CustomItemBuilder('suprePickaxe', () => {
    const itemStack = new ItemStack('minecraft:stone_pickaxe')
    itemStack.setLore(['右クリックで中断'])
    return itemStack
}).addEventHandler("playerBreakBlockAfter", (ev) => {
    const allowedBlockTypeId = [
        'minecraft:gravel',
        'minecraft:coal_ore',
        'minecraft:deepslate_coal_ore',
        'minecraft:iron_ore',
        'minecraft:deepslate_iron_ore',
        'minecraft:copper_ore',
        'minecraft:deepslate_copper_ore',
        'minecraft:gold_ore',
        'minecraft:deepslate_gold_ore',
        'minecraft:redstone_ore',
        'minecraft:deepslate_redstone_ore',
        'minecraft:emerald_ore',
        'minecraft:deepslate_emerald_ore',
        'minecraft:lapis_ore',
        'minecraft:deepslate_lapis_ore',
        'minecraft:diamond_ore',
        'minecraft:deepslate_diamond_ore',
        'minecraft:nether_gold_ore',
        'minecraft:quartz_ore',
        'minecraft:granite',
        'minecraft:diorite',
        'minecraft:andesite',
        'minecraft:tuff',
        'minecraft:blackstone',
        'minecraft:basalt',
    ];

    chainDestruction(ev, allowedBlockTypeId, superPickaxe);
})
superPickaxe.register()

const hyperPickaxe = new CustomItemBuilder('hyperPickaxe', () => {
    const itemStack = new ItemStack('minecraft:netherte_pickaxe')
    itemStack.setLore(['右クリックで中断'])
    return itemStack
})
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .addEventHandler("playerBreakBlockAfter", (ev) => {
        chainDestruction(ev, null, hyperPickaxe)
    })
hyperPickaxe.register()
