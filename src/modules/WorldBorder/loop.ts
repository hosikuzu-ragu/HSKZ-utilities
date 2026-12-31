import { CommandPermissionLevel, system, world } from "@minecraft/server";
import { TaskScheduler } from "@hosikuzu/shared/core/Scheduler";
import { Logger } from "../../utils/logger.ts";
import { WORLD_BORDER_CHECK_INTERVAL_TICKS } from "./config.ts";
import { WorldBorderStorage } from "./storage.ts";

const checkWorldBorder = (): void => {
  if (system.currentTick % WORLD_BORDER_CHECK_INTERVAL_TICKS !== 0) return;

  const settings = WorldBorderStorage.get();
  if (!settings.enabled) return;

  const { shape, centerX, centerZ, radius, hardMargin, exemptAdmins } = settings;
  const safeRadius = Math.max(1, radius - 3);

  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    if (exemptAdmins && player.commandPermissionLevel >= CommandPermissionLevel.Admin) {
      continue;
    }

    const loc = player.location;
    const dx = loc.x - centerX;
    const dz = loc.z - centerZ;

    let overshoot = 0;
    let inX = 0;
    let inZ = 0;
    let safeX = loc.x;
    let safeZ = loc.z;

    if (shape === "circle") {
      const dist = Math.hypot(dx, dz);
      overshoot = dist - radius;
      if (overshoot > 0 && dist > 0) {
        const nx = dx / dist;
        const nz = dz / dist;
        inX = -nx;
        inZ = -nz;
        safeX = centerX + nx * safeRadius;
        safeZ = centerZ + nz * safeRadius;
      }
    } else {
      const absX = Math.abs(dx);
      const absZ = Math.abs(dz);
      overshoot = Math.max(absX, absZ) - radius;
      if (overshoot > 0) {
        const dirX = absX > radius ? -Math.sign(dx) : 0;
        const dirZ = absZ > radius ? -Math.sign(dz) : 0;
        const len = Math.hypot(dirX, dirZ) || 1;
        inX = dirX / len;
        inZ = dirZ / len;
        safeX = centerX + Math.max(-safeRadius, Math.min(safeRadius, dx));
        safeZ = centerZ + Math.max(-safeRadius, Math.min(safeRadius, dz));
      }
    }

    if (overshoot <= 0) continue;

    if (overshoot > hardMargin) {
      try {
        player.teleport(
          { x: safeX, y: loc.y, z: safeZ },
          { dimension: player.dimension, checkForBlocks: true },
        );
      } catch (err) {
        Logger.warn("[WorldBorder] Failed to teleport player inside border:", err);
      }
      continue;
    }

    try {
      player.applyKnockback({ x: inX * 2.5, z: inZ * 2.5 }, 0.3);
      player.onScreenDisplay.setTitle("§cOutside World Border", {
        fadeInDuration: 0,
        stayDuration: 15,
        fadeOutDuration: 5,
      });
    } catch {
      // 表示・ノックバック失敗時は無視
    }
  }
};

TaskScheduler.register(checkWorldBorder);
