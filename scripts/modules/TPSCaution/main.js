// @ts-check

import { world } from '@minecraft/server'
import { getTPS } from '../../utils/getTPS.js'
import { TPSCautionConfig } from './config'
import { TaskScheduler } from '../../core/Scheduler/main.js'
import { messageBuilder } from '../../utils/logger.js'

const TPS_CATUION_THRESHOLD = TPSCautionConfig.TPS_CATUION_THRESHOLD ?? 15
const TPS_NOTICE_INBTERVAL_MS = TPSCautionConfig.TPS_NOTICE_INBTERVAL_MS ?? 60000

let isTpsLow = false
let lastTPSNoticeTimeStamp = 0

const tpsCaution = () => {
    const currentTPS = getTPS()
    const now = Number(new Date())

    if (currentTPS > TPS_CATUION_THRESHOLD) {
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

    if (now - lastTPSNoticeTimeStamp >= TPS_NOTICE_INBTERVAL_MS) {
        lastTPSNoticeTimeStamp = now
        world.sendMessage(messageBuilder(`TPSが低下しています TPS: ${Math.round(currentTPS)}`))
    }
}

const id = TaskScheduler.register(tpsCaution)