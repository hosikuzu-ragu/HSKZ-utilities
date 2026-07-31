// @ts-check

import { world } from '@minecraft/server'
import { getTPS, initTPSMonitor } from '../../utils/getTPS.js'
import { TPSCautionConfig } from './config.js'
import { TaskScheduler } from '../../core/Scheduler/main.js'
import { messageBuilder } from '../../utils/logger.js'

const TPS_CAUTION_THRESHOLD = TPSCautionConfig.TPS_CAUTION_THRESHOLD ?? 15
const TPS_NOTICE_INTERVAL_MS = TPSCautionConfig.TPS_NOTICE_INTERVAL_MS ?? 60000

let isTpsLow = false
let lastTPSNoticeTimeStamp = 0

const tpsCaution = () => {
    const currentTPS = getTPS()
    const now = Date.now()

    if (currentTPS > TPS_CAUTION_THRESHOLD) {
        if (isTpsLow) {
            isTpsLow = false
            lastTPSNoticeTimeStamp = 0
            world.sendMessage(messageBuilder('TPSが回復しました'))
        }
        return
    }

    if (!isTpsLow) {
        isTpsLow = true
        lastTPSNoticeTimeStamp = now
        world.sendMessage(messageBuilder(`TPSが低下しています TPS: ${Math.round(currentTPS)}`))
        return
    }

    if (now - lastTPSNoticeTimeStamp >= TPS_NOTICE_INTERVAL_MS) {
        lastTPSNoticeTimeStamp = now
        world.sendMessage(messageBuilder(`TPSが低下しています TPS: ${Math.round(currentTPS)}`))
    }
}

initTPSMonitor()
TaskScheduler.register(tpsCaution)