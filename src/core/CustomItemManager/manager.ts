import { EntityComponentTypes, Player, system } from "@minecraft/server";
import type { ItemStack } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "@hosikuzu/shared/core/CustomCommandManager";
import { Logger } from "@hosikuzu/shared/utils/Logger";
import type { CustomItemBuilder } from "./builder.ts";
import { matchCustomItem, stampCustomItem } from "./identifier.ts";
import type {
  BuiltCustomItem,
  CustomItemEventAdapter,
  CustomItemEventUnsubscribe,
  CustomItemManagerConfig,
  RegisteredCustomItem,
} from "./types.ts";

const registry = new Map<string, RegisteredCustomItem>();

let configured = false;
let commandPrefix = "customitem.";

function subscribeBinding(
  adapter: CustomItemEventAdapter<any>,
  handler: (event: any) => void,
  registered: RegisteredCustomItem,
): CustomItemEventUnsubscribe {
  return adapter.subscribe((event) => {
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

function createRegisteredItem(built: BuiltCustomItem): RegisteredCustomItem {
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
        Logger.warn(
          `[CustomItemManager] Could not access inventory for player "${player.name}".`,
        );
        return;
      }
      container.addItem(registered.createItemStack());
    },
  };
  return registered;
}

function isValidEventAdapter(adapter: unknown): adapter is CustomItemEventAdapter<any> {
  if (typeof adapter !== "object" || adapter === null) return false;
  const candidate = adapter as Record<string, unknown>;
  return (
    typeof candidate.subscribe === "function" &&
    typeof candidate.getItem === "function" &&
    typeof candidate.getPlayer === "function"
  );
}

function registerItems(
  builders: readonly CustomItemBuilder[],
): RegisteredCustomItem[] {
  if (builders.length === 0) return [];

  // Phase A: 副作用前に全件検証（build / 重複名 / アダプタ妥当性）
  const builtItems: BuiltCustomItem[] = [];
  const seenInBatch = new Set<string>();

  for (const builder of builders) {
    const built = builder.build();
    if (registry.has(built.name) || seenInBatch.has(built.name)) {
      throw new Error(
        `[CustomItemManager] Duplicate custom item name: "${built.name}".`,
      );
    }
    for (const binding of built.eventBindings) {
      if (!isValidEventAdapter(binding.adapter)) {
        throw new Error(
          `[CustomItemManager] Invalid event adapter for item "${built.name}".`,
        );
      }
    }
    seenInBatch.add(built.name);
    builtItems.push(built);
  }

  // Phase B: 検証通過後に購読・コマンド登録・レジストリ格納
  const registeredItems: RegisteredCustomItem[] = [];
  const subscribedCleanups: CustomItemEventUnsubscribe[] = [];

  try {
    for (const built of builtItems) {
      const registered = createRegisteredItem(built);
      for (const binding of built.eventBindings) {
        subscribedCleanups.push(
          subscribeBinding(binding.adapter, binding.handler, registered),
        );
      }
      registeredItems.push(registered);
    }
  } catch (err) {
    for (const unsubscribe of subscribedCleanups) {
      try {
        unsubscribe();
      } catch {
        // クリーンアップ中の例外は元例外を優先
      }
    }
    throw err;
  }

  for (const registered of registeredItems) {
    const commandName = `${commandPrefix}${registered.name}`;
    CustomCommandManager.register(
      new CustomCommandBuilder()
        .setName(commandName)
        .setDescription(`give ${registered.name}`)
        .setPermissionLevel(registered.permissionLevel)
        .handler((origin) => {
          if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure(
              "This command can only be executed by a player.",
            );
          }
          const player = origin.sourceEntity;
          system.run(() => {
            if (!player.isValid) return;
            registered.give(player);
          });
          return CustomCommandBuilder.success();
        }),
    );
    registry.set(registered.name, registered);
  }

  return registeredItems;
}

export const CustomItemManager = {
  configure(config: CustomItemManagerConfig): void {
    if (configured) {
      throw new Error(
        "[CustomItemManager] configure() has already been called.",
      );
    }
    if (registry.size > 0) {
      throw new Error(
        "[CustomItemManager] configure() cannot be called after items have been registered.",
      );
    }
    if (config.commandPrefix !== undefined) {
      commandPrefix = config.commandPrefix;
    }
    configured = true;
  },

  register(builder: CustomItemBuilder): RegisteredCustomItem {
    return registerItems([builder])[0];
  },

  registerAll(...builders: CustomItemBuilder[]): RegisteredCustomItem[] {
    return registerItems(builders);
  },

  getAll(): readonly RegisteredCustomItem[] {
    return [...registry.values()];
  },

  get(name: string): RegisteredCustomItem | undefined {
    return registry.get(name);
  },
};
