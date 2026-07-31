//@ts-check
// @ts-ignore
import fs from "fs"

const dtsPath = "C:\\Users\\akihi\\AppData\\Local\\Microsoft\\TypeScript\\6.0\\node_modules\\@minecraft\\server\\index.d.ts"

const text = fs.readFileSync(dtsPath, "utf8");


const worldBeforeEventMatch = text.match(
    /export class WorldBeforeEvents\s*{([\s\S]*?)^}/m
)
const worldAfterEventMatch = text.match(
    /export class WorldAfterEvents\s*{([\s\S]*?)^}/m
)
const systemBeforeEventMatch = text.match(
    /export class SystemBeforeEvents\s*{([\s\S]*?)^}/m
)
const systemAfterEventMatch = text.match(
    /export class SystemAfterEvents\s*{([\s\S]*?)^}/m
)

const worldBeforeEvents = [...worldBeforeEventMatch[1].matchAll(
    /readonly\s+(\w+)\s*:\s*([\w<>]+);/g
)].map(a => { return { name: a[1], signal: a[2], event: a[2].replace('Signal', '') } })
const worldAfterEvents = [...worldAfterEventMatch[1].matchAll(
    /readonly\s+(\w+)\s*:\s*([\w<>]+);/g
)].map(a => { return { name: a[1], signal: a[2], event: a[2].replace('Signal', '') } })
const systemBeforeEvents = [...systemBeforeEventMatch[1].matchAll(
    /readonly\s+(\w+)\s*:\s*([\w<>]+);/g
)].map(a => { return { name: a[1], signal: a[2], event: a[2].replace('Signal', '') } })
const systemAfterEvents = [...systemAfterEventMatch[1].matchAll(
    /readonly\s+(\w+)\s*:\s*([\w<>]+);/g
)].map(a => { return { name: a[1], signal: a[2], event: a[2].replace('Signal', '') } })

console.log(worldBeforeEvents, worldAfterEvents, systemBeforeEvents, systemAfterEvents)

fs.writeFileSync('types.js', () => {
    const elements = [
        '// @ts-check',
        'import {',
        ...[
            ...worldBeforeEvents.map(a => a.event),
            ...worldAfterEvents.map(a => a.event),
            ...systemBeforeEvents.map(a => a.event),
            ...systemAfterEvents.map(a => a.event)
        ],
        '} from "@minecraft/server";',
        '',
        '/** world before event map',
        ' * @typedef WorldBeforeEventMap',
        ...[
            ...worldBeforeEvents.map(a => ` * @prop {${a.event}} ${a.name}`)
        ],
        ' */',
        '',
        '/** world after event map',
        ' * @typedef WorldAfterEventMap',
        ...[
            ...worldAfterEvents.map(a => ` * @prop {${a.event}} ${a.name}`)
        ],
        ' */',
        '',
        '/** system before event map',
        ' * @typedef SystemBeforeEventMap',
        ...[
            ...systemBeforeEvents.map(a => ` * @prop {${a.event}} ${a.name}`)
        ],
        ' */',
        '',
        '/** system after event map',
        ' * @typedef SystemAfterEventMap',
        ...[
            ...systemAfterEvents.map(a => ` * @prop {${a.event}} ${a.name}`)
        ],
        ' */'
    ]

    return elements.join('\n')
})

fs.writeFileSync('signals.js', () => {
    const elements = [
        '// @ts-check',
        'import { system, world } from "@minecraft/server',
        '',
        '// world before event singals',
        'const WorldBeforeEventSignals = {',
        ...[
            worldBeforeEvents.map(a => `${a.name}: world.beforeEvents.${a.name}`)
        ],
        '}',
        '',
        '// world after event singals',
        'const WorldAfterEventSignals = {',
        ...[
            worldAfterEvents.map(a => `${a.name}: world.afterEvents.${a.name}`)
        ],
        '}',
        '',
        '// system before event singals',
        'const SystemBeforeEventSignals = {',
        ...[
            systemBeforeEvents.map(a => `${a.name}: system.beforeEvents.${a.name}`)
        ],
        '}',
        '',
        '// system after event singals',
        'const SystemAfterEventSignals = {',
        ...[
            systemAfterEvents.map(a => `${a.name}: system.afterEvents.${a.name}`)
        ],
        '}',
    ]

    return elements.join('\n')
})