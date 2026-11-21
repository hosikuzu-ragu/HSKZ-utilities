//@ts-check

import { ButtonState, InputButton, world } from "@minecraft/server"
import './command.js'
import { TaskScheduler } from "../../core/Scheduler/main"
import { vec3utils } from "../../utils/Math/vec3utils.js"
import { getFlySpeed } from "./dp"

const loop = () => {
    for (const player of world.getPlayers()) {
        if (!player.isFlying) return
        let speed = getFlySpeed(player) / 32
        if (!speed) return
        let inputVector = player.inputInfo.getMovementVector()
        let verticalInput = ((player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed) ? 1 : (player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed) ? -1 : 0)
        if (inputVector.x === 0 && inputVector.y === 0 && verticalInput === 0) return
        if (player.isSprinting) speed *= 1.25
        let viewDirection = player.getViewDirection()
        viewDirection.y = 0
        let oppositeViewDirection = vec3utils.multiplyScalar(viewDirection, -1)
        let rightDirection = vec3utils.normalize(vec3utils.cross(viewDirection, vec3utils.UP))
        let leftDirection = vec3utils.multiplyScalar(rightDirection, -1)
        let moveDirection = vec3utils.ZERO
        if (inputVector.x !== 0 && inputVector.y !== 0) {
            speed *= 0.5
        }
        if (inputVector.y > 0) { // forward
            moveDirection = vec3utils.normalize(viewDirection)
        }
        if (inputVector.y < 0) { // backward
            moveDirection = vec3utils.normalize(oppositeViewDirection)
        }
        if (inputVector.x < 0) { //left
            moveDirection = ((moveDirection === undefined) ? rightDirection : vec3utils.add(moveDirection, vec3utils.multiplyScalar(rightDirection, 0.5)))
        }
        if (inputVector.x > 0) { // right
            moveDirection = ((moveDirection === undefined) ? leftDirection : vec3utils.add(moveDirection, vec3utils.multiplyScalar(leftDirection, 0.5)))
        }
        let impulse = vec3utils.multiplyScalar(moveDirection, speed)
        impulse.y = verticalInput * speed
        player.applyImpulse(impulse)
    }
}

TaskScheduler.register(loop)