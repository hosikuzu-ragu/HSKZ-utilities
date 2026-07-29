import globalConfig from "../globalConfig/globalConfig"

// @ts-check
export const LOG_PREFIX = globalConfig.logPrefix

export const Logger = {
    /** @param {any} args */
    info: (...args) => {
        console.log(LOG_PREFIX, ...args)
    },
    /** @param {any} args */
    warn: (...args) => {
        console.warn(LOG_PREFIX, ...args)
    },
    /** @param {any} args */
    error: (...args) => {
        console.error(LOG_PREFIX, ...args)
    },
}

/**
 * @param {string} content 
 * @param {string} [sender="SYSTEM"] 
 */
export const messageBuilder = (content, sender = "SYSTEM") => {
    return `§e${sender} §f| §r${content}`
}