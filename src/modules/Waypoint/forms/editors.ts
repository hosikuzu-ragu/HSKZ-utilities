import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import {
  addTwoButtonRow,
  indentLabel,
  parseFiniteNumber,
  showCustomForm,
} from "../../../utils/FormUI/main.ts";
import { messageBuilder } from "../../../shared/utils/Logger/index.ts";
import {
  clampPitch,
  formatDimensionShort,
  roundCoord,
  roundRot,
} from "../config.ts";
import { WaypointManager } from "../manager.ts";
import type { FolderNode, WaypointNode } from "../types.ts";
import {
  DIMENSION_VALUES,
  FOLDER_PERMISSION_ITEMS,
  PERMISSION_VALUES,
  WAYPOINT_PERMISSION_ITEMS,
} from "./shared.ts";

export const showWaypointEditorForm = async (
  player: Player,
  parentId: string | null,
  existing?: WaypointNode,
): Promise<"saved" | "cancel" | "exit"> => {
  if (!player.isValid) return "exit";

  const isEdit = existing !== undefined;
  const form = new CustomForm(player, isEdit ? `Edit: ${existing.name}` : "New Waypoint");
  const state: { action: "save" | "cancel" | "exit" } = { action: "exit" };

  const nameObs = new ObservableString(existing?.name ?? "", { clientWritable: true });
  const descObs = new ObservableString(existing?.description ?? "", { clientWritable: true });
  const permObs = new ObservableNumber(
    existing?.permission === "admin" ? 1 : 0,
    { clientWritable: true },
  );

  const initDimId = isEdit ? existing.dimensionId : player.dimension.id;
  const initLoc = isEdit
    ? existing.location
    : {
        x: roundCoord(player.location.x),
        y: roundCoord(player.location.y),
        z: roundCoord(player.location.z),
      };
  const initRot = isEdit
    ? existing.rotation
    : {
        x: roundRot(player.getRotation().x),
        y: roundRot(player.getRotation().y),
      };

  const dimValues = DIMENSION_VALUES.includes(initDimId)
    ? [...DIMENSION_VALUES]
    : [...DIMENSION_VALUES, initDimId];
  const dimItems: DropdownItemData[] = dimValues.map((dimId, index) => ({
    label: formatDimensionShort(dimId),
    value: index,
  }));

  const dimObs = new ObservableNumber(Math.max(0, dimValues.indexOf(initDimId)), {
    clientWritable: true,
  });
  const xObs = new ObservableString(String(initLoc.x), { clientWritable: true });
  const yObs = new ObservableString(String(initLoc.y), { clientWritable: true });
  const zObs = new ObservableString(String(initLoc.z), { clientWritable: true });
  const pitchObs = new ObservableString(String(initRot.x), { clientWritable: true });
  const yawObs = new ObservableString(String(initRot.y), { clientWritable: true });

  form.label(
    indentLabel(
      isEdit
        ? `Path: ${WaypointManager.getPath(existing.id)}`
        : `Folder: ${WaypointManager.getPath(parentId)}`,
    ),
  );
  form.textField("Name", nameObs);
  form.textField("Note (optional)", descObs);
  form.dropdown("Permission", permObs, WAYPOINT_PERMISSION_ITEMS);

  form.divider();
  form.header("Position & Rotation");
  form.dropdown("Dimension", dimObs, dimItems);
  form.textField("X", xObs);
  form.textField("Y", yObs);
  form.textField("Z", zObs);
  form.textField("Pitch (-90 to 90)", pitchObs);
  form.textField("Yaw", yawObs);
  form.button("Use Current Pos", () => {
    if (!player.isValid) return;
    const currentDimIdx = dimValues.indexOf(player.dimension.id);
    if (currentDimIdx >= 0) {
      dimObs.setData(currentDimIdx);
    }
    xObs.setData(String(roundCoord(player.location.x)));
    yObs.setData(String(roundCoord(player.location.y)));
    zObs.setData(String(roundCoord(player.location.z)));
    const rot = player.getRotation();
    pitchObs.setData(String(roundRot(rot.x)));
    yawObs.setData(String(roundRot(rot.y)));
  });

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

  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === undefined) return "exit";

  if (state.action === "save") {
    const x = parseFiniteNumber(xObs.getData());
    const y = parseFiniteNumber(yObs.getData());
    const z = parseFiniteNumber(zObs.getData());
    const pitch = parseFiniteNumber(pitchObs.getData());
    const yaw = parseFiniteNumber(yawObs.getData());

    if (
      x === undefined ||
      y === undefined ||
      z === undefined ||
      pitch === undefined ||
      yaw === undefined
    ) {
      player.sendMessage(
        messageBuilder("Coordinates and rotation must be valid numbers.", "Waypoint"),
      );
      return "cancel";
    }

    const dimensionId = dimValues[dimObs.getData()] ?? initDimId;
    const location = { x, y, z };
    const rotation = { x: clampPitch(pitch), y: roundRot(yaw) };
    const permission = PERMISSION_VALUES[permObs.getData()] ?? "any";

    const result = isEdit
      ? WaypointManager.updateWaypoint(existing.id, {
          name: nameObs.getData(),
          description: descObs.getData(),
          permission,
          dimensionId,
          location,
          rotation,
        })
      : WaypointManager.createWaypoint(
          parentId,
          nameObs.getData(),
          dimensionId,
          location,
          rotation,
          descObs.getData(),
          permission,
          player.name,
        );

    if (result.ok) {
      player.sendMessage(
        messageBuilder(
          `${isEdit ? "Updated" : "Created"} waypoint "${WaypointManager.getPath(result.node.id)}".`,
          "Waypoint",
        ),
      );
      return "saved";
    }
    player.sendMessage(messageBuilder(result.error, "Waypoint"));
    return "cancel";
  }

  return state.action === "cancel" ? "cancel" : "exit";
};

export const showFolderEditorForm = async (
  player: Player,
  parentId: string | null,
  existing?: FolderNode,
): Promise<"saved" | "cancel" | "exit"> => {
  if (!player.isValid) return "exit";

  const isEdit = existing !== undefined;
  const form = new CustomForm(player, isEdit ? `Edit Folder: ${existing.name}` : "New Folder");
  const state: { action: "save" | "cancel" | "exit" } = { action: "exit" };

  const nameObs = new ObservableString(existing?.name ?? "", { clientWritable: true });
  const permObs = new ObservableNumber(
    existing?.permission === "admin" ? 1 : 0,
    { clientWritable: true },
  );

  form.label(
    indentLabel(
      isEdit
        ? `Path: ${WaypointManager.getPath(existing.id)}`
        : `Parent: ${WaypointManager.getPath(parentId)}`,
    ),
  );
  form.textField("Folder Name", nameObs);
  form.dropdown("Permission", permObs, FOLDER_PERMISSION_ITEMS);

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

  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === undefined) return "exit";

  if (state.action === "save") {
    const permission = PERMISSION_VALUES[permObs.getData()] ?? "any";
    const result = isEdit
      ? WaypointManager.updateFolder(existing.id, {
          name: nameObs.getData(),
          permission,
        })
      : WaypointManager.createFolder(parentId, nameObs.getData(), permission, player.name);

    if (result.ok) {
      player.sendMessage(
        messageBuilder(
          `${isEdit ? "Updated" : "Created"} folder "${WaypointManager.getPath(result.node.id)}".`,
          "Waypoint",
        ),
      );
      return "saved";
    }
    player.sendMessage(messageBuilder(result.error, "Waypoint"));
    return "cancel";
  }

  return state.action === "cancel" ? "cancel" : "exit";
};

export const showMoveNodeForm = async (
  player: Player,
  nodeId: string,
): Promise<"moved" | "cancel" | "exit"> => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(nodeId);
  if (!node) return "cancel";

  const targets = WaypointManager.getValidMoveTargets(nodeId);
  if (targets.length === 0) {
    player.sendMessage(messageBuilder("No other folders available.", "Waypoint"));
    return "cancel";
  }

  const targetItems: DropdownItemData[] = targets.map((t, index) => ({
    label: t.path,
    value: index,
  }));
  const targetObs = new ObservableNumber(0, { clientWritable: true });

  const form = new CustomForm(player, `Move: ${node.name}`);
  const state: { action: "move" | "cancel" | "exit" } = { action: "exit" };

  form.label(indentLabel(`Current: ${WaypointManager.getPath(node.id)}`));
  form.dropdown("Destination", targetObs, targetItems);
  addTwoButtonRow(
    form,
    "Move",
    () => {
      state.action = "move";
    },
    "Cancel",
    () => {
      state.action = "cancel";
    },
  );

  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === undefined) return "exit";
  if (state.action !== "move") return state.action;

  const selectedTarget = targets[targetObs.getData()];
  if (!selectedTarget) return "cancel";

  const moveResult = WaypointManager.moveNode(nodeId, selectedTarget.id);
  if (moveResult.ok) {
    player.sendMessage(
      messageBuilder(`Moved to "${WaypointManager.getPath(moveResult.node.id)}".`, "Waypoint"),
    );
    return "moved";
  }
  player.sendMessage(messageBuilder(moveResult.error, "Waypoint"));
  return "cancel";
};
