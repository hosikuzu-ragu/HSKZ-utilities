// @ts-check

import { system } from '@minecraft/server'

/** @type {Array<number>} */
const deltaTimes = []
/** @type {number | undefined} */
let lastTickAt
let initialized = false

/**
 * TPS計測を初期化する。複数回呼んでも安全。
 */
export function initTPSMonitor() {
    if (initialized) return
    initialized = true

    system.runInterval(() => {
        if (!lastTickAt) {
            lastTickAt = Date.now()
            return
        }
        const now = Date.now()
        const delta = now - lastTickAt
        if (deltaTimes.length > 20) deltaTimes.shift()
        deltaTimes.push(delta)
        lastTickAt = now
    })
}

/**
 * 現在のTPSを取得する
 * @returns {number}
 */
export function getTPS() {
    if (deltaTimes.length === 0) return 20
    const ticks = deltaTimes.map(d => 1000 / d)
    const tps = ticks.reduce((a, b) => a + b, 0) / ticks.length
    return Math.min(tps, 20)
}
