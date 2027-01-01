import { world } from "@minecraft/server";
import { eventManager } from "../../shared/core/EventManager/beta.ts";
import { Logger, messageBuilder } from "../../shared/utils/Logger/index.ts";
import { getStandardFormattedDate } from "../../shared/utils/Time/index.ts";

Logger.info("loaded");

eventManager.systemBeforeEvent.on("startup", () => {
  Logger.info("startup");
});

eventManager.worldAfterEvent.on("worldLoad", () => {
  Logger.info("world load");
  world.sendMessage(messageBuilder(`World Load §8|§r ${getStandardFormattedDate()}`));
});

eventManager.worldAfterEvent.on("playerJoin", (ev) => {
  Logger.info("player join", ev.playerName, ev.playerId);
  world.sendMessage(
    messageBuilder(`<${ev.playerName}§r> §8|§r ${getStandardFormattedDate()}`, "JOIN"),
  );
});

eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  Logger.info("player leave", ev.player.name, ev.player.id);
  world.sendMessage(
    messageBuilder(`<${ev.player.name}§r> §8|§r ${getStandardFormattedDate()}`, "LEFT"),
  );
});

eventManager.worldAfterEvent.on("gameRuleChange", (ev) => {
  Logger.info("gameRule change", ev.rule, ev.value);
  world.sendMessage(messageBuilder(`GameRule ${ev.rule} => ${ev.value}`, "RULE"));
});

eventManager.systemBeforeEvent.on("watchdogTerminate", (ev) => {
  Logger.info("watchdog terminate", ev.terminateReason);
  world.sendMessage(
    messageBuilder(
      `watchdog terminate reason: ${ev.terminateReason} §8|§r ${getStandardFormattedDate()}`,
    ),
  );
});

eventManager.systemBeforeEvent.on("shutdown", () => {
  Logger.info("shutdown");
  world.sendMessage(messageBuilder(`shutdown §8|§r ${getStandardFormattedDate()}`));
});
