import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { mainFormManager } from "../core/MainForm/main.ts";
import { getMainFormMeta } from "./manifest.ts";
import type { MainFormEntryKey } from "./manifest.ts";

export function registerManifestMainForm(
  key: MainFormEntryKey,
  callback: (player: Player) => Promise<void>,
): ReturnType<typeof mainFormManager.register> {
  const meta = getMainFormMeta(key);
  return mainFormManager.register({
    title: meta.title,
    requiredPermissionLevel: CommandPermissionLevel[meta.permission],
    callback,
    active: true,
    category: meta.category,
    order: meta.order,
  });
}
