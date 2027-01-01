import { CommandPermissionLevel, ItemStack } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { CustomItemBuilder } from "../../core/CustomItemManager/main.ts";
import {
  DEFAULT_PALETTE_ICON,
  MAX_GLOBAL_PALETTES,
  MAX_PALETTE_NAME_LENGTH,
  MAX_PERSONAL_PALETTES,
  PALETTE_CONTENT_SLOTS,
} from "./config.ts";
import { BUILTIN_PALETTES } from "./presets.ts";
import {
  createStaticItem,
  deserializeItemStack,
  serializeItemStack,
} from "./serializer.ts";
import { ItemPaletteStorage } from "./storage.ts";
import type {
  CustomPaletteRecord,
  CustomPaletteStoreData,
  PaletteActionResult,
  PalettePermission,
  ResolvedPaletteTab,
  SerializedItem,
} from "./types.ts";

function isValidItemId(itemId: string): boolean {
  try {
    new ItemStack(itemId, 1);
    return true;
  } catch {
    return false;
  }
}

function normalizeName(raw: string): string {
  return raw.trim().replace(/[\r\n]+/g, " ");
}

function normalizeIcon(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length > 0 && isValidItemId(trimmed)) {
    return trimmed;
  }
  return DEFAULT_PALETTE_ICON;
}

function loadScopeStore(
  scope: "global" | "personal",
  player: Player,
): CustomPaletteStoreData {
  return scope === "global"
    ? ItemPaletteStorage.loadGlobal()
    : ItemPaletteStorage.loadPersonal(player);
}

function saveScopeStore(
  scope: "global" | "personal",
  player: Player,
  store: CustomPaletteStoreData,
): void {
  if (scope === "global") {
    ItemPaletteStorage.saveGlobal(store);
  } else {
    ItemPaletteStorage.savePersonal(player, store);
  }
}

function padItems(items: Array<ItemStack | undefined>): Array<ItemStack | undefined> {
  const result = items.slice(0, PALETTE_CONTENT_SLOTS);
  while (result.length < PALETTE_CONTENT_SLOTS) {
    result.push(undefined);
  }
  return result;
}

export const ItemPaletteManager = {
  isAdmin(player: Player): boolean {
    return player.commandPermissionLevel >= CommandPermissionLevel.Admin;
  },

  countFilledSlots(palette: CustomPaletteRecord): number {
    let count = 0;
    for (const slot of palette.slots) {
      if (slot !== null) count++;
    }
    return count;
  },

  listGlobal(playerIsAdmin: boolean): CustomPaletteRecord[] {
    return Object.values(ItemPaletteStorage.loadGlobal().palettes)
      .filter((p) => playerIsAdmin || p.permission === "any")
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  listPersonal(player: Player): CustomPaletteRecord[] {
    return Object.values(ItemPaletteStorage.loadPersonal(player).palettes).sort(
      (a, b) => a.name.localeCompare(b.name),
    );
  },

  getPalette(
    scope: "global" | "personal",
    player: Player,
    id: string,
  ): CustomPaletteRecord | undefined {
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return undefined;
    }
    return store.palettes[id];
  },

  getVisibleTabs(player: Player): ResolvedPaletteTab[] {
    const admin = this.isAdmin(player);
    const tabs: ResolvedPaletteTab[] = [];

    for (const preset of BUILTIN_PALETTES) {
      if (preset.permission === "admin" && !admin) continue;

      let rawItems: Array<ItemStack | undefined>;
      if (preset.source === "customItems") {
        rawItems = CustomItemBuilder.getAll()
          .filter((item) => player.commandPermissionLevel >= item.permissionLevel)
          .map((item) => {
            try {
              return item.itemStackGetter();
            } catch {
              return undefined;
            }
          });
      } else {
        rawItems = (preset.items ?? []).map((entry) => createStaticItem(entry));
      }

      tabs.push({
        key: `builtin:${preset.id}`,
        id: preset.id,
        scope: "builtin",
        name: preset.name,
        icon: preset.icon,
        permission: preset.permission,
        items: padItems(rawItems),
      });
    }

    for (const palette of this.listGlobal(admin)) {
      tabs.push({
        key: `global:${palette.id}`,
        id: palette.id,
        scope: "global",
        name: palette.name,
        icon: palette.icon,
        permission: palette.permission,
        items: padItems(
          palette.slots.map((slot) => (slot ? deserializeItemStack(slot) : undefined)),
        ),
      });
    }

    for (const palette of this.listPersonal(player)) {
      tabs.push({
        key: `personal:${palette.id}`,
        id: palette.id,
        scope: "personal",
        name: palette.name,
        icon: palette.icon,
        permission: "any",
        items: padItems(
          palette.slots.map((slot) => (slot ? deserializeItemStack(slot) : undefined)),
        ),
      });
    }

    return tabs;
  },

  createPalette(
    scope: "global" | "personal",
    player: Player,
    rawName: string,
    rawIcon: string,
    permission: PalettePermission,
  ): PaletteActionResult<{ palette: CustomPaletteRecord }> {
    if (scope === "global" && !this.isAdmin(player)) {
      return { ok: false, error: "Admin permission is required for global palettes." };
    }
    const name = normalizeName(rawName);
    if (name.length === 0) {
      return { ok: false, error: "Palette name is required." };
    }
    if (name.length > MAX_PALETTE_NAME_LENGTH) {
      return {
        ok: false,
        error: `Palette name must be ${MAX_PALETTE_NAME_LENGTH} characters or fewer.`,
      };
    }

    const store = loadScopeStore(scope, player);
    const maxCount =
      scope === "global" ? MAX_GLOBAL_PALETTES : MAX_PERSONAL_PALETTES;
    if (Object.keys(store.palettes).length >= maxCount) {
      return {
        ok: false,
        error: `Maximum ${maxCount} ${scope} palettes reached.`,
      };
    }

    const id = `p${store.nextId++}`;
    const palette: CustomPaletteRecord = {
      id,
      name,
      icon: normalizeIcon(rawIcon),
      permission: scope === "global" ? permission : "any",
      slots: new Array<SerializedItem | null>(PALETTE_CONTENT_SLOTS).fill(null),
      updatedAt: Date.now(),
      updatedBy: player.name,
    };

    const nextStore: CustomPaletteStoreData = {
      version: 1,
      nextId: store.nextId,
      palettes: { ...store.palettes, [id]: palette },
    };
    saveScopeStore(scope, player, nextStore);
    return { ok: true, palette };
  },

  updatePaletteMeta(
    scope: "global" | "personal",
    player: Player,
    id: string,
    patch: { name?: string; icon?: string; permission?: PalettePermission },
  ): PaletteActionResult<{ palette: CustomPaletteRecord }> {
    if (scope === "global" && !this.isAdmin(player)) {
      return { ok: false, error: "Admin permission is required for global palettes." };
    }
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return { ok: false, error: "Palette not found." };
    }

    const current = store.palettes[id];
    const nextName =
      patch.name !== undefined ? normalizeName(patch.name) : current.name;
    if (nextName.length === 0) {
      return { ok: false, error: "Palette name is required." };
    }
    if (nextName.length > MAX_PALETTE_NAME_LENGTH) {
      return {
        ok: false,
        error: `Palette name must be ${MAX_PALETTE_NAME_LENGTH} characters or fewer.`,
      };
    }

    const updated: CustomPaletteRecord = {
      ...current,
      name: nextName,
      icon: patch.icon !== undefined ? normalizeIcon(patch.icon) : current.icon,
      permission:
        scope === "global" && patch.permission !== undefined
          ? patch.permission
          : current.permission,
      updatedAt: Date.now(),
      updatedBy: player.name,
    };

    saveScopeStore(scope, player, {
      version: 1,
      nextId: store.nextId,
      palettes: { ...store.palettes, [id]: updated },
    });
    return { ok: true, palette: updated };
  },

  updatePaletteSlots(
    scope: "global" | "personal",
    player: Player,
    id: string,
    items: ReadonlyArray<ItemStack | undefined>,
  ): PaletteActionResult<{ palette: CustomPaletteRecord; filledCount: number }> {
    if (scope === "global" && !this.isAdmin(player)) {
      return { ok: false, error: "Admin permission is required for global palettes." };
    }
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return { ok: false, error: "Palette not found." };
    }

    const slots: Array<SerializedItem | null> = new Array(PALETTE_CONTENT_SLOTS).fill(null);
    let filledCount = 0;
    const limit = Math.min(items.length, PALETTE_CONTENT_SLOTS);
    for (let i = 0; i < limit; i++) {
      const item = items[i];
      if (!item) continue;
      slots[i] = serializeItemStack(item);
      filledCount++;
    }

    const updated: CustomPaletteRecord = {
      ...store.palettes[id],
      slots,
      updatedAt: Date.now(),
      updatedBy: player.name,
    };

    saveScopeStore(scope, player, {
      version: 1,
      nextId: store.nextId,
      palettes: { ...store.palettes, [id]: updated },
    });
    return { ok: true, palette: updated, filledCount };
  },

  deletePalette(
    scope: "global" | "personal",
    player: Player,
    id: string,
  ): boolean {
    if (scope === "global" && !this.isAdmin(player)) return false;
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return false;
    }
    const nextPalettes = { ...store.palettes };
    delete nextPalettes[id];
    saveScopeStore(scope, player, {
      version: 1,
      nextId: store.nextId,
      palettes: nextPalettes,
    });
    return true;
  },
};
