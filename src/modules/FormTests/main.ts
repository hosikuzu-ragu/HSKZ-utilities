import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { showTestCustomForm } from "./ddui/customForm.ts";
import { showTestMessageBox } from "./ddui/messageBox.ts";
import { showTestActionFormData } from "./oldui/actionFormData.ts";
import { showTestMessageForm } from "./oldui/messageFormData.ts";
import { showTestModalForm } from "./oldui/modalFormData.ts";

const testForms = {
  actionFormData: showTestActionFormData,
  messageFormData: showTestMessageForm,
  modalFormData: showTestModalForm,
  customForm: showTestCustomForm,
  messageBox: showTestMessageBox,
};

CustomCommandManager.register(
  new CustomCommandBuilder()
    .setName("test")
    .setDescription("none")
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .enum("formkind", Object.keys(testForms))
    .handler((origin, formkind) => {
      if (origin.sourceEntity instanceof Player) {
        const player = origin.sourceEntity;
        system.run(() => {
          testForms[formkind as keyof typeof testForms](player);
        });
      }
      return undefined;
    }),
);
