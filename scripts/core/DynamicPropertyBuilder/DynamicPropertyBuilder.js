// @ts-check

/**
 * DynamicProperty を扱えるインスタンスのインターフェース
 * @typedef {{
 *   getDynamicProperty(identifier: string): string | number | boolean | import("@minecraft/server").Vector3 | undefined;
 *   setDynamicProperty(identifier: string, value?: string | number | boolean | import("@minecraft/server").Vector3): void;
 * }} DynamicPropertyTarget
 */

/**
 * prototype に DynamicPropertyTarget を持つクラス（コンストラクタ関数）
 * @typedef {{ prototype: DynamicPropertyTarget }} DynamicPropertyTargetClass
 */

/**
 * 値として許可する型とそのマッピング
 * @typedef {{
 *   string: string,
 *   number: number,
 *   boolean: boolean,
 *   vector: import("@minecraft/server").Vector3
 * }} ValueTypeMap
 */

/**
 * @template {DynamicPropertyTargetClass} TargetClassT
 * @template {keyof ValueTypeMap} ValueKeyT
 */
export class DynamicPropertyBuilder {
    /** 
     * @param {TargetClassT} targetType
     * @param {string} identifier 
     * @param {ValueKeyT} valueType
     */
    constructor(targetType, identifier, valueType) {
        this.targetType = targetType;
        this.identifier = identifier;
        this.valueType = valueType;
    }

    /**
     * @param {TargetClassT["prototype"]} target
     * @returns {ValueTypeMap[ValueKeyT] | undefined}
     */
    get(target) {
        // @ts-ignore なしで型キャストできる
        return /** @type {ValueTypeMap[ValueKeyT] | undefined} */ (
            target.getDynamicProperty(this.identifier)
        );
    }

    /**
     * @param {TargetClassT["prototype"]} target
     * @param {ValueTypeMap[ValueKeyT]} value
     */
    set(target, value) {
        // 制約により setDynamicProperty の存在が保証されているためエラーにならない
        target.setDynamicProperty(this.identifier, value);
    }
}
