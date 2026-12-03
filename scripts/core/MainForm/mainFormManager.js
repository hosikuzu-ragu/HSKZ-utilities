// @ts-check

import { Player } from "@minecraft/server"
import { CustomForm } from "@minecraft/server-ui"

export class MainFormManager {
    /**
     * @type {Set<import("./types").MainFormFormData>}
     */
    forms = new Set()

    constructor() { }

    /**
     * @param {import("./types").MainFormFormData} mainFormFormData 
     */
    register(mainFormFormData) {
        this.forms.add(mainFormFormData)
        return {
            unregister: () => {
                this.forms.delete(mainFormFormData)
            },
            disable: () => {
                mainFormFormData.active = false
            },
            enable: () => {
                mainFormFormData.active = true
            }
        }
    }

    /**
     * @param {Player} player 
     */
    async showMainFrom(player) {
        const form = new CustomForm(player, 'main form')
        this.forms.forEach(formData => {
            if (player.commandPermissionLevel >= formData.requiredPermissionLevel) {
                form.button(formData.title, () => {
                    formData.callback(player)
                }, { disabled: !formData.active })
            }
        });
        form.show()
    }
}