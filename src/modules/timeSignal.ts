import { system, world } from "@minecraft/server";
import { TaskScheduler } from "@hosikuzu/shared/core/Scheduler";
import { messageBuilder } from "../utils/logger.ts";
import { getStandardFormatedTime } from "../utils/time.ts";

const intervalMinutes = 15;

const loop = () => {
  const now = new Date();
  if (
    now.getMinutes() % intervalMinutes === 0 &&
    now.getSeconds() === 0 &&
    system.currentTick % 20 === 0
  ) {
    world.sendMessage(messageBuilder(getStandardFormatedTime(), "時報"));
  }
};

TaskScheduler.register(loop);
