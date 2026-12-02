// @ts-check
import { Player, World } from "@minecraft/server";
import { DynamicPropertyBuilder } from "./DynamicPropertyBuilder.js";

/**
 * 1. Player専用のビルダー（第1型引数を typeof Player に固定）
 * @template {keyof import("./DynamicPropertyBuilder.js").ValueTypeMap} ValueKeyT
 * @extends {DynamicPropertyBuilder<typeof Player, ValueKeyT>}
 */
export class PlayerDynamicProperty extends DynamicPropertyBuilder {
    /**
     * @param {string} identifier
     * @param {ValueKeyT} valueType
     */
    constructor(identifier, valueType) {
        super(Player, identifier, valueType);
    }
}

/**
 * 2. World専用のビルダー（第1型引数を typeof World に固定）
 * @template {keyof import("./DynamicPropertyBuilder.js").ValueTypeMap} ValueKeyT
 * @extends {DynamicPropertyBuilder<typeof World, ValueKeyT>}
 */
export class WorldDynamicProperty extends DynamicPropertyBuilder {
    /**
     * @param {string} identifier
     * @param {ValueKeyT} valueType
     */
    constructor(identifier, valueType) {
        super(World, identifier, valueType);
    }
}
