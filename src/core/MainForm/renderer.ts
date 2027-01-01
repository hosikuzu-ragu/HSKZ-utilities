import type { Player } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import { Logger } from "@hosikuzu/shared/utils/Logger";
import {
  indentLabel,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import type { MainFormRegistry } from "./registry.ts";

/**
 * MainForm の beta DDUI レンダラ。
 */
export async function renderMainForm(
  player: Player,
  registry: MainFormRegistry,
): Promise<void> {
  if (!player.isValid) return;

  const form = new CustomForm(player, "HSKZ Utilities");
  const state: { callback?: (player: Player) => Promise<void> } = {};
  const sections = registry.getSectionsForPermission(
    player.commandPermissionLevel,
  );

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (i > 0) {
      form.divider();
    }
    form.header(section.label);
    for (const formData of section.items) {
      form.button(
        formData.title,
        () => {
          state.callback = formData.callback;
          form.close();
        },
        { disabled: !formData.active },
      );
    }
  }

  if (sections.length === 0) {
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
