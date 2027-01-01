import { ButtonState, InputButton, world } from "@minecraft/server";
import { TaskScheduler } from "../../shared/core/Scheduler/index.ts";
import { vec3utils } from "../../shared/utils/Math/index.ts";
import { getFlySpeed } from "./storage.ts";

const loop = () => {
  for (const player of world.getPlayers()) {
    if (!player.isValid || !player.isFlying) continue;
    let speed = getFlySpeed(player) / 32;
    if (speed <= 0) continue;

    const inputVector = player.inputInfo.getMovementVector();
    const verticalInput =
      player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed
        ? 1
        : player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed
          ? -1
          : 0;
    if (inputVector.x === 0 && inputVector.y === 0 && verticalInput === 0) continue;

    if (player.isSprinting) speed *= 1.25;

    const viewDirection = player.getViewDirection();
    const horizontalView = { x: viewDirection.x, y: 0, z: viewDirection.z };
    let moveDirection = vec3utils.ZERO;

    if (vec3utils.lengthSquared(horizontalView) > 1e-6) {
      const forward = vec3utils.normalize(horizontalView);
      const rightDirection = vec3utils.normalize(
        vec3utils.cross(forward, vec3utils.UP),
      );
      const leftDirection = vec3utils.multiplyScalar(rightDirection, -1);
      const rawMove = vec3utils.add(
        vec3utils.multiplyScalar(forward, inputVector.y),
        vec3utils.multiplyScalar(leftDirection, inputVector.x),
      );
      if (vec3utils.lengthSquared(rawMove) > 1e-6) {
        moveDirection = vec3utils.normalize(rawMove);
      }
    }

    const impulse = vec3utils.multiplyScalar(moveDirection, speed);
    impulse.y = verticalInput * speed;
    player.applyImpulse(impulse);
  }
};

TaskScheduler.register(loop);
