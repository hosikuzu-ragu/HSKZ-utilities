export interface LoreEditableItem {
  nameTag?: string;
  getLore(): string[];
  setLore(loreList?: string[]): void;
}

export interface LoreReadableItem {
  getLore(): string[];
}

export function buildCustomItemDisplayName(
  name: string,
  displayName?: string,
): string {
  return displayName ?? `§6${name}`;
}

/**
 * カスタムアイテムへ識別子と表示名を刻印する。
 * 将来識別方式を差し替える場合も、このモジュール内に閉じ込める。
 * 既存ワールド互換のため現行は lore[0] に name を格納する。
 */
export function stampCustomItem<T extends LoreEditableItem>(
  itemStack: T,
  name: string,
  displayName?: string,
): T {
  itemStack.nameTag = buildCustomItemDisplayName(name, displayName);
  const lores = [...itemStack.getLore()];
  if (lores[0] !== name) {
    lores.unshift(name);
  }
  itemStack.setLore(lores);
  return itemStack;
}

/**
 * ItemStack が指定名のカスタムアイテムかを判定する。
 * 既存ワールド互換のため lore[0] の完全一致で判定する。
 */
export function matchCustomItem(
  itemStack: LoreReadableItem | undefined,
  name: string,
): boolean {
  return Boolean(itemStack && itemStack.getLore()[0] === name);
}
