import { system, world } from "@minecraft/server";
import { TaskScheduler } from "../../shared/core/Scheduler/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { getJST, getStandardFormattedTime } from "../../shared/utils/Time/index.ts";
import { TimeSignalConfig } from "./config.ts";

let lastNotifiedKey: string | undefined;

const loop = () => {
  if (system.currentTick % 20 !== 0) return;
  const now = new Date();
  const jst = getJST(now);
  const minutes = jst.getUTCMinutes();
  const seconds = jst.getUTCSeconds();

  if (minutes % TimeSignalConfig.INTERVAL_MINUTES === 0 && seconds <= 2) {
    const key = `${jst.getUTCFullYear()}-${jst.getUTCMonth()}-${jst.getUTCDate()}-${jst.getUTCHours()}:${minutes}`;
    if (lastNotifiedKey === key) return;
    lastNotifiedKey = key;
    world.sendMessage(messageBuilder(getStandardFormattedTime(now), "TimeSignal"));
  }
};

TaskScheduler.register(loop);
