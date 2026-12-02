//@ts-check

import { Player } from "@minecraft/server";
import { MessageBox } from "@minecraft/server-ui";

/**
 * @param {Player} player 
 */
export const showTestMessageBox = async (player) => {
    const form = new MessageBox(player, 'title', { showHorizontalButtons: true })
        .body('body')
        .button1('button1')
        .button2('button2')
        .button1WithOptions('button1withOptions')
        .button2WithOptions('button2withOptions')
        .button3WithOptions('button3withOptions')

    const res = await form.show()
    player.sendMessage([
        `closeReason: ${res.closeReason}`,
        `selection: ${res.selection}`,
    ].join('\n'))

}