import {
  Entity,
  EntityComponentTypes,
  Player,
  system,
  world,
} from "@minecraft/server";
import { TaskScheduler } from "../../shared/core/Scheduler/index.ts";
import { isAdmin } from "../../shared/utils/Common/index.ts";
import { Logger } from "../../shared/utils/Logger/index.ts";
import { WORLD_BORDER_CHECK_INTERVAL_TICKS } from "./config.ts";
import { WorldBorderStorage } from "./storage.ts";

function ejectPlayerFromMount(mount: Entity, player: Player): void {
  try {
    mount.getComponent(EntityComponentTypes.Rideable)?.ejectRider(player);
  } catch {
    // 降車失敗時は無視
  }
}

const checkWorldBorder = (): void => {
  if (system.currentTick % WORLD_BORDER_CHECK_INTERVAL_TICKS !== 0) return;

  const settings = WorldBorderStorage.get();
  if (!settings.enabled) return;

  const { shape, centerX, centerZ, radius, hardMargin, exemptAdmins } = settings;
  const safeRadius = Math.max(1, radius - 3);

  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    if (exemptAdmins && isAdmin(player)) {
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

    const mount = player.getComponent(EntityComponentTypes.Riding)?.entityRidingOn;

    if (overshoot > hardMargin) {
      const safeTarget = { x: safeX, y: loc.y, z: safeZ };
      const tpOptions = { dimension: player.dimension, checkForBlocks: true };

      if (mount && mount.isValid) {
        let mountMoved = false;
        if (mount.dimension.id === player.dimension.id) {
          try {
            mount.teleport(safeTarget, tpOptions);
            mountMoved = true;
          } catch {
            mountMoved = false;
          }
        }
        if (mountMoved) continue;

        ejectPlayerFromMount(mount, player);
      }

      try {
        player.teleport(safeTarget, tpOptions);
      } catch (err) {
        Logger.warn("[WorldBorder] Failed to teleport player inside border:", err);
      }
      continue;
    }

    try {
      player.onScreenDisplay.setTitle("§cOutside World Border", {
        fadeInDuration: 0,
        stayDuration: 15,
        fadeOutDuration: 5,
      });
    } catch {
      // 表示失敗時は無視
    }

    if (mount && mount.isValid) {
      let pushed = false;
      try {
        mount.applyKnockback({ x: inX * 2.5, z: inZ * 2.5 }, 0.3);
        pushed = true;
      } catch {
        // 非モブ騎乗物などは impulse へフォールバック
      }
      if (!pushed) {
        try {
          mount.applyImpulse({ x: inX * 1.2, y: 0.15, z: inZ * 1.2 });
          pushed = true;
        } catch {
          pushed = false;
        }
      }
      if (pushed) continue;

      ejectPlayerFromMount(mount, player);
    }

    try {
      player.applyKnockback({ x: inX * 2.5, z: inZ * 2.5 }, 0.3);
    } catch {
      // ノックバック失敗時は無視
    }
  }
};

TaskScheduler.register(checkWorldBorder);
