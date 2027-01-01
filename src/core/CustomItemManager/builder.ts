import { CommandPermissionLevel } from "@minecraft/server";
import type { ItemStack } from "@minecraft/server";
import type {
  BuiltCustomItem,
  CustomItemEventAdapter,
  CustomItemEventBinding,
  CustomItemPermissionLevel,
} from "./types.ts";

/**
 * カスタムアイテム定義を組み立てる純粋なビルダー。
 * 登録・コマンド生成・イベント購読は CustomItemManager.register(builder) が担う。
 * イベント登録は .on(adapter, handler) のみで行う。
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

  on<TEvent>(
    adapter: CustomItemEventAdapter<TEvent>,
    handler: (event: TEvent) => void,
  ): this {
    this.#eventBindings.push({
      adapter,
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
