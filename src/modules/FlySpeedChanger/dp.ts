import type { Player } from "@minecraft/server";

const DPKEY = "flyspeed";

const getFlySpeed = (player: Player): number => {
  return Number(player.getDynamicProperty(DPKEY)) ?? 0;
};

const setFlySpeed = (
  player: Player,
  number: number | undefined = undefined,
): number | undefined => {
  let fixed: number | undefined = undefined;
  if (typeof number === "number" && isFinite(number)) {
    fixed = Math.min(Math.max(number, 0), 16);
  }
  player.setDynamicProperty(DPKEY, fixed || undefined);
  return fixed;
};

export { getFlySpeed, setFlySpeed };
