import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { CustomForm, ObservableBoolean } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { addTwoButtonRow, showCustomForm } from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { InfoBarStorage } from "./storage.ts";
import type { InfoBarSettings } from "./types.ts";

export const infoBarForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  const current = InfoBarStorage.get(player);
  const enabledObs = new ObservableBoolean(current.enabled, { clientWritable: true });
  const coordsObs = new ObservableBoolean(current.coords, { clientWritable: true });
  const facingObs = new ObservableBoolean(current.facing, { clientWritable: true });
  const chunkObs = new ObservableBoolean(current.chunk, { clientWritable: true });
  const heldItemObs = new ObservableBoolean(current.heldItem, { clientWritable: true });
  const tpsObs = new ObservableBoolean(current.tps, { clientWritable: true });
  const timeObs = new ObservableBoolean(current.time, { clientWritable: true });
  const targetBlockObs = new ObservableBoolean(current.targetBlock, { clientWritable: true });
  const preciseCoordsObs = new ObservableBoolean(current.preciseCoords, {
    clientWritable: true,
  });
  const fullItemIdObs = new ObservableBoolean(current.fullItemId, {
    clientWritable: true,
  });
  const detailedAllObs = new ObservableBoolean(
    current.preciseCoords && current.fullItemId,
    { clientWritable: true },
  );

  let syncing = false;
  const detailedAllListener = detailedAllObs.subscribe((all) => {
    if (syncing) return;
    syncing = true;
    preciseCoordsObs.setData(all);
    fullItemIdObs.setData(all);
    syncing = false;
  });
  const preciseListener = preciseCoordsObs.subscribe(() => {
    if (syncing) return;
    syncing = true;
    detailedAllObs.setData(preciseCoordsObs.getData() && fullItemIdObs.getData());
    syncing = false;
  });
  const fullIdListener = fullItemIdObs.subscribe(() => {
    if (syncing) return;
    syncing = true;
    detailedAllObs.setData(preciseCoordsObs.getData() && fullItemIdObs.getData());
    syncing = false;
  });

  const form = new CustomForm(player, "Info Bar");
  const state: { action: "save" | "cancel" | undefined } = { action: undefined };

  form.toggle("Enabled", enabledObs);
  form.divider();
  form.toggle("Coordinates", coordsObs);
  form.toggle("Chunk", chunkObs);
  form.toggle("Facing", facingObs);
  form.toggle("Held Item", heldItemObs);
  form.toggle("TPS", tpsObs);
  form.toggle("Time (JST)", timeObs);
  form.toggle("Target Block", targetBlockObs);
  form.divider();
  form.header("Detail Mode");
  form.toggle("Detailed Mode (All)", detailedAllObs);
  form.toggle("Precise Coords & Facing", preciseCoordsObs);
  form.toggle("Full Item / Block ID", fullItemIdObs);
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

  const closedReason = await showCustomForm(player, form, "InfoBar", () => {
    detailedAllObs.unsubscribe(detailedAllListener);
    preciseCoordsObs.unsubscribe(preciseListener);
    fullItemIdObs.unsubscribe(fullIdListener);
  });
  if (closedReason === undefined || state.action !== "save") return;

  const next: InfoBarSettings = {
    enabled: enabledObs.getData(),
    coords: coordsObs.getData(),
    facing: facingObs.getData(),
    chunk: chunkObs.getData(),
    heldItem: heldItemObs.getData(),
    tps: tpsObs.getData(),
    time: timeObs.getData(),
    targetBlock: targetBlockObs.getData(),
    preciseCoords: preciseCoordsObs.getData(),
    fullItemId: fullItemIdObs.getData(),
  };

  InfoBarStorage.set(player, next);
  if (!next.enabled) {
    try {
      player.onScreenDisplay.setActionBar("");
    } catch {
      // 無視
    }
  }
  player.sendMessage(
    messageBuilder(`Info bar ${next.enabled ? "enabled" : "disabled"}.`, "InfoBar"),
  );
};

mainFormManager.register({
  title: "Info Bar",
  requiredPermissionLevel: CommandPermissionLevel.Any,
  callback: infoBarForm,
  active: true,
  category: "general",
  order: 40,
});
