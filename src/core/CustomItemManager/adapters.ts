import type {
  ItemStack,
  ItemUseBeforeEvent,
  Player,
  PlayerBreakBlockAfterEvent,
  PlayerBreakBlockBeforeEvent,
  PlayerInteractWithBlockBeforeEvent,
  PlayerSwingStartAfterEvent,
} from "@minecraft/server";
import type {
  BuiltinCustomItemEventName,
  CustomItemEventAdapter,
} from "./types.ts";

export interface EventManagerLike {
  worldBeforeEvent: {
    on(
      eventName: "playerBreakBlock",
      callback: (event: PlayerBreakBlockBeforeEvent) => void,
    ): unknown;
    on(
      eventName: "playerInteractWithBlock",
      callback: (event: PlayerInteractWithBlockBeforeEvent) => void,
    ): unknown;
    on(
      eventName: "itemUse",
      callback: (event: ItemUseBeforeEvent) => void,
    ): unknown;
  };
  worldAfterEvent: {
    on(
      eventName: "playerBreakBlock",
      callback: (event: PlayerBreakBlockAfterEvent) => void,
    ): unknown;
    on(
      eventName: "playerSwingStart",
      callback: (event: PlayerSwingStartAfterEvent) => void,
    ): unknown;
  };
}

export function defineCustomItemEvent<TEvent>(
  subscribe: (callback: (event: TEvent) => void) => void,
  getItem: (event: TEvent) => ItemStack | undefined,
  getPlayer: (event: TEvent) => Player | undefined,
): CustomItemEventAdapter<TEvent> {
  return { subscribe, getItem, getPlayer };
}

export function createDefaultCustomItemEventAdapters(
  eventManagerLike: EventManagerLike,
): Record<BuiltinCustomItemEventName, CustomItemEventAdapter<any>> {
  return {
    playerBreakBlockBefore: defineCustomItemEvent<PlayerBreakBlockBeforeEvent>(
      (callback) =>
        eventManagerLike.worldBeforeEvent.on("playerBreakBlock", callback),
      (event) => event.itemStack,
      (event) => event.player,
    ),
    playerInteractWithBlockBefore:
      defineCustomItemEvent<PlayerInteractWithBlockBeforeEvent>(
        (callback) =>
          eventManagerLike.worldBeforeEvent.on(
            "playerInteractWithBlock",
            callback,
          ),
        (event) => event.itemStack,
        (event) => event.player,
      ),
    itemUseBefore: defineCustomItemEvent<ItemUseBeforeEvent>(
      (callback) => eventManagerLike.worldBeforeEvent.on("itemUse", callback),
      (event) => event.itemStack,
      (event) => event.source,
    ),
    playerBreakBlockAfter: defineCustomItemEvent<PlayerBreakBlockAfterEvent>(
      (callback) =>
        eventManagerLike.worldAfterEvent.on("playerBreakBlock", callback),
      (event) => event.itemStackBeforeBreak,
      (event) => event.player,
    ),
    playerSwingStartAfter: defineCustomItemEvent<PlayerSwingStartAfterEvent>(
      (callback) =>
        eventManagerLike.worldAfterEvent.on("playerSwingStart", callback),
      (event) => event.heldItemStack,
      (event) => event.player,
    ),
  };
}
