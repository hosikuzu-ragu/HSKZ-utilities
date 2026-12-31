import { CommandPermissionLevel, ItemStack, Player, system } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import { CustomForm } from "@minecraft/server-ui";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { Logger } from "../../utils/logger.ts";
import { CustomItemBuilder } from "../CustomItemManager/main.ts";
import { indentLabel, showCustomForm, waitNextFormTick } from "../../utils/FormUI/main.ts";
import type { MainFormCategory, MainFormFormData } from "./types.ts";

const CATEGORY_ORDER: ReadonlyArray<{ key: MainFormCategory; label: string }> = [
  { key: "general", label: "General" },
  { key: "tools", label: "Tools" },
  { key: "admin", label: "Admin" },
];

class MainFormManager {
  forms: Set<MainFormFormData> = new Set();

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

    const form = new CustomForm(player, "HSKZ Utilities");
    const state: { callback?: (player: Player) => Promise<void> } = {};

    const grouped = new Map<MainFormCategory, MainFormFormData[]>([
      ["general", []],
      ["tools", []],
      ["admin", []],
    ]);

    for (const formData of this.forms) {
      if (player.commandPermissionLevel < formData.requiredPermissionLevel) continue;
      const category: MainFormCategory = formData.category ?? "general";
      grouped.get(category)?.push(formData);
    }

    let renderedSections = 0;
    for (const { key, label } of CATEGORY_ORDER) {
      const items = grouped.get(key) ?? [];
      if (items.length === 0) continue;

      items.sort(
        (a, b) => (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title),
      );

      if (renderedSections > 0) {
        form.divider();
      }
      form.header(label);
      for (const formData of items) {
        form.button(
          formData.title,
          () => {
            state.callback = formData.callback;
            form.close();
          },
          { disabled: !formData.active },
        );
      }
      renderedSections++;
    }

    if (renderedSections === 0) {
      form.label(indentLabel("No menus available."));
    }

    form.closeButton();

    const closedReason = await showCustomForm(player, form, "MainForm");
    if (closedReason === undefined || !state.callback) return;

    if (!(await waitNextFormTick(player))) return;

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

new CustomItemBuilder("mainMenu", () => new ItemStack(MinecraftItemTypes.Book))
  .setPermissionLevel(CommandPermissionLevel.Any)
  .addEventHandler("itemUseBefore", (ev) => {
    ev.cancel = true;
    const player = ev.source;
    system.run(() => {
      if (!player.isValid) return;
      void mainFormManager.showMainForm(player);
    });
  })
  .register();
