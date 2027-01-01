import type {
  CommandPermissionLevel,
  ItemStack,
  ItemUseBeforeEvent,
  Player,
  PlayerBreakBlockAfterEvent,
  PlayerBreakBlockBeforeEvent,
  PlayerInteractWithBlockBeforeEvent,
  PlayerSwingStartAfterEvent,
} from "@minecraft/server";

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

export interface BuiltinCustomItemEventMap {
  playerBreakBlockBefore: PlayerBreakBlockBeforeEvent;
  playerInteractWithBlockBefore: PlayerInteractWithBlockBeforeEvent;
  itemUseBefore: ItemUseBeforeEvent;
  playerBreakBlockAfter: PlayerBreakBlockAfterEvent;
  playerSwingStartAfter: PlayerSwingStartAfterEvent;
}

export type BuiltinCustomItemEventName = keyof BuiltinCustomItemEventMap;

export interface CustomItemManagerConfig {
  readonly eventAdapters: Record<
    BuiltinCustomItemEventName,
    CustomItemEventAdapter<any>
  >;
  readonly commandPrefix?: string;
  readonly namespace?: string;
  readonly dpKey?: string;
}

export type CustomItemEventBinding =
  | {
      readonly kind: "named";
      readonly eventName: BuiltinCustomItemEventName;
      readonly handler: (event: any) => void;
    }
  | {
      readonly kind: "adapter";
      readonly adapter: CustomItemEventAdapter<any>;
      readonly handler: (event: any) => void;
    };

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
