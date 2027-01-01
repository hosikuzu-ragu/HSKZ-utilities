import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { isAdmin } from "@hosikuzu/shared/utils/Common";
import { ModerationManager } from "./manager.ts";

eventManager.worldAfterEvent.on("playerSpawn", (ev) => {
  if (!ev.initialSpawn) return;
  const player = ev.player;
  if (!player.isValid) return;
  if (isAdmin(player)) return;

  const ban = ModerationManager.findBanForPlayer(player);
  if (!ban) return;

  ModerationManager.kickPlayer(player, ban.reason);
});
