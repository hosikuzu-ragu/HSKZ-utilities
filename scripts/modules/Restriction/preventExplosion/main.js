// @ts-check

import { world } from "@minecraft/server";
import { eventManager } from "../../../core/EventManager/main";
import { messageBuilder } from "../../../utils/logger";

eventManager.worldBeforeEvent.on("explosion", (ev) => {
    ev.setImpactedBlocks([])
    world.sendMessage(messageBuilder('explosion prevented'))
})