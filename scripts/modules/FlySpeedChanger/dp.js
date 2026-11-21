//@ts-check

import { Player } from "@minecraft/server"

const DPKEY = 'flyspeed'

/**
 * @param {Player} player 
 */
const getFlySpeed = (player) => {
    return (Number(player.getDynamicProperty(DPKEY)) ?? 0)
}

/**
 * @param {Player} player 
 * @param {number | undefined} [number=undefined] 
 */
const setFlySpeed = (player, number = undefined) => {
    let fixed = undefined
    if (typeof number === "number" && isFinite(number)) {
        fixed = Math.min(Math.max(number, 0), 16)
    }
    player.setDynamicProperty(DPKEY, fixed || undefined)
    return fixed
}

export {
    getFlySpeed,
    setFlySpeed
}