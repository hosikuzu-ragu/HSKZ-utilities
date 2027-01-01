import {
  EntityComponentTypes,
  ItemStack,
  system,
  VirtualContainer,
  VirtualContainerCloseReason,
  VirtualContainerOpenError,
  VirtualContainerOpenErrorReason,
  world,
} from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import { Logger, messageBuilder } from "../../shared/utils/Logger/index.ts";
import {
  BROWSER_CONTAINER_SIZE,
  PALETTE_CONTENT_SLOTS,
  SLOT_MANAGE,
  SLOT_NEXT_TABS,
  SLOT_PREV_TABS,
  SLOT_TAB_START,
  UI_MARKER_LORE,
  VISIBLE_TAB_COUNT,
} from "./config.ts";
import { ItemPaletteManager } from "./manager.ts";
import { deserializeItemStack } from "./serializer.ts";
import type { PaletteScope, ResolvedPaletteTab } from "./types.ts";

interface BrowserSession {
  kind: "browser";
  player: Player;
  tabs: ResolvedPaletteTab[];
  activeTabIndex: number;
  tabPage: number;
  templates: Array<ItemStack | undefined>;
  openManageOnClose: boolean;
}

interface EditorSession {
  kind: "editor";
  player: Player;
  scope: "global" | "personal";
  paletteId: string;
  paletteName: string;
}

type ActiveSession = BrowserSession | EditorSession;

const activeSessions = new Map<VirtualContainer, ActiveSession>();
let openManageHandler: ((player: Player) => Promise<void>) | undefined;

export function setOpenManageHandler(
  handler: (player: Player) => Promise<void>,
): void {
  openManageHandler = handler;
}

function isUiMarker(item: ItemStack | undefined): boolean {
  if (!item) return false;
  return item.getLore().includes(UI_MARKER_LORE);
}

function makeUiMarkerItem(
  typeId: string,
  nameTag: string,
  loreLines: string[] = [],
): ItemStack {
  let stack: ItemStack;
  try {
    stack = new ItemStack(typeId, 1);
  } catch {
    stack = new ItemStack(MinecraftItemTypes.Paper, 1);
  }
  stack.nameTag = nameTag;
  try {
    stack.setLore([...loreLines, UI_MARKER_LORE]);
  } catch {
    // 無視
  }
  return stack;
}

function makeSpacerItem(): ItemStack {
  return makeUiMarkerItem(MinecraftItemTypes.GrayStainedGlassPane, " ");
}

function formatScopeLabel(scope: PaletteScope): string {
  switch (scope) {
    case "builtin":
      return "§8Built-in";
    case "global":
      return "§8Global";
    case "personal":
      return "§8Personal";
  }
}

function removeUiMarkersFromPlayer(player: Player): void {
  if (!player.isValid) return;

  try {
    const cursor = player.getComponent(EntityComponentTypes.CursorInventory);
    if (cursor?.item && isUiMarker(cursor.item)) {
      cursor.clear();
    }
  } catch {
    // カーソル取得失敗時は無視
  }

  try {
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    if (!container) return;
    for (let i = 0; i < container.size; i++) {
      const item = container.getItem(i);
      if (isUiMarker(item)) {
        container.setItem(i, undefined);
      }
    }
  } catch {
    // インベントリ走査失敗時は無視
  }
}

function returnForeignItemToPlayer(player: Player, item: ItemStack): void {
  if (!player.isValid || isUiMarker(item)) return;
  try {
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    const leftover = container ? container.addItem(item) : item;
    if (leftover) {
      player.dimension.spawnItem(leftover, player.location);
    }
  } catch {
    try {
      player.dimension.spawnItem(item, player.location);
    } catch {
      // 返却失敗時は無視
    }
  }
}

function renderBrowserTab(vc: VirtualContainer, session: BrowserSession): void {
  const activeTab = session.tabs[session.activeTabIndex];
  const templates: Array<ItemStack | undefined> = new Array(
    PALETTE_CONTENT_SLOTS,
  ).fill(undefined);

  if (activeTab) {
    for (let i = 0; i < PALETTE_CONTENT_SLOTS; i++) {
      const source = activeTab.items[i];
      if (source) {
        templates[i] = source.clone();
        vc.setItem(i, source.clone());
      } else {
        vc.setItem(i, undefined);
      }
    }
  } else {
    for (let i = 0; i < PALETTE_CONTENT_SLOTS; i++) {
      vc.setItem(i, undefined);
    }
  }
  session.templates = templates;

  const hasPrevPage = session.tabPage > 0;
  vc.setItem(
    SLOT_PREV_TABS,
    hasPrevPage
      ? makeUiMarkerItem(MinecraftItemTypes.Arrow, "§e◀ Prev Tabs", [
          `§7Page ${session.tabPage}`,
        ])
      : makeSpacerItem(),
  );

  const startIndex = session.tabPage * VISIBLE_TAB_COUNT;
  for (let offset = 0; offset < VISIBLE_TAB_COUNT; offset++) {
    const tabIndex = startIndex + offset;
    const slot = SLOT_TAB_START + offset;
    const tab = session.tabs[tabIndex];
    if (!tab) {
      vc.setItem(slot, makeSpacerItem());
      continue;
    }

    const isActive = tabIndex === session.activeTabIndex;
    const title = isActive ? `§a▶ ${tab.name}` : `§f${tab.name}`;
    const hint = isActive ? "§7[Active]" : "§7Click to switch";
    vc.setItem(slot, makeUiMarkerItem(tab.icon, title, [hint, formatScopeLabel(tab.scope)]));
  }

  const hasNextPage = startIndex + VISIBLE_TAB_COUNT < session.tabs.length;
  vc.setItem(
    SLOT_NEXT_TABS,
    hasNextPage
      ? makeUiMarkerItem(MinecraftItemTypes.Arrow, "§eNext Tabs ▶", [
          `§7Page ${session.tabPage + 2}`,
        ])
      : makeSpacerItem(),
  );

  vc.setItem(
    SLOT_MANAGE,
    makeUiMarkerItem(MinecraftItemTypes.WritableBook, "§eManage Palettes", [
      "§7Create / Edit / Delete",
    ]),
  );
}

function handleBrowserItemChange(
  vc: VirtualContainer,
  session: BrowserSession,
  slot: number,
  newItem: ItemStack | undefined,
): void {
  const player = session.player;
  if (!player.isValid) return;

  if (slot >= PALETTE_CONTENT_SLOTS) {
    if (newItem && !isUiMarker(newItem)) {
      returnForeignItemToPlayer(player, newItem);
    }
    removeUiMarkersFromPlayer(player);
    system.run(() => {
      removeUiMarkersFromPlayer(player);
    });

    const maxTabPage = Math.max(
      0,
      Math.ceil(session.tabs.length / VISIBLE_TAB_COUNT) - 1,
    );

    if (slot === SLOT_PREV_TABS) {
      if (session.tabPage > 0) {
        session.tabPage--;
      }
      renderBrowserTab(vc, session);
      return;
    }

    if (slot === SLOT_NEXT_TABS) {
      if (session.tabPage < maxTabPage) {
        session.tabPage++;
      }
      renderBrowserTab(vc, session);
      return;
    }

    if (slot === SLOT_MANAGE) {
      session.openManageOnClose = true;
      try {
        vc.close(player);
      } catch {
        // 無視
      }
      return;
    }

    if (slot >= SLOT_TAB_START && slot < SLOT_TAB_START + VISIBLE_TAB_COUNT) {
      const targetTabIndex =
        session.tabPage * VISIBLE_TAB_COUNT + (slot - SLOT_TAB_START);
      if (targetTabIndex >= 0 && targetTabIndex < session.tabs.length) {
        session.activeTabIndex = targetTabIndex;
      }
      renderBrowserTab(vc, session);
    }
    return;
  }

  const template = session.templates[slot];
  if (newItem) {
    if (isUiMarker(newItem)) {
      removeUiMarkersFromPlayer(player);
      system.run(() => {
        removeUiMarkersFromPlayer(player);
      });
    } else if (
      !template ||
      newItem.typeId !== template.typeId ||
      newItem.nameTag !== template.nameTag
    ) {
      returnForeignItemToPlayer(player, newItem);
    }
  }

  vc.setItem(slot, template ? template.clone() : undefined);
}

world.afterEvents.virtualContainerItemChange.subscribe((ev) => {
  const session = activeSessions.get(ev.container);
  if (!session || session.kind !== "browser") return;
  if (ev.player.id !== session.player.id) return;
  handleBrowserItemChange(ev.container, session, ev.slot, ev.itemStack);
});

world.afterEvents.virtualContainerClose.subscribe((ev) => {
  const session = activeSessions.get(ev.container);
  if (!session) return;
  activeSessions.delete(ev.container);

  if (session.kind === "browser") {
    if (ev.player.isValid) {
      removeUiMarkersFromPlayer(ev.player);
    }
    if (session.openManageOnClose && openManageHandler && ev.player.isValid) {
      const handler = openManageHandler;
      const player = ev.player;
      system.run(() => {
        if (!player.isValid) return;
        void handler(player);
      });
    }
    return;
  }

  if (session.kind === "editor") {
    if (ev.reason === VirtualContainerCloseReason.UserBusy) return;
    if (!ev.player.isValid) return;
    const res = ItemPaletteManager.updatePaletteSlots(
      session.scope,
      ev.player,
      session.paletteId,
      ev.items,
    );
    if (res.ok) {
      ev.player.sendMessage(
        messageBuilder(
          `Saved palette "${session.paletteName}" (${res.filledCount} slot(s)).`,
          "ItemPalette",
        ),
      );
    } else {
      ev.player.sendMessage(messageBuilder(res.error, "ItemPalette"));
    }
  }
});

async function openVirtualContainerWithRetry(
  player: Player,
  vc: VirtualContainer,
  maxAttempts = 6,
): Promise<boolean> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (!player.isValid) return false;
    try {
      vc.open(player);
      return true;
    } catch (err) {
      if (err instanceof VirtualContainerOpenError) {
        const retryable =
          err.reason === VirtualContainerOpenErrorReason.PreviousScreenClosing ||
          err.reason === VirtualContainerOpenErrorReason.ContainerScreenOpen ||
          err.reason === VirtualContainerOpenErrorReason.PlayerNotReady;
        if (retryable && attempt < maxAttempts - 1) {
          await system.waitTicks(2);
          continue;
        }
        player.sendMessage(
          messageBuilder(`Could not open palette (${err.reason}).`, "ItemPalette"),
        );
        return false;
      }
      Logger.warn("[ItemPalette] Failed to open VirtualContainer:", err);
      return false;
    }
  }
  return false;
}

function findInitialTabIndex(
  tabs: ResolvedPaletteTab[],
  query: string | undefined,
): number {
  if (!query || query.trim().length === 0) return 0;
  const lower = query.trim().toLowerCase();
  const exactId = tabs.findIndex(
    (t) => t.id.toLowerCase() === lower || t.key.toLowerCase() === lower,
  );
  if (exactId >= 0) return exactId;
  const nameMatch = tabs.findIndex((t) => t.name.toLowerCase().includes(lower));
  return nameMatch >= 0 ? nameMatch : 0;
}

export async function openPaletteBrowser(
  player: Player,
  initialTabQuery?: string,
): Promise<void> {
  if (!player.isValid) return;

  const tabs = ItemPaletteManager.getVisibleTabs(player);
  const activeTabIndex = findInitialTabIndex(tabs, initialTabQuery);
  const tabPage = Math.floor(activeTabIndex / VISIBLE_TAB_COUNT);

  const vc = world.virtualContainerManager.create({
    size: BROWSER_CONTAINER_SIZE,
    title: "Item Palette",
  });

  const session: BrowserSession = {
    kind: "browser",
    player,
    tabs,
    activeTabIndex,
    tabPage,
    templates: new Array(PALETTE_CONTENT_SLOTS).fill(undefined),
    openManageOnClose: false,
  };

  renderBrowserTab(vc, session);
  activeSessions.set(vc, session);

  const opened = await openVirtualContainerWithRetry(player, vc);
  if (!opened) {
    activeSessions.delete(vc);
  }
}

export async function openPaletteEditor(
  player: Player,
  scope: "global" | "personal",
  paletteId: string,
): Promise<void> {
  if (!player.isValid) return;
  if (scope === "global" && !ItemPaletteManager.isAdmin(player)) {
    player.sendMessage(
      messageBuilder("Admin permission is required to edit global palettes.", "ItemPalette"),
    );
    return;
  }

  const palette = ItemPaletteManager.getPalette(scope, player, paletteId);
  if (!palette) {
    player.sendMessage(messageBuilder("Palette not found.", "ItemPalette"));
    return;
  }

  const vc = world.virtualContainerManager.create({
    size: PALETTE_CONTENT_SLOTS,
    title: `Edit: ${palette.name}`,
  });

  for (let i = 0; i < PALETTE_CONTENT_SLOTS; i++) {
    const slot = palette.slots[i];
    if (!slot) continue;
    const stack = deserializeItemStack(slot);
    if (stack) {
      vc.setItem(i, stack);
    }
  }

  const session: EditorSession = {
    kind: "editor",
    player,
    scope,
    paletteId: palette.id,
    paletteName: palette.name,
  };
  activeSessions.set(vc, session);

  const opened = await openVirtualContainerWithRetry(player, vc);
  if (!opened) {
    activeSessions.delete(vc);
    return;
  }

  player.sendMessage(
    messageBuilder("Place items in the slots and close to save.", "ItemPalette"),
  );
}
