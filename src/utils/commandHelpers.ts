import { Player, system } from "@minecraft/server";
import type { CommandPermissionLevel } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../shared/core/CustomCommandManager/index.ts";

export interface PlayerFormCommandOptions {
  name: string;
  description: string;
  permissionLevel: CommandPermissionLevel;
  openForm: (player: Player) => Promise<void>;
}

export function registerPlayerFormCommand(options: PlayerFormCommandOptions): void {
  CustomCommandManager.register(
    new CustomCommandBuilder()
      .setName(options.name)
      .setDescription(options.description)
      .setPermissionLevel(options.permissionLevel)
      .handler((origin) => {
        if (!(origin.sourceEntity instanceof Player)) {
          return CustomCommandBuilder.failure(
            "This command can only be executed by a player.",
          );
        }
        const player = origin.sourceEntity;
        system.run(() => {
          if (!player.isValid) return;
          void options.openForm(player);
        });
        return CustomCommandBuilder.success();
      }),
  );
}
