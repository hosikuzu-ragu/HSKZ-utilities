import {
  BlockPermutation,
  BlockStates,
  CommandPermissionLevel,
  ItemStack,
  system,
} from "@minecraft/server";
import type { Block, Player } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import { playerInteractWithBlockBefore } from "../../../core/customItemEvents.ts";
import {
  addTwoButtonRow,
  indentLabel,
  showCustomForm,
} from "../../../utils/FormUI/main.ts";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";

type StateValue = boolean | number | string;

interface EditableField {
  key: string;
  read: () => StateValue;
}

const openBlockStateEditor = async (player: Player, block: Block): Promise<void> => {
  if (!player.isValid || !block.isValid) return;

  const currentStates = block.permutation.getAllStates();
  const entries = Object.entries(currentStates);
  if (entries.length === 0) {
    player.sendMessage(
      messageBuilder(`"${block.typeId}" has no editable states.`, "BlockStateEditor"),
    );
    return;
  }

  const form = new CustomForm(player, "Block State Editor");
  const state: { action: "apply" | "cancel" | undefined } = { action: undefined };
  const fields: EditableField[] = [];

  form.label(indentLabel(`Block: ${block.typeId}`));
  form.label(
    indentLabel(`Pos: ${block.location.x}, ${block.location.y}, ${block.location.z}`),
  );
  form.divider();

  for (const [key, currentVal] of entries) {
    if (typeof currentVal === "boolean") {
      const obs = new ObservableBoolean(currentVal, { clientWritable: true });
      form.toggle(key, obs);
      fields.push({ key, read: () => obs.getData() });
      continue;
    }

    const validValues = BlockStates.get(key)?.validValues;
    if (validValues && validValues.length > 0) {
      const items: DropdownItemData[] = validValues.map((value, index) => ({
        label: String(value),
        value: index,
      }));
      const initIndex = Math.max(0, validValues.indexOf(currentVal));
      const obs = new ObservableNumber(initIndex, { clientWritable: true });
      form.dropdown(key, obs, items);
      fields.push({
        key,
        read: () => validValues[obs.getData()] ?? currentVal,
      });
      continue;
    }

    form.label(indentLabel(`${key}: ${String(currentVal)} (read-only)`));
  }

  addTwoButtonRow(
    form,
    "Apply",
    () => {
      state.action = "apply";
    },
    "Cancel",
    () => {
      state.action = "cancel";
    },
  );
  form.closeButton();

  const closedReason = await showCustomForm(player, form, "BlockStateEditor");
  if (closedReason === undefined || state.action !== "apply") return;
  if (!block.isValid) {
    player.sendMessage(messageBuilder("Target block is no longer valid.", "BlockStateEditor"));
    return;
  }

  const nextStates: Record<string, StateValue> = { ...currentStates };
  for (const field of fields) {
    nextStates[field.key] = field.read();
  }

  try {
    const permutation = BlockPermutation.resolve<string>(block.typeId, nextStates);
    block.setPermutation(permutation);
    player.sendMessage(
      messageBuilder(`Updated states for "${block.typeId}".`, "BlockStateEditor"),
    );
  } catch (err) {
    player.sendMessage(
      messageBuilder(`Failed to update block states: ${String(err)}`, "BlockStateEditor"),
    );
  }
};

const blockStateEditor = new CustomItemBuilder(
  "blockStateEditor",
  () => new ItemStack(MinecraftItemTypes.BlazeRod),
)
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .on(playerInteractWithBlockBefore, (ev) => {
    if (!ev.isFirstEvent) return;
    ev.cancel = true;
    const player = ev.player;
    const block = ev.block;
    system.run(() => {
      void openBlockStateEditor(player, block);
    });
  });
CustomItemManager.register(blockStateEditor);
