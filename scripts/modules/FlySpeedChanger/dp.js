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
 * @param {Number | undefined} [number=undefined] 
 */
const setFlySpeed = (player, number = undefined) => {
    let fixed = undefined
    fixed = Math.min(Math.max(Number(number), 0), 16)
    fixed = isNaN(fixed) ? undefined : fixed
    player.setDynamicProperty(DPKEY, fixed)
    return fixed
}

export {
    getFlySpeed,
    setFlySpeed
}