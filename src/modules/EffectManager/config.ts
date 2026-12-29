import { EffectTypes } from "@minecraft/server";
import { MinecraftEffectTypes } from "@minecraft/vanilla-data";
import type { EffectEntry, EffectFullId, EffectId } from "./types.ts";

export const EFFECT_CONFIG_KEY = "EFFECT_CONFIG";
export const MIN_AMPLIFIER = 0;
export const MAX_AMPLIFIER = 255;
export const DEFAULT_AMPLIFIER = 0;
export const EFFECT_DURATION_TICKS = 20_000_000;

function toEffectId(fullId: EffectFullId): EffectId {
    return (fullId.startsWith("minecraft:") ? fullId.slice("minecraft:".length) : fullId) as EffectId;
}

export const EFFECT_ENTRIES: ReadonlyArray<EffectEntry> = (
    Object.values(MinecraftEffectTypes) as EffectFullId[]
).map((fullId) => ({
    id: toEffectId(fullId),
    fullId,
}));

export const EFFECT_FULL_ID_MAP = new Map<EffectId, EffectFullId>(
    EFFECT_ENTRIES.map((entry) => [entry.id, entry.fullId]),
);

export const EFFECT_IDS: EffectId[] = EFFECT_ENTRIES.map((entry) => entry.id);

const LEGACY_KEY_TO_EFFECT_ID = new Map<string, EffectId>(
    (Object.entries(MinecraftEffectTypes) as [string, EffectFullId][]).map(([legacyKey, fullId]) => [
        legacyKey,
        toEffectId(fullId),
    ]),
);

export function normalizeEffectId(raw: string): EffectId | undefined {
    if (EFFECT_FULL_ID_MAP.has(raw as EffectId)) {
        return raw as EffectId;
    }
    if (raw.startsWith("minecraft:")) {
        const stripped = raw.slice("minecraft:".length) as EffectId;
        if (EFFECT_FULL_ID_MAP.has(stripped)) {
            return stripped;
        }
    }
    return LEGACY_KEY_TO_EFFECT_ID.get(raw);
}

export function isValidAmplifier(value: unknown): value is number {
    return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= MIN_AMPLIFIER &&
        value <= MAX_AMPLIFIER
    );
}

export function clampAmplifier(value: number): number {
    if (!Number.isFinite(value)) return DEFAULT_AMPLIFIER;
    return Math.min(MAX_AMPLIFIER, Math.max(MIN_AMPLIFIER, Math.trunc(value)));
}

export function getAvailableEffectEntries(): ReadonlyArray<EffectEntry> {
    const availableEntries = EFFECT_ENTRIES.filter((entry) => EffectTypes.get(entry.fullId) !== undefined);
    return availableEntries.length > 0 ? availableEntries : EFFECT_ENTRIES;
}
