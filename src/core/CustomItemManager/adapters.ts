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
  CustomItemEventUnsubscribe,
} from "./types.ts";

export interface EventManagerLike {
  worldBeforeEvent: {
    on(
      eventName: "playerBreakBlock",
      callback: (event: PlayerBreakBlockBeforeEvent) => void,
    ): number;
    on(
      eventName: "playerInteractWithBlock",
      callback: (event: PlayerInteractWithBlockBeforeEvent) => void,
    ): number;
    on(
      eventName: "itemUse",
      callback: (event: ItemUseBeforeEvent) => void,
    ): number;
    off(handlerId: number): void;
  };
  worldAfterEvent: {
    on(
      eventName: "playerBreakBlock",
      callback: (event: PlayerBreakBlockAfterEvent) => void,
    ): number;
    on(
      eventName: "playerSwingStart",
      callback: (event: PlayerSwingStartAfterEvent) => void,
    ): number;
    off(handlerId: number): void;
  };
}

export function defineCustomItemEvent<TEvent>(
  subscribe: (callback: (event: TEvent) => void) => CustomItemEventUnsubscribe,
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
      (callback) => {
        const id = eventManagerLike.worldBeforeEvent.on(
          "playerBreakBlock",
          callback,
        );
        return () => eventManagerLike.worldBeforeEvent.off(id);
      },
      (event) => event.itemStack,
      (event) => event.player,
    ),
    playerInteractWithBlockBefore:
      defineCustomItemEvent<PlayerInteractWithBlockBeforeEvent>(
        (callback) => {
          const id = eventManagerLike.worldBeforeEvent.on(
            "playerInteractWithBlock",
            callback,
          );
          return () => eventManagerLike.worldBeforeEvent.off(id);
        },
        (event) => event.itemStack,
        (event) => event.player,
      ),
    itemUseBefore: defineCustomItemEvent<ItemUseBeforeEvent>(
      (callback) => {
        const id = eventManagerLike.worldBeforeEvent.on("itemUse", callback);
        return () => eventManagerLike.worldBeforeEvent.off(id);
      },
      (event) => event.itemStack,
      (event) => event.source,
    ),
    playerBreakBlockAfter: defineCustomItemEvent<PlayerBreakBlockAfterEvent>(
      (callback) => {
        const id = eventManagerLike.worldAfterEvent.on(
          "playerBreakBlock",
          callback,
        );
        return () => eventManagerLike.worldAfterEvent.off(id);
      },
      (event) => event.itemStackBeforeBreak,
      (event) => event.player,
    ),
    playerSwingStartAfter: defineCustomItemEvent<PlayerSwingStartAfterEvent>(
      (callback) => {
        const id = eventManagerLike.worldAfterEvent.on(
          "playerSwingStart",
          callback,
        );
        return () => eventManagerLike.worldAfterEvent.off(id);
      },
      (event) => event.heldItemStack,
      (event) => event.player,
    ),
  };
}
