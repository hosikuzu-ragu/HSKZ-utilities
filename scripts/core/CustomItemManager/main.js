// @ts-check

/**
 * HSKZCustomItemManager v1.0.0
 * this is CustomItemManager For minecraft bedrock scriptAPI
 * v 1.0.0
 * last modified20261115
 */

import { CommandPermissionLevel, EntityComponentTypes, ItemStack, ItemUseBeforeEvent, Player, PlayerBreakBlockAfterEvent, PlayerBreakBlockBeforeEvent, PlayerInteractWithBlockBeforeEvent, PlayerSwingStartAfterEvent, system } from "@minecraft/server"
import { CustomCommandBuilder } from "../CustomCommandManager/main.js"
import { eventManager } from "../EventManager/main.js"

/**
 * @template TEvent
 * @typedef {{
 *   subscribe: (callback: (event: TEvent) => void) => void,
 *   getItem: (event: TEvent) => ItemStack | undefined,
 *   getPlayer: (event: TEvent) => Player | undefined,
 * }} EventDefinition
 */

/**
 * @template TEvent
 * @param {(callback: (event: TEvent) => void) => void} subscribe
 * @param {(event: TEvent) => ItemStack | undefined} getItem
 * @param {(event: TEvent) => Player | undefined} getPlayer
 * @returns {EventDefinition<TEvent>}
 */
const defineEvent = (subscribe, getItem, getPlayer) => {
    return { subscribe, getItem, getPlayer }
}

const eventDefinitions = {
    playerBreakBlockBefore: defineEvent(
        callback =>
            eventManager.worldBeforeEvent.on("playerBreakBlock", callback),
        (/**@type {PlayerBreakBlockBeforeEvent} */
            event) => event.itemStack,
        (/**@type {PlayerBreakBlockBeforeEvent} */
            event) => event.player,
    ),
    playerInteractWithBlockBefore: defineEvent(
        callback =>
            eventManager.worldBeforeEvent.on("playerInteractWithBlock", callback),
        (/**@type {PlayerInteractWithBlockBeforeEvent} */
            event) => event.itemStack,
        (/**@type {PlayerInteractWithBlockBeforeEvent} */
            event) => event.player,
    ),
    itemUseBefore: defineEvent(
        callback =>
            eventManager.worldBeforeEvent.on("itemUse", callback),
        (/**@type {ItemUseBeforeEvent} */
            event) => event.itemStack,
        (/**@type {ItemUseBeforeEvent} */
            event) => event.source,
    ),
    playerBreakBlockAfter: defineEvent(
        callback =>
            eventManager.worldAfterEvent.on("playerBreakBlock", callback),
        (/**@type {PlayerBreakBlockAfterEvent} */
            event) => event.itemStackBeforeBreak,
        (/**@type {PlayerBreakBlockAfterEvent} */
            event) => event.player,
    ),
    playerSwingStartAfter: defineEvent(
        callback =>
            eventManager.worldAfterEvent.on("playerSwingStart", callback),
        (/**@type {PlayerSwingStartAfterEvent} */
            event) => event.heldItemStack,
        (/**@type {PlayerSwingStartAfterEvent} */
            event) => event.player
    )
}

class CustomItemBuilder {
    /** @type {string} */
    name
    /** @type {() => ItemStack} */
    itemStackGetter
    /** @type {import("./types").CustomItemPermissionLevel} */
    permissionLevel = CommandPermissionLevel.Any
    /** @type {boolean} */
    #registered = false
    /** @type {boolean} */
    #hasHandler = false

    /** 
     * @param {string} name 
     * @param {() => ItemStack} itemStackGetter
     */
    constructor(name, itemStackGetter) {
        this.name = name
        this.itemStackGetter = () => {
            const itemStack = itemStackGetter()
            itemStack.nameTag = `§6${this.name}`
            const lores = itemStack.getLore()
            lores.unshift(`${name}`)
            itemStack.setLore(lores)
            return itemStack
        }
        return this
    }
    /** @param {import("./types").CustomItemPermissionLevel} permissionLevel */
    setPermissionLevel(permissionLevel) {
        this.permissionLevel = permissionLevel
        return this
    }
    register() {
        new CustomCommandBuilder()
            .setName(`customitem.${this.name}`)
            .setDescription(`give ${this.name}`)
            .setPermissionLevel(this.permissionLevel)
            .handler((origin) => {
                if (origin.sourceEntity instanceof Player) {
                    const player = origin.sourceEntity
                    system.run(() => {
                        this.give(player)
                    })
                }
            })
            .register()

        this.eventLoaders.forEach(l => l())
        this.#registered = true
    }

    // === methods ===
    /** @param {ItemStack | undefined} itemStack */
    is(itemStack) {
        if (itemStack && this.#registered) {
            return itemStack.getLore()[0] === `${this.name}`
        }
    }
    /** @param {Player} player */
    give(player) {
        if (this.itemStackGetter() !== null) {
            player.getComponent(EntityComponentTypes.Inventory)?.container.addItem(
                this.itemStackGetter().clone()
            )
        }
    }

    // === handler ===
    /**
     * @type {(() => void)[]}
     */
    eventLoaders = []
    /**
     * @template {keyof typeof eventDefinitions} K
     * @param {K} eventName
     * @param {Parameters<(typeof eventDefinitions)[K]["subscribe"]>[0]} handler
     */
    addEventHandler(eventName, handler) {
        if (!this.#hasHandler) this.#hasHandler = true

        this.eventLoaders.push(() => {
            const definition = eventDefinitions[eventName]
            definition.subscribe(event => {
                // @ts-ignore
                const item = definition.getItem(event)
                // @ts-ignore
                const player = definition.getPlayer(event)
                if (!item || !this.is(item)) return
                if (!(player instanceof Player) || player.commandPermissionLevel < this.permissionLevel) return
                // @ts-ignore
                handler(event)
            })
        })
        return this
    }
}

export { CustomItemBuilder }