import { GameMode, InputPermissionCategory, Player, system } from "@minecraft/server";
import { messageBuilder } from "../../utils/logger.ts";

export interface SpectatingState {
  target: Player;
  zoom: number;
  previousGameMode: GameMode;
}

const spectatingMap = new WeakMap<Player, SpectatingState>();
const activeSpectators = new Set<Player>();

export class SpectatingManager {
  static hasActiveSpectators(): boolean {
    return activeSpectators.size > 0;
  }

  static getActiveSpectators(): Player[] {
    return [...activeSpectators];
  }

  static setSpectatingState(
    player: Player,
    target?: Player,
    options: { zoom?: number; previousGameMode?: GameMode } = {},
  ): void {
    if (!player.isValid) return;

    if (target) {
      if (!target.isValid) return;
      const prevState = spectatingMap.get(player);
      spectatingMap.set(player, {
        target,
        zoom: options.zoom ?? (prevState ? prevState.zoom : 5.0),
        previousGameMode:
          options.previousGameMode ??
          (prevState ? prevState.previousGameMode : player.getGameMode()),
      });
      activeSpectators.add(player);
      player.setGameMode(GameMode.Spectator);
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        false,
      );
      player.sendMessage(
        messageBuilder(`${target.name}に視点を固定しました`, "Spectating"),
      );
    } else {
      const state = spectatingMap.get(player);
      spectatingMap.delete(player);
      activeSpectators.delete(player);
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
      player.sendMessage(messageBuilder("視点の固定を解除しました", "Spectating"));
    }
  }

  static clearOnLeave(player: Player): void {
    const state = spectatingMap.get(player);
    activeSpectators.delete(player);
    if (!state) return;
    spectatingMap.delete(player);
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

  static getSpectatingState(player: Player): SpectatingState | undefined {
    return spectatingMap.get(player);
  }
}
