import { system } from "@minecraft/server";

const deltaTimes: number[] = [];
let lastTickAt: number | undefined;

system.runInterval(() => {
  if (!lastTickAt) {
    lastTickAt = Date.now();
    return;
  }
  const now = Date.now();
  const delta = now - lastTickAt;
  if (deltaTimes.length > 20) deltaTimes.shift();
  deltaTimes.push(delta);
  lastTickAt = now;
});

/**
 * 現在のTPSを取得する
 */
export function getTPS(): number {
  if (deltaTimes.length === 0) return 20;
  const ticks = deltaTimes.map((d) => 1000 / d);
  const tps = ticks.reduce((a, b) => a + b, 0) / ticks.length;
  return Math.min(tps, 20);
}
