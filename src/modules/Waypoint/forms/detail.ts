import type { Player } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import {
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  showCustomForm,
} from "../../../utils/FormUI/main.ts";
import { formatDimensionShort } from "../config.ts";
import { WaypointManager } from "../manager.ts";
import type { WaypointTreeNode } from "../types.ts";
import { formatPermissionText } from "./shared.ts";

export type WaypointDetailAction =
  | "teleport"
  | "toggleFavorite"
  | "edit"
  | "move"
  | "delete"
  | "back"
  | "exit";

export const showWaypointDetailForm = async (
  player: Player,
  waypointId: string,
  playerIsAdmin: boolean,
  allowEdit: boolean,
): Promise<WaypointDetailAction> => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(waypointId);
  if (!node || node.type !== "waypoint" || !WaypointManager.canAccess(node.id, playerIsAdmin)) {
    return "back";
  }

  const form = new CustomForm(player, node.name);
  const state: { action: WaypointDetailAction } = { action: "exit" };

  form.label(indentLabel(`Path: ${WaypointManager.getPath(node.id)}`));
  form.label(indentLabel(`Dimension: ${formatDimensionShort(node.dimensionId)}`));
  form.label(indentLabel(`Pos: ${node.location.x}, ${node.location.y}, ${node.location.z}`));
  form.label(indentLabel(`Rot: pitch ${node.rotation.x}, yaw ${node.rotation.y}`));
  form.label(indentLabel(`Permission: ${formatPermissionText(node)}`));
  if (node.description.length > 0) {
    form.label(indentLabel(`Note: ${node.description}`));
  }
  form.label(indentLabel(`Created by: ${node.createdBy}`));

  form.divider();

  const isFav = WaypointManager.isFavorite(player, node.id);

  form.button("Teleport", () => {
    state.action = "teleport";
    form.close();
  });
  form.button(isFav ? "Remove Favorite" : "Add Favorite", () => {
    state.action = "toggleFavorite";
    form.close();
  });

  if (allowEdit && playerIsAdmin) {
    addTwoButtonRow(
      form,
      "Edit",
      () => {
        state.action = "edit";
      },
      "Move",
      () => {
        state.action = "move";
      },
    );
    addTwoButtonRow(
      form,
      "Delete",
      () => {
        state.action = "delete";
      },
      "Back",
      () => {
        state.action = "back";
      },
    );
  } else {
    form.button("Back", () => {
      state.action = "back";
      form.close();
    });
  }

  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === undefined) return "exit";
  return state.action;
};

export type FolderManageAction = "edit" | "move" | "delete" | "back" | "exit";

export const showFolderManageForm = async (
  player: Player,
  folderId: string,
): Promise<FolderManageAction> => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(folderId);
  if (!node || node.type !== "folder") return "back";

  const descendants = WaypointManager.countDescendants(folderId);
  const form = new CustomForm(player, `Folder: ${node.name}`);
  const state: { action: FolderManageAction } = { action: "exit" };

  form.label(indentLabel(`Path: ${WaypointManager.getPath(folderId)}`));
  form.label(indentLabel(`Permission: ${formatPermissionText(node)}`));
  form.label(
    indentLabel(
      `Contains: ${descendants.folders} folder(s), ${descendants.waypoints} waypoint(s)`,
    ),
  );
  form.divider();

  form.button("Edit", () => {
    state.action = "edit";
    form.close();
  });
  form.button("Move", () => {
    state.action = "move";
    form.close();
  });
  addTwoButtonRow(
    form,
    "Delete",
    () => {
      state.action = "delete";
    },
    "Back",
    () => {
      state.action = "back";
    },
  );

  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === undefined) return "exit";
  return state.action;
};

export const confirmDeleteNode = async (
  player: Player,
  node: WaypointTreeNode,
): Promise<boolean> => {
  const fullPath = WaypointManager.getPath(node.id);
  let body: string;

  if (node.type === "folder") {
    const counts = WaypointManager.countDescendants(node.id);
    const total = counts.folders + counts.waypoints;
    body =
      total > 0
        ? `Delete folder "${fullPath}"?\nContains: ${counts.folders} folder(s), ${counts.waypoints} waypoint(s).\nAll contents will be permanently deleted.`
        : `Delete empty folder "${fullPath}"?`;
  } else {
    body = `Delete waypoint "${fullPath}"?`;
  }

  return confirmDialog(player, {
    title: "Confirm Delete",
    body,
    confirmLabel: "Delete",
    cancelLabel: "Cancel",
    logTag: "Waypoint",
  });
};
