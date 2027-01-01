import {
  EnchantmentTypes,
  ItemComponentTypes,
  ItemLockMode,
  ItemStack,
} from "@minecraft/server";
import type {
  SerializedEnchantment,
  SerializedItem,
  SerializedRgb,
  StaticItemEntry,
} from "./types.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidRgb(value: unknown): value is SerializedRgb {
  if (!isRecord(value)) return false;
  return (
    typeof value.red === "number" &&
    Number.isFinite(value.red) &&
    typeof value.green === "number" &&
    Number.isFinite(value.green) &&
    typeof value.blue === "number" &&
    Number.isFinite(value.blue)
  );
}

function resolveLockMode(raw: string | undefined): ItemLockMode | undefined {
  if (raw === ItemLockMode.inventory) return ItemLockMode.inventory;
  if (raw === ItemLockMode.slot) return ItemLockMode.slot;
  return undefined;
}

export function serializeItemStack(item: ItemStack): SerializedItem {
  const data: SerializedItem = {
    typeId: item.typeId,
    amount: item.amount,
  };

  if (item.nameTag !== undefined && item.nameTag.length > 0) {
    data.nameTag = item.nameTag;
  }

  const lore = item.getLore();
  if (lore.length > 0) {
    data.lore = lore;
  }

  if (item.keepOnDeath) {
    data.keepOnDeath = true;
  }

  if (item.lockMode !== ItemLockMode.none) {
    data.lockMode = item.lockMode;
  }

  const durability = item.getComponent(ItemComponentTypes.Durability);
  if (durability && durability.damage > 0) {
    data.damage = durability.damage;
  }

  const enchantable = item.getComponent(ItemComponentTypes.Enchantable);
  if (enchantable) {
    const enchantments = enchantable.getEnchantments();
    if (enchantments.length > 0) {
      data.enchantments = enchantments.map((enc) => ({
        id: enc.type.id,
        level: enc.level,
      }));
    }
  }

  const dyeable = item.getComponent(ItemComponentTypes.Dyeable);
  if (dyeable?.color) {
    data.dyeColor = {
      red: dyeable.color.red,
      green: dyeable.color.green,
      blue: dyeable.color.blue,
    };
  }

  return data;
}

export function deserializeItemStack(data: SerializedItem): ItemStack | undefined {
  let stack: ItemStack;
  try {
    stack = new ItemStack(data.typeId, 1);
  } catch {
    return undefined;
  }

  const amount = Math.min(stack.maxAmount, Math.max(1, Math.round(data.amount)));
  stack.amount = amount;

  if (data.nameTag !== undefined) {
    stack.nameTag = data.nameTag;
  }

  if (data.lore && data.lore.length > 0) {
    try {
      stack.setLore(data.lore);
    } catch {
      // lore 上限超過などは無視
    }
  }

  if (data.keepOnDeath) {
    stack.keepOnDeath = true;
  }

  const lockMode = resolveLockMode(data.lockMode);
  if (lockMode) {
    stack.lockMode = lockMode;
  }

  if (data.damage !== undefined && data.damage > 0) {
    const durability = stack.getComponent(ItemComponentTypes.Durability);
    if (durability) {
      try {
        durability.damage = Math.min(durability.maxDurability, Math.max(0, data.damage));
      } catch {
        // 無視
      }
    }
  }

  if (data.enchantments && data.enchantments.length > 0) {
    const enchantable = stack.getComponent(ItemComponentTypes.Enchantable);
    if (enchantable) {
      for (const enc of data.enchantments) {
        const encType = EnchantmentTypes.get(enc.id);
        if (!encType) continue;
        try {
          enchantable.addEnchantment({ type: encType, level: enc.level });
        } catch {
          // 付与不可エンチャントは無視
        }
      }
    }
  }

  if (data.dyeColor) {
    const dyeable = stack.getComponent(ItemComponentTypes.Dyeable);
    if (dyeable) {
      try {
        dyeable.color = {
          red: Math.min(1, Math.max(0, data.dyeColor.red)),
          green: Math.min(1, Math.max(0, data.dyeColor.green)),
          blue: Math.min(1, Math.max(0, data.dyeColor.blue)),
        };
      } catch {
        // 無視
      }
    }
  }

  return stack;
}

export function sanitizeSerializedItem(raw: unknown): SerializedItem | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.typeId !== "string" || raw.typeId.length === 0) return null;
  const amount =
    typeof raw.amount === "number" && Number.isFinite(raw.amount)
      ? Math.max(1, Math.round(raw.amount))
      : 1;

  const result: SerializedItem = {
    typeId: raw.typeId,
    amount,
  };

  if (typeof raw.nameTag === "string" && raw.nameTag.length > 0) {
    result.nameTag = raw.nameTag;
  }

  if (Array.isArray(raw.lore)) {
    const lore = raw.lore.filter((line): line is string => typeof line === "string");
    if (lore.length > 0) {
      result.lore = lore;
    }
  }

  if (raw.keepOnDeath === true) {
    result.keepOnDeath = true;
  }

  if (typeof raw.lockMode === "string" && resolveLockMode(raw.lockMode)) {
    result.lockMode = raw.lockMode;
  }

  if (typeof raw.damage === "number" && Number.isFinite(raw.damage) && raw.damage > 0) {
    result.damage = Math.round(raw.damage);
  }

  if (Array.isArray(raw.enchantments)) {
    const enchantments: SerializedEnchantment[] = [];
    for (const enc of raw.enchantments) {
      if (!isRecord(enc)) continue;
      if (typeof enc.id !== "string" || enc.id.length === 0) continue;
      if (typeof enc.level !== "number" || !Number.isFinite(enc.level)) continue;
      enchantments.push({ id: enc.id, level: Math.max(1, Math.round(enc.level)) });
    }
    if (enchantments.length > 0) {
      result.enchantments = enchantments;
    }
  }

  if (isValidRgb(raw.dyeColor)) {
    result.dyeColor = {
      red: raw.dyeColor.red,
      green: raw.dyeColor.green,
      blue: raw.dyeColor.blue,
    };
  }

  return result;
}

export function createStaticItem(entry: string | StaticItemEntry): ItemStack | undefined {
  const id = typeof entry === "string" ? entry : entry.id;
  let stack: ItemStack;
  try {
    stack = new ItemStack(id, 1);
  } catch {
    return undefined;
  }

  if (typeof entry === "string") {
    stack.amount = stack.maxAmount;
    return stack;
  }

  if (entry.amount === undefined || entry.amount === "stack") {
    stack.amount = stack.maxAmount;
  } else {
    stack.amount = Math.min(stack.maxAmount, Math.max(1, Math.round(entry.amount)));
  }

  if (entry.nameTag !== undefined) {
    stack.nameTag = entry.nameTag;
  }

  if (entry.lore && entry.lore.length > 0) {
    try {
      stack.setLore(entry.lore);
    } catch {
      // 無視
    }
  }

  return stack;
}
