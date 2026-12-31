import type { DropdownItemData } from "@minecraft/server-ui";
import { indentLabel } from "../../../utils/FormUI/main.ts";
import { formatDimensionShort } from "../config.ts";
import { WaypointManager } from "../manager.ts";
import type {
  FolderNode,
  WaypointNode,
  WaypointPermission,
  WaypointTreeNode,
} from "../types.ts";

export const PERMISSION_VALUES: readonly WaypointPermission[] = ["any", "admin"];

export const DIMENSION_VALUES: readonly string[] = [
  "minecraft:overworld",
  "minecraft:nether",
  "minecraft:the_end",
];

export const FOLDER_PERMISSION_ITEMS: DropdownItemData[] = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only (locks subtree)", value: 1 },
];

export const WAYPOINT_PERMISSION_ITEMS: DropdownItemData[] = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only", value: 1 },
];

export interface ExplorerUIState {
  currentFolderId: string | null;
  searchQuery: string;
  page: number;
}

export type WaypointFormMode = "browse" | "editor";

export function formatWaypointMeta(wp: WaypointNode, includePath: boolean): string {
  const dim = formatDimensionShort(wp.dimensionId);
  const coords = `${Math.round(wp.location.x)}, ${Math.round(wp.location.y)}, ${Math.round(wp.location.z)}`;
  const adminTag = wp.permission === "admin" ? " [ADMIN]" : "";
  const base = `${dim} (${coords})${adminTag}`;
  const text = includePath ? `${WaypointManager.getPath(wp.id)} | ${base}` : base;
  return indentLabel(text);
}

export function formatFolderMeta(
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

export function formatPermissionText(node: WaypointTreeNode): string {
  const effectivePerm = WaypointManager.getEffectivePermission(node.id);
  return effectivePerm === "admin" && node.permission === "any"
    ? "any (inherited: admin)"
    : node.permission;
}
