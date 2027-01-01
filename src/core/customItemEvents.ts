import type {
  ItemUseBeforeEvent,
  PlayerBreakBlockAfterEvent,
  PlayerBreakBlockBeforeEvent,
  PlayerInteractWithBlockBeforeEvent,
  PlayerSwingStartAfterEvent,
} from "@minecraft/server";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { defineCustomItemEvent } from "./CustomItemManager/index.ts";

export const playerBreakBlockBefore =
  defineCustomItemEvent<PlayerBreakBlockBeforeEvent>(
    (callback) => {
      const id = eventManager.worldBeforeEvent.on("playerBreakBlock", callback);
      return () => eventManager.worldBeforeEvent.off(id);
    },
    (event) => event.itemStack,
    (event) => event.player,
  );

export const playerInteractWithBlockBefore =
  defineCustomItemEvent<PlayerInteractWithBlockBeforeEvent>(
    (callback) => {
      const id = eventManager.worldBeforeEvent.on(
        "playerInteractWithBlock",
        callback,
      );
      return () => eventManager.worldBeforeEvent.off(id);
    },
    (event) => event.itemStack,
    (event) => event.player,
  );

export const itemUseBefore = defineCustomItemEvent<ItemUseBeforeEvent>(
  (callback) => {
    const id = eventManager.worldBeforeEvent.on("itemUse", callback);
    return () => eventManager.worldBeforeEvent.off(id);
  },
  (event) => event.itemStack,
  (event) => event.source,
);

export const playerBreakBlockAfter =
  defineCustomItemEvent<PlayerBreakBlockAfterEvent>(
    (callback) => {
      const id = eventManager.worldAfterEvent.on("playerBreakBlock", callback);
      return () => eventManager.worldAfterEvent.off(id);
    },
    (event) => event.itemStackBeforeBreak,
    (event) => event.player,
  );

export const playerSwingStartAfter =
  defineCustomItemEvent<PlayerSwingStartAfterEvent>(
    (callback) => {
      const id = eventManager.worldAfterEvent.on("playerSwingStart", callback);
      return () => eventManager.worldAfterEvent.off(id);
    },
    (event) => event.heldItemStack,
    (event) => event.player,
  );
