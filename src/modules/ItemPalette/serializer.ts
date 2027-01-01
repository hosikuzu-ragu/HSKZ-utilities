import {
  EnchantmentTypes,
  ItemComponentTypes,
  ItemLockMode,
  ItemStack,
} from "@minecraft/server";
import type {
  SerializedItem,
  StaticItemEntry,
} from "./types.ts";
export { sanitizeSerializedItem } from "./sanitize.ts";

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

export function createStaticItem(entry: string | StaticItemEntry): ItemStack | undefined {
  const id = typeof entry === "string" ? entry : entry.id;
  let stack: ItemStack;
  try {
    stack = new ItemStack(id, 1);
  } catch {
    return undefined;
  }

  if (typeof entry === "string") {
    return stack;
  }

  if (entry.amount === "stack") {
    stack.amount = stack.maxAmount;
  } else if (entry.amount !== undefined) {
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
