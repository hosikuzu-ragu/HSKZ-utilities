import { EntityComponentTypes, EquipmentSlot, system } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { ActionBarManager } from "../../shared/core/ActionBarManager/index.ts";
import { getTPS } from "../../shared/utils/TPS/index.ts";
import { getStandardFormattedTime } from "../../shared/utils/Time/index.ts";
import {
  CONFLICTING_ACTIONBAR_ITEMS,
  INFOBAR_UPDATE_INTERVAL_TICKS,
  TARGET_BLOCK_MAX_DISTANCE,
} from "./config.ts";
import { InfoBarStorage } from "./storage.ts";

const COMPASS_LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
const CHUNK_SIZE = 16;

function getCardinalFromView(dx: number, dz: number): string {
  // Minecraft: -Z = N, +X = E, +Z = S, -X = W
  const angle = Math.atan2(dx, -dz);
  const normalized = ((angle * 180) / Math.PI + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_LABELS[index];
}

function stripMinecraftPrefix(id: string): string {
  return id.startsWith("minecraft:") ? id.slice("minecraft:".length) : id;
}

function formatTps(tps: number): string {
  const color = tps >= 18 ? "§a" : tps >= 15 ? "§e" : "§c";
  return `TPS ${color}${tps.toFixed(1)}§r`;
}

let cachedTick = -1;
let cachedTps = 20;
let cachedTime = "";

function refreshTickCache(): void {
  const tick = system.currentTick;
  if (tick === cachedTick) return;
  cachedTick = tick;
  cachedTps = getTPS();
  cachedTime = getStandardFormattedTime();
}

function buildInfoBarText(player: Player): string | undefined {
  if (!player.isValid) return undefined;
  const settings = InfoBarStorage.get(player);
  if (!settings.enabled) return undefined;

  refreshTickCache();

  const heldItem = player
    .getComponent(EntityComponentTypes.Equippable)
    ?.getEquipment(EquipmentSlot.Mainhand);

  const segments: string[] = [];

  if (settings.coords) {
    const { x, y, z } = player.location;
    if (settings.preciseCoords) {
      segments.push(`${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
    } else {
      segments.push(`${Math.floor(x)}, ${Math.floor(y)}, ${Math.floor(z)}`);
    }
  }

  if (settings.chunk) {
    const fx = Math.floor(player.location.x);
    const fz = Math.floor(player.location.z);
    const cx = Math.floor(fx / CHUNK_SIZE);
    const cz = Math.floor(fz / CHUNK_SIZE);
    const lx = ((fx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((fz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    segments.push(`Chunk ${cx}, ${cz} (${lx}, ${lz})`);
  }

  if (settings.facing) {
    const dir = player.getViewDirection();
    const rot = player.getRotation();
    const cardinal = getCardinalFromView(dir.x, dir.z);
    if (settings.preciseCoords) {
      segments.push(`${cardinal} (${rot.y.toFixed(1)}/${rot.x.toFixed(1)})`);
    } else {
      segments.push(`${cardinal} (${Math.round(rot.y)}/${Math.round(rot.x)})`);
    }
  }

  if (settings.heldItem) {
    if (settings.fullItemId) {
      segments.push(heldItem ? heldItem.typeId : "minecraft:air");
    } else {
      segments.push(heldItem ? stripMinecraftPrefix(heldItem.typeId) : "air");
    }
  }

  if (settings.tps) {
    segments.push(formatTps(cachedTps));
  }

  if (settings.time) {
    segments.push(cachedTime);
  }

  if (settings.targetBlock) {
    try {
      const hit = player.getBlockFromViewDirection({
        maxDistance: TARGET_BLOCK_MAX_DISTANCE,
      });
      if (hit?.block) {
        segments.push(
          settings.fullItemId
            ? hit.block.typeId
            : stripMinecraftPrefix(hit.block.typeId),
        );
      }
    } catch {
      // 視線レイキャスト失敗時は無視
    }
  }

  if (segments.length === 0) return undefined;
  return segments.join(" §8| §r");
}

for (const itemId of CONFLICTING_ACTIONBAR_ITEMS) {
  ActionBarManager.addMuteItem(itemId);
}
ActionBarManager.setUpdateInterval(INFOBAR_UPDATE_INTERVAL_TICKS);
ActionBarManager.registerProvider({
  id: "infobar",
  priority: 10,
  getText: buildInfoBarText,
});
