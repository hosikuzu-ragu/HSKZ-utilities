import type { Vector2, Vector3 } from "@minecraft/server";
export type { ActionResult } from "../../shared/utils/Common/index.ts";

export type WaypointPermission = "any" | "admin";

export interface FolderNode {
  id: string;
  type: "folder";
  name: string;
  parentId: string | null;
  permission: WaypointPermission;
  createdAt: number;
  createdBy: string;
}

export interface WaypointNode {
  id: string;
  type: "waypoint";
  name: string;
  parentId: string | null;
  permission: WaypointPermission;
  dimensionId: string;
  location: Vector3;
  rotation: Vector2;
  description: string;
  createdAt: number;
  createdBy: string;
}

export type WaypointTreeNode = FolderNode | WaypointNode;

export interface WaypointStoreData {
  version: 1;
  nextId: number;
  nodes: Record<string, WaypointTreeNode>;
}

export interface SavedPosition {
  dimensionId: string;
  location: Vector3;
  rotation: Vector2;
}
