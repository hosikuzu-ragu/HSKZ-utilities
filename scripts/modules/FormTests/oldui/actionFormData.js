// @ts-check
import { Player } from "@minecraft/server"
import { ActionFormData, FormCancelationReason } from "@minecraft/server-ui"

/**
 * @param {Player} player 
 */
export const showTestActionFormData = async (player) => {
    const form = new ActionFormData()
        .body('this is body')
        .button('this is button')
        .divider()
        .header('this is header')
        .label('this is label')
        .title('test action form data')

    const res = await form.show(player)

    switch (res.cancelationReason) {
        case FormCancelationReason.UserBusy:
            showTestActionFormData(player)
            break
        case FormCancelationReason.UserClosed:
            break
    }
    return
}