import type { MinecraftEffectTypes } from "@minecraft/vanilla-data";

export type EffectFullId = `${MinecraftEffectTypes}`;
export type StripMinecraftPrefix<S extends string> = S extends `minecraft:${infer R}` ? R : S;
export type EffectId = StripMinecraftPrefix<EffectFullId>;

export interface EffectSetting {
    enable: boolean;
    amplifier: number;
}

export type EffectConfig = Partial<Record<EffectId, EffectSetting>>;

export interface EffectEntry {
    id: EffectId;
    fullId: EffectFullId;
}
