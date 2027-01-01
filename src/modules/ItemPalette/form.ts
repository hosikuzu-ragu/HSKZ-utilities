import {
  CommandPermissionLevel,
  EntityComponentTypes,
  EquipmentSlot,
} from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import {
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { DEFAULT_PALETTE_ICON } from "./config.ts";
import {
  openPaletteBrowser,
  openPaletteEditor,
  setOpenManageHandler,
} from "./container.ts";
import { ItemPaletteManager } from "./manager.ts";
import { BUILTIN_PALETTES } from "./presets.ts";
import type { CustomPaletteRecord, PalettePermission } from "./types.ts";

const PERMISSION_VALUES: readonly PalettePermission[] = ["any", "admin"];
const PERMISSION_ITEMS: DropdownItemData[] = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only", value: 1 },
];

const showPaletteMetaForm = async (
  player: Player,
  scope: "global" | "personal",
  existing?: CustomPaletteRecord,
): Promise<CustomPaletteRecord | undefined> => {
  if (!player.isValid) return undefined;

  const isEdit = existing !== undefined;
  const scopeTitle = scope === "global" ? "Global" : "Personal";
  const form = new CustomForm(
    player,
    isEdit ? `Edit ${scopeTitle} Palette` : `New ${scopeTitle} Palette`,
  );
  const state: { action: "save" | "cancel" | undefined } = {
    action: undefined,
  };

  const nameObs = new ObservableString(existing?.name ?? "", {
    clientWritable: true,
  });
  const iconObs = new ObservableString(existing?.icon ?? DEFAULT_PALETTE_ICON, {
    clientWritable: true,
  });
  const permObs = new ObservableNumber(
    existing?.permission === "admin" ? 1 : 0,
    { clientWritable: true },
  );

  form.textField("Name", nameObs);
  form.textField("Icon Item ID (e.g. minecraft:chest)", iconObs);
  form.button("Use Held Item as Icon", () => {
    if (!player.isValid) return;
    const held = player
      .getComponent(EntityComponentTypes.Equippable)
      ?.getEquipment(EquipmentSlot.Mainhand);
    if (held) {
      iconObs.setData(held.typeId);
    }
  });

  if (scope === "global") {
    form.dropdown("Permission", permObs, PERMISSION_ITEMS);
  }

  addTwoButtonRow(
    form,
    isEdit ? "Save" : "Create & Edit Items",
    () => {
      state.action = "save";
    },
    "Cancel",
    () => {
      state.action = "cancel";
    },
  );

  const closedReason = await showCustomForm(player, form, "ItemPalette");
  if (closedReason === undefined || state.action !== "save") return undefined;

  const permission: PalettePermission =
    scope === "global"
      ? PERMISSION_VALUES[Math.round(permObs.getData())] ?? "any"
      : "any";

  const result = isEdit
    ? ItemPaletteManager.updatePaletteMeta(scope, player, existing.id, {
        name: nameObs.getData(),
        icon: iconObs.getData(),
        permission,
      })
    : ItemPaletteManager.createPalette(
        scope,
        player,
        nameObs.getData(),
        iconObs.getData(),
        permission,
      );

  if (!result.ok) {
    player.sendMessage(messageBuilder(result.error, "ItemPalette"));
    return undefined;
  }

  player.sendMessage(
    messageBuilder(
      `${isEdit ? "Updated" : "Created"} ${scope} palette "${result.palette.name}".`,
      "ItemPalette",
    ),
  );
  return result.palette;
};

type PaletteAction = "open" | "editItems" | "editMeta" | "delete" | "back" | undefined;

const showPaletteActionsForm = async (
  player: Player,
  scope: "global" | "personal",
  paletteId: string,
): Promise<boolean> => {
  while (player.isValid) {
    const palette = ItemPaletteManager.getPalette(scope, player, paletteId);
    if (!palette) return true;

    const filledCount = ItemPaletteManager.countFilledSlots(palette);
    const form = new CustomForm(player, palette.name);
    const state: { action: PaletteAction } = { action: undefined };

    form.label(indentLabel(`Scope: ${scope === "global" ? "Global" : "Personal"}`));
    form.label(indentLabel(`Icon: ${palette.icon}`));
    form.label(indentLabel(`Items: ${filledCount} / 45 slot(s)`));
    if (scope === "global") {
      form.label(indentLabel(`Permission: ${palette.permission}`));
    }
    form.divider();

    form.button("Open Palette", () => {
      state.action = "open";
      form.close();
    });
    form.button("Edit Items (Chest)", () => {
      state.action = "editItems";
      form.close();
    });
    addTwoButtonRow(
      form,
      "Edit Info",
      () => {
        state.action = "editMeta";
      },
      "Delete",
      () => {
        state.action = "delete";
      },
    );
    form.button("Back", () => {
      state.action = "back";
      form.close();
    });

    const closedReason = await showCustomForm(player, form, "ItemPalette");
    if (closedReason === undefined || !state.action) return false;

    if (state.action === "back") return true;

    if (state.action === "open") {
      if (!(await waitNextFormTick(player))) return false;
      await openPaletteBrowser(player, `${scope}:${palette.id}`);
      return false;
    }

    if (state.action === "editItems") {
      if (!(await waitNextFormTick(player))) return false;
      await openPaletteEditor(player, scope, palette.id);
      return false;
    }

    if (state.action === "editMeta") {
      if (!(await waitNextFormTick(player))) return false;
      await showPaletteMetaForm(player, scope, palette);
      if (!(await waitNextFormTick(player))) return false;
      continue;
    }

    if (state.action === "delete") {
      if (!(await waitNextFormTick(player))) return false;
      const confirmed = await confirmDialog(player, {
        title: "Delete Palette",
        body: `Delete ${scope} palette "${palette.name}"?`,
        confirmLabel: "Delete",
        cancelLabel: "Cancel",
        logTag: "ItemPalette",
      });
      if (confirmed) {
        if (ItemPaletteManager.deletePalette(scope, player, palette.id)) {
          player.sendMessage(
            messageBuilder(`Deleted palette "${palette.name}".`, "ItemPalette"),
          );
          return true;
        }
        player.sendMessage(
          messageBuilder("Failed to delete palette.", "ItemPalette"),
        );
      }
      if (!(await waitNextFormTick(player))) return false;
    }
  }
  return false;
};

type MainAction =
  | { type: "openBrowser"; tabQuery?: string }
  | { type: "create"; scope: "global" | "personal" }
  | { type: "manage"; scope: "global" | "personal"; paletteId: string }
  | undefined;

export const itemPaletteForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  while (player.isValid) {
    const admin = ItemPaletteManager.isAdmin(player);
    const builtins = BUILTIN_PALETTES.filter(
      (p) => p.permission === "any" || admin,
    );
    const globalPalettes = ItemPaletteManager.listGlobal(admin);
    const personalPalettes = ItemPaletteManager.listPersonal(player);

    const form = new CustomForm(player, "Item Palette");
    const state: { action: MainAction } = { action: undefined };

    form.button("Open Palette Container", () => {
      state.action = { type: "openBrowser" };
      form.close();
    });

    form.divider();
    form.header("Built-in Palettes");
    for (const preset of builtins) {
      form.button(preset.name, () => {
        state.action = { type: "openBrowser", tabQuery: preset.id };
        form.close();
      });
    }

    form.divider();
    form.header("Global Palettes");
    if (admin) {
      form.button("+ New Global Palette", () => {
        state.action = { type: "create", scope: "global" };
        form.close();
      });
    }
    if (globalPalettes.length === 0) {
      form.label(indentLabel("No global palettes."));
    } else {
      for (const palette of globalPalettes) {
        const count = ItemPaletteManager.countFilledSlots(palette);
        const permTag = palette.permission === "admin" ? " [ADMIN]" : "";
        form.button(`[GLOBAL] ${palette.name}`, () => {
          state.action = admin
            ? { type: "manage", scope: "global", paletteId: palette.id }
            : { type: "openBrowser", tabQuery: `global:${palette.id}` };
          form.close();
        });
        form.label(indentLabel(`${count} slot(s)${permTag}`));
      }
    }

    form.divider();
    form.header("Personal Palettes");
    form.button("+ New Personal Palette", () => {
      state.action = { type: "create", scope: "personal" };
      form.close();
    });
    if (personalPalettes.length === 0) {
      form.label(indentLabel("No personal palettes."));
    } else {
      for (const palette of personalPalettes) {
        const count = ItemPaletteManager.countFilledSlots(palette);
        form.button(`[MY] ${palette.name}`, () => {
          state.action = {
            type: "manage",
            scope: "personal",
            paletteId: palette.id,
          };
          form.close();
        });
        form.label(indentLabel(`${count} slot(s)`));
      }
    }

    form.closeButton();

    const closedReason = await showCustomForm(player, form, "ItemPalette");
    if (closedReason === undefined || !state.action) return;

    if (state.action.type === "openBrowser") {
      if (!(await waitNextFormTick(player))) return;
      await openPaletteBrowser(player, state.action.tabQuery);
      return;
    }

    if (state.action.type === "create") {
      const scope = state.action.scope;
      if (!(await waitNextFormTick(player))) return;
      const created = await showPaletteMetaForm(player, scope);
      if (created) {
        if (!(await waitNextFormTick(player))) return;
        await openPaletteEditor(player, scope, created.id);
        return;
      }
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "manage") {
      if (!(await waitNextFormTick(player))) return;
      const goBack = await showPaletteActionsForm(
        player,
        state.action.scope,
        state.action.paletteId,
      );
      if (!goBack) return;
      if (!(await waitNextFormTick(player))) return;
    }
  }
};

setOpenManageHandler(itemPaletteForm);

mainFormManager.register({
  title: "Item Palette",
  requiredPermissionLevel: CommandPermissionLevel.Any,
  callback: (player) => openPaletteBrowser(player),
  active: true,
  category: "tools",
  order: 20,
});
