// @ts-check

import { CommandPermissionLevel, Player } from "@minecraft/server";

/**
 * @typedef MainFormFormData
 * @property {string} title
 * @property {CommandPermissionLevel} requiredPermissionLevel
 * @property {(arg0: Player)=>Promise<void>} callback
 * @property {boolean} active
 */

export { }