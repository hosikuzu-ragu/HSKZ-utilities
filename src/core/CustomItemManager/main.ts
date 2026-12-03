/**
 * HSKZCustomItemManager v1.0.0
 * this is CustomItemManager For minecraft bedrock scriptAPI
 * v 1.0.0
 * last modified20261115
 */

import {
  CommandPermissionLevel,
  EntityComponentTypes,
  ItemStack,
  Player,
  system,
} from "@minecraft/server";
import type {
  ItemUseBeforeEvent,
  PlayerBreakBlockAfterEvent,
  PlayerBreakBlockBeforeEvent,
  PlayerInteractWithBlockBeforeEvent,
  PlayerSwingStartAfterEvent,
} from "@minecraft/server";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import type { CustomItemPermissionLevel } from "./types.ts";

interface EventDefinition<TEvent> {
  subscribe: (callback: (event: TEvent) => void) => void;
  getItem: (event: TEvent) => ItemStack | undefined;
  getPlayer: (event: TEvent) => Player | undefined;
}

const defineEvent = <TEvent>(
  subscribe: (callback: (event: TEvent) => void) => void,
  getItem: (event: TEvent) => ItemStack | undefined,
  getPlayer: (event: TEvent) => Player | undefined,
): EventDefinition<TEvent> => {
  return { subscribe, getItem, getPlayer };
};

const eventDefinitions = {
  playerBreakBlockBefore: defineEvent<PlayerBreakBlockBeforeEvent>(
    (callback) => eventManager.worldBeforeEvent.on("playerBreakBlock", callback),
    (event) => event.itemStack,
    (event) => event.player,
  ),
  playerInteractWithBlockBefore: defineEvent<PlayerInteractWithBlockBeforeEvent>(
    (callback) =>
      eventManager.worldBeforeEvent.on("playerInteractWithBlock", callback),
    (event) => event.itemStack,
    (event) => event.player,
  ),
  itemUseBefore: defineEvent<ItemUseBeforeEvent>(
    (callback) => eventManager.worldBeforeEvent.on("itemUse", callback),
    (event) => event.itemStack,
    (event) => event.source,
  ),
  playerBreakBlockAfter: defineEvent<PlayerBreakBlockAfterEvent>(
    (callback) => eventManager.worldAfterEvent.on("playerBreakBlock", callback),
    (event) => event.itemStackBeforeBreak,
    (event) => event.player,
  ),
  playerSwingStartAfter: defineEvent<PlayerSwingStartAfterEvent>(
    (callback) => eventManager.worldAfterEvent.on("playerSwingStart", callback),
    (event) => event.heldItemStack,
    (event) => event.player,
  ),
};

class CustomItemBuilder {
  name: string;
  itemStackGetter: () => ItemStack;
  permissionLevel: CustomItemPermissionLevel = CommandPermissionLevel.Any;
  #registered = false;
  #hasHandler = false;

  constructor(name: string, itemStackGetter: () => ItemStack) {
    this.name = name;
    this.itemStackGetter = () => {
      const itemStack = itemStackGetter();
      itemStack.nameTag = `§6${this.name}`;
      const lores = itemStack.getLore();
      lores.unshift(`${name}`);
      itemStack.setLore(lores);
      return itemStack;
    };
    // 元の JS には constructor の `return this` があったが、意味のない
    // 書き方（返しても同じインスタンス）なので TS 化にあたって落とした。
  }

  setPermissionLevel(permissionLevel: CustomItemPermissionLevel): this {
    this.permissionLevel = permissionLevel;
    return this;
  }
  register(): void {
    new CustomCommandBuilder()
      .setName(`customitem.${this.name}`)
      .setDescription(`give ${this.name}`)
      .setPermissionLevel(this.permissionLevel)
      .handler((origin) => {
        if (origin.sourceEntity instanceof Player) {
          const player = origin.sourceEntity;
          system.run(() => {
            this.give(player);
          });
        }
      })
      .register();

    this.eventLoaders.forEach((l) => l());
    this.#registered = true;
  }

  // === methods ===
  is(itemStack: ItemStack | undefined): boolean | undefined {
    if (itemStack && this.#registered) {
      return itemStack.getLore()[0] === `${this.name}`;
    }
  }
  give(player: Player): void {
    if (this.itemStackGetter() !== null) {
      player
        .getComponent(EntityComponentTypes.Inventory)
        ?.container.addItem(this.itemStackGetter().clone());
    }
  }

  // === handler ===
  eventLoaders: (() => void)[] = [];
  addEventHandler<K extends keyof typeof eventDefinitions>(
    eventName: K,
    handler: Parameters<(typeof eventDefinitions)[K]["subscribe"]>[0],
  ): this {
    if (!this.#hasHandler) this.#hasHandler = true;

    this.eventLoaders.push(() => {
      // 元の JS ではこの3箇所に @ts-ignore が付いていた（イベント型の
      // 対応付けを緩く扱う元の設計）。TS でも同じ継ぎ目だけ any に緩める。
      const definition = eventDefinitions[eventName] as EventDefinition<any>;
      definition.subscribe((event) => {
        const item = definition.getItem(event);
        const player = definition.getPlayer(event);
        if (!item || !this.is(item)) return;
        if (
          !(player instanceof Player) ||
          player.commandPermissionLevel < this.permissionLevel
        )
          return;
        handler(event);
      });
    });
    return this;
  }
}

export { CustomItemBuilder };
