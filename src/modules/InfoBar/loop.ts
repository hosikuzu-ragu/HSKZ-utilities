import { system, world } from "@minecraft/server";
import { TaskScheduler } from "@hosikuzu/shared/core/Scheduler";
import { getTPS } from "../../utils/getTPS.ts";
import { getStandardFormattedTime } from "../../utils/time.ts";
import { INFOBAR_UPDATE_INTERVAL_TICKS, TARGET_BLOCK_MAX_DISTANCE } from "./config.ts";
import { InfoBarStorage } from "./storage.ts";

const COMPASS_LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

function getCardinalFromView(dx: number, dz: number): string {
  // Minecraft: -Z = N, +X = E, +Z = S, -X = W
  const angle = Math.atan2(dx, -dz);
  const normalized = ((angle * 180) / Math.PI + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_LABELS[index];
}

function formatTps(tps: number): string {
  const color = tps >= 18 ? "§a" : tps >= 15 ? "§e" : "§c";
  return `TPS ${color}${tps.toFixed(1)}§r`;
}

const updateInfoBars = (): void => {
  if (system.currentTick % INFOBAR_UPDATE_INTERVAL_TICKS !== 0) return;

  const currentTps = getTPS();
  const formattedTime = getStandardFormattedTime();

  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    const settings = InfoBarStorage.get(player);
    if (!settings.enabled) continue;

    const segments: string[] = [];

    if (settings.coords) {
      const { x, y, z } = player.location;
      segments.push(`${Math.floor(x)}, ${Math.floor(y)}, ${Math.floor(z)}`);
    }

    if (settings.facing) {
      const dir = player.getViewDirection();
      const rot = player.getRotation();
      const cardinal = getCardinalFromView(dir.x, dir.z);
      segments.push(`${cardinal} (${Math.round(rot.y)}/${Math.round(rot.x)})`);
    }

    if (settings.tps) {
      segments.push(formatTps(currentTps));
    }

    if (settings.time) {
      segments.push(formattedTime);
    }

    if (settings.targetBlock) {
      try {
        const hit = player.getBlockFromViewDirection({
          maxDistance: TARGET_BLOCK_MAX_DISTANCE,
        });
        if (hit?.block) {
          const id = hit.block.typeId.startsWith("minecraft:")
            ? hit.block.typeId.slice("minecraft:".length)
            : hit.block.typeId;
          segments.push(id);
        }
      } catch {
        // 視線レイキャスト失敗時は無視
      }
    }

    if (segments.length === 0) continue;

    try {
      player.onScreenDisplay.setActionBar(segments.join(" §8| §r"));
    } catch {
      // 表示失敗時は無視
    }
  }
};

TaskScheduler.register(updateInfoBars);
