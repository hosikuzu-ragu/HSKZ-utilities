import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableBoolean,
  ObservableString,
} from "@minecraft/server-ui";
import {
  addPaginationRow,
  addTwoButtonRow,
  indentLabel,
  paginate,
  showCustomForm,
} from "../../../utils/FormUI/main.ts";
import { FORM_PAGE_SIZE } from "../config.ts";
import { WaypointManager } from "../manager.ts";
import { WaypointStorage } from "../storage.ts";
import type { WaypointTreeNode } from "../types.ts";
import {
  formatFolderMeta,
  formatWaypointMeta,
} from "./shared.ts";
import type { ExplorerUIState, WaypointFormMode } from "./shared.ts";

export type ExplorerAction =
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

export const showExplorerForm = async (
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
