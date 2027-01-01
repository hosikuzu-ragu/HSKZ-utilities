import { CommandPermissionLevel } from "@minecraft/server";
import type { ItemStack } from "@minecraft/server";
import type {
  BuiltinCustomItemEventMap,
  BuiltinCustomItemEventName,
  BuiltCustomItem,
  CustomItemEventAdapter,
  CustomItemEventBinding,
  CustomItemPermissionLevel,
} from "./types.ts";

/**
 * カスタムアイテム定義を組み立てる純粋なビルダー。
 * 登録・コマンド生成・イベント購読は CustomItemManager.register(builder) が担う。
 */
export class CustomItemBuilder {
  #name: string;
  #displayName: string | undefined;
  #itemStackFactory: () => ItemStack;
  #permissionLevel: CustomItemPermissionLevel = CommandPermissionLevel.Any;
  #eventBindings: CustomItemEventBinding[] = [];

  constructor(name: string, itemStackFactory: () => ItemStack) {
    this.#name = name;
    this.#itemStackFactory = itemStackFactory;
  }

  setPermissionLevel(permissionLevel: CustomItemPermissionLevel): this {
    this.#permissionLevel = permissionLevel;
    return this;
  }

  setDisplayName(displayName: string): this {
    this.#displayName = displayName;
    return this;
  }

  addEventHandler<K extends BuiltinCustomItemEventName>(
    eventName: K,
    handler: (event: BuiltinCustomItemEventMap[K]) => void,
  ): this {
    this.#eventBindings.push({
      kind: "named",
      eventName,
      handler,
    });
    return this;
  }

  on<TEvent>(
    adapter: CustomItemEventAdapter<TEvent>,
    handler: (event: TEvent) => void,
  ): this {
    this.#eventBindings.push({
      kind: "adapter",
      adapter,
      handler,
    });
    return this;
  }

  onNamed<TEvent = unknown>(
    eventName: string,
    handler: (event: TEvent) => void,
  ): this {
    this.#eventBindings.push({
      kind: "named",
      eventName,
      handler,
    });
    return this;
  }

  build(): BuiltCustomItem {
    if (this.#name.trim().length === 0) {
      throw new Error("[CustomItemBuilder] Custom item name cannot be empty.");
    }

    return Object.freeze({
      name: this.#name,
      displayName: this.#displayName,
      itemStackFactory: this.#itemStackFactory,
      permissionLevel: this.#permissionLevel,
      eventBindings: Object.freeze(this.#eventBindings.map((b) => ({ ...b }))),
    });
  }
}
