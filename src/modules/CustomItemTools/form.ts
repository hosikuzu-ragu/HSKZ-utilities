import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import { CustomItemBuilder } from "../../core/CustomItemManager/main.ts";
import {
  addPaginationRow,
  indentLabel,
  paginate,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";

const PAGE_SIZE = 10;

type CustomItemFormAction =
  | { type: "give"; item: CustomItemBuilder }
  | { type: "page"; page: number }
  | undefined;

export const customItemToolsForm = async (player: Player): Promise<void> => {
  let page = 0;

  while (player.isValid) {
    const items = CustomItemBuilder.getAll()
      .filter((item) => player.commandPermissionLevel >= item.permissionLevel)
      .sort((a, b) => a.name.localeCompare(b.name));

    const paged = paginate(items, page, PAGE_SIZE);
    page = paged.page;

    const form = new CustomForm(player, "Custom Items");
    const state: { action: CustomItemFormAction } = { action: undefined };

    form.header(`${paged.totalItems} items (Page ${paged.page + 1}/${paged.totalPages})`);

    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No custom items available."));
    } else {
      for (const item of paged.pageItems) {
        form.button(item.name, () => {
          state.action = { type: "give", item };
          form.close();
        });
        if (item.permissionLevel >= CommandPermissionLevel.Admin) {
          form.label(indentLabel("[ADMIN]"));
        }
      }
    }

    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state.action = { type: "page", page: nextPage };
    });

    form.closeButton();

    const closedReason = await showCustomForm(player, form, "CustomItemTools");
    if (closedReason === undefined || !state.action) return;

    if (state.action.type === "page") {
      page = state.action.page;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "give") {
      const target = state.action.item;
      if (player.commandPermissionLevel >= target.permissionLevel) {
        target.give(player);
        player.sendMessage(messageBuilder(`Given "${target.name}".`, "CustomItemTools"));
      }
      if (!(await waitNextFormTick(player))) return;
    }
  }
};

mainFormManager.register({
  title: "Custom Items",
  requiredPermissionLevel: CommandPermissionLevel.Any,
  callback: customItemToolsForm,
  active: true,
  category: "tools",
  order: 10,
});
