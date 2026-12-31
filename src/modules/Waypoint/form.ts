import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import {
  addPaginationRow,
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  paginate,
  parseFiniteNumber,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { messageBuilder } from "../../utils/logger.ts";
import {
  clampPitch,
  formatDimensionShort,
  FORM_PAGE_SIZE,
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

export type WaypointFormMode = "browse" | "editor";

type ExplorerAction =
  | { type: "search"; query: string }
  | { type: "clearSearch" }
  | { type: "parentFolder" }
  | { type: "openFolder"; folderId: string }
  | { type: "openWaypoint"; waypointId: string }
  | { type: "backPos" }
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
  return indentLabel(text);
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
  return indentLabel(text);
}

function formatPermissionText(node: WaypointTreeNode): string {
  const effectivePerm = WaypointManager.getEffectivePermission(node.id);
  return effectivePerm === "admin" && node.permission === "any"
    ? "any (inherited: admin)"
    : node.permission;
}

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
  const paged = paginate(combined, uiState.page, FORM_PAGE_SIZE);
  uiState.page = paged.page;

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

  // Top section: path and quick access
  form.label(
    indentLabel(isSearching ? `Search: "${uiState.searchQuery}"` : `Path: ${currentPath}`),
  );

  if (!isEditor && !isSearching && uiState.currentFolderId === null) {
    const prevPos = WaypointStorage.getPrevPos(player);
    if (prevPos) {
      form.button("Back to Prev Pos", () => {
        state.action = { type: "backPos" };
        form.close();
      });
    }

    const favorites = WaypointManager.getFavoriteWaypoints(player);
    const favIds = new Set(favorites.map((wp) => wp.id));
    if (favorites.length > 0) {
      form.header("Favorites");
      for (const wp of favorites) {
        form.button(`[FAV] ${wp.name}`, () => {
          state.action = { type: "openWaypoint", waypointId: wp.id };
          form.close();
        });
        form.label(formatWaypointMeta(wp, true));
      }
      form.divider();
    }

    const recent = WaypointManager.getRecentWaypoints(player).filter(
      (wp) => !favIds.has(wp.id),
    );
    if (recent.length > 0) {
      form.header("Recent");
      for (const wp of recent) {
        form.button(`[REC] ${wp.name}`, () => {
          state.action = { type: "openWaypoint", waypointId: wp.id };
          form.close();
        });
        form.label(formatWaypointMeta(wp, true));
      }
      form.divider();
    }
  }

  if (!isSearching && uiState.currentFolderId !== null) {
    form.button(".. (Up)", () => {
      state.action = { type: "parentFolder" };
      form.close();
    });
  }

  form.header(`${paged.totalItems} items (Page ${paged.page + 1}/${paged.totalPages})`);

  if (paged.pageItems.length === 0) {
    form.label(indentLabel(isSearching ? "No matching entries." : "Empty folder."));
  } else {
    for (let i = 0; i < paged.pageItems.length; i++) {
      if (i > 0) {
        form.divider();
      }
      const item = paged.pageItems[i];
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

  addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
    state.action = { type: "page", page: nextPage };
  });

  // Bottom section: editor actions, search bar, and browse options
  form.divider();

  if (isEditor && !isSearching) {
    addTwoButtonRow(
      form,
      "+ Waypoint",
      () => {
        state.action = { type: "createWaypoint" };
      },
      "+ Folder",
      () => {
        state.action = { type: "createFolder" };
      },
    );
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
    addTwoButtonRow(
      form,
      "Search",
      () => {
        state.action = { type: "search", query: searchObs.getData() };
      },
      "Clear",
      () => {
        state.action = { type: "clearSearch" };
      },
    );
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

  const closedReason = await showCustomForm(player, form, "Waypoint", () => {
    if (quickTpObs && quickTpListener) {
      quickTpObs.unsubscribe(quickTpListener);
    }
  });
  if (closedReason === undefined) return undefined;
  return state.action;
};

type WaypointDetailAction =
  | "teleport"
  | "toggleFavorite"
  | "edit"
  | "move"
  | "delete"
  | "back"
  | "exit";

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

type FolderManageAction = "edit" | "move" | "delete" | "back" | "exit";

const showFolderManageForm = async (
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

const confirmDeleteNode = async (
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
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "clearSearch") {
      uiState.searchQuery = "";
      uiState.page = 0;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "page") {
      uiState.page = action.page;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "parentFolder") {
      const current =
        uiState.currentFolderId !== null ? WaypointManager.getNode(uiState.currentFolderId) : undefined;
      uiState.currentFolderId = current?.parentId ?? null;
      uiState.page = 0;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "openFolder") {
      uiState.currentFolderId = action.folderId;
      uiState.searchQuery = "";
      uiState.page = 0;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "backPos") {
      const backRes = WaypointManager.teleportBack(player);
      if (backRes.ok) {
        const { dimensionId, location } = backRes.position;
        player.sendMessage(
          messageBuilder(
            `Returned to ${formatDimensionShort(dimensionId)} (${Math.round(location.x)}, ${Math.round(location.y)}, ${Math.round(location.z)}).`,
            "Waypoint",
          ),
        );
      } else {
        player.sendMessage(messageBuilder(backRes.error, "Waypoint"));
      }
      return;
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

      if (!(await waitNextFormTick(player))) return;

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
          if (!(await waitNextFormTick(player))) return;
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
        if (detailAction === "toggleFavorite") {
          const favRes = WaypointManager.toggleFavorite(player, action.waypointId);
          if (favRes.ok) {
            player.sendMessage(
              messageBuilder(
                favRes.isFavorite ? "Added to favorites." : "Removed from favorites.",
                "Waypoint",
              ),
            );
          } else {
            player.sendMessage(messageBuilder(favRes.error, "Waypoint"));
          }
          if (!(await waitNextFormTick(player))) return;
          continue;
        }
        if (!allowEdit) {
          stayInDetail = false;
          break;
        }
        if (detailAction === "edit") {
          const wp = WaypointManager.getNode(action.waypointId);
          if (!wp || wp.type !== "waypoint") break;
          if (!(await waitNextFormTick(player))) return;
          const editRes = await showWaypointEditorForm(player, wp.parentId, wp);
          if (editRes === "exit" || !player.isValid) return;
          if (!(await waitNextFormTick(player))) return;
          continue;
        }
        if (detailAction === "move") {
          if (!(await waitNextFormTick(player))) return;
          const moveRes = await showMoveNodeForm(player, action.waypointId);
          if (moveRes === "exit" || !player.isValid) return;
          if (!(await waitNextFormTick(player))) return;
          continue;
        }
        if (detailAction === "delete") {
          const wp = WaypointManager.getNode(action.waypointId);
          if (!wp || wp.type !== "waypoint") break;
          if (!(await waitNextFormTick(player))) return;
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
          if (!(await waitNextFormTick(player))) return;
        }
      }
      continue;
    }

    if (mode !== "editor" || !playerIsAdmin) {
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "createWaypoint") {
      if (!(await waitNextFormTick(player))) return;
      const res = await showWaypointEditorForm(player, uiState.currentFolderId);
      if (res === "exit" || !player.isValid) return;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "createFolder") {
      if (!(await waitNextFormTick(player))) return;
      const res = await showFolderEditorForm(player, uiState.currentFolderId);
      if (res === "exit" || !player.isValid) return;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "manageFolder" && uiState.currentFolderId !== null) {
      const folderId = uiState.currentFolderId;
      if (!(await waitNextFormTick(player))) return;

      const manageAction = await showFolderManageForm(player, folderId);
      if (manageAction === "exit" || !player.isValid) return;

      if (manageAction === "back") {
        if (!(await waitNextFormTick(player))) return;
        continue;
      }
      if (manageAction === "edit") {
        const folder = WaypointManager.getNode(folderId);
        if (folder && folder.type === "folder") {
          if (!(await waitNextFormTick(player))) return;
          const editRes = await showFolderEditorForm(player, folder.parentId, folder);
          if (editRes === "exit" || !player.isValid) return;
        }
        if (!(await waitNextFormTick(player))) return;
        continue;
      }
      if (manageAction === "move") {
        if (!(await waitNextFormTick(player))) return;
        const moveRes = await showMoveNodeForm(player, folderId);
        if (moveRes === "exit" || !player.isValid) return;
        if (!(await waitNextFormTick(player))) return;
        continue;
      }
      if (manageAction === "delete") {
        const folder = WaypointManager.getNode(folderId);
        if (folder && folder.type === "folder") {
          const parentId = folder.parentId;
          if (!(await waitNextFormTick(player))) return;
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
        if (!(await waitNextFormTick(player))) return;
      }
    }
  }
};

mainFormManager.register({
  title: "Waypoints",
  requiredPermissionLevel: CommandPermissionLevel.Any,
  callback: (player) => waypointForm(player, null, "browse"),
  active: true,
  category: "general",
  order: 10,
});

mainFormManager.register({
  title: "Waypoints Editor",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: (player) => waypointForm(player, null, "editor"),
  active: true,
  category: "admin",
  order: 10,
});
