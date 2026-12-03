import { world } from "@minecraft/server";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { messageBuilder } from "../../../utils/logger.ts";

eventManager.worldBeforeEvent.on("explosion", (ev) => {
  ev.setImpactedBlocks([]);
  world.sendMessage(messageBuilder("explosion prevented"));
});
