// @ts-check

import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../core/CustomCommandManager/main";
import { showTestActionFormData } from "./oldui/actionFormData";
import { showTestMessageForm } from "./oldui/messageFormData";
import { showTestModalForm } from "./oldui/modalFormData";
import { showTestCustomForm } from "./ddui/customForm";
import { showTestMessageBox } from "./ddui/messageBox";

const testForms = {
  "actionFormData": showTestActionFormData,
  "messageFormData": showTestMessageForm,
  "modalFormData": showTestModalForm,
  "customForm": showTestCustomForm,
  "messageBox": showTestMessageBox
}

new CustomCommandBuilder()
  .setName('test')
  .setDescription('none')
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .enum('formkind', Object.keys(testForms))
  .handler((origin, formkind) => {
    if (origin.sourceEntity instanceof Player) {
      const player = origin.sourceEntity
      system.run(() => {
        //@ts-ignore
        testForms[formkind](player)
      })
    }
  })
  .register()
