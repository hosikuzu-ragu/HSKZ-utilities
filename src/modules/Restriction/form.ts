import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { addTwoButtonRow, showCustomForm } from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { RestrictionStorage } from "./storage.ts";
import type {
  InvisibilityRestrictionMode,
  RestrictionSettings,
} from "./types.ts";

const INVISIBILITY_MODES: readonly InvisibilityRestrictionMode[] = [
  "off",
  "reveal",
  "block",
];

const INVISIBILITY_ITEMS: DropdownItemData[] = [
  { label: "Off", value: 0 },
  { label: "Reveal (Particles)", value: 1 },
  { label: "Block (Remove Effect)", value: 2 },
];

export const restrictionForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  const current = RestrictionStorage.get();
  const preventExplosionBlocksObs = new ObservableBoolean(current.preventExplosionBlocks, {
    clientWritable: true,
  });
  const cancelExplosionObs = new ObservableBoolean(current.cancelExplosion, {
    clientWritable: true,
  });
  const notifyExplosionObs = new ObservableBoolean(current.notifyExplosion, {
    clientWritable: true,
  });
  const preventWeatherChangeObs = new ObservableBoolean(current.preventWeatherChange, {
    clientWritable: true,
  });
  const preventHazardObs = new ObservableBoolean(current.preventHazardUseForNonAdmin, {
    clientWritable: true,
  });
  const invisModeObs = new ObservableNumber(
    Math.max(0, INVISIBILITY_MODES.indexOf(current.invisibilityMode)),
    { clientWritable: true },
  );
  const revealSpectatorObs = new ObservableBoolean(current.revealSpectator, {
    clientWritable: true,
  });

  const form = new CustomForm(player, "Restriction");
  const state: { action: "save" | "reset" | undefined } = { action: undefined };

  form.header("Explosion");
  form.toggle("Prevent Block Damage", preventExplosionBlocksObs);
  form.toggle("Cancel Explosions", cancelExplosionObs);
  form.toggle("Notify on Explosion", notifyExplosionObs);
  form.divider();
  form.header("World & Items");
  form.toggle("Lock Weather Changes", preventWeatherChangeObs);
  form.toggle("Block Hazard Items (Non-Admin)", preventHazardObs);
  form.divider();
  form.header("Players");
  form.dropdown("Invisibility (Non-Admin)", invisModeObs, INVISIBILITY_ITEMS);
  form.toggle("Reveal Spectators (Non-Admin)", revealSpectatorObs);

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

  const closedReason = await showCustomForm(player, form, "Restriction");
  if (closedReason === undefined) return;

  if (state.action === "save") {
    const modeIndex = Math.round(invisModeObs.getData());
    const next: RestrictionSettings = {
      preventExplosionBlocks: preventExplosionBlocksObs.getData(),
      cancelExplosion: cancelExplosionObs.getData(),
      notifyExplosion: notifyExplosionObs.getData(),
      preventWeatherChange: preventWeatherChangeObs.getData(),
      preventHazardUseForNonAdmin: preventHazardObs.getData(),
      invisibilityMode: INVISIBILITY_MODES[modeIndex] ?? "off",
      revealSpectator: revealSpectatorObs.getData(),
    };
    RestrictionStorage.set(next);
    player.sendMessage(messageBuilder("Restriction settings saved.", "Restriction"));
  } else if (state.action === "reset") {
    RestrictionStorage.reset();
    player.sendMessage(
      messageBuilder("Restriction settings reset to defaults.", "Restriction"),
    );
  }
};

mainFormManager.register({
  title: "Restriction",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: restrictionForm,
  active: true,
  category: "admin",
  order: 40,
});
