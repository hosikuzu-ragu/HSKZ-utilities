import type {
  SerializedEnchantment,
  SerializedItem,
  SerializedRgb,
} from "./types.ts";

const VALID_LOCK_MODES = new Set(["inventory", "slot"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidRgb(value: unknown): value is SerializedRgb {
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

  if (typeof raw.lockMode === "string" && VALID_LOCK_MODES.has(raw.lockMode)) {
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
