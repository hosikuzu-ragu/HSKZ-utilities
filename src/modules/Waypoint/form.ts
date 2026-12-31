import { CommandPermissionLevel, system } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  DataDrivenScreenClosedReason,
  MessageBox,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData, MessageBoxResult } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { Logger, messageBuilder } from "../../utils/logger.ts";
import {
  clampPitch,
  formatDimensionShort,
  FORM_PAGE_SIZE,
  parseFiniteNumber,
  roundCoord,
  roundRot,
} from "./config.ts";
import { WaypointManager } from "./manager.ts";
import { WaypointStorage } from "./storage.ts";
import type {
  FolderNode,
  WaypointNode,
  WaypointPermission,
  WaypointTreeNode,
} from "./types.ts";

const PERMISSION_VALUES: readonly WaypointPermission[] = ["any", "admin"];
const LABEL_INDENT = "\u00A0\u00A0";

const DIMENSION_VALUES: readonly string[] = [
  "minecraft:overworld",
  "minecraft:nether",
  "minecraft:the_end",
];

const FOLDER_PERMISSION_ITEMS: DropdownItemData[] = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only (locks subtree)", value: 1 },
];

const WAYPOINT_PERMISSION_ITEMS: DropdownItemData[] = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only", value: 1 },
];

interface ExplorerUIState {
  currentFolderId: string | null;
  searchQuery: string;
  page: number;
}

type ExplorerAction =
  | { type: "search"; query: string }
  | { type: "clearSearch" }
  | { type: "parentFolder" }
  | { type: "openFolder"; folderId: string }
  | { type: "openWaypoint"; waypointId: string }
  | { type: "page"; page: number }
  | { type: "createWaypoint" }
  | { type: "createFolder" }
  | { type: "manageFolder" }
  | undefined;

function formatWaypointMeta(wp: WaypointNode, includePath: boolean): string {
  const dim = formatDimensionShort(wp.dimensionId);
  const coords = `${Math.round(wp.location.x)}, ${Math.round(wp.location.y)}, ${Math.round(wp.location.z)}`;
  const adminTag = wp.permission === "admin" ? " [ADMIN]" : "";
  const base = `${dim} (${coords})${adminTag}`;
  const text = includePath ? `${WaypointManager.getPath(wp.id)} | ${base}` : base;
  return `${LABEL_INDENT}${text}`;
}

function formatFolderMeta(
  folder: FolderNode,
  playerIsAdmin: boolean,
  includePath: boolean,
): string {
  const count = WaypointManager.countVisibleChildren(folder.id, playerIsAdmin);
  const adminTag = folder.permission === "admin" ? " [ADMIN]" : "";
  const base = `${count} item(s)${adminTag}`;
  const text = includePath ? `${WaypointManager.getPath(folder.id)} | ${base}` : base;
  return `${LABEL_INDENT}${text}`;
}

export type WaypointFormMode = "browse" | "editor";

const showExplorerForm = async (
  player: Player,
  uiState: ExplorerUIState,
  playerIsAdmin: boolean,
  mode: WaypointFormMode,
): Promise<ExplorerAction> => {
  if (!player.isValid) return undefined;

  const isEditor = mode === "editor" && playerIsAdmin;

  if (uiState.currentFolderId !== null) {
    const folder = WaypointManager.getNode(uiState.currentFolderId);
    if (
      !folder ||
      folder.type !== "folder" ||
      !WaypointManager.canAccess(folder.id, playerIsAdmin)
    ) {
      uiState.currentFolderId = null;
      uiState.page = 0;
    }
  }

  const isSearching = uiState.searchQuery.trim().length > 0;
  const quickTp = WaypointStorage.getQuickTp(player);
  const { folders, waypoints } = isSearching
    ? WaypointManager.search(uiState.searchQuery, playerIsAdmin)
    : WaypointManager.listChildren(uiState.currentFolderId, playerIsAdmin);

  const combined: WaypointTreeNode[] = [...folders, ...waypoints];
  const totalPages = Math.max(1, Math.ceil(combined.length / FORM_PAGE_SIZE));
  const currentPage = Math.min(Math.max(0, uiState.page), totalPages - 1);
  uiState.page = currentPage;
  const pageItems = combined.slice(
    currentPage * FORM_PAGE_SIZE,
    (currentPage + 1) * FORM_PAGE_SIZE,
  );

  const currentPath = WaypointManager.getPath(uiState.currentFolderId);
  const form = new CustomForm(player, isEditor ? "Waypoints (Editor)" : "Waypoints");
  const state: { action: ExplorerAction } = { action: undefined };

  const quickTpObs = !isEditor
    ? new ObservableBoolean(quickTp, { clientWritable: true })
    : undefined;
  const quickTpListener = quickTpObs
    ? quickTpObs.subscribe((enabled) => {
        WaypointStorage.setQuickTp(player, enabled);
      })
    : undefined;

  // Top section: path and folder/waypoint list
  form.label(
    `${LABEL_INDENT}${isSearching ? `Search: "${uiState.searchQuery}"` : `Path: ${currentPath}`}`,
  );

  if (!isSearching && uiState.currentFolderId !== null) {
    form.button(".. (Up)", () => {
      state.action = { type: "parentFolder" };
      form.close();
    });
  }

  form.header(`${combined.length} items (Page ${currentPage + 1}/${totalPages})`);

  if (pageItems.length === 0) {
    form.label(`${LABEL_INDENT}${isSearching ? "No matching entries." : "Empty folder."}`);
  } else {
    for (let i = 0; i < pageItems.length; i++) {
      if (i > 0) {
        form.divider();
      }
      const item = pageItems[i];
      if (item.type === "folder") {
        form.button(`[DIR] ${item.name}`, () => {
          state.action = { type: "openFolder", folderId: item.id };
          form.close();
        });
        form.label(formatFolderMeta(item, playerIsAdmin, isSearching));
      } else {
        form.button(`[WP] ${item.name}`, () => {
          state.action = { type: "openWaypoint", waypointId: item.id };
          form.close();
        });
        form.label(formatWaypointMeta(item, isSearching));
      }
    }
  }

  if (totalPages > 1) {
    form.divider();
    form.multiButtonRow([
      {
        label: "Prev",
        onClick: () => {
          state.action = { type: "page", page: currentPage - 1 };
          form.close();
        },
        options: { disabled: currentPage <= 0 },
      },
      {
        label: "Next",
        onClick: () => {
          state.action = { type: "page", page: currentPage + 1 };
          form.close();
        },
        options: { disabled: currentPage >= totalPages - 1 },
      },
    ]);
  }

  // Bottom section: editor actions, search bar, and browse options
  form.divider();

  if (isEditor && !isSearching) {
    form.multiButtonRow([
      {
        label: "+ Waypoint",
        onClick: () => {
          state.action = { type: "createWaypoint" };
          form.close();
        },
      },
      {
        label: "+ Folder",
        onClick: () => {
          state.action = { type: "createFolder" };
          form.close();
        },
      },
    ]);
    if (uiState.currentFolderId !== null) {
      form.button("Manage Folder", () => {
        state.action = { type: "manageFolder" };
        form.close();
      });
    }
  }

  const searchObs = new ObservableString(uiState.searchQuery, { clientWritable: true });
  form.textField("Search (all folders)", searchObs);

  if (isSearching) {
    form.multiButtonRow([
      {
        label: "Search",
        onClick: () => {
          state.action = { type: "search", query: searchObs.getData() };
          form.close();
        },
      },
      {
        label: "Clear",
        onClick: () => {
          state.action = { type: "clearSearch" };
          form.close();
        },
      },
    ]);
  } else {
    form.button("Search", () => {
      state.action = { type: "search", query: searchObs.getData() };
      form.close();
    });
  }

  if (quickTpObs) {
    form.toggle("Quick TP", quickTpObs);
  }

  form.closeButton();

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn("[Waypoint] Failed to show explorer form:", err);
    return undefined;
  } finally {
    if (quickTpObs && quickTpListener) {
      quickTpObs.unsubscribe(quickTpListener);
    }
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return undefined;
  }

  return state.action;
};

type WaypointDetailAction = "teleport" | "edit" | "move" | "delete" | "back" | "exit";

const showWaypointDetailForm = async (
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

  const fullPath = WaypointManager.getPath(node.id);
  const effectivePerm = WaypointManager.getEffectivePermission(node.id);
  const permText =
    effectivePerm === "admin" && node.permission === "any"
      ? "any (inherited: admin)"
      : node.permission;

  const form = new CustomForm(player, node.name);
  const state: { action: WaypointDetailAction } = { action: "exit" };

  form.label(`${LABEL_INDENT}Path: ${fullPath}`);
  form.label(`${LABEL_INDENT}Dimension: ${formatDimensionShort(node.dimensionId)}`);
  form.label(`${LABEL_INDENT}Pos: ${node.location.x}, ${node.location.y}, ${node.location.z}`);
  form.label(`${LABEL_INDENT}Rot: pitch ${node.rotation.x}, yaw ${node.rotation.y}`);
  form.label(`${LABEL_INDENT}Permission: ${permText}`);
  if (node.description.length > 0) {
    form.label(`${LABEL_INDENT}Note: ${node.description}`);
  }
  form.label(`${LABEL_INDENT}Created by: ${node.createdBy}`);

  form.divider();

  form.button("Teleport", () => {
    state.action = "teleport";
    form.close();
  });

  if (allowEdit && playerIsAdmin) {
    form.multiButtonRow([
      {
        label: "Edit",
        onClick: () => {
          state.action = "edit";
          form.close();
        },
      },
      {
        label: "Move",
        onClick: () => {
          state.action = "move";
          form.close();
        },
      },
    ]);
    form.multiButtonRow([
      {
        label: "Delete",
        onClick: () => {
          state.action = "delete";
          form.close();
        },
      },
      {
        label: "Back",
        onClick: () => {
          state.action = "back";
          form.close();
        },
      },
    ]);
  } else {
    form.button("Back", () => {
      state.action = "back";
      form.close();
    });
  }

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn(`[Waypoint] Failed to show detail form for "${node.name}":`, err);
    return "exit";
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return "exit";
  }

  return state.action;
};

const showWaypointEditorForm = async (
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
    isEdit
      ? `Path: ${WaypointManager.getPath(existing.id)}`
      : `Folder: ${WaypointManager.getPath(parentId)}`,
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

  form.multiButtonRow([
    {
      label: "Save",
      onClick: () => {
        state.action = "save";
        form.close();
      },
    },
    {
      label: "Cancel",
      onClick: () => {
        state.action = "cancel";
        form.close();
      },
    },
  ]);

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn("[Waypoint] Failed to show waypoint editor:", err);
    return "exit";
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return "exit";
  }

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

const showFolderEditorForm = async (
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
    isEdit
      ? `Path: ${WaypointManager.getPath(existing.id)}`
      : `Parent: ${WaypointManager.getPath(parentId)}`,
  );
  form.textField("Folder Name", nameObs);
  form.dropdown("Permission", permObs, FOLDER_PERMISSION_ITEMS);

  form.multiButtonRow([
    {
      label: "Save",
      onClick: () => {
        state.action = "save";
        form.close();
      },
    },
    {
      label: "Cancel",
      onClick: () => {
        state.action = "cancel";
        form.close();
      },
    },
  ]);

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn("[Waypoint] Failed to show folder editor:", err);
    return "exit";
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return "exit";
  }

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

type FolderManageAction = "edit" | "move" | "delete" | "back" | "exit";

const showFolderManageForm = async (
  player: Player,
  folderId: string,
): Promise<FolderManageAction> => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(folderId);
  if (!node || node.type !== "folder") return "back";

  const descendants = WaypointManager.countDescendants(folderId);
  const effectivePerm = WaypointManager.getEffectivePermission(folderId);
  const permText =
    effectivePerm === "admin" && node.permission === "any"
      ? "any (inherited: admin)"
      : node.permission;

  const form = new CustomForm(player, `Folder: ${node.name}`);
  const state: { action: FolderManageAction } = { action: "exit" };

  form.label(`${LABEL_INDENT}Path: ${WaypointManager.getPath(folderId)}`);
  form.label(`${LABEL_INDENT}Permission: ${permText}`);
  form.label(
    `${LABEL_INDENT}Contains: ${descendants.folders} folder(s), ${descendants.waypoints} waypoint(s)`,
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
  form.multiButtonRow([
    {
      label: "Delete",
      onClick: () => {
        state.action = "delete";
        form.close();
      },
    },
    {
      label: "Back",
      onClick: () => {
        state.action = "back";
        form.close();
      },
    },
  ]);

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn("[Waypoint] Failed to show folder manage form:", err);
    return "exit";
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return "exit";
  }

  return state.action;
};

const showMoveNodeForm = async (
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

  form.label(`Current: ${WaypointManager.getPath(node.id)}`);
  form.dropdown("Destination", targetObs, targetItems);
  form.multiButtonRow([
    {
      label: "Move",
      onClick: () => {
        state.action = "move";
        form.close();
      },
    },
    {
      label: "Cancel",
      onClick: () => {
        state.action = "cancel";
        form.close();
      },
    },
  ]);

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn("[Waypoint] Failed to show move form:", err);
    return "exit";
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return "exit";
  }

  if (state.action === "cancel") return "cancel";
  if (state.action === "exit") return "exit";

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

const confirmDeleteNode = async (
  player: Player,
  node: WaypointTreeNode,
): Promise<boolean> => {
  if (!player.isValid) return false;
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

  let res: MessageBoxResult;
  try {
    res = await new MessageBox(player, "Confirm Delete", {
      showHorizontalButtons: true,
    })
      .body(body)
      .button1("Delete")
      .button2("Cancel")
      .show();
  } catch (err) {
    Logger.warn("[Waypoint] Failed to show delete confirmation:", err);
    return false;
  }

  if (res.closeReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return false;
  }
  return res.selection === 0;
};

export const waypointForm = async (
  player: Player,
  initialFolderId: string | null = null,
  mode: WaypointFormMode = "browse",
): Promise<void> => {
  if (!player.isValid) return;
  if (mode === "editor" && !WaypointManager.isAdmin(player)) {
    player.sendMessage(
      messageBuilder("Admin permission is required for editor mode.", "Waypoint"),
    );
    return;
  }

  const uiState: ExplorerUIState = {
    currentFolderId: initialFolderId,
    searchQuery: "",
    page: 0,
  };

  while (player.isValid) {
    const playerIsAdmin = WaypointManager.isAdmin(player);
    if (mode === "editor" && !playerIsAdmin) {
      player.sendMessage(
        messageBuilder("Admin permission is required for editor mode.", "Waypoint"),
      );
      return;
    }
    const action = await showExplorerForm(player, uiState, playerIsAdmin, mode);
    if (!action || !player.isValid) return;

    if (action.type === "search") {
      uiState.searchQuery = action.query.trim();
      uiState.page = 0;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "clearSearch") {
      uiState.searchQuery = "";
      uiState.page = 0;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "page") {
      uiState.page = action.page;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "parentFolder") {
      const current =
        uiState.currentFolderId !== null ? WaypointManager.getNode(uiState.currentFolderId) : undefined;
      uiState.currentFolderId = current?.parentId ?? null;
      uiState.page = 0;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "openFolder") {
      uiState.currentFolderId = action.folderId;
      uiState.searchQuery = "";
      uiState.page = 0;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "openWaypoint") {
      if (mode === "browse" && WaypointStorage.getQuickTp(player)) {
        const tpRes = WaypointManager.teleportToWaypoint(player, action.waypointId);
        if (tpRes.ok) {
          player.sendMessage(
            messageBuilder(`Teleported to "${WaypointManager.getPath(tpRes.waypoint.id)}".`, "Waypoint"),
          );
        } else {
          player.sendMessage(messageBuilder(tpRes.error, "Waypoint"));
        }
        return;
      }

      await system.waitTicks(1);
      if (!player.isValid) return;

      let stayInDetail = true;
      while (stayInDetail && player.isValid) {
        const currentIsAdmin = WaypointManager.isAdmin(player);
        const allowEdit = mode === "editor" && currentIsAdmin;
        const detailAction = await showWaypointDetailForm(
          player,
          action.waypointId,
          currentIsAdmin,
          allowEdit,
        );
        if (detailAction === "exit" || !player.isValid) return;
        if (detailAction === "back") {
          stayInDetail = false;
          await system.waitTicks(1);
          break;
        }
        if (detailAction === "teleport") {
          const tpRes = WaypointManager.teleportToWaypoint(player, action.waypointId);
          if (tpRes.ok) {
            player.sendMessage(
              messageBuilder(
                `Teleported to "${WaypointManager.getPath(tpRes.waypoint.id)}".`,
                "Waypoint",
              ),
            );
          } else {
            player.sendMessage(messageBuilder(tpRes.error, "Waypoint"));
          }
          return;
        }
        if (!allowEdit) {
          stayInDetail = false;
          break;
        }
        if (detailAction === "edit") {
          const wp = WaypointManager.getNode(action.waypointId);
          if (!wp || wp.type !== "waypoint") break;
          await system.waitTicks(1);
          if (!player.isValid) return;
          const editRes = await showWaypointEditorForm(player, wp.parentId, wp);
          if (editRes === "exit" || !player.isValid) return;
          await system.waitTicks(1);
          continue;
        }
        if (detailAction === "move") {
          await system.waitTicks(1);
          if (!player.isValid) return;
          const moveRes = await showMoveNodeForm(player, action.waypointId);
          if (moveRes === "exit" || !player.isValid) return;
          await system.waitTicks(1);
          continue;
        }
        if (detailAction === "delete") {
          const wp = WaypointManager.getNode(action.waypointId);
          if (!wp || wp.type !== "waypoint") break;
          await system.waitTicks(1);
          if (!player.isValid) return;
          const confirmed = await confirmDeleteNode(player, wp);
          if (confirmed && player.isValid) {
            const delRes = WaypointManager.deleteNodeRecursive(wp.id);
            if (delRes.ok) {
              player.sendMessage(messageBuilder(`Deleted waypoint "${wp.name}".`, "Waypoint"));
            } else {
              player.sendMessage(messageBuilder(delRes.error, "Waypoint"));
            }
            stayInDetail = false;
          }
          await system.waitTicks(1);
        }
      }
      continue;
    }

    if (mode !== "editor" || !playerIsAdmin) {
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "createWaypoint") {
      await system.waitTicks(1);
      if (!player.isValid) return;
      const res = await showWaypointEditorForm(player, uiState.currentFolderId);
      if (res === "exit" || !player.isValid) return;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "createFolder") {
      await system.waitTicks(1);
      if (!player.isValid) return;
      const res = await showFolderEditorForm(player, uiState.currentFolderId);
      if (res === "exit" || !player.isValid) return;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "manageFolder" && uiState.currentFolderId !== null) {
      const folderId = uiState.currentFolderId;
      await system.waitTicks(1);
      if (!player.isValid) return;

      const manageAction = await showFolderManageForm(player, folderId);
      if (manageAction === "exit" || !player.isValid) return;

      if (manageAction === "back") {
        await system.waitTicks(1);
        continue;
      }
      if (manageAction === "edit") {
        const folder = WaypointManager.getNode(folderId);
        if (folder && folder.type === "folder") {
          await system.waitTicks(1);
          if (!player.isValid) return;
          const editRes = await showFolderEditorForm(player, folder.parentId, folder);
          if (editRes === "exit" || !player.isValid) return;
        }
        await system.waitTicks(1);
        continue;
      }
      if (manageAction === "move") {
        await system.waitTicks(1);
        if (!player.isValid) return;
        const moveRes = await showMoveNodeForm(player, folderId);
        if (moveRes === "exit" || !player.isValid) return;
        await system.waitTicks(1);
        continue;
      }
      if (manageAction === "delete") {
        const folder = WaypointManager.getNode(folderId);
        if (folder && folder.type === "folder") {
          const parentId = folder.parentId;
          await system.waitTicks(1);
          if (!player.isValid) return;
          const confirmed = await confirmDeleteNode(player, folder);
          if (confirmed && player.isValid) {
            const delRes = WaypointManager.deleteNodeRecursive(folder.id);
            if (delRes.ok) {
              player.sendMessage(
                messageBuilder(
                  `Deleted folder "${folder.name}" (${delRes.deletedFolders} folder(s), ${delRes.deletedWaypoints} waypoint(s)).`,
                  "Waypoint",
                ),
              );
              uiState.currentFolderId = parentId;
              uiState.page = 0;
            } else {
              player.sendMessage(messageBuilder(delRes.error, "Waypoint"));
            }
          }
        }
        await system.waitTicks(1);
      }
    }
  }
};

mainFormManager.register({
  title: "Waypoints",
  requiredPermissionLevel: CommandPermissionLevel.Any,
  callback: (player) => waypointForm(player, null, "browse"),
  active: true,
});

mainFormManager.register({
  title: "Waypoints Editor",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: (player) => waypointForm(player, null, "editor"),
  active: true,
});
