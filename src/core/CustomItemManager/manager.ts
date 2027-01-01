import { EntityComponentTypes, Player } from "@minecraft/server";
import type { ItemStack } from "@minecraft/server";
import type { CustomItemBuilder } from "./builder.ts";
import { matchCustomItem, stampCustomItem } from "./identifier.ts";
import type {
  CustomItemCommandRegistration,
  CustomItemEventAdapter,
  CustomItemLogger,
  CustomItemManagerConfig,
  RegisteredCustomItem,
} from "./types.ts";

const registry = new Map<string, RegisteredCustomItem>();
const eventAdapters = new Map<string, CustomItemEventAdapter<any>>();

let commandPrefix = "customitem.";
let registerCommandFn: ((command: CustomItemCommandRegistration) => void) | undefined;
let logger: CustomItemLogger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

function subscribeBinding(
  adapter: CustomItemEventAdapter<any>,
  handler: (event: any) => void,
  registered: RegisteredCustomItem,
): void {
  adapter.subscribe((event) => {
    const item = adapter.getItem(event);
    const player = adapter.getPlayer(event);
    if (!item || !registered.is(item)) return;
    if (
      !(player instanceof Player) ||
      player.commandPermissionLevel < registered.permissionLevel
    ) {
      return;
    }
    handler(event);
  });
}

export const CustomItemManager = {
  configure(config: CustomItemManagerConfig): void {
    if (config.commandPrefix !== undefined) {
      commandPrefix = config.commandPrefix;
    }
    if (config.eventAdapters) {
      for (const [name, adapter] of Object.entries(config.eventAdapters)) {
        eventAdapters.set(name, adapter);
      }
    }
    if (config.registerCommand !== undefined) {
      registerCommandFn = config.registerCommand;
    }
    if (config.logger !== undefined) {
      logger = config.logger;
    }
  },

  registerEventAdapter<TEvent>(
    name: string,
    adapter: CustomItemEventAdapter<TEvent>,
  ): void {
    if (name.trim().length === 0) {
      throw new Error(
        "[CustomItemManager] Event adapter name cannot be empty.",
      );
    }
    eventAdapters.set(name, adapter);
  },

  register(builder: CustomItemBuilder): RegisteredCustomItem {
    const built = builder.build();
    if (registry.has(built.name)) {
      throw new Error(
        `[CustomItemManager] Duplicate custom item name: "${built.name}".`,
      );
    }
    if (!registerCommandFn) {
      throw new Error(
        "[CustomItemManager] Not configured. Call CustomItemManager.configure({ registerCommand, ... }) before registering items.",
      );
    }

    const registered: RegisteredCustomItem = {
      name: built.name,
      permissionLevel: built.permissionLevel,

      createItemStack(): ItemStack {
        return stampCustomItem(
          built.itemStackFactory(),
          built.name,
          built.displayName,
        );
      },

      is(itemStack: ItemStack | undefined): boolean {
        return matchCustomItem(itemStack, built.name);
      },

      give(player: Player): void {
        if (!player.isValid) return;
        const container = player.getComponent(
          EntityComponentTypes.Inventory,
        )?.container;
        if (!container) {
          logger.warn(
            `[CustomItemManager] Could not access inventory for player "${player.name}".`,
          );
          return;
        }
        container.addItem(registered.createItemStack());
      },
    };

    registerCommandFn({
      name: `${commandPrefix}${built.name}`,
      description: `give ${built.name}`,
      permissionLevel: built.permissionLevel,
      onExecute: (player) => registered.give(player),
    });

    for (const binding of built.eventBindings) {
      if (binding.kind === "adapter") {
        subscribeBinding(binding.adapter, binding.handler, registered);
        continue;
      }
      const adapter = eventAdapters.get(binding.eventName);
      if (!adapter) {
        throw new Error(
          `[CustomItemManager] Unknown event adapter "${binding.eventName}" for item "${built.name}".`,
        );
      }
      subscribeBinding(adapter, binding.handler, registered);
    }

    registry.set(built.name, registered);
    return registered;
  },

  registerAll(...builders: CustomItemBuilder[]): RegisteredCustomItem[] {
    return builders.map((builder) => CustomItemManager.register(builder));
  },

  getAll(): readonly RegisteredCustomItem[] {
    return [...registry.values()];
  },

  get(name: string): RegisteredCustomItem | undefined {
    return registry.get(name);
  },
};
