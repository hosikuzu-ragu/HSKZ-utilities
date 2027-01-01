import { world } from "@minecraft/server";
import { CooldownManager } from "@hosikuzu/shared/core/CooldownManager";
import { TaskScheduler } from "@hosikuzu/shared/core/Scheduler";
import { getTPS } from "@hosikuzu/shared/utils/TPS";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";
import { TPSCautionConfig } from "./config.ts";

const TPS_CAUTION_THRESHOLD = TPSCautionConfig.TPS_CAUTION_THRESHOLD ?? 15;
const TPS_CAUTION_SUSTAIN_MS = TPSCautionConfig.TPS_CAUTION_SUSTAIN_MS ?? 3000;
const TPS_CAUTION_MIN_TICKS = TPSCautionConfig.TPS_CAUTION_MIN_TICKS ?? 21;
const TPS_NOTICE_INTERVAL_MS = TPSCautionConfig.TPS_NOTICE_INTERVAL_MS ?? 60000;

const TPS_NOTICE_KEY = "tps_low";
const tpsNoticeCooldown = new CooldownManager();

let isTpsLow = false;
let lowStartedAt: number | undefined;
let lowTickCount = 0;

const tpsCaution = () => {
  const currentTPS = getTPS();
  const now = Date.now();

  if (currentTPS > TPS_CAUTION_THRESHOLD) {
    lowStartedAt = undefined;
    lowTickCount = 0;
    if (isTpsLow) {
      isTpsLow = false;
      tpsNoticeCooldown.reset(TPS_NOTICE_KEY);
      world.sendMessage(messageBuilder("TPS has recovered.", "TPSCaution"));
    }
    return;
  }

  lowStartedAt ??= now;
  lowTickCount++;

  if (!isTpsLow) {
    if (
      lowTickCount >= TPS_CAUTION_MIN_TICKS &&
      now - lowStartedAt >= TPS_CAUTION_SUSTAIN_MS
    ) {
      isTpsLow = true;
      tpsNoticeCooldown.trigger(TPS_NOTICE_KEY, TPS_NOTICE_INTERVAL_MS, now);
      world.sendMessage(
        messageBuilder(`TPS is low (TPS: ${Math.round(currentTPS)}).`, "TPSCaution"),
      );
    }
    return;
  }

  if (tpsNoticeCooldown.consume(TPS_NOTICE_KEY, TPS_NOTICE_INTERVAL_MS, now)) {
    world.sendMessage(
      messageBuilder(`TPS is low (TPS: ${Math.round(currentTPS)}).`, "TPSCaution"),
    );
  }
};

TaskScheduler.register(tpsCaution);
