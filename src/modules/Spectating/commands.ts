import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { registerPlayerFormCommand } from "../../utils/commandHelpers.ts";
import { spectatingForm } from "./form.ts";
import { SpectatingManager } from "./manager.ts";

const setSpectatingCommand = new CustomCommandBuilder()
  .setName("setspectating")
  .setDescription("Lock or unlock spectator camera on a player")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .playerSelector("player", true)
  .handler((origin, selectedPlayers) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player.",
      );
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
        return CustomCommandBuilder.failure("Target cannot be yourself.");
      }
      system.run(() => {
        if (!player.isValid || !targetPlayer.isValid) return;
        SpectatingManager.setSpectatingState(player, targetPlayer);
      });
      return CustomCommandBuilder.success();
    }
    return CustomCommandBuilder.failure("Target player not found.");
  });

CustomCommandManager.register(setSpectatingCommand);

registerPlayerFormCommand({
  name: "spectating",
  description: "Open spectating menu",
  permissionLevel: CommandPermissionLevel.Admin,
  openForm: spectatingForm,
});
