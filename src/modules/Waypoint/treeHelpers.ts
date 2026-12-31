import {
  formatDimensionShort,
  MAX_TREE_LINES,
  validateNodeName,
} from "./config.ts";
import { WaypointStorage } from "./storage.ts";
import type {
  ActionResult,
  FolderNode,
  WaypointNode,
  WaypointPermission,
  WaypointStoreData,
  WaypointTreeNode,
} from "./types.ts";

export function compareByName(a: WaypointTreeNode, b: WaypointTreeNode): number {
  return a.name.localeCompare(b.name);
}

export function getEffectivePermissionInStore(
  store: WaypointStoreData,
  nodeId: string,
): WaypointPermission {
  const visited = new Set<string>();
  let current: WaypointTreeNode | undefined = store.nodes[nodeId];
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.permission === "admin") return "admin";
    current = current.parentId !== null ? store.nodes[current.parentId] : undefined;
  }
  return "any";
}

export function canAccessInStore(
  store: WaypointStoreData,
  nodeId: string,
  playerIsAdmin: boolean,
): boolean {
  if (playerIsAdmin) return true;
  return getEffectivePermissionInStore(store, nodeId) === "any";
}

export function hasDuplicateSibling(
  store: WaypointStoreData,
  parentId: string | null,
  name: string,
  excludeId?: string,
): boolean {
  const lower = name.toLowerCase();
  for (const node of Object.values(store.nodes)) {
    if (node.parentId !== parentId) continue;
    if (excludeId !== undefined && node.id === excludeId) continue;
    if (node.name.toLowerCase() === lower) return true;
  }
  return false;
}

export function isDescendantOf(
  store: WaypointStoreData,
  candidateId: string,
  ancestorId: string,
): boolean {
  const visited = new Set<string>();
  let current: WaypointTreeNode | undefined = store.nodes[candidateId];
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.parentId === ancestorId) return true;
    current = current.parentId !== null ? store.nodes[current.parentId] : undefined;
  }
  return false;
}

export function buildPathInStore(
  store: WaypointStoreData,
  nodeId: string | null,
): string {
  if (nodeId === null) return "/";
  const parts: string[] = [];
  const visited = new Set<string>();
  let current: WaypointTreeNode | undefined = store.nodes[nodeId];
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    parts.push(current.name);
    current = current.parentId !== null ? store.nodes[current.parentId] : undefined;
  }
  if (parts.length === 0) return "/";
  return `/${parts.reverse().join("/")}`;
}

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

export function parsePathSegments(rawPath: string): ActionResult<{ segments: string[] }> {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === "/") {
    return { ok: true, segments: [] };
  }
  const rawParts = trimmed.split("/");
  const segments: string[] = [];
  for (const part of rawParts) {
    if (part.length === 0) continue;
    const valid = validateNodeName(part);
    if (!valid.ok) return valid;
    segments.push(valid.name);
  }
  return { ok: true, segments };
}

export function resolvePath(
  rawPath: string,
  playerIsAdmin: boolean,
): ActionResult<{ node: WaypointTreeNode | null }> {
  const parsed = parsePathSegments(rawPath);
  if (!parsed.ok) return parsed;
  if (parsed.segments.length === 0) {
    return { ok: true, node: null };
  }

  const store = WaypointStorage.load();
  let currentParentId: string | null = null;
  let currentNode: WaypointTreeNode | null = null;

  for (let i = 0; i < parsed.segments.length; i++) {
    const targetName = parsed.segments[i].toLowerCase();
    const match = Object.values(store.nodes).find(
      (node) =>
        node.parentId === currentParentId && node.name.toLowerCase() === targetName,
    );
    if (!match || !canAccessInStore(store, match.id, playerIsAdmin)) {
      return {
        ok: false,
        error: `Path not found: /${parsed.segments.slice(0, i + 1).join("/")}`,
      };
    }
    if (i < parsed.segments.length - 1 && match.type !== "folder") {
      return {
        ok: false,
        error: `Not a folder: /${parsed.segments.slice(0, i + 1).join("/")}`,
      };
    }
    currentNode = match;
    currentParentId = match.id;
  }

  return { ok: true, node: currentNode };
}

export function listChildren(
  parentId: string | null,
  playerIsAdmin: boolean,
): { folders: FolderNode[]; waypoints: WaypointNode[] } {
  const store = WaypointStorage.load();
  const folders: FolderNode[] = [];
  const waypoints: WaypointNode[] = [];

  for (const node of Object.values(store.nodes)) {
    if (node.parentId !== parentId) continue;
    if (!canAccessInStore(store, node.id, playerIsAdmin)) continue;
    if (node.type === "folder") {
      folders.push(node);
    } else {
      waypoints.push(node);
    }
  }

  folders.sort(compareByName);
  waypoints.sort(compareByName);
  return { folders, waypoints };
}

export function countVisibleChildren(folderId: string, playerIsAdmin: boolean): number {
  const { folders, waypoints } = listChildren(folderId, playerIsAdmin);
  return folders.length + waypoints.length;
}

export function buildTreeLines(
  rootFolderId: string | null,
  playerIsAdmin: boolean,
  maxLines = MAX_TREE_LINES,
): string[] {
  const lines: string[] = [getPath(rootFolderId)];
  const bodyLines: string[] = [];
  const visited = new Set<string>();
  if (rootFolderId !== null) {
    visited.add(rootFolderId);
  }

  let totalFolders = 0;
  let totalWaypoints = 0;
  let omittedCount = 0;

  const walk = (folderId: string | null, prefix: string): void => {
    const { folders, waypoints } = listChildren(folderId, playerIsAdmin);
    const children: WaypointTreeNode[] = [...folders, ...waypoints];

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const isLast = i === children.length - 1;
      const branch = isLast ? "└── " : "├── ";
      const nextPrefix = prefix + (isLast ? "    " : "│   ");

      if (child.type === "folder") {
        totalFolders++;
        if (bodyLines.length < maxLines) {
          const adminTag = child.permission === "admin" ? " [ADMIN]" : "";
          bodyLines.push(`${prefix}${branch}[DIR] ${child.name}${adminTag}`);
        } else {
          omittedCount++;
        }
        if (!visited.has(child.id)) {
          visited.add(child.id);
          walk(child.id, nextPrefix);
        }
      } else {
        totalWaypoints++;
        if (bodyLines.length < maxLines) {
          const dim = formatDimensionShort(child.dimensionId);
          const coords = `${Math.round(child.location.x)}, ${Math.round(child.location.y)}, ${Math.round(child.location.z)}`;
          const adminTag = child.permission === "admin" ? " [ADMIN]" : "";
          bodyLines.push(`${prefix}${branch}[WP] ${child.name} (${dim} ${coords})${adminTag}`);
        } else {
          omittedCount++;
        }
      }
    }
  };

  walk(rootFolderId, "");

  if (bodyLines.length === 0) {
    lines.push("  (empty)");
  } else {
    lines.push(...bodyLines);
    if (omittedCount > 0) {
      lines.push(`...and ${omittedCount} more`);
    }
  }
  lines.push(`${totalFolders} folder(s), ${totalWaypoints} waypoint(s)`);
  return lines;
}

export function searchNodes(
  keyword: string,
  playerIsAdmin: boolean,
): { folders: FolderNode[]; waypoints: WaypointNode[] } {
  const store = WaypointStorage.load();
  const query = keyword.trim().toLowerCase();
  const folders: FolderNode[] = [];
  const waypoints: WaypointNode[] = [];

  for (const node of Object.values(store.nodes)) {
    if (!canAccessInStore(store, node.id, playerIsAdmin)) continue;
    const fullPath = buildPathInStore(store, node.id).toLowerCase();
    const matched =
      !query ||
      node.name.toLowerCase().includes(query) ||
      fullPath.includes(query) ||
      (node.type === "waypoint" && node.description.toLowerCase().includes(query));
    if (!matched) continue;
    if (node.type === "folder") {
      folders.push(node);
    } else {
      waypoints.push(node);
    }
  }

  const byPath = (a: WaypointTreeNode, b: WaypointTreeNode) =>
    buildPathInStore(store, a.id).localeCompare(buildPathInStore(store, b.id));
  folders.sort(byPath);
  waypoints.sort(byPath);
  return { folders, waypoints };
}

export function countDescendants(folderId: string): {
  folders: number;
  waypoints: number;
} {
  const store = WaypointStorage.load();
  const childrenByParent = new Map<string, WaypointTreeNode[]>();
  for (const node of Object.values(store.nodes)) {
    if (node.parentId === null) continue;
    const list = childrenByParent.get(node.parentId);
    if (list) list.push(node);
    else childrenByParent.set(node.parentId, [node]);
  }

  let folders = 0;
  let waypoints = 0;
  const stack: string[] = [folderId];
  const visited = new Set<string>([folderId]);

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    const children = childrenByParent.get(currentId);
    if (!children) continue;
    for (const child of children) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      if (child.type === "folder") {
        folders++;
        stack.push(child.id);
      } else {
        waypoints++;
      }
    }
  }

  return { folders, waypoints };
}

export function getValidMoveTargets(
  nodeId: string,
): Array<{ id: string | null; path: string }> {
  const store = WaypointStorage.load();
  const node = store.nodes[nodeId];
  if (!node) return [];

  const targets: Array<{ id: string | null; path: string }> = [];
  if (node.parentId !== null) {
    targets.push({ id: null, path: "/" });
  }

  const folderTargets: Array<{ id: string | null; path: string }> = [];
  for (const candidate of Object.values(store.nodes)) {
    if (candidate.type !== "folder") continue;
    if (candidate.id === nodeId) continue;
    if (candidate.id === node.parentId) continue;
    if (node.type === "folder" && isDescendantOf(store, candidate.id, nodeId)) {
      continue;
    }
    folderTargets.push({
      id: candidate.id,
      path: buildPathInStore(store, candidate.id),
    });
  }
  folderTargets.sort((a, b) => a.path.localeCompare(b.path));
  return [...targets, ...folderTargets];
}
