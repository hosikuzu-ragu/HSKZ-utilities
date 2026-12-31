import { CommandPermissionLevel, world } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { Logger } from "../../utils/logger.ts";
import { MAX_FAVORITES, MAX_RECENT, roundCoord, roundRot } from "./config.ts";
import { WaypointStorage } from "./storage.ts";
import { canAccessInStore } from "./treeHelpers.ts";
import type { ActionResult, SavedPosition, WaypointNode } from "./types.ts";

export function isAdmin(player: Player): boolean {
  return player.commandPermissionLevel >= CommandPermissionLevel.Admin;
}

export function isFavorite(player: Player, waypointId: string): boolean {
  return WaypointStorage.getFavorites(player).includes(waypointId);
}

export function toggleFavorite(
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
  if (!canAccessInStore(store, node.id, isAdmin(player))) {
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
}

export function getFavoriteWaypoints(player: Player): WaypointNode[] {
  const store = WaypointStorage.load();
  const playerIsAdmin = isAdmin(player);
  const result: WaypointNode[] = [];
  for (const id of WaypointStorage.getFavorites(player)) {
    const node = store.nodes[id];
    if (node && node.type === "waypoint" && canAccessInStore(store, id, playerIsAdmin)) {
      result.push(node);
    }
  }
  return result;
}

export function getRecentWaypoints(player: Player): WaypointNode[] {
  const store = WaypointStorage.load();
  const playerIsAdmin = isAdmin(player);
  const result: WaypointNode[] = [];
  for (const id of WaypointStorage.getRecent(player)) {
    const node = store.nodes[id];
    if (node && node.type === "waypoint" && canAccessInStore(store, id, playerIsAdmin)) {
      result.push(node);
    }
  }
  return result;
}

function capturePlayerPosition(player: Player): SavedPosition {
  const rot = player.getRotation();
  return {
    dimensionId: player.dimension.id,
    location: {
      x: roundCoord(player.location.x),
      y: roundCoord(player.location.y),
      z: roundCoord(player.location.z),
    },
    rotation: { x: roundRot(rot.x), y: roundRot(rot.y) },
  };
}

export function teleportToWaypoint(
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
  if (!canAccessInStore(store, node.id, isAdmin(player))) {
    return { ok: false, error: "You do not have permission to access this waypoint." };
  }

  const prevPos = capturePlayerPosition(player);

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
}

export function teleportBack(player: Player): ActionResult<{ position: SavedPosition }> {
  if (!player.isValid) {
    return { ok: false, error: "Player is no longer valid." };
  }
  const prevPos = WaypointStorage.getPrevPos(player);
  if (!prevPos) {
    return { ok: false, error: "No previous position saved." };
  }

  const currentPos = capturePlayerPosition(player);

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
}
