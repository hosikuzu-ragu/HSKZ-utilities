import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "@hosikuzu/shared/core/CustomCommandManager";
import { getTPS } from "@hosikuzu/shared/utils/TPS";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";
import { getStandardFormattedDate } from "@hosikuzu/shared/utils/Time";

const currentTickCommand = new CustomCommandBuilder()
  .setName("currenttick")
  .setDescription("Show current world tick")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player.",
      );
    }
    origin.sourceEntity.sendMessage(
      messageBuilder(`Current tick: ${system.currentTick}`, "SystemUtils"),
    );
    return CustomCommandBuilder.success();
  });

const tpsCommand = new CustomCommandBuilder()
  .setName("tps")
  .setDescription("Show current TPS")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player.",
      );
    }
    origin.sourceEntity.sendMessage(
      messageBuilder(`TPS: ${getTPS().toFixed(2)}`, "SystemUtils"),
    );
    return CustomCommandBuilder.success();
  });

const nowCommand = new CustomCommandBuilder()
  .setName("now")
  .setDescription("Show current JST time")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player.",
      );
    }
    origin.sourceEntity.sendMessage(
      messageBuilder(`Current JST: ${getStandardFormattedDate()}`, "SystemUtils"),
    );
    return CustomCommandBuilder.success();
  });

CustomCommandManager.registerAll(currentTickCommand, tpsCommand, nowCommand);
