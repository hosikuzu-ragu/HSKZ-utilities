import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { SpectatingManager } from "./manager.ts";

eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  SpectatingManager.clearOnLeave(ev.player);
});
