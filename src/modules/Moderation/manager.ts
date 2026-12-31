import { CommandPermissionLevel, world } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { Logger } from "../../utils/logger.ts";
import { DEFAULT_BAN_REASON, MAX_REASON_LENGTH } from "./config.ts";
import { ModerationStorage } from "./storage.ts";
import type { BanEntry } from "./types.ts";

function sanitizeKickArg(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]+/g, " ");
}

function normalizeReason(raw: string): string {
  const trimmed = raw.trim().replace(/[\r\n]+/g, " ");
  if (trimmed.length === 0) return DEFAULT_BAN_REASON;
  return trimmed.slice(0, MAX_REASON_LENGTH);
}

export const ModerationManager = {
  isBanned(playerId: string): boolean {
    return Object.prototype.hasOwnProperty.call(
      ModerationStorage.load().entries,
      playerId,
    );
  },

  getBan(playerId: string): BanEntry | undefined {
    const entries = ModerationStorage.load().entries;
    if (!Object.prototype.hasOwnProperty.call(entries, playerId)) return undefined;
    return entries[playerId];
  },

  listBans(): BanEntry[] {
    return Object.values(ModerationStorage.load().entries).sort(
      (a, b) => b.bannedAt - a.bannedAt,
    );
  },

  kickPlayer(target: Player, reason: string): boolean {
    if (!target.isValid) return false;
    const safeName = sanitizeKickArg(target.name);
    const safeReason = sanitizeKickArg(normalizeReason(reason));
    try {
      const result = world
        .getDimension("overworld")
        .runCommand(`kick "${safeName}" ${safeReason}`);
      return result.successCount > 0;
    } catch (err) {
      Logger.warn(`[Moderation] Failed to kick "${target.name}":`, err);
      return false;
    }
  },

  banPlayer(
    target: Player,
    reason: string,
    bannedBy: string,
  ): { ok: true; entry: BanEntry; kicked: boolean } | { ok: false; error: string } {
    if (!target.isValid) {
      return { ok: false, error: "Target player is no longer valid." };
    }
    if (target.commandPermissionLevel >= CommandPermissionLevel.Admin) {
      return { ok: false, error: "Cannot ban an admin player." };
    }

    const store = ModerationStorage.load();
    const entry: BanEntry = {
      id: target.id,
      name: target.name,
      reason: normalizeReason(reason),
      bannedBy,
      bannedAt: Date.now(),
    };

    const nextEntries = { ...store.entries, [entry.id]: entry };
    ModerationStorage.save({ version: 1, entries: nextEntries });

    const kicked = this.kickPlayer(target, entry.reason);
    return { ok: true, entry, kicked };
  },

  unbanById(playerId: string): BanEntry | undefined {
    const store = ModerationStorage.load();
    if (!Object.prototype.hasOwnProperty.call(store.entries, playerId)) {
      return undefined;
    }
    const removed = store.entries[playerId];
    const nextEntries = { ...store.entries };
    delete nextEntries[playerId];
    ModerationStorage.save({ version: 1, entries: nextEntries });
    return removed;
  },
};
