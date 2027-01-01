import { DebugBox, debugDrawer } from "@minecraft/debug-utilities";
import {
  ButtonState,
  CommandPermissionLevel,
  InputButton,
  ItemStack,
  Player,
  StructureSaveMode,
  system,
  world,
} from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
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
import {
  itemUseBefore,
  playerBreakBlockBefore,
  playerInteractWithBlockBefore,
} from "../../../core/customItemEvents.ts";
import {
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  showCustomForm,
  waitNextFormTick,
} from "../../../utils/FormUI/main.ts";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";
import {
  getSelectionBounds,
  TwoPointSelectionManager,
} from "./selectionHelper.ts";
import type { TwoPointState } from "./selectionHelper.ts";

const SAVE_MODE_ITEMS: DropdownItemData[] = [
  { label: "World (Persistent)", value: 0 },
  { label: "Memory (Session)", value: 1 },
];

const selection = new TwoPointSelectionManager({ posScale: 1.05 });

function updateBoundsVisual(player: Player, state: TwoPointState): void {
  selection.clearExtraShapes(player);
  if (!state.pos1 || !state.pos2) return;

  const { min, max, size } = getSelectionBounds(state.pos1, state.pos2);
  const center: Vector3 = {
    x: (min.x + max.x + 1) / 2,
    y: (min.y + max.y + 1) / 2,
    z: (min.z + max.z + 1) / 2,
  };
  const box = new DebugBox({ dimension: player.dimension, ...center });
  box.bound = size;
  box.color = { red: 1, green: 1, blue: 1, alpha: 1 };
  debugDrawer.addShape(box, player.dimension);
  selection.addExtraShape(player, box);
}

function formatSelectionInfo(state: TwoPointState): string {
  if (!state.pos1 || !state.pos2) return "";
  const { size } = getSelectionBounds(state.pos1, state.pos2);
  return ` (size: ${size.x}x${size.y}x${size.z})`;
}

const openStructureSaverForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  const state = selection.get(player);
  if (!state.pos1 || !state.pos2 || state.dimensionId !== player.dimension.id) {
    player.sendMessage(
      messageBuilder("Set Pos1 (left-click) and Pos2 (right-click) first.", "StructureSaver"),
    );
    return;
  }

  const { min, max, size } = getSelectionBounds(state.pos1, state.pos2);
  const idObs = new ObservableString("", { clientWritable: true });
  const includeBlocksObs = new ObservableBoolean(true, { clientWritable: true });
  const includeEntitiesObs = new ObservableBoolean(true, { clientWritable: true });
  const saveModeObs = new ObservableNumber(0, { clientWritable: true });

  const form = new CustomForm(player, "Structure Saver");
  const formState: { action: "save" | "clear" | undefined } = { action: undefined };

  form.label(indentLabel(`From: ${min.x}, ${min.y}, ${min.z}`));
  form.label(indentLabel(`To: ${max.x}, ${max.y}, ${max.z}`));
  form.label(indentLabel(`Size: ${size.x} x ${size.y} x ${size.z}`));
  form.divider();
  form.textField("Structure ID", idObs);
  form.toggle("Include Blocks", includeBlocksObs);
  form.toggle("Include Entities", includeEntitiesObs);
  form.dropdown("Save Mode", saveModeObs, SAVE_MODE_ITEMS);

  addTwoButtonRow(
    form,
    "Save",
    () => {
      formState.action = "save";
    },
    "Clear",
    () => {
      formState.action = "clear";
    },
  );
  form.closeButton();

  const closedReason = await showCustomForm(player, form, "StructureSaver");
  if (closedReason === undefined) return;

  if (formState.action === "clear") {
    selection.clearAll(player);
    player.sendMessage(messageBuilder("Selection cleared.", "StructureSaver"));
    return;
  }

  if (formState.action !== "save") return;

  const rawId = idObs.getData().trim();
  if (rawId.length === 0) {
    player.sendMessage(messageBuilder("Structure ID cannot be empty.", "StructureSaver"));
    return;
  }
  const fullId = rawId.includes(":") ? rawId : `mystructure:${rawId}`;

  let exists = false;
  try {
    exists = world.structureManager.get(fullId) !== undefined;
  } catch {
    exists = false;
  }

  if (exists) {
    if (!(await waitNextFormTick(player))) return;
    const confirmed = await confirmDialog(player, {
      title: "Overwrite Structure",
      body: `Overwrite existing structure "${fullId}"?`,
      confirmLabel: "Overwrite",
      cancelLabel: "Cancel",
      logTag: "StructureSaver",
    });
    if (!confirmed || !player.isValid) return;
    try {
      world.structureManager.delete(fullId);
    } catch (err) {
      player.sendMessage(
        messageBuilder(`Failed to replace "${fullId}": ${String(err)}`, "StructureSaver"),
      );
      return;
    }
  }

  const saveMode =
    saveModeObs.getData() === 1 ? StructureSaveMode.Memory : StructureSaveMode.World;

  try {
    world.structureManager.createFromWorld(fullId, player.dimension, min, max, {
      includeBlocks: includeBlocksObs.getData(),
      includeEntities: includeEntitiesObs.getData(),
      saveMode,
    });
    player.sendMessage(
      messageBuilder(
        `Saved "${fullId}" (${size.x}x${size.y}x${size.z}, ${saveMode}).`,
        "StructureSaver",
      ),
    );
  } catch (err) {
    player.sendMessage(
      messageBuilder(`Failed to save "${fullId}": ${String(err)}`, "StructureSaver"),
    );
  }
};

const structureSaver = new CustomItemBuilder(
  "structureSaver",
  () => new ItemStack(MinecraftItemTypes.EchoShard),
)
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .on(playerBreakBlockBefore, (ev) => {
    ev.cancel = true;
    const pos = ev.block.location;
    const state = selection.setPos1(ev.player, pos);
    updateBoundsVisual(ev.player, state);

    ev.player.sendMessage(
      messageBuilder(
        `Pos1 set to (${pos.x}, ${pos.y}, ${pos.z})${formatSelectionInfo(state)}`,
        "StructureSaver",
      ),
    );
  })
  .on(playerInteractWithBlockBefore, (ev) => {
    ev.cancel = true;
    if (!ev.isFirstEvent) return;
    const pos = ev.block.location;
    const state = selection.setPos2(ev.player, pos);
    updateBoundsVisual(ev.player, state);

    ev.player.sendMessage(
      messageBuilder(
        `Pos2 set to (${pos.x}, ${pos.y}, ${pos.z})${formatSelectionInfo(state)}`,
        "StructureSaver",
      ),
    );
  })
  .on(itemUseBefore, (ev) => {
    ev.cancel = true;
    const player = ev.source;
    if (
      player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed
    ) {
      system.run(() => {
        void openStructureSaverForm(player);
      });
    }
  });
CustomItemManager.register(structureSaver);
