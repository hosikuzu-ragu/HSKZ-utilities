import { CommandPermissionLevel, ItemStack, system } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import { registerPlayerFormCommand } from "../../utils/commandHelpers.ts";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../CustomItemManager/index.ts";
import { itemUseBefore } from "../customItemEvents.ts";
import { MainFormRegistry } from "./registry.ts";
import { renderMainForm } from "./renderer.ts";
import type { MainFormFormData, MainFormRegistrationHandle } from "./types.ts";

const registry = new MainFormRegistry();

export const mainFormManager = {
  forms: registry.forms,
  register(mainFormFormData: MainFormFormData): MainFormRegistrationHandle {
    return registry.register(mainFormFormData);
  },
  showMainForm(player: Player): Promise<void> {
    return renderMainForm(player, registry);
  },
};

registerPlayerFormCommand({
  name: "mainform",
  description: "show mainform",
  permissionLevel: CommandPermissionLevel.Any,
  openForm: (player) => mainFormManager.showMainForm(player),
});

CustomItemManager.register(
  new CustomItemBuilder("mainMenu", () => new ItemStack(MinecraftItemTypes.Book))
    .setPermissionLevel(CommandPermissionLevel.Any)
    .on(itemUseBefore, (ev) => {
      ev.cancel = true;
      const player = ev.source;
      system.run(() => {
        if (!player.isValid) return;
        void mainFormManager.showMainForm(player);
      });
    }),
);
