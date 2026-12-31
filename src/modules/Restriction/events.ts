import { CommandPermissionLevel, world } from "@minecraft/server";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { messageBuilder } from "../../utils/logger.ts";
import { HAZARD_BLOCK_IDS, HAZARD_ITEM_IDS } from "./config.ts";
import { RestrictionStorage } from "./storage.ts";

eventManager.worldBeforeEvent.on("explosion", (ev) => {
  const settings = RestrictionStorage.get();
  if (settings.cancelExplosion) {
    ev.cancel = true;
    if (settings.notifyExplosion) {
      world.sendMessage(messageBuilder("explosion prevented", "Restriction"));
    }
    return;
  }
  if (settings.preventExplosionBlocks) {
    ev.setImpactedBlocks([]);
    if (settings.notifyExplosion) {
      world.sendMessage(messageBuilder("explosion prevented", "Restriction"));
    }
  }
});

eventManager.worldBeforeEvent.on("weatherChange", (ev) => {
  if (RestrictionStorage.get().preventWeatherChange) {
    ev.cancel = true;
  }
});

eventManager.worldBeforeEvent.on("playerPlaceBlock", (ev) => {
  if (!RestrictionStorage.get().preventHazardUseForNonAdmin) return;
  if (ev.player.commandPermissionLevel >= CommandPermissionLevel.Admin) return;
  if (HAZARD_BLOCK_IDS.has(ev.permutationToPlace.type.id)) {
    ev.cancel = true;
    ev.player.sendMessage(
      messageBuilder("Placing this block is restricted.", "Restriction"),
    );
  }
});

eventManager.worldBeforeEvent.on("playerInteractWithBlock", (ev) => {
  if (!RestrictionStorage.get().preventHazardUseForNonAdmin) return;
  if (ev.player.commandPermissionLevel >= CommandPermissionLevel.Admin) return;
  if (ev.itemStack && HAZARD_ITEM_IDS.has(ev.itemStack.typeId)) {
    ev.cancel = true;
    if (ev.isFirstEvent) {
      ev.player.sendMessage(
        messageBuilder("Using this item is restricted.", "Restriction"),
      );
    }
  }
});
