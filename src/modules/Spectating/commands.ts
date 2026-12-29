import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { spectatingForm } from "./form.ts";
import { SpectatingManager } from "./manager.ts";

new CustomCommandBuilder()
  .setName("setspectating")
  .setDescription("setspectating")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .playerSelector("player", true)
  .handler((origin, selectedPlayers) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("this can only be called by the player");
    }
    const player = origin.sourceEntity;
    if (selectedPlayers === undefined) {
      system.run(() => {
        if (!player.isValid) return;
        SpectatingManager.setSpectatingState(player);
      });
      return CustomCommandBuilder.success();
    }
    if (Array.isArray(selectedPlayers) && selectedPlayers[0] instanceof Player) {
      const targetPlayer = selectedPlayers[0];
      if (player === targetPlayer) {
        return CustomCommandBuilder.failure("the target is oneself");
      }
      system.run(() => {
        if (!player.isValid || !targetPlayer.isValid) return;
        SpectatingManager.setSpectatingState(player, targetPlayer);
      });
      return CustomCommandBuilder.success();
    }
    return CustomCommandBuilder.failure("target player not found");
  })
  .register();

new CustomCommandBuilder()
  .setName("spectating")
  .setDescription("spectating")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("this can only be called by the player");
    }
    const player = origin.sourceEntity;
    system.run(() => {
      if (!player.isValid) return;
      void spectatingForm(player);
    });
    return CustomCommandBuilder.success();
  })
  .register();
