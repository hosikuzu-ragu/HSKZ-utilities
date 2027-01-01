import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../shared/core/CustomCommandManager/index.ts";
import { getTPS } from "../../utils/getTPS.ts";
import { messageBuilder } from "../../utils/logger.ts";
import { getStandardFormattedDate } from "../../utils/time.ts";

new CustomCommandBuilder()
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
  })
  .register();

new CustomCommandBuilder()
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
  })
  .register();

new CustomCommandBuilder()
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
  })
  .register();
