import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { infoBarForm } from "./form.ts";
import { InfoBarStorage } from "./storage.ts";

const infoBarCommand = new CustomCommandBuilder()
  .setName("infobar")
  .setDescription("Configure action bar info display")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .enum("infobaraction", ["form", "toggle"], true)
  .handler((origin, rawAction) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    const action = typeof rawAction === "string" ? rawAction : "form";

    if (action === "toggle") {
      system.run(() => {
        if (!player.isValid) return;
        const current = InfoBarStorage.get(player);
        const nextEnabled = !current.enabled;
        InfoBarStorage.set(player, { ...current, enabled: nextEnabled });
        if (!nextEnabled) {
          try {
            player.onScreenDisplay.setActionBar("");
          } catch {
            // 無視
          }
        }
        player.sendMessage(
          messageBuilder(`Info bar ${nextEnabled ? "enabled" : "disabled"}.`, "InfoBar"),
        );
      });
      return CustomCommandBuilder.success();
    }

    system.run(() => {
      if (!player.isValid) return;
      void infoBarForm(player);
    });
    return CustomCommandBuilder.success();
  });

CustomCommandManager.register(infoBarCommand);
