import { GameMode, InputPermissionCategory, Player, system } from "@minecraft/server";
import { createPlayerStore } from "../../shared/core/PlayerStore/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";

export interface SpectatingState {
  target: Player;
  zoom: number;
  previousGameMode: GameMode;
}

function restorePlayerOnLeave(player: Player, state: SpectatingState): void {
  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Movement,
      true,
    );
    player.setGameMode(state.previousGameMode);
  } catch {
    // 退出処理中に無効化された場合は無視
  }
  system.run(() => {
    if (!player.isValid) return;
    try {
      player.camera.clear();
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        true,
      );
      player.setGameMode(state.previousGameMode);
    } catch {
      // 既に退出済み
    }
  });
}

const spectatingStore = createPlayerStore<SpectatingState>({
  onLeave: restorePlayerOnLeave,
});

export const SpectatingManager = {
  hasActiveSpectators(): boolean {
    return spectatingStore.size > 0;
  },

  getActiveSpectators(): Player[] {
    return spectatingStore.players();
  },

  setSpectatingState(
    player: Player,
    target?: Player,
    options: { zoom?: number; previousGameMode?: GameMode } = {},
  ): void {
    if (!player.isValid) return;

    if (target) {
      if (!target.isValid) return;
      const prevState = spectatingStore.get(player);
      spectatingStore.set(player, {
        target,
        zoom: options.zoom ?? (prevState ? prevState.zoom : 5.0),
        previousGameMode:
          options.previousGameMode ??
          (prevState ? prevState.previousGameMode : player.getGameMode()),
      });
      player.setGameMode(GameMode.Spectator);
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        false,
      );
      player.sendMessage(
        messageBuilder(`Locked camera onto ${target.name}.`, "Spectating"),
      );
    } else {
      const state = spectatingStore.get(player);
      spectatingStore.delete(player);
      system.run(() => {
        if (!player.isValid) return;
        player.camera.clear();
      });
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        true,
      );
      if (state) player.setGameMode(state.previousGameMode);
      if (!state) return;
      player.sendMessage(messageBuilder("Unlocked camera.", "Spectating"));
    }
  },

  clearOnLeave(player: Player): void {
    spectatingStore.handleLeave(player);
  },

  getSpectatingState(player: Player): SpectatingState | undefined {
    return spectatingStore.get(player);
  },
};
