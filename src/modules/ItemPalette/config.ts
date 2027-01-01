import { MinecraftItemTypes } from "@minecraft/vanilla-data";

export const GLOBAL_PALETTE_KEY = "ITEM_PALETTE_GLOBAL";
export const PERSONAL_PALETTE_KEY = "ITEM_PALETTE_PERSONAL";

export const PALETTE_CONTENT_SLOTS = 45; // 5 rows x 9 cols
export const BROWSER_CONTAINER_SIZE = 54; // 6 rows x 9 cols
export const VISIBLE_TAB_COUNT = 6; // slots 46..51

export const SLOT_PREV_TABS = 45;
export const SLOT_TAB_START = 46;
export const SLOT_NEXT_TABS = 52;
export const SLOT_MANAGE = 53;

export const MAX_GLOBAL_PALETTES = 20;
export const MAX_PERSONAL_PALETTES = 10;
export const MAX_PALETTE_NAME_LENGTH = 32;

export const DEFAULT_PALETTE_ICON = MinecraftItemTypes.Chest;
export const UI_MARKER_LORE = "§8[ItemPalette:UI]";
