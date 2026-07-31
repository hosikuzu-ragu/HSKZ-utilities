// @ts-check

import { system, world } from "@minecraft/server";

// world before event signals
const WorldBeforeEventSignals = {
    chatSend: world.beforeEvents.chatSend,
    effectAdd: world.beforeEvents.effectAdd,
    entityHeal: world.beforeEvents.entityHeal,
    entityHurt: world.beforeEvents.entityHurt,
    entityItemPickup: world.beforeEvents.entityItemPickup,
    entityRemove: world.beforeEvents.entityRemove,
    explosion: world.beforeEvents.explosion,
    itemUse: world.beforeEvents.itemUse,
    playerBreakBlock: world.beforeEvents.playerBreakBlock,
    playerGamemodeChange: world.beforeEvents.playerGameModeChange,
    playerInteractWithBlock: world.beforeEvents.playerInteractWithBlock,
    playerInteractWithEntity: world.beforeEvents.playerInteractWithEntity,
    playerLeave: world.beforeEvents.playerLeave,
    playerPlaceBlock: world.beforeEvents.playerPlaceBlock,
    weatherChange: world.beforeEvents.weatherChange,
}

// world after event signals
const WorldAfterEventSignals = {

}

// system before event signals
const SystemBeforeEventSignals = {
    shutdown: system.beforeEvents.shutdown,
    startup: system.beforeEvents.startup,
    watchdogTerminate: system.beforeEvents.watchdogTerminate
}

// system after events
const SystemAfterEventSignals = {
    scriptEventReceive: system.afterEvents.scriptEventReceive
}