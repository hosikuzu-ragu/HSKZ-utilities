import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { MainFormManager } from "./mainFormManager.ts";

export const mainFormManger = new MainFormManager();

// WIP: 元の JS でも builder チェーンの最後に .register() が無く、
// このコマンドは登録されない（未稼働）。忠実移植のため補っていない。
// なお、このファイルはパック内のどこからも import されていない。
new CustomCommandBuilder()
  .setName("mainform")
  .setDescription("show mainform")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .handler((origin) => {
    if (origin.sourceEntity instanceof Player) {
      const player = origin.sourceEntity;
      system.run(() => {
        mainFormManger.showMainFrom(player);
      });
    }
  });
