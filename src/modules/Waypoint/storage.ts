import { world } from "@minecraft/server";
import type { Player, Vector2, Vector3 } from "@minecraft/server";
import {
  PlayerDynamicProperty,
  WorldChunkedJsonProperty,
} from "../../utils/DynamicPropertyBuilder/main.ts";
import {
  roundCoord,
  roundRot,
  sanitizeDescription,
  validateNodeName,
  WAYPOINT_QUICK_TP_KEY,
  WAYPOINT_STORE_KEY,
} from "./config.ts";
import type {
  FolderNode,
  WaypointNode,
  WaypointPermission,
  WaypointStoreData,
  WaypointTreeNode,
} from "./types.ts";

const storeProp = new WorldChunkedJsonProperty<WaypointStoreData>(WAYPOINT_STORE_KEY);
const quickTpProp = new PlayerDynamicProperty(WAYPOINT_QUICK_TP_KEY, "boolean");

let cachedStore: WaypointStoreData | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidPermission(value: unknown): value is WaypointPermission {
  return value === "any" || value === "admin";
}

function isValidVector3(value: unknown): value is Vector3 {
  if (!isRecord(value)) return false;
  return (
    typeof value.x === "number" &&
    Number.isFinite(value.x) &&
    typeof value.y === "number" &&
    Number.isFinite(value.y) &&
    typeof value.z === "number" &&
    Number.isFinite(value.z)
  );
}

function isValidVector2(value: unknown): value is Vector2 {
  if (!isRecord(value)) return false;
  return (
    typeof value.x === "number" &&
    Number.isFinite(value.x) &&
    typeof value.y === "number" &&
    Number.isFinite(value.y)
  );
}

function createEmptyStore(): WaypointStoreData {
  return {
    version: 1,
    nextId: 1,
    nodes: {},
  };
}

function sanitizeNode(rawId: string, rawNode: unknown): WaypointTreeNode | null {
  if (!isRecord(rawNode)) return null;
  if (rawNode.type !== "folder" && rawNode.type !== "waypoint") return null;
  if (typeof rawNode.name !== "string") return null;

  const nameResult = validateNodeName(rawNode.name);
  if (!nameResult.ok) return null;

  const parentId =
    rawNode.parentId === null || typeof rawNode.parentId === "string"
      ? rawNode.parentId
      : null;
  const permission: WaypointPermission = isValidPermission(rawNode.permission)
    ? rawNode.permission
    : "any";
  const createdAt =
    typeof rawNode.createdAt === "number" && Number.isFinite(rawNode.createdAt)
      ? rawNode.createdAt
      : 0;
  const createdBy = typeof rawNode.createdBy === "string" ? rawNode.createdBy : "unknown";

  if (rawNode.type === "folder") {
    const folder: FolderNode = {
      id: rawId,
      type: "folder",
      name: nameResult.name,
      parentId,
      permission,
      createdAt,
      createdBy,
    };
    return folder;
  }

  if (typeof rawNode.dimensionId !== "string" || rawNode.dimensionId.length === 0) {
    return null;
  }
  if (!isValidVector3(rawNode.location)) return null;

  const rotation: Vector2 = isValidVector2(rawNode.rotation)
    ? { x: roundRot(rawNode.rotation.x), y: roundRot(rawNode.rotation.y) }
    : { x: 0, y: 0 };
  const description =
    typeof rawNode.description === "string" ? sanitizeDescription(rawNode.description) : "";

  const waypoint: WaypointNode = {
    id: rawId,
    type: "waypoint",
    name: nameResult.name,
    parentId,
    permission,
    dimensionId: rawNode.dimensionId,
    location: {
      x: roundCoord(rawNode.location.x),
      y: roundCoord(rawNode.location.y),
      z: roundCoord(rawNode.location.z),
    },
    rotation,
    description,
    createdAt,
    createdBy,
  };
  return waypoint;
}

function repairStore(raw: unknown): WaypointStoreData {
  if (!isRecord(raw) || !isRecord(raw.nodes)) {
    return createEmptyStore();
  }

  const nodes: Record<string, WaypointTreeNode> = {};
  let maxNumericId = 0;

  for (const [id, rawNode] of Object.entries(raw.nodes)) {
    const sanitized = sanitizeNode(id, rawNode);
    if (!sanitized) continue;
    nodes[id] = sanitized;

    const match = /^n(\d+)$/.exec(id);
    if (match) {
      const parsedNum = Number(match[1]);
      if (Number.isSafeInteger(parsedNum) && parsedNum > maxNumericId) {
        maxNumericId = parsedNum;
      }
    }
  }

  // 存在しない parentId やフォルダ以外を指す parentId をルートへ修正
  for (const node of Object.values(nodes)) {
    if (node.parentId === null) continue;
    const parent = nodes[node.parentId];
    if (!parent || parent.type !== "folder" || node.parentId === node.id) {
      node.parentId = null;
    }
  }

  // 循環参照を検出してルートへ修正
  for (const node of Object.values(nodes)) {
    const visited = new Set<string>([node.id]);
    let currentParentId = node.parentId;
    while (currentParentId !== null) {
      if (visited.has(currentParentId)) {
        node.parentId = null;
        break;
      }
      visited.add(currentParentId);
      currentParentId = nodes[currentParentId]?.parentId ?? null;
    }
  }

  const rawNextId =
    typeof raw.nextId === "number" && Number.isInteger(raw.nextId) && raw.nextId > 0
      ? raw.nextId
      : 1;
  const nextId = Math.max(rawNextId, maxNumericId + 1);

  return {
    version: 1,
    nextId,
    nodes,
  };
}

export const WaypointStorage = {
  load(): WaypointStoreData {
    if (cachedStore) return cachedStore;
    const raw = storeProp.getRaw(world);
    cachedStore = repairStore(raw);
    return cachedStore;
  },

  save(store: WaypointStoreData): void {
    cachedStore = store;
    storeProp.set(world, store);
  },

  getQuickTp(player: Player): boolean {
    if (!player.isValid) return false;
    return quickTpProp.get(player) === true;
  },

  setQuickTp(player: Player, enabled: boolean): void {
    if (!player.isValid) return;
    quickTpProp.set(player, enabled ? true : undefined);
  },
};
