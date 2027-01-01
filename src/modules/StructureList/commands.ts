import { CommandPermissionLevel, Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { structureListForm } from "./form.ts";
import { StructureListManager } from "./manager.ts";
import type { StructureSource } from "./types.ts";

const CHAT_PAGE_SIZE = 20;

const structureListCommand = new CustomCommandBuilder()
  .setName("structurelist")
  .setDescription("List, inspect, place, or delete structures")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .enum("structurelistmode", ["form", "world", "pack", "all"], true)
  .string("filter", true)
  .integer("page", true)
  .handler((origin, rawMode, rawFilter, rawPage) => {
    if (!(origin.sourceEntity instanceof Player)) {
      return CustomCommandBuilder.failure("This command can only be executed by a player.");
    }
    const player = origin.sourceEntity;

    const mode = typeof rawMode === "string" ? rawMode : "form";
    if (mode !== "form" && mode !== "world" && mode !== "pack" && mode !== "all") {
      return CustomCommandBuilder.failure(`Unknown mode: ${mode}`);
    }

    if (rawPage !== undefined && (typeof rawPage !== "number" || !Number.isInteger(rawPage) || rawPage < 1)) {
      return CustomCommandBuilder.failure("page must be an integer >= 1.");
    }
    const requestedPage = typeof rawPage === "number" ? rawPage : 1;
    const keyword = typeof rawFilter === "string" ? rawFilter.trim() : "";

    if (mode === "form") {
      system.run(() => {
        if (!player.isValid) return;
        void structureListForm(player, "world", keyword);
      });
      return CustomCommandBuilder.success();
    }

    const source: StructureSource = mode;
    system.run(() => {
      if (!player.isValid) return;
      const entries = StructureListManager.list(source, keyword);
      const totalPages = Math.max(1, Math.ceil(entries.length / CHAT_PAGE_SIZE));
      const page = Math.min(Math.max(1, requestedPage), totalPages);
      const pageEntries = entries.slice(
        (page - 1) * CHAT_PAGE_SIZE,
        page * CHAT_PAGE_SIZE,
      );

      const header = keyword
        ? `Structures (${source}, filter="${keyword}"): ${entries.length} items [${page}/${totalPages}]`
        : `Structures (${source}): ${entries.length} items [${page}/${totalPages}]`;

      const lines = [header];
      if (pageEntries.length === 0) {
        lines.push("  (none)");
      } else {
        for (const entry of pageEntries) {
          const sizeSuffix = (() => {
            if (entry.source !== "world") return "";
            const detail = StructureListManager.getDetail(entry);
            return detail.size
              ? ` (${detail.size.x}x${detail.size.y}x${detail.size.z})`
              : "";
          })();
          lines.push(`  [${entry.source}] ${entry.id}${sizeSuffix}`);
        }
      }

      player.sendMessage(messageBuilder(lines.join("\n"), "StructureList"));
    });

    return CustomCommandBuilder.success();
  });

CustomCommandManager.register(structureListCommand);
