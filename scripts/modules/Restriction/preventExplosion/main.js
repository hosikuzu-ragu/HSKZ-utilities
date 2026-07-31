// @ts-check

import { world } from "@minecraft/server";
import { eventManager } from "../../../core/EventManager/main.js";
import { messageBuilder } from "../../../utils/logger.js";

eventManager.worldBeforeEvent.on("explosion", (ev) => {
    ev.setImpactedBlocks([])
    world.sendMessage(messageBuilder('explosion prevented'))
})