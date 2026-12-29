import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomForm, DataDrivenScreenClosedReason } from "@minecraft/server-ui";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { Logger } from "../../utils/logger.ts";
import type { MainFormFormData } from "./types.ts";

class MainFormManager {
  forms: Set<MainFormFormData> = new Set();

  constructor() {}

  register(mainFormFormData: MainFormFormData): {
    unregister: () => void;
    disable: () => void;
    enable: () => void;
  } {
    this.forms.add(mainFormFormData);
    return {
      unregister: () => {
        this.forms.delete(mainFormFormData);
      },
      disable: () => {
        mainFormFormData.active = false;
      },
      enable: () => {
        mainFormFormData.active = true;
      },
    };
  }

  async showMainForm(player: Player): Promise<void> {
    if (!player.isValid) return;

    const form = new CustomForm(player, "main form");
    const state: { callback?: (player: Player) => Promise<void> } = {};

    this.forms.forEach((formData) => {
      if (player.commandPermissionLevel >= formData.requiredPermissionLevel) {
        form.button(
          formData.title,
          () => {
            state.callback = formData.callback;
            form.close();
          },
          { disabled: !formData.active },
        );
      }
    });

    let closedReason: DataDrivenScreenClosedReason;
    try {
      closedReason = await form.show();
    } catch (err) {
      Logger.warn("[MainForm] Failed to show main form:", err);
      return;
    }

    if (
      closedReason === DataDrivenScreenClosedReason.UserBusy ||
      !player.isValid ||
      !state.callback
    ) {
      return;
    }

    await system.waitTicks(1);
    if (!player.isValid) return;

    try {
      await state.callback(player);
    } catch (err) {
      Logger.warn("[MainForm] Failed to execute form callback:", err);
    }
  }
}

export const mainFormManager = new MainFormManager();

new CustomCommandBuilder()
  .setName("mainform")
  .setDescription("show mainform")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .handler((origin) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    system.run(() => {
      if (!player.isValid) return;
      void mainFormManager.showMainForm(player);
    });
    return CustomCommandBuilder.success();
  })
  .register();
