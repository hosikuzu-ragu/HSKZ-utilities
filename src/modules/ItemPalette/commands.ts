import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { openPaletteBrowser } from "./container.ts";
import { itemPaletteForm } from "./form.ts";

const paletteCommand = new CustomCommandBuilder()
  .setName("palette")
  .setDescription("Open item palette virtual container or manager")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .enum("paletteaction", ["open", "manage"], true)
  .string("name", true)
  .handler((origin, rawAction, rawName) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player.",
      );
    }
    const player = origin.sourceEntity;
    const action = typeof rawAction === "string" ? rawAction : "open";
    const name = typeof rawName === "string" ? rawName : undefined;

    if (action === "manage") {
      system.run(() => {
        if (!player.isValid) return;
        void itemPaletteForm(player);
      });
      return CustomCommandBuilder.success();
    }

    system.run(() => {
      if (!player.isValid) return;
      void openPaletteBrowser(player, name);
    });
    return CustomCommandBuilder.success();
  });

CustomCommandManager.register(paletteCommand);
