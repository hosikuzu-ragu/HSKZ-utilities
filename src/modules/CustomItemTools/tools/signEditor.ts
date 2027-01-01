import {
  BlockComponentTypes,
  DyeColor,
  ItemStack,
  Player,
  SignSide,
  system,
} from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import { playerInteractWithBlockBefore } from "../../../core/customItemEvents.ts";
import { isAdmin } from "@hosikuzu/shared/utils/Common";
import {
  addTwoButtonRow,
  showCustomForm,
} from "../../../utils/FormUI/main.ts";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";

const DYE_COLOR_KEYS = Object.keys(DyeColor) as Array<keyof typeof DyeColor>;
const DYE_COLOR_VALUES: ReadonlyArray<string> = ["none", ...DYE_COLOR_KEYS];
const DYE_COLOR_ITEMS: DropdownItemData[] = [
  { label: "None", value: 0 },
  ...DYE_COLOR_KEYS.map((key, index) => ({ label: key, value: index + 1 })),
];

function resolveDyeColor(index: number): DyeColor | undefined {
  const key = DYE_COLOR_VALUES[Math.round(index)];
  if (!key || key === "none") return undefined;
  return DyeColor[key as keyof typeof DyeColor];
}

const signEditor = new CustomItemBuilder(
  "signEditor",
  () => new ItemStack(MinecraftItemTypes.Stick),
).on(playerInteractWithBlockBefore, (ev) => {
  if (!ev.isFirstEvent) return;
  const component = ev.block.getComponent(BlockComponentTypes.Sign);
  if (!component) return;

  ev.cancel = true;

  if (component.isWaxed && !isAdmin(ev.player)) {
    ev.player.sendMessage(
      messageBuilder("Admin permission is required to edit a waxed sign.", "SignEditor"),
    );
    return;
  }

  const openSignEditor = async (player: Player): Promise<void> => {
    if (!player.isValid || !component.isValid) return;

    const frontText =
      component.getText(SignSide.Front)?.replace(/\r?\n/g, "\\n") ?? "";
    const frontColor = component.getTextDyeColor(SignSide.Front) ?? "none";
    const backText =
      component.getText(SignSide.Back)?.replace(/\r?\n/g, "\\n") ?? "";
    const backColor = component.getTextDyeColor(SignSide.Back) ?? "none";

    const waxedObs = new ObservableBoolean(component.isWaxed, {
      clientWritable: true,
    });
    const frontTextObs = new ObservableString(frontText, {
      clientWritable: true,
    });
    const frontColorObs = new ObservableNumber(
      Math.max(0, DYE_COLOR_VALUES.indexOf(frontColor)),
      { clientWritable: true },
    );
    const backTextObs = new ObservableString(backText, {
      clientWritable: true,
    });
    const backColorObs = new ObservableNumber(
      Math.max(0, DYE_COLOR_VALUES.indexOf(backColor)),
      { clientWritable: true },
    );

    const form = new CustomForm(player, "Sign Editor");
    const state: { action: "save" | "cancel" | undefined } = {
      action: undefined,
    };

    form.toggle("Waxed", waxedObs);
    form.divider();
    form.header("Front");
    form.textField("Text (use \\n for newline)", frontTextObs);
    form.dropdown("Dye Color", frontColorObs, DYE_COLOR_ITEMS);
    form.divider();
    form.header("Back");
    form.textField("Text (use \\n for newline)", backTextObs);
    form.dropdown("Dye Color", backColorObs, DYE_COLOR_ITEMS);

    addTwoButtonRow(
      form,
      "Save",
      () => {
        state.action = "save";
      },
      "Cancel",
      () => {
        state.action = "cancel";
      },
    );
    form.closeButton();

    const closedReason = await showCustomForm(player, form, "SignEditor");
    if (closedReason === undefined || state.action !== "save") return;
    if (!player.isValid || !component.isValid) return;

    component.setWaxed(waxedObs.getData());
    component.setText(
      frontTextObs.getData().replaceAll("\\n", "\n"),
      SignSide.Front,
    );
    component.setTextDyeColor(
      resolveDyeColor(frontColorObs.getData()),
      SignSide.Front,
    );

    component.setText(
      backTextObs.getData().replaceAll("\\n", "\n"),
      SignSide.Back,
    );
    component.setTextDyeColor(
      resolveDyeColor(backColorObs.getData()),
      SignSide.Back,
    );

    player.sendMessage(messageBuilder("Sign updated.", "SignEditor"));
  };

  system.run(() => {
    void openSignEditor(ev.player);
  });
});

CustomItemManager.register(signEditor);
