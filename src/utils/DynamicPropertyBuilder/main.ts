import { Player, World } from "@minecraft/server";
import {
  ChunkedJsonDynamicProperty,
  ChunkedStringDynamicProperty,
  DynamicPropertyBuilder,
  type ValueTypeMap,
} from "./DynamicPropertyBuilder.ts";

/**
 * 1. Player専用のビルダー（第1型引数を typeof Player に固定）
 */
export class PlayerDynamicProperty<
  ValueKeyT extends keyof ValueTypeMap,
> extends DynamicPropertyBuilder<typeof Player, ValueKeyT> {
  constructor(identifier: string, valueType: ValueKeyT) {
    super(Player, identifier, valueType);
  }
}

/**
 * 2. World専用のビルダー（第1型引数を typeof World に固定）
 */
export class WorldDynamicProperty<
  ValueKeyT extends keyof ValueTypeMap,
> extends DynamicPropertyBuilder<typeof World, ValueKeyT> {
  constructor(identifier: string, valueType: ValueKeyT) {
    super(World, identifier, valueType);
  }
}

/**
 * 3. Player専用のチャンク分割文字列プロパティ
 */
export class PlayerChunkedStringProperty extends ChunkedStringDynamicProperty<
  typeof Player
> {
  constructor(identifier: string) {
    super(Player, identifier);
  }
}

/**
 * 4. World専用のチャンク分割文字列プロパティ
 */
export class WorldChunkedStringProperty extends ChunkedStringDynamicProperty<
  typeof World
> {
  constructor(identifier: string) {
    super(World, identifier);
  }
}

/**
 * 5. Player専用のチャンク分割 JSON プロパティ
 */
export class PlayerChunkedJsonProperty<DataT> extends ChunkedJsonDynamicProperty<
  typeof Player,
  DataT
> {
  constructor(identifier: string) {
    super(Player, identifier);
  }
}

/**
 * 6. World専用のチャンク分割 JSON プロパティ
 */
export class WorldChunkedJsonProperty<DataT> extends ChunkedJsonDynamicProperty<
  typeof World,
  DataT
> {
  constructor(identifier: string) {
    super(World, identifier);
  }
}

export {
  CachedPlayerJsonStore,
  CachedWorldJsonStore,
  invalidatePlayerDpCaches,
  invalidateWorldDpCaches,
  registerPlayerCacheInvalidator,
  registerWorldCacheInvalidator,
} from "./cachedStore.ts";
export type { CachedJsonStoreOptions } from "./cachedStore.ts";
