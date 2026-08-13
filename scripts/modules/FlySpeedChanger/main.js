//@ts-check

import { ButtonState, InputButton, world } from "@minecraft/server"
import './command.js'
import { TaskScheduler } from "../../core/Scheduler/main"
import { getFlySpeed } from "./dp"
import { VECTOR3_UP, VECTOR3_ZERO, Vector3Utils } from "../../libs/minecraft-math/minecraft-math"

const loop = () => {
    for (const player of world.getPlayers()) {
        if (!player.isFlying) return
        let speed = getFlySpeed(player) / 32
        if (!speed) return
        let inputVector = player.inputInfo.getMovementVector()
        let verticalInput = player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed ? 1 : player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed ? -1 : 0
        if (inputVector.x === 0 && inputVector.y === 0 && verticalInput === 0) return
        if (player.isSprinting) speed *= 1.25
        let viewDirection = player.getViewDirection()
        viewDirection.y = 0
        let oppositeViewDirection = Vector3Utils.scale(viewDirection, -1)
        let rightDirection = Vector3Utils.normalize(Vector3Utils.cross(viewDirection, VECTOR3_UP))
        let leftDirection = Vector3Utils.scale(rightDirection, -1)
        let moveDirection = VECTOR3_ZERO
        if (inputVector.x !== 0 && inputVector.y !== 0) {
            speed *= 0.5
        }
        if (inputVector.y > 0) { // forward
            moveDirection = Vector3Utils.normalize(viewDirection)
        }
        if (inputVector.y < 0) { // backward
            moveDirection = Vector3Utils.normalize(oppositeViewDirection)
        }
        if (inputVector.x < 0) { //left
            moveDirection = moveDirection === undefined ? rightDirection : Vector3Utils.add(moveDirection, Vector3Utils.scale(rightDirection, 0.5))
        }
        if (inputVector.x > 0) { // right
            moveDirection = moveDirection === undefined ? leftDirection : Vector3Utils.add(moveDirection, Vector3Utils.scale(leftDirection, 0.5));
        }
        let impulse = Vector3Utils.scale(moveDirection, speed)
        impulse.y = verticalInput * speed
        player.applyImpulse(impulse)
    }
}

TaskScheduler.register(loop)