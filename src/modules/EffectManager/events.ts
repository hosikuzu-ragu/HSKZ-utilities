import { eventManager } from "../../shared/core/EventManager/beta.ts";
import { EffectManager } from "./manager.ts";

eventManager.worldAfterEvent.on("playerSpawn", (ev) => {
    if (!ev.player.isValid) return;
    EffectManager.applyAll(ev.player);
});
