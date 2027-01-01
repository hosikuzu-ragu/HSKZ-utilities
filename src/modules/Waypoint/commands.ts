import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { CHAT_PAGE_SIZE, formatDimensionShort } from "./config.ts";
import { waypointForm } from "./form.ts";
import { WaypointManager } from "./manager.ts";
import type { WaypointPermission } from "./types.ts";

const waypointCommand = new CustomCommandBuilder()
  .setName("waypoint")
  .setDescription("Manage global waypoints and folders")
  .setPermissionLevel(CommandPermissionLevel.Any)
  .enum("waypointaction", ["form", "editor", "tp", "back", "add", "mkdir", "list", "tree", "rm"], true)
  .string("path", true)
  .enum("waypointperm", ["any", "admin"], true)
  .handler((origin, rawAction, rawPath, rawPerm) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;
    const playerIsAdmin = WaypointManager.isAdmin(player);

    const action = typeof rawAction === "string" ? rawAction : "form";
    const pathArg = typeof rawPath === "string" ? rawPath : "";
    const permission: WaypointPermission = rawPerm === "admin" ? "admin" : "any";

    if (action === "form") {
      system.run(() => {
        if (!player.isValid) return;
        let initialFolderId: string | null = null;
        if (pathArg.trim().length > 0) {
          const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
          if (resolved.ok && resolved.node?.type === "folder") {
            initialFolderId = resolved.node.id;
          }
        }
        void waypointForm(player, initialFolderId, "browse");
      });
      return CustomCommandBuilder.success();
    }

    if (action === "editor") {
      if (!playerIsAdmin) {
        return CustomCommandBuilder.failure("Admin permission is required for this action.");
      }
      system.run(() => {
        if (!player.isValid) return;
        let initialFolderId: string | null = null;
        if (pathArg.trim().length > 0) {
          const resolved = WaypointManager.resolvePath(pathArg, true);
          if (resolved.ok && resolved.node?.type === "folder") {
            initialFolderId = resolved.node.id;
          }
        }
        void waypointForm(player, initialFolderId, "editor");
      });
      return CustomCommandBuilder.success();
    }

    if (action === "list") {
      system.run(() => {
        if (!player.isValid) return;
        const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
        if (!resolved.ok) {
          player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
          return;
        }
        if (resolved.node !== null && resolved.node.type !== "folder") {
          player.sendMessage(messageBuilder("Specified path is not a folder.", "Waypoint"));
          return;
        }
        const folderId = resolved.node?.id ?? null;
        const { folders, waypoints } = WaypointManager.listChildren(folderId, playerIsAdmin);
        const lines = [`Path: ${WaypointManager.getPath(folderId)} (${folders.length} dir, ${waypoints.length} wp)`];
        const items = [
          ...folders.map(
            (f) =>
              `  [DIR] ${f.name} (${WaypointManager.countVisibleChildren(f.id, playerIsAdmin)})${f.permission === "admin" ? " [ADMIN]" : ""}`,
          ),
          ...waypoints.map(
            (w) =>
              `  [WP] ${w.name} (${formatDimensionShort(w.dimensionId)} ${Math.round(w.location.x)}, ${Math.round(w.location.y)}, ${Math.round(w.location.z)})${w.permission === "admin" ? " [ADMIN]" : ""}`,
          ),
        ];
        if (items.length === 0) {
          lines.push("  (empty)");
        } else {
          const shown = items.slice(0, CHAT_PAGE_SIZE);
          lines.push(...shown);
          if (items.length > CHAT_PAGE_SIZE) {
            lines.push(`  ...and ${items.length - CHAT_PAGE_SIZE} more (use /waypoint form to browse)`);
          }
        }
        player.sendMessage(messageBuilder(lines.join("\n"), "Waypoint"));
      });
      return CustomCommandBuilder.success();
    }

    if (action === "tree") {
      system.run(() => {
        if (!player.isValid) return;
        const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
        if (!resolved.ok) {
          player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
          return;
        }
        if (resolved.node !== null && resolved.node.type !== "folder") {
          player.sendMessage(messageBuilder("Specified path is not a folder.", "Waypoint"));
          return;
        }
        const lines = WaypointManager.buildTreeLines(resolved.node?.id ?? null, playerIsAdmin);
        player.sendMessage(messageBuilder(lines.join("\n"), "Waypoint"));
      });
      return CustomCommandBuilder.success();
    }

    if (action === "back") {
      system.run(() => {
        if (!player.isValid) return;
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
      });
      return CustomCommandBuilder.success();
    }

    if (action === "tp") {
      if (!pathArg.trim()) {
        return CustomCommandBuilder.failure("Path is required for tp.");
      }
      system.run(() => {
        if (!player.isValid) return;
        const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
        if (!resolved.ok) {
          player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
          return;
        }
        if (!resolved.node || resolved.node.type !== "waypoint") {
          player.sendMessage(messageBuilder("Specified path is not a waypoint.", "Waypoint"));
          return;
        }
        const tpRes = WaypointManager.teleportToWaypoint(player, resolved.node.id);
        if (tpRes.ok) {
          player.sendMessage(
            messageBuilder(`Teleported to "${WaypointManager.getPath(tpRes.waypoint.id)}".`, "Waypoint"),
          );
        } else {
          player.sendMessage(messageBuilder(tpRes.error, "Waypoint"));
        }
      });
      return CustomCommandBuilder.success();
    }

    if (!playerIsAdmin) {
      return CustomCommandBuilder.failure("Admin permission is required for this action.");
    }

    if (action === "add") {
      const parsed = WaypointManager.parsePathSegments(pathArg);
      if (!parsed.ok) return CustomCommandBuilder.failure(parsed.error);
      if (parsed.segments.length === 0) {
        return CustomCommandBuilder.failure("Waypoint path is required for add.");
      }

      const leafName = parsed.segments[parsed.segments.length - 1];
      const folderSegments = parsed.segments.slice(0, -1);

      system.run(() => {
        if (!player.isValid) return;
        const ensureRes = WaypointManager.ensureFolderPath(folderSegments, "any", player.name);
        if (!ensureRes.ok) {
          player.sendMessage(messageBuilder(ensureRes.error, "Waypoint"));
          return;
        }
        const createRes = WaypointManager.createWaypoint(
          ensureRes.folderId,
          leafName,
          player.dimension.id,
          player.location,
          player.getRotation(),
          "",
          permission,
          player.name,
        );
        if (createRes.ok) {
          player.sendMessage(
            messageBuilder(
              `Created waypoint "${WaypointManager.getPath(createRes.node.id)}" [${permission}].`,
              "Waypoint",
            ),
          );
        } else {
          player.sendMessage(messageBuilder(createRes.error, "Waypoint"));
        }
      });
      return CustomCommandBuilder.success();
    }

    if (action === "mkdir") {
      const parsed = WaypointManager.parsePathSegments(pathArg);
      if (!parsed.ok) return CustomCommandBuilder.failure(parsed.error);
      if (parsed.segments.length === 0) {
        return CustomCommandBuilder.failure("Folder path is required for mkdir.");
      }

      system.run(() => {
        if (!player.isValid) return;
        const ensureRes = WaypointManager.ensureFolderPath(parsed.segments, permission, player.name);
        if (!ensureRes.ok) {
          player.sendMessage(messageBuilder(ensureRes.error, "Waypoint"));
          return;
        }
        const fullPath = WaypointManager.getPath(ensureRes.folderId);
        if (ensureRes.createdCount === 0) {
          player.sendMessage(messageBuilder(`Folder "${fullPath}" already exists.`, "Waypoint"));
        } else {
          player.sendMessage(
            messageBuilder(`Created folder "${fullPath}" [${permission}].`, "Waypoint"),
          );
        }
      });
      return CustomCommandBuilder.success();
    }

    if (action === "rm") {
      if (!pathArg.trim()) {
        return CustomCommandBuilder.failure("Path is required for rm.");
      }
      system.run(() => {
        if (!player.isValid) return;
        const resolved = WaypointManager.resolvePath(pathArg, true);
        if (!resolved.ok) {
          player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
          return;
        }
        if (!resolved.node) {
          player.sendMessage(messageBuilder("Cannot delete the root folder.", "Waypoint"));
          return;
        }
        const fullPath = WaypointManager.getPath(resolved.node.id);
        const delRes = WaypointManager.deleteNodeRecursive(resolved.node.id);
        if (delRes.ok) {
          player.sendMessage(
            messageBuilder(
              `Deleted "${fullPath}" (${delRes.deletedFolders} folder(s), ${delRes.deletedWaypoints} waypoint(s)).`,
              "Waypoint",
            ),
          );
        } else {
          player.sendMessage(messageBuilder(delRes.error, "Waypoint"));
        }
      });
      return CustomCommandBuilder.success();
    }

    return CustomCommandBuilder.failure(`Unknown action: ${action}`);
  });

CustomCommandManager.register(waypointCommand);
