import type { Player } from "@minecraft/server";

const DPKEY = "flyspeed";

const clampFlySpeed = (value: number | undefined): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(Math.max(value, 0), 16);
  }
  return undefined;
};

const getFlySpeed = (player: Player): number => {
  if (!player.isValid) return 0;
  const raw = player.getDynamicProperty(DPKEY);
  return typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
};

const setFlySpeed = (
  player: Player,
  number: number | undefined = undefined,
): number | undefined => {
  if (!player.isValid) return undefined;
  const fixed = clampFlySpeed(number);
  player.setDynamicProperty(DPKEY, fixed && fixed > 0 ? fixed : undefined);
  return fixed;
};

export { clampFlySpeed, getFlySpeed, setFlySpeed };
