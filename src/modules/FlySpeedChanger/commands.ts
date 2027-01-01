import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomCommandBuilder } from "../../shared/core/CustomCommandManager/index.ts";
import { clampFlySpeed, setFlySpeed } from "./storage.ts";

new CustomCommandBuilder()
  .setName("flyspeed")
  .setDescription("change fly speed")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .integer("speed")
  .handler((origin, flyspeed) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    const clamped = clampFlySpeed(typeof flyspeed === "number" ? flyspeed : undefined);
    system.run(() => {
      if (!player.isValid) return;
      setFlySpeed(player, clamped);
    });
    return CustomCommandBuilder.success(`set flyspeed to ${clamped || "default"}`);
  })
  .register();
