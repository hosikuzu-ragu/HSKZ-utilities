import { GameMode, Player, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { SpectatingManager } from "./manager.ts";

export const spectatingForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;
  const form = new ActionFormData().title("spectating").button("unbind");

  const playersButton: Player[] = [];
  const setPlayersToButton = (p: Player) => {
    if (p === player) return;
    form.button(p.name);
    playersButton.push(p);
  };
  world
    .getPlayers({ excludeGameModes: [GameMode.Spectator] })
    .forEach(setPlayersToButton);

  const res = await form.show(player);
  if (!player.isValid) return;
  if (res.selection !== undefined) {
    if (res.selection === 0) {
      SpectatingManager.setSpectatingState(player);
      return;
    }
    const target = playersButton[res.selection - 1];
    if (!target || !target.isValid) return;
    SpectatingManager.setSpectatingState(player, target);
  }
};
