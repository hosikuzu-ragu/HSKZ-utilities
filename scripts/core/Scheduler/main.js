// @ts-check

import { system } from "@minecraft/server"

/**
 * @typedef Task
 * @property {number} id
 * @property {()=>void} callback
 */

let id = 0
const TaskScheduler = class {
    /**
     * @type {Map<number, Task[]>}
     */
    static tasks = new Map()

    /**
     * @param {()=>void} callback 
     * @param {number} [interval=1] tick 
     * @returns {number} id
     */
    static register = (callback, interval = 1) => {
        const task = {
            id: ++id,
            callback
        }

        if (!TaskScheduler.tasks.has(interval)) {
            TaskScheduler.tasks.set(interval, [])
        }

        TaskScheduler.tasks.get(interval)?.push(task)

        return id
    }

    /**
     * @param {number} id
     */
    static delete = (id) => {
        for (const list of TaskScheduler.tasks.values()) {
            const index = list.findIndex(t => t.id === id);

            if (index !== -1) {
                list.splice(index, 1);
                return;
            }
        }
    }
}

system.runInterval(() => {
    for (const [interval, tasks] of TaskScheduler.tasks) {
        if (system.currentTick % interval !== 0) continue

        for (const task of tasks) {
            task.callback()
        }
    }
})

export { TaskScheduler }