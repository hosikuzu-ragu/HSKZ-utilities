// @ts-check

import { DebugBox, debugDrawer, DebugLine, DebugShape } from "@minecraft/debug-utilities"
import { ButtonState, EntitySwingSource, InputButton, ItemStack, Player } from "@minecraft/server"
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.js"
import { vec3utils } from "../../../utils/Math/vec3utils.js"
import { messageBuilder } from "../../../utils/logger.js"

/**
 * @typedef {"box" | "line" | "both"} MarkerMode
 */

class MarkerData {
    /**@type {MarkerMode} */
    mode = "both"
    /**@type {DebugShape[]} */
    boxes = []
    /**@type {import("@minecraft/server").Vector3 | null} */
    previousLocation = null
    /**@type {DebugShape | null} */
    previousBox = null
    /**@type {DebugShape[]} */
    lines = []
    constructor() { }

    /**@param {import("@minecraft/server").Vector3} location */
    setPrevious(location) {
        this.previousLocation = location
        const previousBox = new DebugBox(location)
        previousBox.color = { red: 1, green: 0, blue: 1, alpha: 1 }
        previousBox.scale = 1.01
        debugDrawer.addShape(previousBox)
        previousBox.timeLeft = 5
        if (this.previousBox) this.previousBox.remove()
        this.previousBox = previousBox
    }
}
/**
 * @type {WeakMap<Player, MarkerData>}
 */
const cache = new WeakMap()

/**
 * @param {Player} player
 */
const getData = (player) => {
    let data = cache.get(player)
    if (!data) {
        data = new MarkerData()
        cache.set(player, data)
    }
    return data
}

/**
 * @param {Player} player
 * @param {import("@minecraft/server").Vector3} location
 */
const drawBox = (player, location) => {
    const data = getData(player)
    const inlineBox = new DebugBox({ dimension: player.dimension, ...location })
    inlineBox.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 }
    inlineBox.scale = 0.99
    debugDrawer.addShape(inlineBox)
    data.boxes.push(inlineBox)
    const outlineBox = new DebugBox({ dimension: player.dimension, ...location })
    outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 }
    outlineBox.scale = 1.01
    debugDrawer.addShape(outlineBox)
    data.boxes.push(outlineBox)
}

/**
 * @param {Player} player
 * @param {import("@minecraft/server").Vector3} location
 */
const drawLine = (player, location) => {
    const data = getData(player)
    if (!data.previousLocation) {
        data.previousLocation = location
        return
    }
    const line = new DebugLine({ dimension: player.dimension, ...data.previousLocation }, { ...location })
    line.color = { red: 1, green: 1, blue: 1, alpha: 1 }
    debugDrawer.addShape(line)
    data.lines.push(line)
    data.setPrevious(location)
}

const marker = new CustomItemBuilder("marker", () => new ItemStack('minecraft:redstone_torch'))
    .addEventHandler('playerInteractWithBlockBefore', (ev) => {
        ev.cancel = true
        const player = ev.player
        const data = getData(player)
        const location = vec3utils.addScalar(ev.block.location, 0.5)
        if (data.mode === "both") {
            drawBox(player, location)
            drawLine(player, location)
        } else if (data.mode === "box") {
            drawBox(player, location)
        } else if (data.mode === "line") {
            drawLine(player, location)
        }
    })
    .addEventHandler('playerBreakBlockBefore', (ev) => {
        ev.cancel = true
        const player = ev.player
        const data = getData(player)
        const location = vec3utils.addScalar(ev.block.location, 0.5)
        data.setPrevious(location)
        if (data.mode === "both" || data.mode === "box") {
            drawBox(player, location)
        }
    })
    .addEventHandler('itemUseBefore', (ev) => {
        ev.cancel = true
        const player = ev.source
        const data = getData(player)
        if (player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed) {
            const shapes = [...data.boxes, ...data.lines]
            shapes.forEach(s => {
                s.remove()
            })
            cache.delete(player)
            player.sendMessage(messageBuilder('deleted', 'marker'))
        }
    })
    .addEventHandler('playerSwingStartAfter', (ev) => {
        const player = ev.player
        if (ev.swingSource === EntitySwingSource.Attack && player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed) {
            const data = getData(player)
            const currentMode = data.mode
            /**@type {MarkerMode} */
            let nextMode = "both"
            switch (currentMode) {
                case "both":
                    nextMode = "box"
                    break
                case "box":
                    nextMode = "line"
                    break
                case "line":
                    nextMode = "both"
                    break
            }
            data.mode = nextMode
            player.sendMessage(messageBuilder(`${currentMode} => ${nextMode}`, 'marker'))
        }
    })
marker.register()
