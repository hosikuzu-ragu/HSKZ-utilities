import { CommandPermissionLevel, system, world } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { collectPluginStats, collectRuntimeStats } from "@minecraft/debug-utilities";
import { CustomForm } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import {
  indentLabel,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { getTPS } from "../../utils/getTPS.ts";
import { messageBuilder } from "../../utils/logger.ts";

const DP_LIST_PREVIEW_LIMIT = 40;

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

  player.sendMessage(messageBuilder(lines.join("\n"), "Diagnostics"));
}

function listWorldDpKeys(player: Player): void {
  const ids = world.getDynamicPropertyIds().sort();
  if (ids.length === 0) {
    player.sendMessage(messageBuilder("No world dynamic properties found.", "Diagnostics"));
    return;
  }

  const shown = ids.slice(0, DP_LIST_PREVIEW_LIMIT);
  const lines = [
    `World DP Keys (${ids.length}, total ${formatBytes(world.getDynamicPropertyTotalByteCount())}):`,
    ...shown.map((id) => `  - ${id}`),
  ];
  if (ids.length > DP_LIST_PREVIEW_LIMIT) {
    lines.push(`  ...and ${ids.length - DP_LIST_PREVIEW_LIMIT} more`);
  }
  player.sendMessage(messageBuilder(lines.join("\n"), "Diagnostics"));
}

type DiagnosticsAction = "refresh" | "stats" | "dpKeys" | undefined;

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
