import type { Vector3 } from "@minecraft/server";

/**
 * DynamicProperty を扱えるインスタンスのインターフェース
 */
export interface DynamicPropertyTarget {
  getDynamicProperty(
    identifier: string,
  ): string | number | boolean | Vector3 | undefined;
  setDynamicProperty(
    identifier: string,
    value?: string | number | boolean | Vector3,
  ): void;
}

/**
 * prototype に DynamicPropertyTarget を持つクラス（コンストラクタ関数）
 */
export interface DynamicPropertyTargetClass {
  prototype: DynamicPropertyTarget;
}

/**
 * 値として許可する型とそのマッピング
 */
export interface ValueTypeMap {
  string: string;
  number: number;
  boolean: boolean;
  vector: Vector3;
}

export class DynamicPropertyBuilder<
  TargetClassT extends DynamicPropertyTargetClass,
  ValueKeyT extends keyof ValueTypeMap,
> {
  targetType: TargetClassT;
  identifier: string;
  valueType: ValueKeyT;

  constructor(targetType: TargetClassT, identifier: string, valueType: ValueKeyT) {
    this.targetType = targetType;
    this.identifier = identifier;
    this.valueType = valueType;
  }

  get(target: TargetClassT["prototype"]): ValueTypeMap[ValueKeyT] | undefined {
    return target.getDynamicProperty(this.identifier) as
      | ValueTypeMap[ValueKeyT]
      | undefined;
  }

  set(target: TargetClassT["prototype"], value: ValueTypeMap[ValueKeyT]): void {
    // 制約により setDynamicProperty の存在が保証されているためエラーにならない
    target.setDynamicProperty(this.identifier, value);
  }
}
