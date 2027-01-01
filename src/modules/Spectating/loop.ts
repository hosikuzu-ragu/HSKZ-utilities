import {
  ButtonState,
  EasingType,
  GameMode,
  InputButton,
} from "@minecraft/server";
import { TaskScheduler } from "../../shared/core/Scheduler/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { vec3utils } from "../../shared/utils/Math/index.ts";
import { SpectatingManager } from "./manager.ts";

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 20.0;

TaskScheduler.register(() => {
  if (!SpectatingManager.hasActiveSpectators()) return;

  for (const p of SpectatingManager.getActiveSpectators()) {
    if (!p.isValid) {
      SpectatingManager.clearOnLeave(p);
      continue;
    }
    if (p.getGameMode() !== GameMode.Spectator) continue;
    const state = SpectatingManager.getSpectatingState(p);
    if (!state) continue;

    if (!state.target.isValid) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage(
        messageBuilder(
          "Unlocked camera because the target left the game.",
          "Spectating",
        ),
      );
      continue;
    }

    if (state.target.dimension.id !== p.dimension.id) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage(
        messageBuilder(
          "Unlocked camera because the target changed dimension.",
          "Spectating",
        ),
      );
      continue;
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
  }
});
