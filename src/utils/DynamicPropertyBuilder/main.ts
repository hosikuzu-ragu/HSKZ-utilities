import { Player, World } from "@minecraft/server";
import { DynamicPropertyBuilder, type ValueTypeMap } from "./DynamicPropertyBuilder.ts";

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
