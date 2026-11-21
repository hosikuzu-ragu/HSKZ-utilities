// @ts-check

import { GameMode, Player, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui"
import { SpectatingManager } from "./manager";

/**
 * @param {Player} player 
 */
export const spectatingForm = async (player) => {
    const form = new ActionFormData()
        .title('spectating')
        .button('unbind')

    /**@type {Player[]} */
    const playersButton = []
    /**
     * @param {Player} p 
     */
    const setPlayersToButton = (p) => {
        if (p === player) return
        form.button(p.name)
        playersButton.push(p)
    }
    world.getPlayers({ excludeGameModes: [GameMode.Spectator] }).forEach(setPlayersToButton)

    const res = await form.show(player)
    if (res.selection !== undefined) {
        if (res.selection === 0) {
            SpectatingManager.setSpectatingState(player)
            return
        }
        SpectatingManager.setSpectatingState(player, playersButton[res.selection - 1])
    }
}