import { CommandPermissionLevel, world } from "@minecraft/server";
import type { Player, Vector2, Vector3 } from "@minecraft/server";
import { Logger } from "../../utils/logger.ts";
import {
  formatDimensionShort,
  MAX_FAVORITES,
  MAX_RECENT,
  MAX_TREE_LINES,
  roundCoord,
  roundRot,
  sanitizeDescription,
  validateNodeName,
} from "./config.ts";
import { WaypointStorage } from "./storage.ts";
import type {
  ActionResult,
  FolderNode,
  SavedPosition,
  WaypointNode,
  WaypointPermission,
  WaypointStoreData,
  WaypointTreeNode,
} from "./types.ts";

function compareByName(a: WaypointTreeNode, b: WaypointTreeNode): number {
  return a.name.localeCompare(b.name);
}

function getEffectivePermissionInStore(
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

function canAccessInStore(
  store: WaypointStoreData,
  nodeId: string,
  playerIsAdmin: boolean,
): boolean {
  if (playerIsAdmin) return true;
  return getEffectivePermissionInStore(store, nodeId) === "any";
}

function hasDuplicateSibling(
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

function isDescendantOf(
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

function buildPathInStore(store: WaypointStoreData, nodeId: string | null): string {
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

export const WaypointManager = {
  isAdmin(player: Player): boolean {
    return player.commandPermissionLevel >= CommandPermissionLevel.Admin;
  },

  getNode(nodeId: string): WaypointTreeNode | undefined {
    return WaypointStorage.load().nodes[nodeId];
  },

  getEffectivePermission(nodeId: string): WaypointPermission {
    return getEffectivePermissionInStore(WaypointStorage.load(), nodeId);
  },

  canAccess(nodeId: string, playerIsAdmin: boolean): boolean {
    return canAccessInStore(WaypointStorage.load(), nodeId, playerIsAdmin);
  },

  getPath(nodeId: string | null): string {
    return buildPathInStore(WaypointStorage.load(), nodeId);
  },

  parsePathSegments(rawPath: string): ActionResult<{ segments: string[] }> {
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
  },

  resolvePath(
    rawPath: string,
    playerIsAdmin: boolean,
  ): ActionResult<{ node: WaypointTreeNode | null }> {
    const parsed = WaypointManager.parsePathSegments(rawPath);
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
        return { ok: false, error: `Path not found: /${parsed.segments.slice(0, i + 1).join("/")}` };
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
  },

  listChildren(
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
  },

  countVisibleChildren(folderId: string, playerIsAdmin: boolean): number {
    const { folders, waypoints } = WaypointManager.listChildren(folderId, playerIsAdmin);
    return folders.length + waypoints.length;
  },

  buildTreeLines(
    rootFolderId: string | null,
    playerIsAdmin: boolean,
    maxLines = MAX_TREE_LINES,
  ): string[] {
    const lines: string[] = [WaypointManager.getPath(rootFolderId)];
    const bodyLines: string[] = [];
    const visited = new Set<string>();
    if (rootFolderId !== null) {
      visited.add(rootFolderId);
    }

    let totalFolders = 0;
    let totalWaypoints = 0;
    let omittedCount = 0;

    const walk = (folderId: string | null, prefix: string): void => {
      const { folders, waypoints } = WaypointManager.listChildren(folderId, playerIsAdmin);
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
  },

  search(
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
  },

  countDescendants(folderId: string): { folders: number; waypoints: number } {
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
  },

  getValidMoveTargets(nodeId: string): Array<{ id: string | null; path: string }> {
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
      if (node.type === "folder" && isDescendantOf(store, candidate.id, nodeId)) continue;
      folderTargets.push({ id: candidate.id, path: buildPathInStore(store, candidate.id) });
    }
    folderTargets.sort((a, b) => a.path.localeCompare(b.path));
    return [...targets, ...folderTargets];
  },

  createFolder(
    parentId: string | null,
    rawName: string,
    permission: WaypointPermission,
    createdBy: string,
  ): ActionResult<{ node: FolderNode }> {
    const nameResult = validateNodeName(rawName);
    if (!nameResult.ok) return nameResult;

    const store = WaypointStorage.load();
    if (parentId !== null) {
      const parent = store.nodes[parentId];
      if (!parent || parent.type !== "folder") {
        return { ok: false, error: "Parent folder does not exist." };
      }
    }

    if (hasDuplicateSibling(store, parentId, nameResult.name)) {
      return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
    }

    const node: FolderNode = {
      id: `n${store.nextId++}`,
      type: "folder",
      name: nameResult.name,
      parentId,
      permission,
      createdAt: Date.now(),
      createdBy,
    };
    store.nodes[node.id] = node;
    WaypointStorage.save(store);
    return { ok: true, node };
  },

  createWaypoint(
    parentId: string | null,
    rawName: string,
    dimensionId: string,
    location: Vector3,
    rotation: Vector2,
    description: string,
    permission: WaypointPermission,
    createdBy: string,
  ): ActionResult<{ node: WaypointNode }> {
    const nameResult = validateNodeName(rawName);
    if (!nameResult.ok) return nameResult;

    const store = WaypointStorage.load();
    if (parentId !== null) {
      const parent = store.nodes[parentId];
      if (!parent || parent.type !== "folder") {
        return { ok: false, error: "Parent folder does not exist." };
      }
    }

    if (hasDuplicateSibling(store, parentId, nameResult.name)) {
      return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
    }

    const node: WaypointNode = {
      id: `n${store.nextId++}`,
      type: "waypoint",
      name: nameResult.name,
      parentId,
      permission,
      dimensionId,
      location: {
        x: roundCoord(location.x),
        y: roundCoord(location.y),
        z: roundCoord(location.z),
      },
      rotation: {
        x: roundRot(rotation.x),
        y: roundRot(rotation.y),
      },
      description: sanitizeDescription(description),
      createdAt: Date.now(),
      createdBy,
    };
    store.nodes[node.id] = node;
    WaypointStorage.save(store);
    return { ok: true, node };
  },

  ensureFolderPath(
    segments: string[],
    leafPermission: WaypointPermission,
    createdBy: string,
  ): ActionResult<{ folderId: string | null; createdCount: number }> {
    if (segments.length === 0) {
      return { ok: true, folderId: null, createdCount: 0 };
    }

    const store = WaypointStorage.load();
    let currentParentId: string | null = null;
    let createdCount = 0;

    for (let i = 0; i < segments.length; i++) {
      const nameResult = validateNodeName(segments[i]);
      if (!nameResult.ok) return nameResult;

      const existing = Object.values(store.nodes).find(
        (node) =>
          node.parentId === currentParentId &&
          node.name.toLowerCase() === nameResult.name.toLowerCase(),
      );

      if (existing) {
        if (existing.type !== "folder") {
          return {
            ok: false,
            error: `Cannot create folder "${nameResult.name}": a waypoint with that name exists.`,
          };
        }
        currentParentId = existing.id;
        continue;
      }

      const perm: WaypointPermission = i === segments.length - 1 ? leafPermission : "any";
      const folder: FolderNode = {
        id: `n${store.nextId++}`,
        type: "folder",
        name: nameResult.name,
        parentId: currentParentId,
        permission: perm,
        createdAt: Date.now(),
        createdBy,
      };
      store.nodes[folder.id] = folder;
      currentParentId = folder.id;
      createdCount++;
    }

    if (createdCount > 0) {
      WaypointStorage.save(store);
    }
    return { ok: true, folderId: currentParentId, createdCount };
  },

  updateFolder(
    id: string,
    patch: { name?: string; permission?: WaypointPermission },
  ): ActionResult<{ node: FolderNode }> {
    const store = WaypointStorage.load();
    const node = store.nodes[id];
    if (!node || node.type !== "folder") {
      return { ok: false, error: "Folder not found." };
    }

    if (patch.name !== undefined) {
      const nameResult = validateNodeName(patch.name);
      if (!nameResult.ok) return nameResult;
      if (hasDuplicateSibling(store, node.parentId, nameResult.name, node.id)) {
        return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
      }
      node.name = nameResult.name;
    }

    if (patch.permission !== undefined) {
      node.permission = patch.permission;
    }

    WaypointStorage.save(store);
    return { ok: true, node };
  },

  updateWaypoint(
    id: string,
    patch: {
      name?: string;
      permission?: WaypointPermission;
      description?: string;
      dimensionId?: string;
      location?: Vector3;
      rotation?: Vector2;
    },
  ): ActionResult<{ node: WaypointNode }> {
    const store = WaypointStorage.load();
    const node = store.nodes[id];
    if (!node || node.type !== "waypoint") {
      return { ok: false, error: "Waypoint not found." };
    }

    if (patch.name !== undefined) {
      const nameResult = validateNodeName(patch.name);
      if (!nameResult.ok) return nameResult;
      if (hasDuplicateSibling(store, node.parentId, nameResult.name, node.id)) {
        return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
      }
      node.name = nameResult.name;
    }

    if (patch.permission !== undefined) {
      node.permission = patch.permission;
    }
    if (patch.description !== undefined) {
      node.description = sanitizeDescription(patch.description);
    }
    if (patch.dimensionId !== undefined) {
      node.dimensionId = patch.dimensionId;
    }
    if (patch.location !== undefined) {
      node.location = {
        x: roundCoord(patch.location.x),
        y: roundCoord(patch.location.y),
        z: roundCoord(patch.location.z),
      };
    }
    if (patch.rotation !== undefined) {
      node.rotation = {
        x: roundRot(patch.rotation.x),
        y: roundRot(patch.rotation.y),
      };
    }

    WaypointStorage.save(store);
    return { ok: true, node };
  },

  moveNode(
    nodeId: string,
    targetParentId: string | null,
  ): ActionResult<{ node: WaypointTreeNode }> {
    const store = WaypointStorage.load();
    const node = store.nodes[nodeId];
    if (!node) {
      return { ok: false, error: "Entry not found." };
    }

    if (targetParentId !== null) {
      const target = store.nodes[targetParentId];
      if (!target || target.type !== "folder") {
        return { ok: false, error: "Destination folder does not exist." };
      }
      if (targetParentId === nodeId) {
        return { ok: false, error: "Cannot move a folder into itself." };
      }
      if (node.type === "folder" && isDescendantOf(store, targetParentId, nodeId)) {
        return { ok: false, error: "Cannot move a folder into its own subfolder." };
      }
    }

    if (node.parentId === targetParentId) {
      return { ok: true, node };
    }

    if (hasDuplicateSibling(store, targetParentId, node.name, node.id)) {
      return {
        ok: false,
        error: `An entry named "${node.name}" already exists in the destination folder.`,
      };
    }

    node.parentId = targetParentId;
    WaypointStorage.save(store);
    return { ok: true, node };
  },

  deleteNodeRecursive(
    nodeId: string,
  ): ActionResult<{ deletedFolders: number; deletedWaypoints: number }> {
    const store = WaypointStorage.load();
    const rootNode = store.nodes[nodeId];
    if (!rootNode) {
      return { ok: false, error: "Entry not found." };
    }

    const toDelete = new Set<string>([nodeId]);
    if (rootNode.type === "folder") {
      const childrenByParent = new Map<string, string[]>();
      for (const node of Object.values(store.nodes)) {
        if (node.parentId === null) continue;
        const list = childrenByParent.get(node.parentId);
        if (list) list.push(node.id);
        else childrenByParent.set(node.parentId, [node.id]);
      }

      const stack: string[] = [nodeId];
      while (stack.length > 0) {
        const currentId = stack.pop()!;
        const children = childrenByParent.get(currentId);
        if (!children) continue;
        for (const childId of children) {
          if (toDelete.has(childId)) continue;
          toDelete.add(childId);
          if (store.nodes[childId]?.type === "folder") {
            stack.push(childId);
          }
        }
      }
    }

    let deletedFolders = 0;
    let deletedWaypoints = 0;
    for (const id of toDelete) {
      const node = store.nodes[id];
      if (!node) continue;
      if (node.type === "folder") deletedFolders++;
      else deletedWaypoints++;
      delete store.nodes[id];
    }

    WaypointStorage.save(store);
    return { ok: true, deletedFolders, deletedWaypoints };
  },

  isFavorite(player: Player, waypointId: string): boolean {
    return WaypointStorage.getFavorites(player).includes(waypointId);
  },

  toggleFavorite(
    player: Player,
    waypointId: string,
  ): ActionResult<{ isFavorite: boolean }> {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    const store = WaypointStorage.load();
    const node = store.nodes[waypointId];
    if (!node || node.type !== "waypoint") {
      return { ok: false, error: "Waypoint not found." };
    }
    if (!canAccessInStore(store, node.id, WaypointManager.isAdmin(player))) {
      return { ok: false, error: "You do not have permission to access this waypoint." };
    }

    const favorites = WaypointStorage.getFavorites(player);
    const index = favorites.indexOf(waypointId);
    if (index >= 0) {
      favorites.splice(index, 1);
      WaypointStorage.setFavorites(player, favorites);
      return { ok: true, isFavorite: false };
    }
    if (favorites.length >= MAX_FAVORITES) {
      return { ok: false, error: `Maximum ${MAX_FAVORITES} favorites reached.` };
    }
    favorites.push(waypointId);
    WaypointStorage.setFavorites(player, favorites);
    return { ok: true, isFavorite: true };
  },

  getFavoriteWaypoints(player: Player): WaypointNode[] {
    const store = WaypointStorage.load();
    const playerIsAdmin = WaypointManager.isAdmin(player);
    const result: WaypointNode[] = [];
    for (const id of WaypointStorage.getFavorites(player)) {
      const node = store.nodes[id];
      if (node && node.type === "waypoint" && canAccessInStore(store, id, playerIsAdmin)) {
        result.push(node);
      }
    }
    return result;
  },

  getRecentWaypoints(player: Player): WaypointNode[] {
    const store = WaypointStorage.load();
    const playerIsAdmin = WaypointManager.isAdmin(player);
    const result: WaypointNode[] = [];
    for (const id of WaypointStorage.getRecent(player)) {
      const node = store.nodes[id];
      if (node && node.type === "waypoint" && canAccessInStore(store, id, playerIsAdmin)) {
        result.push(node);
      }
    }
    return result;
  },

  teleportToWaypoint(
    player: Player,
    waypointId: string,
  ): ActionResult<{ waypoint: WaypointNode }> {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    const store = WaypointStorage.load();
    const node = store.nodes[waypointId];
    if (!node || node.type !== "waypoint") {
      return { ok: false, error: "Waypoint not found." };
    }
    if (!canAccessInStore(store, node.id, WaypointManager.isAdmin(player))) {
      return { ok: false, error: "You do not have permission to access this waypoint." };
    }

    const rot = player.getRotation();
    const prevPos: SavedPosition = {
      dimensionId: player.dimension.id,
      location: {
        x: roundCoord(player.location.x),
        y: roundCoord(player.location.y),
        z: roundCoord(player.location.z),
      },
      rotation: { x: roundRot(rot.x), y: roundRot(rot.y) },
    };

    try {
      const dimension = world.getDimension(node.dimensionId);
      player.teleport(node.location, {
        dimension,
        rotation: node.rotation,
        forceProvidedPositionOnDimensionChange: true,
      });
      WaypointStorage.setPrevPos(player, prevPos);
      const nextRecent = [
        waypointId,
        ...WaypointStorage.getRecent(player).filter((id) => id !== waypointId),
      ].slice(0, MAX_RECENT);
      WaypointStorage.setRecent(player, nextRecent);
      return { ok: true, waypoint: node };
    } catch (err) {
      Logger.warn(`[Waypoint] Failed to teleport to "${node.name}":`, err);
      return { ok: false, error: String(err) };
    }
  },

  teleportBack(player: Player): ActionResult<{ position: SavedPosition }> {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    const prevPos = WaypointStorage.getPrevPos(player);
    if (!prevPos) {
      return { ok: false, error: "No previous position saved." };
    }

    const rot = player.getRotation();
    const currentPos: SavedPosition = {
      dimensionId: player.dimension.id,
      location: {
        x: roundCoord(player.location.x),
        y: roundCoord(player.location.y),
        z: roundCoord(player.location.z),
      },
      rotation: { x: roundRot(rot.x), y: roundRot(rot.y) },
    };

    try {
      const dimension = world.getDimension(prevPos.dimensionId);
      player.teleport(prevPos.location, {
        dimension,
        rotation: prevPos.rotation,
        forceProvidedPositionOnDimensionChange: true,
      });
      WaypointStorage.setPrevPos(player, currentPos);
      return { ok: true, position: prevPos };
    } catch (err) {
      Logger.warn("[Waypoint] Failed to teleport back:", err);
      return { ok: false, error: String(err) };
    }
  },
};
