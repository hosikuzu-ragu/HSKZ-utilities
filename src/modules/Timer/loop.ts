import { system, world } from "@minecraft/server";
import { TaskScheduler } from "../../shared/core/Scheduler/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { TimerManager } from "./manager.ts";

const TIMER_UPDATE_INTERVAL_TICKS = 4;

const updateTimer = (): void => {
  if (!TimerManager.isRunning()) return;
  if (system.currentTick % TIMER_UPDATE_INTERVAL_TICKS !== 0) return;

  const result = TimerManager.tick();
  if (!result) return;

  if (result.finished) {
    world.sendMessage(
      messageBuilder(`Timer "${result.label}" finished.`, "Timer"),
    );
    for (const player of world.getPlayers()) {
      if (!player.isValid) continue;
      try {
        player.onScreenDisplay.setTitle("§eTimer Finished", {
          subtitle: result.label,
          fadeInDuration: 5,
          stayDuration: 40,
          fadeOutDuration: 10,
        });
      } catch {
        // 表示失敗時は無視
      }
    }
    return;
  }

  if (!result.showActionBar) return;

  const text = `§e${result.label}§r §f${result.displayText}`;
  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    try {
      player.onScreenDisplay.setActionBar(text);
    } catch {
      // 表示失敗時は無視
    }
  }
};

TaskScheduler.register(updateTimer);
