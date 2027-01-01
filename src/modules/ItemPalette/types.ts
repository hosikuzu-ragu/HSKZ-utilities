import type { ItemStack } from "@minecraft/server";

export type PalettePermission = "any" | "admin";
export type PaletteScope = "builtin" | "global" | "personal";

export interface StaticItemEntry {
  /** アイテム ID (例: MinecraftItemTypes.Redstone / "minecraft:redstone") */
  id: string;
  /** 個数。省略時は 1、"stack" で最大スタック数 */
  amount?: number | "stack";
  /** 任意の表示名 */
  nameTag?: string;
  /** 任意の説明文 */
  lore?: string[];
}

export interface BuiltinPaletteDefinition {
  id: string;
  name: string;
  icon: string;
  permission: PalettePermission;
  source: "customItems" | "static";
  items?: ReadonlyArray<string | StaticItemEntry>;
}

export interface SerializedEnchantment {
  id: string;
  level: number;
}

export interface SerializedRgb {
  red: number;
  green: number;
  blue: number;
}

export interface SerializedItem {
  typeId: string;
  amount: number;
  nameTag?: string;
  lore?: string[];
  keepOnDeath?: boolean;
  lockMode?: string;
  damage?: number;
  enchantments?: SerializedEnchantment[];
  dyeColor?: SerializedRgb;
}

export interface CustomPaletteRecord {
  id: string;
  name: string;
  icon: string;
  permission: PalettePermission;
  slots: Array<SerializedItem | null>;
  updatedAt: number;
  updatedBy: string;
}

export interface CustomPaletteStoreData {
  version: 1;
  nextId: number;
  palettes: Record<string, CustomPaletteRecord>;
}

export interface ResolvedPaletteTab {
  key: string;
  id: string;
  scope: PaletteScope;
  name: string;
  icon: string;
  permission: PalettePermission;
  items: Array<ItemStack | undefined>;
}

export type PaletteActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string };
