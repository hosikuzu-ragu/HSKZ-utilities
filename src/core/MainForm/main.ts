import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import type { MainFormFormData } from "./types.ts";

class MainFormManager {
  forms: Set<MainFormFormData> = new Set();

  constructor() { }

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

  async showMainFrom(player: Player): Promise<void> {
    const form = new CustomForm(player, "main form");
    this.forms.forEach((formData) => {
      if (player.commandPermissionLevel >= formData.requiredPermissionLevel) {
        form.button(
          formData.title,
          () => {
            form.close()
            formData.callback(player);
          },
          { disabled: !formData.active },
        );
      }
    });
    form.show();
  }
}
export const mainFormManger = new MainFormManager();

new CustomCommandBuilder()
  .setName("mainform")
  .setDescription("show mainform")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .handler((origin) => {
    if (origin.sourceEntity instanceof Player) {
      const player = origin.sourceEntity;
      system.run(() => {
        mainFormManger.showMainFrom(player);
      });
    }
  })
  .register()