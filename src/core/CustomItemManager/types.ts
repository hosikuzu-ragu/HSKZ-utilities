import type { CommandPermissionLevel, ItemStack, Player } from "@minecraft/server";

export type CustomItemPermissionLevel =
  | CommandPermissionLevel.Any
  | CommandPermissionLevel.Admin
  | CommandPermissionLevel.Host;

export type CustomItemEventUnsubscribe = () => void;

export interface CustomItemEventAdapter<TEvent> {
  readonly subscribe: (
    callback: (event: TEvent) => void,
  ) => CustomItemEventUnsubscribe;
  readonly getItem: (event: TEvent) => ItemStack | undefined;
  readonly getPlayer: (event: TEvent) => Player | undefined;
}

export interface CustomItemManagerConfig {
  readonly commandPrefix?: string;
}

export interface CustomItemEventBinding {
  readonly adapter: CustomItemEventAdapter<any>;
  readonly handler: (event: any) => void;
}

export interface BuiltCustomItem {
  readonly name: string;
  readonly displayName?: string;
  readonly itemStackFactory: () => ItemStack;
  readonly permissionLevel: CustomItemPermissionLevel;
  readonly eventBindings: readonly CustomItemEventBinding[];
}

export interface RegisteredCustomItem {
  readonly name: string;
  readonly permissionLevel: CustomItemPermissionLevel;
  createItemStack(): ItemStack;
  is(itemStack: ItemStack | undefined): boolean;
  give(player: Player): void;
}
