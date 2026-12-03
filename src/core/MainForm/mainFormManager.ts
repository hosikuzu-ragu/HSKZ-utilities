import type { Player } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import type { MainFormFormData } from "./types.ts";

export class MainFormManager {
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

  async showMainFrom(player: Player): Promise<void> {
    const form = new CustomForm(player, "main form");
    this.forms.forEach((formData) => {
      if (player.commandPermissionLevel >= formData.requiredPermissionLevel) {
        form.button(
          formData.title,
          () => {
            formData.callback(player);
          },
          { disabled: !formData.active },
        );
      }
    });
    form.show();
  }
}
