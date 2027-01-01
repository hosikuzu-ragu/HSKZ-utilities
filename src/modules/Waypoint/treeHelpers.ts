import { MAX_TREE_LINES } from "./config.ts";
import { WaypointStorage } from "./storage.ts";
import {
  buildPathInStore,
  buildTreeLinesInStore,
  canAccessInStore,
  countDescendantsInStore,
  countVisibleChildrenInStore,
  getEffectivePermissionInStore,
  getValidMoveTargetsInStore,
  listChildrenInStore,
  resolvePathInStore,
  searchNodesInStore,
} from "./treePure.ts";
import type {
  ActionResult,
  FolderNode,
  WaypointNode,
  WaypointPermission,
  WaypointTreeNode,
} from "./types.ts";

export {
  buildPathInStore,
  buildTreeLinesInStore,
  canAccessInStore,
  compareByName,
  countDescendantsInStore,
  countVisibleChildrenInStore,
  getEffectivePermissionInStore,
  getValidMoveTargetsInStore,
  hasDuplicateSibling,
  isDescendantOf,
  listChildrenInStore,
  parsePathSegments,
  resolvePathInStore,
  searchNodesInStore,
} from "./treePure.ts";

export function getNode(nodeId: string): WaypointTreeNode | undefined {
  return WaypointStorage.load().nodes[nodeId];
}

export function getEffectivePermission(nodeId: string): WaypointPermission {
  return getEffectivePermissionInStore(WaypointStorage.load(), nodeId);
}

export function canAccess(nodeId: string, playerIsAdmin: boolean): boolean {
  return canAccessInStore(WaypointStorage.load(), nodeId, playerIsAdmin);
}

export function getPath(nodeId: string | null): string {
  return buildPathInStore(WaypointStorage.load(), nodeId);
}

export function resolvePath(
  rawPath: string,
  playerIsAdmin: boolean,
): ActionResult<{ node: WaypointTreeNode | null }> {
  return resolvePathInStore(WaypointStorage.load(), rawPath, playerIsAdmin);
}

export function listChildren(
  parentId: string | null,
  playerIsAdmin: boolean,
): { folders: FolderNode[]; waypoints: WaypointNode[] } {
  return listChildrenInStore(WaypointStorage.load(), parentId, playerIsAdmin);
}

export function countVisibleChildren(folderId: string, playerIsAdmin: boolean): number {
  return countVisibleChildrenInStore(WaypointStorage.load(), folderId, playerIsAdmin);
}

export function buildTreeLines(
  rootFolderId: string | null,
  playerIsAdmin: boolean,
  maxLines = MAX_TREE_LINES,
): string[] {
  return buildTreeLinesInStore(WaypointStorage.load(), rootFolderId, playerIsAdmin, maxLines);
}

export function searchNodes(
  keyword: string,
  playerIsAdmin: boolean,
): { folders: FolderNode[]; waypoints: WaypointNode[] } {
  return searchNodesInStore(WaypointStorage.load(), keyword, playerIsAdmin);
}

export function countDescendants(folderId: string): {
  folders: number;
  waypoints: number;
} {
  return countDescendantsInStore(WaypointStorage.load(), folderId);
}

export function getValidMoveTargets(
  nodeId: string,
): Array<{ id: string | null; path: string }> {
  return getValidMoveTargetsInStore(WaypointStorage.load(), nodeId);
}
