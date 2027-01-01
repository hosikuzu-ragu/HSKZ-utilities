import { eventManager } from "../../shared/core/EventManager/beta.ts";
import { SpectatingManager } from "./manager.ts";

eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  SpectatingManager.clearOnLeave(ev.player);
});
