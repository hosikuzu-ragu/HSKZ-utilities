// @ts-check
import { world } from "@minecraft/server";
import { eventManager } from "../core/EventManager/main";
import { Logger, messageBuilder } from "../utils/logger";

console.log(messageBuilder('loaded'))

eventManager.systemBeforeEvent.on('startup', () => {
    Logger.info('startup')
})

eventManager.worldAfterEvent.on('worldLoad', () => {
    Logger.info('world load')
    world.sendMessage(messageBuilder('World Load'))
})

eventManager.worldAfterEvent.on('playerJoin', (ev) => {
    Logger.info('player join', ev.playerName, ev.playerId)
})

eventManager.worldBeforeEvent.on('playerLeave', (ev) => {
    Logger.info('player leave', ev.player.name, ev.player.id)
})

eventManager.systemBeforeEvent.on('watchdogTerminate', (ev) => {
    Logger.info('watchdog terminate', ev.terminateReason)
    world.sendMessage(messageBuilder('watchdog terminate ' + ev.terminateReason))
})

eventManager.systemBeforeEvent.on('shutdown', () => {
    Logger.info('shutdown')
    world.sendMessage(messageBuilder('shutdown'))
})