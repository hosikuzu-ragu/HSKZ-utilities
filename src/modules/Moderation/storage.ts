import { CachedWorldJsonStore } from "../../shared/utils/DynamicPropertyBuilder/index.ts";
import { MAX_REASON_LENGTH, MODERATION_BAN_KEY } from "./config.ts";
import type { BanEntry, BanStoreData } from "./types.ts";

function createEmptyStore(): BanStoreData {
  return { version: 1, entries: {} };
}

function sanitizeEntry(raw: unknown): BanEntry | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== "string" || obj.id.length === 0) return undefined;
  if (typeof obj.name !== "string" || obj.name.length === 0) return undefined;

  const reason =
    typeof obj.reason === "string" ? obj.reason.slice(0, MAX_REASON_LENGTH) : "";
  const bannedBy = typeof obj.bannedBy === "string" ? obj.bannedBy : "Unknown";
  const bannedAt =
    typeof obj.bannedAt === "number" && Number.isFinite(obj.bannedAt)
      ? obj.bannedAt
      : 0;
  const matchType = obj.matchType === "name" ? "name" : "id";

  return {
    id: obj.id,
    matchType,
    name: obj.name,
    reason,
    bannedBy,
    bannedAt,
  };
}

function sanitizeStore(raw: unknown): BanStoreData {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return createEmptyStore();
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.entries !== "object" ||
    obj.entries === null ||
    Array.isArray(obj.entries)
  ) {
    return createEmptyStore();
  }

  const entries: Record<string, BanEntry> = {};
  for (const [key, value] of Object.entries(obj.entries as Record<string, unknown>)) {
    const entry = sanitizeEntry(value);
    if (entry && entry.id === key) {
      entries[key] = entry;
    }
  }

  return { version: 1, entries };
}

const banStore = new CachedWorldJsonStore(MODERATION_BAN_KEY, sanitizeStore, {
  chunked: true,
});

export const ModerationStorage = {
  load(): BanStoreData {
    return banStore.get();
  },

  save(data: BanStoreData): void {
    banStore.set(data);
  },
};
