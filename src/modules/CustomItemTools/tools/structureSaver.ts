import {
  DebugBox,
  debugDrawer,
  DebugShape,
} from "@minecraft/debug-utilities";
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
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import {
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  showCustomForm,
  waitNextFormTick,
} from "../../../utils/FormUI/main.ts";
import { messageBuilder } from "../../../utils/logger.ts";
import { vec3utils } from "../../../utils/Math/vec3utils.ts";

interface SelectionState {
  dimensionId: string | null;
  pos1: Vector3 | null;
  pos2: Vector3 | null;
  pos1Box: DebugShape | null;
  pos2Box: DebugShape | null;
  boundsBox: DebugShape | null;
}

const SAVE_MODE_ITEMS: DropdownItemData[] = [
  { label: "World (Persistent)", value: 0 },
  { label: "Memory (Session)", value: 1 },
];

const selectionCache = new WeakMap<Player, SelectionState>();

function getSelection(player: Player): SelectionState {
  let state = selectionCache.get(player);
  if (!state) {
    state = {
      dimensionId: null,
      pos1: null,
      pos2: null,
      pos1Box: null,
      pos2Box: null,
      boundsBox: null,
    };
    selectionCache.set(player, state);
  }
  return state;
}

function clearShapes(state: SelectionState): void {
  if (state.pos1Box) {
    state.pos1Box.remove();
    state.pos1Box = null;
  }
  if (state.pos2Box) {
    state.pos2Box.remove();
    state.pos2Box = null;
  }
  if (state.boundsBox) {
    state.boundsBox.remove();
    state.boundsBox = null;
  }
}

function clearSelection(player: Player): void {
  const state = selectionCache.get(player);
  if (state) {
    clearShapes(state);
    selectionCache.delete(player);
  }
}

function resetIfDimensionChanged(state: SelectionState, dimensionId: string): void {
  if (state.dimensionId === null || state.dimensionId === dimensionId) {
    state.dimensionId = dimensionId;
    return;
  }
  clearShapes(state);
  state.pos1 = null;
  state.pos2 = null;
  state.dimensionId = dimensionId;
}

function getBounds(pos1: Vector3, pos2: Vector3): {
  min: Vector3;
  max: Vector3;
  size: Vector3;
} {
  const min: Vector3 = {
    x: Math.min(pos1.x, pos2.x),
    y: Math.min(pos1.y, pos2.y),
    z: Math.min(pos1.z, pos2.z),
  };
  const max: Vector3 = {
    x: Math.max(pos1.x, pos2.x),
    y: Math.max(pos1.y, pos2.y),
    z: Math.max(pos1.z, pos2.z),
  };
  const size: Vector3 = {
    x: max.x - min.x + 1,
    y: max.y - min.y + 1,
    z: max.z - min.z + 1,
  };
  return { min, max, size };
}

function updateBoundsVisual(player: Player, state: SelectionState): void {
  if (state.boundsBox) {
    state.boundsBox.remove();
    state.boundsBox = null;
  }
  if (!state.pos1 || !state.pos2) return;

  const { min, max, size } = getBounds(state.pos1, state.pos2);
  const center: Vector3 = {
    x: (min.x + max.x + 1) / 2,
    y: (min.y + max.y + 1) / 2,
    z: (min.z + max.z + 1) / 2,
  };
  const box = new DebugBox({ dimension: player.dimension, ...center });
  box.bound = size;
  box.color = { red: 1, green: 1, blue: 1, alpha: 1 };
  debugDrawer.addShape(box, player.dimension);
  state.boundsBox = box;
}

function formatSelectionInfo(state: SelectionState): string {
  if (!state.pos1 || !state.pos2) return "";
  const { size } = getBounds(state.pos1, state.pos2);
  return ` (size: ${size.x}x${size.y}x${size.z})`;
}

const openStructureSaverForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  const state = getSelection(player);
  if (!state.pos1 || !state.pos2 || state.dimensionId !== player.dimension.id) {
    player.sendMessage(
      messageBuilder("Set Pos1 (left-click) and Pos2 (right-click) first.", "StructureSaver"),
    );
    return;
  }

  const { min, max, size } = getBounds(state.pos1, state.pos2);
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
    clearSelection(player);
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
  .addEventHandler("playerBreakBlockBefore", (ev) => {
    ev.cancel = true;
    const player = ev.player;
    const state = getSelection(player);
    resetIfDimensionChanged(state, player.dimension.id);
    const pos = ev.block.location;

    if (state.pos1Box) state.pos1Box.remove();
    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos, 0.5),
    });
    box.color = { red: 0, green: 1, blue: 0, alpha: 1 };
    box.scale = 1.05;
    debugDrawer.addShape(box, player.dimension);

    state.pos1 = pos;
    state.pos1Box = box;
    updateBoundsVisual(player, state);

    player.sendMessage(
      messageBuilder(
        `Pos1 set to (${pos.x}, ${pos.y}, ${pos.z})${formatSelectionInfo(state)}`,
        "StructureSaver",
      ),
    );
  })
  .addEventHandler("playerInteractWithBlockBefore", (ev) => {
    ev.cancel = true;
    if (!ev.isFirstEvent) return;
    const player = ev.player;
    const state = getSelection(player);
    resetIfDimensionChanged(state, player.dimension.id);
    const pos = ev.block.location;

    if (state.pos2Box) state.pos2Box.remove();
    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos, 0.5),
    });
    box.color = { red: 1, green: 0, blue: 0, alpha: 1 };
    box.scale = 1.05;
    debugDrawer.addShape(box, player.dimension);

    state.pos2 = pos;
    state.pos2Box = box;
    updateBoundsVisual(player, state);

    player.sendMessage(
      messageBuilder(
        `Pos2 set to (${pos.x}, ${pos.y}, ${pos.z})${formatSelectionInfo(state)}`,
        "StructureSaver",
      ),
    );
  })
  .addEventHandler("itemUseBefore", (ev) => {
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
structureSaver.register();
