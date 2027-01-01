import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { clampFlySpeed, setFlySpeed } from "./storage.ts";
import { flySpeedForm } from "./form.ts";

const flySpeedCommand = new CustomCommandBuilder()
  .setName("flyspeed")
  .setDescription("Open fly speed menu or set speed directly")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .integer("speed", true)
  .handler((origin, flyspeed) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player.",
      );
    }
    const player = origin.sourceEntity;
    if (flyspeed === undefined) {
      system.run(() => {
        if (!player.isValid) return;
        void flySpeedForm(player);
      });
      return CustomCommandBuilder.success();
    }
    const clamped = clampFlySpeed(typeof flyspeed === "number" ? flyspeed : undefined);
    system.run(() => {
      if (!player.isValid) return;
      setFlySpeed(player, clamped);
    });
    return CustomCommandBuilder.success(
      `Fly speed set to ${clamped || "default"}.`,
    );
  });

CustomCommandManager.register(flySpeedCommand);
