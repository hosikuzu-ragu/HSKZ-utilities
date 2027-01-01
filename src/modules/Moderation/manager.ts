import { world } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { isAdmin } from "../../shared/utils/Common/index.ts";
import type { ActionResult } from "../../shared/utils/Common/index.ts";
import { Logger } from "../../shared/utils/Logger/index.ts";
import { DEFAULT_BAN_REASON, MAX_REASON_LENGTH } from "./config.ts";
import { ModerationStorage } from "./storage.ts";
import type { BanEntry } from "./types.ts";

const MAX_PLAYER_NAME_LENGTH = 32;

function sanitizeKickArg(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]+/g, " ");
}

function normalizeReason(raw: string): string {
  const trimmed = raw.trim().replace(/[\r\n]+/g, " ");
  if (trimmed.length === 0) return DEFAULT_BAN_REASON;
  return trimmed.slice(0, MAX_REASON_LENGTH);
}

function nameBanKey(name: string): string {
  return `name:${name.trim().toLowerCase()}`;
}

export type BanResult = ActionResult<{
  entry: BanEntry;
  kicked: boolean;
  offline: boolean;
}>;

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

  findBanForPlayer(player: Player): BanEntry | undefined {
    const store = ModerationStorage.load();
    if (Object.prototype.hasOwnProperty.call(store.entries, player.id)) {
      return store.entries[player.id];
    }

    const nKey = nameBanKey(player.name);
    if (!Object.prototype.hasOwnProperty.call(store.entries, nKey)) {
      return undefined;
    }

    const nameEntry = store.entries[nKey];
    const upgraded: BanEntry = {
      id: player.id,
      matchType: "id",
      name: player.name,
      reason: nameEntry.reason,
      bannedBy: nameEntry.bannedBy,
      bannedAt: nameEntry.bannedAt,
    };

    const nextEntries = { ...store.entries };
    delete nextEntries[nKey];
    nextEntries[player.id] = upgraded;
    ModerationStorage.save({ version: 1, entries: nextEntries });
    return upgraded;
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

  banPlayer(target: Player, reason: string, bannedBy: string): BanResult {
    if (!target.isValid) {
      return { ok: false, error: "Target player is no longer valid." };
    }
    if (isAdmin(target)) {
      return { ok: false, error: "Cannot ban an admin player." };
    }

    const store = ModerationStorage.load();
    const entry: BanEntry = {
      id: target.id,
      matchType: "id",
      name: target.name,
      reason: normalizeReason(reason),
      bannedBy,
      bannedAt: Date.now(),
    };

    const nextEntries = { ...store.entries, [entry.id]: entry };
    const staleNameKey = nameBanKey(target.name);
    if (Object.prototype.hasOwnProperty.call(nextEntries, staleNameKey)) {
      delete nextEntries[staleNameKey];
    }
    ModerationStorage.save({ version: 1, entries: nextEntries });

    const kicked = this.kickPlayer(target, entry.reason);
    return { ok: true, entry, kicked, offline: false };
  },

  banByName(rawName: string, reason: string, bannedBy: string): BanResult {
    const trimmed = rawName.trim();
    if (trimmed.length === 0) {
      return { ok: false, error: "Player name is required." };
    }
    if (trimmed.length > MAX_PLAYER_NAME_LENGTH) {
      return {
        ok: false,
        error: `Player name must be ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`,
      };
    }

    const lower = trimmed.toLowerCase();
    const online = world
      .getPlayers()
      .find((p) => p.isValid && p.name.toLowerCase() === lower);
    if (online) {
      return this.banPlayer(online, reason, bannedBy);
    }

    const key = nameBanKey(trimmed);
    const store = ModerationStorage.load();
    const entry: BanEntry = {
      id: key,
      matchType: "name",
      name: trimmed,
      reason: normalizeReason(reason),
      bannedBy,
      bannedAt: Date.now(),
    };

    ModerationStorage.save({
      version: 1,
      entries: { ...store.entries, [key]: entry },
    });
    return { ok: true, entry, kicked: false, offline: true };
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

  unbanByNameOrId(query: string): BanEntry | undefined {
    const trimmed = query.trim();
    if (trimmed.length === 0) return undefined;

    const store = ModerationStorage.load();
    if (Object.prototype.hasOwnProperty.call(store.entries, trimmed)) {
      return this.unbanById(trimmed);
    }

    const nKey = nameBanKey(trimmed);
    if (Object.prototype.hasOwnProperty.call(store.entries, nKey)) {
      return this.unbanById(nKey);
    }

    const lower = trimmed.toLowerCase();
    const match = Object.values(store.entries).find(
      (entry) => entry.name.toLowerCase() === lower,
    );
    if (match) {
      return this.unbanById(match.id);
    }
    return undefined;
  },
};
