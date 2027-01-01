import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { waitNextFormTick } from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { formatDimensionShort } from "./config.ts";
import {
  confirmDeleteNode,
  showFolderManageForm,
  showWaypointDetailForm,
} from "./forms/detail.ts";
import {
  showFolderEditorForm,
  showMoveNodeForm,
  showWaypointEditorForm,
} from "./forms/editors.ts";
import { showExplorerForm } from "./forms/explorer.ts";
import type { ExplorerUIState, WaypointFormMode } from "./forms/shared.ts";
import { WaypointManager } from "./manager.ts";
import { WaypointStorage } from "./storage.ts";

export type { WaypointFormMode } from "./forms/shared.ts";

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
