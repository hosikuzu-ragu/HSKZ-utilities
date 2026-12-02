//@ts-check

import { Player } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";

/**
 * @param {Player} player 
 */
export const showTestModalForm = async (player) => {
    const form = new ModalFormData()
        .title('title')
        .divider()
        .dropdown('dropdown', ['items1', 'items2'])
        .header('header')
        .label('label')
        .slider('slider', 0, 100)
        .textField('textField', 'placeholderText')
        .toggle('toggle')
        .submitButton('submitButton')

    const res = await form.show(player)

    player.sendMessage([
        `canceletionReason: ${res.cancelationReason}`,
        `canceled: ${res.canceled}`,
        `formValues: ${res.formValues?.join(', ')}`,
    ].join('\n'))
}