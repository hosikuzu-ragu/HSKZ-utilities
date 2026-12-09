import { CommandPermissionLevel, Player, system } from "@minecraft/server"
import { MinecraftEffectTypes } from "@minecraft/vanilla-data"
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta"
import { PlayerDynamicProperty } from "../../utils/DynamicPropertyBuilder/main"
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager"
import { CustomForm } from "@minecraft/server-ui"

const EFFECT_CONFIG_KEY = "EFFECT_CONFIG"

type EffectId = keyof typeof MinecraftEffectTypes

interface EffectSetting {
    enable: boolean
    amplifier: number
}

type EffectConfig = Partial<Record<EffectId, EffectSetting>>

const effectConfigProp = new PlayerDynamicProperty(EFFECT_CONFIG_KEY, "string")

const EConfig = {
    getAll(player: Player): EffectConfig | undefined {
        const rawJson = effectConfigProp.get(player)
        if (!rawJson) return undefined
        try {
            const parsed: unknown = JSON.parse(rawJson)
            if (typeof parsed !== "object" || parsed === null) return undefined
            return parsed as EffectConfig
        } catch {
            return undefined
        }
    },
    get(player: Player, effectId: EffectId): EffectSetting | undefined {
        return EConfig.getAll(player)?.[effectId]
    },
    set(player: Player, effectId: EffectId, setting: EffectSetting): void {
        const config = EConfig.getAll(player) ?? {}
        config[effectId] = setting
        effectConfigProp.set(player, JSON.stringify(config))
    },
    apply(player: Player) {
        const config = EConfig.getAll(player)
        if (!config) return
        (Object.keys(MinecraftEffectTypes) as EffectId[]).forEach(id => {
            const c = config[id]
            if (c?.enable) {
                player.removeEffect(MinecraftEffectTypes[id])
                player.addEffect(MinecraftEffectTypes[id], 1000000, { amplifier: c.amplifier, showParticles: false })
            }
        })
    }
}

const effectManagerForm = async (player: Player) => {
    const form = new CustomForm(player, 'effect manager')
}

new CustomCommandBuilder()
    .setName('effectmanager')
    .setDescription('effectmanager')
    .setPermissionLevel(CommandPermissionLevel.Any)
    .enum('effectid', Object.keys(MinecraftEffectTypes), true)
    .boolean('enable', true)
    .integer('amplifier', true)
    .handler((origin, effectId, enable, amplifier) => {
        if (!(origin.sourceEntity instanceof Player)) return
        const player = origin.sourceEntity
        //if ()

            if (enable == undefined && amplifier == undefined) {
                EConfig.get(player, effectId as EffectId)
            }
        system.run(() => {
            EConfig.set(player, effectId as EffectId, { enable, amplifier })
            EConfig.apply(player)
        })
    })
    .register()

eventManager.worldAfterEvent.on('playerSpawn', (ev) => {
    EConfig.apply(ev.player)
})