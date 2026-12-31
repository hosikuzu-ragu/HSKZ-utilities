import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { worldBorderForm } from "./form.ts";

new CustomCommandBuilder()
  .setName("worldborder")
  .setDescription("Configure world border settings")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    system.run(() => {
      if (!player.isValid) return;
      void worldBorderForm(player);
    });
    return CustomCommandBuilder.success();
  })
  .register();
