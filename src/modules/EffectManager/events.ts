import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { EffectManager } from "./manager.ts";

eventManager.worldAfterEvent.on("playerSpawn", (ev) => {
    if (!ev.player.isValid) return;
    EffectManager.applyAll(ev.player);
});
