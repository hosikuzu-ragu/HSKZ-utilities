import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../shared/core/CustomCommandManager/index.ts";
import { getTPS } from "../../utils/getTPS.ts";
import { getStandardFormattedDate } from "../../utils/time.ts";

new CustomCommandBuilder()
  .setName("currentTick")
  .setDescription("show currentTick")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    origin.sourceEntity.sendMessage(`currentTick : ${system.currentTick}`);
    return CustomCommandBuilder.success();
  })
  .register();

new CustomCommandBuilder()
  .setName("tps")
  .setDescription("show current tps")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    origin.sourceEntity.sendMessage(`tps: ${getTPS().toFixed(2)}`);
    return CustomCommandBuilder.success();
  })
  .register();

new CustomCommandBuilder()
  .setName("now")
  .setDescription("show current JST")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    origin.sourceEntity.sendMessage(`current JST: ${getStandardFormattedDate()}`);
    return CustomCommandBuilder.success();
  })
  .register();
