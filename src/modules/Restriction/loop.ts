import {
  GameMode,
  Player,
  system,
  world,
} from "@minecraft/server";
import { TaskScheduler } from "../../shared/core/Scheduler/index.ts";
import { isAdmin } from "../../shared/utils/Common/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import {
  INVISIBILITY_NOTIFY_COOLDOWN_MS,
  RESTRICTION_LOOP_INTERVAL_TICKS,
  REVEAL_PARTICLE_ID,
} from "./config.ts";
import { RestrictionStorage } from "./storage.ts";

const lastInvisNotifyAt = new WeakMap<Player, number>();

const updatePlayerRestrictions = (): void => {
  if (system.currentTick % RESTRICTION_LOOP_INTERVAL_TICKS !== 0) return;

  const settings = RestrictionStorage.get();
  if (settings.invisibilityMode === "off" && !settings.revealSpectator) return;

  const now = Date.now();

  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    if (isAdmin(player)) continue;

    if (settings.invisibilityMode === "block") {
      try {
        if (player.removeEffect("invisibility")) {
          const last = lastInvisNotifyAt.get(player) ?? 0;
          if (now - last >= INVISIBILITY_NOTIFY_COOLDOWN_MS) {
            lastInvisNotifyAt.set(player, now);
            player.sendMessage(
              messageBuilder("Invisibility is disabled.", "Restriction"),
            );
          }
        }
      } catch {
        // エフェクト解除失敗時は無視
      }
    }

    const revealInvis =
      settings.invisibilityMode === "reveal" &&
      Boolean(player.getEffect("invisibility")?.isValid);
    const revealSpec =
      settings.revealSpectator && player.getGameMode() === GameMode.Spectator;

    if (revealInvis || revealSpec) {
      try {
        const loc = player.location;
        player.dimension.spawnParticle(REVEAL_PARTICLE_ID, {
          x: loc.x,
          y: loc.y + 1,
          z: loc.z,
        });
      } catch {
        // パーティクル表示失敗時は無視
      }
    }
  }
};

TaskScheduler.register(updatePlayerRestrictions);
