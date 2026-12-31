import type { Player } from "@minecraft/server";
import { registerPlayerCacheInvalidator } from "../../utils/DynamicPropertyBuilder/main.ts";

const DPKEY = "flyspeed";
const cache = new WeakMap<Player, number>();

registerPlayerCacheInvalidator((player) => {
  cache.delete(player);
});

const clampFlySpeed = (value: number | undefined): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(Math.max(value, 0), 16);
  }
  return undefined;
};

const getFlySpeed = (player: Player): number => {
  if (!player.isValid) return 0;
  const cached = cache.get(player);
  if (cached !== undefined) return cached;

  const raw = player.getDynamicProperty(DPKEY);
  const value = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
  cache.set(player, value);
  return value;
};

const setFlySpeed = (
  player: Player,
  number: number | undefined = undefined,
): number | undefined => {
  if (!player.isValid) return undefined;
  const fixed = clampFlySpeed(number);
  const next = fixed && fixed > 0 ? fixed : 0;
  cache.set(player, next);
  player.setDynamicProperty(DPKEY, next > 0 ? next : undefined);
  return fixed;
};

export { clampFlySpeed, getFlySpeed, setFlySpeed };
