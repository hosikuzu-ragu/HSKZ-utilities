import type { Vector2, Vector3 } from "@minecraft/server";
import {
  roundCoord,
  roundRot,
  sanitizeDescription,
  validateNodeName,
} from "./config.ts";
import {
  getFavoriteWaypoints,
  getRecentWaypoints,
  isAdmin,
  isFavorite,
  teleportBack,
  teleportToWaypoint,
  toggleFavorite,
} from "./playerActions.ts";
import { WaypointStorage } from "./storage.ts";
import {
  buildTreeLines,
  canAccess,
  countDescendants,
  countVisibleChildren,
  getEffectivePermission,
  getNode,
  getPath,
  getValidMoveTargets,
  hasDuplicateSibling,
  isDescendantOf,
  listChildren,
  parsePathSegments,
  resolvePath,
  searchNodes,
} from "./treeHelpers.ts";
import type {
  ActionResult,
  FolderNode,
  WaypointNode,
  WaypointPermission,
  WaypointTreeNode,
} from "./types.ts";

export const WaypointManager = {
  isAdmin,
  getNode,
  getEffectivePermission,
  canAccess,
  getPath,
  parsePathSegments,
  resolvePath,
  listChildren,
  countVisibleChildren,
  buildTreeLines,
  search: searchNodes,
  countDescendants,
  getValidMoveTargets,
  isFavorite,
  toggleFavorite,
  getFavoriteWaypoints,
  getRecentWaypoints,
  teleportToWaypoint,
  teleportBack,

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
};
