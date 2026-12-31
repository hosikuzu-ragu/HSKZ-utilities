import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { timerForm } from "./form.ts";

new CustomCommandBuilder()
  .setName("timer")
  .setDescription("Manage global countdown timer and stopwatch")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    system.run(() => {
      if (!player.isValid) return;
      void timerForm(player);
    });
    return CustomCommandBuilder.success();
  })
  .register();
