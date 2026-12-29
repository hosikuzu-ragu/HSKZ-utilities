import { system } from "@minecraft/server";

const MAX_SAMPLES = 20;
const deltaTimes: number[] = [];
let lastTickAt: number | undefined;

system.runInterval(() => {
  const now = Date.now();
  if (lastTickAt === undefined) {
    lastTickAt = now;
    return;
  }
  const delta = now - lastTickAt;
  if (deltaTimes.length >= MAX_SAMPLES) deltaTimes.shift();
  deltaTimes.push(delta);
  lastTickAt = now;
});

/**
 * 現在のTPSを取得する
 */
export function getTPS(): number {
  if (deltaTimes.length === 0) return 20;
  const totalMs = deltaTimes.reduce((a, b) => a + b, 0);
  if (totalMs <= 0) return 20;
  return Math.min((deltaTimes.length * 1000) / totalMs, 20);
}
