import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { moderationForm } from "./form.ts";

new CustomCommandBuilder()
  .setName("moderation")
  .setDescription("Manage player bans")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    system.run(() => {
      if (!player.isValid) return;
      void moderationForm(player);
    });
    return CustomCommandBuilder.success();
  })
  .register();
