import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { CustomForm, ObservableNumber } from "@minecraft/server-ui";
import {
  addTwoButtonRow,
  indentLabel,
  showCustomForm,
} from "../../utils/FormUI/main.ts";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { getFlySpeed, setFlySpeed } from "./storage.ts";

export const flySpeedForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  const current = getFlySpeed(player);
  const speedObs = new ObservableNumber(current, { clientWritable: true });
  const form = new CustomForm(player, "Fly Speed");
  const state: { action: "save" | "reset" | undefined } = { action: undefined };

  form.label(indentLabel(`Current: ${current || "Default"}`));
  form.slider("Speed (0 = Default)", speedObs, 0, 16, { step: 1 });
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state.action = "save";
    },
    "Reset",
    () => {
      state.action = "reset";
    },
  );
  form.closeButton();

  const closedReason = await showCustomForm(player, form, "FlySpeedChanger");
  if (closedReason === undefined) return;

  if (state.action === "save") {
    const fixed = setFlySpeed(player, speedObs.getData());
    player.sendMessage(
      messageBuilder(`Fly speed set to ${fixed || "default"}.`, "FlySpeedChanger"),
    );
  } else if (state.action === "reset") {
    setFlySpeed(player, 0);
    player.sendMessage(
      messageBuilder("Fly speed reset to default.", "FlySpeedChanger"),
    );
  }
};

mainFormManager.register({
  title: "Fly Speed",
  requiredPermissionLevel: CommandPermissionLevel.Any,
  callback: flySpeedForm,
  active: true,
  category: "general",
  order: 30,
});
