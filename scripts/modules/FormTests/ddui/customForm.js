// @ts-check

import { Player } from "@minecraft/server";
import { CustomForm, ObservableBoolean, ObservableNumber, ObservableString } from "@minecraft/server-ui";

/**
 * @param {Player} player 
 */
export const showTestCustomForm = async (player) => {
    const form = new CustomForm(player, 'title')
        .button('button', () => { player.sendMessage('button clicked') })
        .closeButton()
        .divider()
        .dropdown('dropdown', new ObservableNumber(1, { clientWritable: true }), [{
            description: 'description',
            label: 'label',
            value: 0
        }])
        .header('header')
        .label('label')
        .multiButtonRow([{
            label: 'label',
            onClick: () => { player.sendMessage('buttonClicked') },
        }])
        .slider('slider', new ObservableNumber(1, { clientWritable: true }), 0, 100)
        .spacer()
        .textField('textField', new ObservableString('string', { clientWritable: true }))
        .toggle('toggle', new ObservableBoolean(true, { clientWritable: true }))

    const closedReason = await form.show()
    player.sendMessage([
        `closedReason: ${closedReason}`
    ].join('\n'))
}