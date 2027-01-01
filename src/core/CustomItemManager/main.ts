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
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { eventManager } from "../../shared/core/EventManager/beta.ts";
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
    (callback) => eventManager.worldBeforeEvent.on("playerInteractWithBlock", callback),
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
  static #registry: CustomItemBuilder[] = [];

  static getAll(): readonly CustomItemBuilder[] {
    return CustomItemBuilder.#registry;
  }

  name: string;
  itemStackGetter: () => ItemStack;
  permissionLevel: CustomItemPermissionLevel = CommandPermissionLevel.Any;
  #registered = false;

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
  }

  setPermissionLevel(permissionLevel: CustomItemPermissionLevel): this {
    this.permissionLevel = permissionLevel;
    return this;
  }

  register(): void {
    if (this.#registered) return;

    CustomCommandManager.register(
      new CustomCommandBuilder()
        .setName(`customitem.${this.name}`)
        .setDescription(`give ${this.name}`)
        .setPermissionLevel(this.permissionLevel)
        .handler((origin) => {
          if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure("This command can only be executed by a player.");
          }
          const player = origin.sourceEntity;
          system.run(() => {
            if (!player.isValid) return;
            this.give(player);
          });
          return CustomCommandBuilder.success();
        }),
    );

    this.eventLoaders.forEach((l) => l());
    CustomItemBuilder.#registry.push(this);
    this.#registered = true;
  }

  // === methods ===
  is(itemStack: ItemStack | undefined): boolean | undefined {
    if (itemStack && this.#registered) {
      return itemStack.getLore()[0] === `${this.name}`;
    }
  }

  give(player: Player): void {
    if (!player.isValid) return;
    const item = this.itemStackGetter();
    player
      .getComponent(EntityComponentTypes.Inventory)
      ?.container.addItem(item);
  }

  // === handler ===
  eventLoaders: (() => void)[] = [];
  addEventHandler<K extends keyof typeof eventDefinitions>(
    eventName: K,
    handler: Parameters<(typeof eventDefinitions)[K]["subscribe"]>[0],
  ): this {
    this.eventLoaders.push(() => {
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
