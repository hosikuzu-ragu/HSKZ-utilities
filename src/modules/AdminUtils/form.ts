import { CommandPermissionLevel, system, world } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { collectPluginStats, collectRuntimeStats } from "@minecraft/debug-utilities";
import { CustomForm } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import {
  invalidatePlayerDpCaches,
  invalidateWorldDpCaches,
} from "../../shared/utils/DynamicPropertyBuilder/index.ts";
import {
  addPaginationRow,
  confirmDialog,
  indentLabel,
  paginate,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { getTPS } from "../../shared/utils/TPS/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";

const DP_LIST_PREVIEW_LIMIT = 40;
const DP_MANAGER_PAGE_SIZE = 10;
const CHUNK_KEY_PATTERN = /^(.+):(__count|__chunk_\d+)$/;

interface WorldDpEntry {
  key: string;
  rawKeys: string[];
  isChunked: boolean;
}

function groupWorldDpEntries(ids: string[]): WorldDpEntry[] {
  const map = new Map<string, WorldDpEntry>();

  for (const rawKey of ids) {
    const match = CHUNK_KEY_PATTERN.exec(rawKey);
    const logicalKey = match ? match[1] : rawKey;
    const isChunkPart = match !== null;

    const existing = map.get(logicalKey);
    if (existing) {
      existing.rawKeys.push(rawKey);
      if (isChunkPart) existing.isChunked = true;
    } else {
      map.set(logicalKey, {
        key: logicalKey,
        rawKeys: [rawKey],
        isChunked: isChunkPart,
      });
    }
  }

  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function printRuntimeStats(player: Player): void {
  const lines: string[] = [];
  try {
    const rt = collectRuntimeStats();
    lines.push(
      `Memory Used: ${formatBytes(rt.memoryUsedSize)} / Allocated: ${formatBytes(rt.memoryAllocatedSize)} (limit: ${formatBytes(rt.memoryAllocatedLimit)})`,
      `Objects: ${rt.objectCount} (${formatBytes(rt.objectSize)}), Props: ${rt.propertyCount}, Strings: ${rt.stringCount} (${formatBytes(rt.stringSize)})`,
      `Functions: ${rt.functionCount} (${formatBytes(rt.functionSize)}), Arrays: ${rt.arrayCount}, FastArrays: ${rt.fastArrayCount}`,
    );
  } catch (err) {
    lines.push(`Runtime stats unavailable: ${String(err)}`);
  }

  try {
    const pluginStats = collectPluginStats();
    lines.push(`Active Plugins: ${pluginStats.plugins.length}`);
    for (const plugin of pluginStats.plugins) {
      const totalHandles = Object.values(plugin.handleCounts).reduce(
        (sum, count) => sum + count,
        0,
      );
      lines.push(`  - ${plugin.name}: ${totalHandles} handle(s)`);
    }
  } catch (err) {
    lines.push(`Plugin stats unavailable: ${String(err)}`);
  }

  player.sendMessage(messageBuilder(lines.join("\n"), "AdminUtils"));
}

function listWorldDpKeys(player: Player): void {
  const rawIds = world.getDynamicPropertyIds();
  if (rawIds.length === 0) {
    player.sendMessage(messageBuilder("No world dynamic properties found.", "AdminUtils"));
    return;
  }

  const entries = groupWorldDpEntries(rawIds);
  const shown = entries.slice(0, DP_LIST_PREVIEW_LIMIT);
  const lines = [
    `World DP Keys (${entries.length} logical / ${rawIds.length} raw, total ${formatBytes(world.getDynamicPropertyTotalByteCount())}):`,
    ...shown.map((entry) =>
      entry.isChunked
        ? `  - ${entry.key} (chunked, ${entry.rawKeys.length} keys)`
        : `  - ${entry.key}`,
    ),
  ];
  if (entries.length > DP_LIST_PREVIEW_LIMIT) {
    lines.push(`  ...and ${entries.length - DP_LIST_PREVIEW_LIMIT} more`);
  }
  player.sendMessage(messageBuilder(lines.join("\n"), "AdminUtils"));
}

type WorldDpAction =
  | { type: "delete"; entry: WorldDpEntry }
  | { type: "page"; page: number }
  | { type: "back" }
  | undefined;

const showWorldDpManagerForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  let page = 0;

  while (player.isValid) {
    const entries = groupWorldDpEntries(world.getDynamicPropertyIds());
    const paged = paginate(entries, page, DP_MANAGER_PAGE_SIZE);
    page = paged.page;

    const form = new CustomForm(player, "Manage World DPs");
    const state: { action: WorldDpAction } = { action: undefined };

    form.label(
      indentLabel(
        `World DP Keys: ${paged.totalItems} (Page ${paged.page + 1}/${paged.totalPages})`,
      ),
    );
    form.divider();

    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No world dynamic properties found."));
    } else {
      for (const entry of paged.pageItems) {
        const label = entry.isChunked
          ? `${entry.key} [${entry.rawKeys.length} chunks]`
          : entry.key;
        form.button(label, () => {
          state.action = { type: "delete", entry };
          form.close();
        });
      }
    }

    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state.action = { type: "page", page: nextPage };
    });

    form.divider();
    form.button("Back", () => {
      state.action = { type: "back" };
      form.close();
    });

    const closedReason = await showCustomForm(player, form, "AdminUtils");
    if (closedReason === undefined || !state.action || state.action.type === "back") {
      return;
    }

    if (state.action.type === "page") {
      page = state.action.page;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "delete") {
      const targetEntry = state.action.entry;
      if (!(await waitNextFormTick(player))) return;
      const chunkNote = targetEntry.isChunked
        ? `\nRemoves all ${targetEntry.rawKeys.length} chunk keys.`
        : "";
      const confirmed = await confirmDialog(player, {
        title: "Delete World DP",
        body: `Delete world DP "${targetEntry.key}"?${chunkNote}`,
        confirmLabel: "Delete",
        cancelLabel: "Cancel",
        logTag: "AdminUtils",
      });
      if (confirmed) {
        for (const rawKey of targetEntry.rawKeys) {
          world.setDynamicProperty(rawKey, undefined);
        }
        invalidateWorldDpCaches();
        player.sendMessage(
          messageBuilder(
            `Deleted world DP "${targetEntry.key}"${targetEntry.isChunked ? ` (${targetEntry.rawKeys.length} keys)` : ""}.`,
            "AdminUtils",
          ),
        );
      }
      if (!(await waitNextFormTick(player))) return;
    }
  }
};

type DiagnosticsAction =
  | "refresh"
  | "stats"
  | "dpKeys"
  | "manageWorldDps"
  | "clearSelfDps"
  | undefined;

export const adminDiagnosticsForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  while (player.isValid) {
    const tps = getTPS();
    const tick = system.currentTick;
    const onlineCount = world.getPlayers().length;
    const worldDpIds = world.getDynamicPropertyIds();
    const worldDpBytes = world.getDynamicPropertyTotalByteCount();
    const selfDpIds = player.getDynamicPropertyIds();
    const selfDpBytes = player.getDynamicPropertyTotalByteCount();

    const form = new CustomForm(player, "Admin Diagnostics");
    const state: { action: DiagnosticsAction } = { action: undefined };

    form.header("Server");
    form.label(
      indentLabel(
        `TPS: ${tps.toFixed(2)}\nTick: ${tick}\nOnline Players: ${onlineCount}`,
      ),
    );

    form.divider();
    form.header("Dynamic Properties");
    form.label(
      indentLabel(
        `World: ${worldDpIds.length} keys (${formatBytes(worldDpBytes)})\nSelf: ${selfDpIds.length} keys (${formatBytes(selfDpBytes)})`,
      ),
    );

    form.divider();
    form.header("DP Management");
    form.button("Manage World DPs", () => {
      state.action = "manageWorldDps";
      form.close();
    });
    form.button("Clear Self DPs", () => {
      state.action = "clearSelfDps";
      form.close();
    });

    form.divider();
    form.button("Refresh", () => {
      state.action = "refresh";
      form.close();
    });
    form.button("Print Runtime Stats", () => {
      state.action = "stats";
      form.close();
    });
    form.button("List World DP Keys", () => {
      state.action = "dpKeys";
      form.close();
    });
    form.closeButton();

    const closedReason = await showCustomForm(player, form, "AdminUtils");
    if (closedReason === undefined || !state.action) return;

    if (state.action === "stats") {
      printRuntimeStats(player);
      return;
    }
    if (state.action === "dpKeys") {
      listWorldDpKeys(player);
      return;
    }
    if (state.action === "manageWorldDps") {
      if (!(await waitNextFormTick(player))) return;
      await showWorldDpManagerForm(player);
      if (!(await waitNextFormTick(player))) return;
      continue;
    }
    if (state.action === "clearSelfDps") {
      const count = player.getDynamicPropertyIds().length;
      if (count === 0) {
        player.sendMessage(
          messageBuilder("No dynamic properties found on your player.", "AdminUtils"),
        );
        return;
      }
      if (!(await waitNextFormTick(player))) return;
      const confirmed = await confirmDialog(player, {
        title: "Clear Self DPs",
        body: `Clear all ${count} dynamic properties on yourself?\nThis only removes HSKZ-utilities data stored on your player.`,
        confirmLabel: "Clear",
        cancelLabel: "Cancel",
        logTag: "AdminUtils",
      });
      if (confirmed && player.isValid) {
        player.clearDynamicProperties();
        invalidatePlayerDpCaches(player);
        player.sendMessage(
          messageBuilder(`Cleared ${count} dynamic properties on yourself.`, "AdminUtils"),
        );
      }
      return;
    }

    if (!(await waitNextFormTick(player))) return;
  }
};

mainFormManager.register({
  title: "Admin Diagnostics",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: adminDiagnosticsForm,
  active: true,
  category: "admin",
  order: 70,
});
