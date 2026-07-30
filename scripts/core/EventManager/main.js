// @ts-check

import { system, world } from "@minecraft/server"

/**
 * @template {object} T
 */
class EventRegistry {
    id = 0
    constructor() {
        /**
         * @type {Map<keyof T, any[]>}
         */
        this.events = new Map()
    }

    /**
     * @template {keyof T} K
     * @param {K} eventName 
     * @param {(event : T[K]) => void} callback 
     * @param {{priority?: number}} options 
     */
    on(eventName, callback, options = {}) {
        const handler = {
            id: ++this.id,
            priority: options.priority ?? 0,
            callback
        }

        let list = this.events.get(eventName)

        if (!list) {
            list = []
            this.events.set(eventName, list)
        }

        list.push(handler)
        list.sort((a, b) => b.priority - a.priority)

        return handler.id
    }

    /**
     * @template {keyof T} K
     * @param {K} eventName 
     * @param {T[K]} event 
     */
    emit(eventName, event) {
        const list = this.events.get(eventName);

        if (!list) return;

        for (const handler of list) {
            try {
                handler.callback(event);
            } catch (e) {
                console.error(e);
            }
        }

    }
}

/**
 * @type {EventRegistry<import("./types").WorldBeforeEventMap>}
 */
const worldBeforeEvent = new EventRegistry()
for (const event of Object.keys(world.beforeEvents)) {
    // @ts-ignore
    const signal = world.beforeEvents[event];

    if (!signal?.subscribe) continue;

    // @ts-ignore
    signal.subscribe(ev => {
        // @ts-ignore
        worldBeforeEvent.emit(event, ev);
    });
}

/**
 * @type {EventRegistry<import("./types").WorldAfterEventMap>}
 */
const worldAfterEvent = new EventRegistry()
for (const event of Object.keys(world.afterEvents)) {
    console.log(event)
    // @ts-ignore
    const signal = world.afterEvents[event];
    console.log(signal)

    if (!signal?.subscribe) continue;

    // @ts-ignore
    signal.subscribe(ev => {
        // @ts-ignore
        worldAfterEvent.emit(event, ev);
        world.sendMessage(event)
    });
}

/**
 * @type {EventRegistry<import("./types").SystemBeforeEventMap>}
 */
const systemBeforeEvent = new EventRegistry()
for (const event of Object.keys(system.beforeEvents)) {
    // @ts-ignore
    const signal = system.beforeEvents[event];

    if (!signal?.subscribe) continue;

    // @ts-ignore
    signal.subscribe(ev => {
        // @ts-ignore
        systemBeforeEvent.emit(event, ev);
    });
}

/**
 * @type {EventRegistry<import("./types").SystemAfterEventMap>}
 */
const systemAfterEvent = new EventRegistry()
for (const event of Object.keys(system.afterEvents)) {
    // @ts-ignore
    const signal = system.afterEvents[event];

    if (!signal?.subscribe) continue;

    // @ts-ignore
    signal.subscribe(ev => {
        // @ts-ignore
        systemAfterEvent.emit(event, ev);
    });
}

export const eventManager = {
    worldBeforeEvent,
    worldAfterEvent,
    systemBeforeEvent,
    systemAfterEvent
}
