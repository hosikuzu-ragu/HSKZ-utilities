import {
  BlockComponentTypes,
  DyeColor,
  ItemStack,
  Player,
  PlayerPermissionLevel,
  SignSide,
  system,
} from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import { messageBuilder } from "../../../utils/logger.ts";

const signEditor = new CustomItemBuilder(
  "signEditor",
  () => new ItemStack("stick"),
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  const component = ev.block.getComponent(BlockComponentTypes.Sign);

  if (
    component?.isWaxed &&
    ev.player.playerPermissionLevel !== PlayerPermissionLevel.Operator
  ) {
    ev.player.sendMessage(
      messageBuilder("§c権限が不足しているため編集できません"),
    );
    return;
  }

  const sign_editor = async (player: Player): Promise<void> => {
    const dyeColorArray = ["none", ...Object.keys(DyeColor)];

    const frontText =
      component?.getText(SignSide.Front)?.replace(/\r?\n/g, "\\n") ?? "";
    const frontColor = component?.getTextDyeColor(SignSide.Front) ?? "none";
    const backText =
      component?.getText(SignSide.Back)?.replace(/\r?\n/g, "\\n") ?? "";
    const backColor = component?.getTextDyeColor(SignSide.Back) ?? "none";

    const form = new ModalFormData()
      .title("sign editor")
      .toggle("waxed", { defaultValue: component?.isWaxed ?? false })
      .label(SignSide.Front)
      .textField("Text", "input text", { defaultValue: frontText })
      .dropdown("dyeColor", dyeColorArray, {
        defaultValueIndex: dyeColorArray.indexOf(frontColor),
      })
      .divider()
      .label(SignSide.Back)
      .textField("Text", "input text", { defaultValue: backText })
      .dropdown("dyeColor", dyeColorArray, {
        defaultValueIndex: dyeColorArray.indexOf(backColor),
      });

    const res = await form.show(player);
    if (res.canceled) return;
    if (!res.formValues) return;

    const [
      isWaxed,
      ,
      frontTextValue,
      frontColorIndex,
      ,
      ,
      backTextValue,
      backColorIndex,
    ] = res.formValues;

    component?.setWaxed(isWaxed === true);
    component?.setText(
      String(frontTextValue).replaceAll("\\n", "\n"),
      SignSide.Front,
    );
    if (frontColorIndex != undefined)
      component?.setTextDyeColor(
        DyeColor[dyeColorArray[Number(frontColorIndex)] as keyof typeof DyeColor] ??
          undefined,
        SignSide.Front,
      );

    component?.setText(
      String(backTextValue).replaceAll("\\n", "\n"),
      SignSide.Back,
    );
    if (backColorIndex != undefined)
      component?.setTextDyeColor(
        DyeColor[dyeColorArray[Number(backColorIndex)] as keyof typeof DyeColor] ??
          undefined,
        SignSide.Back,
      );
  };

  system.run(() => {
    sign_editor(ev.player);
  });
});

signEditor.register();
