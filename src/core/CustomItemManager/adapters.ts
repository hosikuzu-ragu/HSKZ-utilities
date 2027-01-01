import type { ItemStack, Player } from "@minecraft/server";
import type {
  CustomItemEventAdapter,
  CustomItemEventUnsubscribe,
} from "./types.ts";

export function defineCustomItemEvent<TEvent>(
  subscribe: (callback: (event: TEvent) => void) => CustomItemEventUnsubscribe,
  getItem: (event: TEvent) => ItemStack | undefined,
  getPlayer: (event: TEvent) => Player | undefined,
): CustomItemEventAdapter<TEvent> {
  return { subscribe, getItem, getPlayer };
}
