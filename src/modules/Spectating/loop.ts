import {
  ButtonState,
  EasingType,
  GameMode,
  InputButton,
  world,
} from "@minecraft/server";
import { TaskScheduler } from "@hosikuzu/shared/core/Scheduler";
import { vec3utils } from "../../utils/Math/vec3utils.ts";
import { SpectatingManager } from "./manager.ts";

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 20.0;

TaskScheduler.register(() => {
  world.getPlayers({ gameMode: GameMode.Spectator }).forEach((p) => {
    if (!p.isValid) return;
    const state = SpectatingManager.getSpectatingState(p);
    if (!state) return;

    if (!state.target.isValid) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage("§eプレイヤーが退出したため視点の固定を解除しました");
      return;
    }

    if (state.target.dimension.id !== p.dimension.id) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage("§e対象が別ディメンションへ移動したため視点の固定を解除しました");
      return;
    }

    const target = state.target;
    const center = target.getHeadLocation();
    const viewDirection = p.getViewDirection();
    const delta = vec3utils.multiplyScalar(viewDirection, -1 * state.zoom);

    p.camera.setCamera("minecraft:free", {
      location: vec3utils.add(center, delta),
      rotation: p.getRotation(),
      easeOptions: {
        easeTime: 0.1,
        easeType: EasingType.Linear,
      },
    });

    if (p.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed) {
      state.zoom += 0.1;
    }
    if (p.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed) {
      state.zoom -= 0.1;
    }
    state.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, state.zoom));
  });
});
