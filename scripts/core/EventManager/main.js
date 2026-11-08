// @ts-check

import { EventSignals } from "./signals.js"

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

    /**
     * @param {number} handlerId
     */
    off(handlerId) {
        for (const list of this.events.values()) {
            const index = list.findIndex(h => h.id === handlerId)
            if (index !== -1) {
                list.splice(index, 1)
                return
            }
        }
    }
}

/**
 * @type {EventRegistry<import("./types.js").WorldBeforeEventMap>}
 */
const worldBeforeEvent = new EventRegistry()
for (const [name, signal] of Object.entries(EventSignals.WorldBeforeEventSignals)) {
    if (!signal) {
        console.error(`${name} is undefined`)
        continue
    }
    signal.subscribe((event) => worldBeforeEvent.emit(
        // @ts-ignore
        name,
        event
    ))
}

/**
 * @type {EventRegistry<import("./types.js").WorldAfterEventMap>}
 */
const worldAfterEvent = new EventRegistry()
for (const [name, signal] of Object.entries(EventSignals.WorldAfterEventSignals)) {
    if (!signal) {
        console.error(`${name} is undefined`)
        continue
    }
    signal.subscribe((event) => worldAfterEvent.emit(
        // @ts-ignore
        name,
        event
    ))
}

/**
 * @type {EventRegistry<import("./types.js").SystemBeforeEventMap>}
 */
const systemBeforeEvent = new EventRegistry()
for (const [name, signal] of Object.entries(EventSignals.SystemBeforeEventSignals)) {
    if (!signal) {
        console.error(`${name} is undefined`)
        continue
    }
    signal.subscribe((event) => systemBeforeEvent.emit(
        // @ts-ignore
        name,
        event
    ))
}

/**
 * @type {EventRegistry<import("./types.js").SystemAfterEventMap>}
 */
const systemAfterEvent = new EventRegistry()
for (const [name, signal] of Object.entries(EventSignals.SystemAfterEventSignals)) {
    if (!signal) {
        console.error(`${name} is undefined`)
        continue
    }
    signal.subscribe((event) => systemAfterEvent.emit(
        // @ts-ignore
        name,
        event
    ))
}

export const eventManager = {
    worldBeforeEvent,
    worldAfterEvent,
    systemBeforeEvent,
    systemAfterEvent
}
