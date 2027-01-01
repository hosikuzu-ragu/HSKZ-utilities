import type { Player } from "@minecraft/server";
import {
  CachedPlayerJsonStore,
  CachedWorldJsonStore,
} from "../../utils/DynamicPropertyBuilder/main.ts";
import {
  DEFAULT_PALETTE_ICON,
  GLOBAL_PALETTE_KEY,
  MAX_PALETTE_NAME_LENGTH,
  PALETTE_CONTENT_SLOTS,
  PERSONAL_PALETTE_KEY,
} from "./config.ts";
import { sanitizeSerializedItem } from "./serializer.ts";
import type {
  CustomPaletteRecord,
  CustomPaletteStoreData,
  PalettePermission,
  SerializedItem,
} from "./types.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function createEmptyStore(): CustomPaletteStoreData {
  return { version: 1, nextId: 1, palettes: {} };
}

function sanitizePaletteRecord(
  rawId: string,
  raw: unknown,
): CustomPaletteRecord | undefined {
  if (!isRecord(raw)) return undefined;
  if (typeof raw.name !== "string") return undefined;
  const name = raw.name.trim().slice(0, MAX_PALETTE_NAME_LENGTH);
  if (name.length === 0) return undefined;

  const icon =
    typeof raw.icon === "string" && raw.icon.trim().length > 0
      ? raw.icon.trim()
      : DEFAULT_PALETTE_ICON;
  const permission: PalettePermission = raw.permission === "admin" ? "admin" : "any";
  const updatedAt =
    typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : 0;
  const updatedBy = typeof raw.updatedBy === "string" ? raw.updatedBy : "Unknown";

  const slots: Array<SerializedItem | null> = new Array(PALETTE_CONTENT_SLOTS).fill(null);
  if (Array.isArray(raw.slots)) {
    const limit = Math.min(raw.slots.length, PALETTE_CONTENT_SLOTS);
    for (let i = 0; i < limit; i++) {
      slots[i] = sanitizeSerializedItem(raw.slots[i]);
    }
  }

  return {
    id: rawId,
    name,
    icon,
    permission,
    slots,
    updatedAt,
    updatedBy,
  };
}

function sanitizeStore(raw: unknown): CustomPaletteStoreData {
  if (!isRecord(raw) || !isRecord(raw.palettes)) {
    return createEmptyStore();
  }

  const palettes: Record<string, CustomPaletteRecord> = {};
  let maxNumericId = 0;

  for (const [id, rawPalette] of Object.entries(raw.palettes)) {
    const record = sanitizePaletteRecord(id, rawPalette);
    if (!record) continue;
    palettes[id] = record;

    const match = /^p(\d+)$/.exec(id);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isSafeInteger(parsed) && parsed > maxNumericId) {
        maxNumericId = parsed;
      }
    }
  }

  const rawNextId =
    typeof raw.nextId === "number" && Number.isInteger(raw.nextId) && raw.nextId > 0
      ? raw.nextId
      : 1;

  return {
    version: 1,
    nextId: Math.max(rawNextId, maxNumericId + 1),
    palettes,
  };
}

const globalStore = new CachedWorldJsonStore(GLOBAL_PALETTE_KEY, sanitizeStore, {
  chunked: true,
});
const personalStore = new CachedPlayerJsonStore(PERSONAL_PALETTE_KEY, sanitizeStore, {
  chunked: true,
});

export const ItemPaletteStorage = {
  loadGlobal(): CustomPaletteStoreData {
    return globalStore.get();
  },

  saveGlobal(data: CustomPaletteStoreData): void {
    globalStore.set(data);
  },

  loadPersonal(player: Player): CustomPaletteStoreData {
    return personalStore.get(player);
  },

  savePersonal(player: Player, data: CustomPaletteStoreData): void {
    personalStore.set(player, data);
  },
};
