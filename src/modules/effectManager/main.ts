import { CommandPermissionLevel, EffectTypes, Player, system } from "@minecraft/server";
import { MinecraftEffectTypes } from "@minecraft/vanilla-data";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { PlayerDynamicProperty } from "../../utils/DynamicPropertyBuilder/main.ts";
import { CustomCommandBuilder } from "@hosikuzu/shared/core/CustomCommandManager";
import {
    CustomForm,
    DataDrivenScreenClosedReason,
    ObservableBoolean,
    ObservableNumber,
} from "@minecraft/server-ui";
import { mainFormManger } from "../../core/MainForm/main.ts";
import { Logger } from "../../utils/logger.ts";

const EFFECT_CONFIG_KEY = "EFFECT_CONFIG";
const MIN_AMPLIFIER = 0;
const MAX_AMPLIFIER = 255;
const DEFAULT_AMPLIFIER = 0;
const EFFECT_DURATION_TICKS = 20_000_000;

type EffectFullId = `${MinecraftEffectTypes}`;
type StripMinecraftPrefix<S extends string> = S extends `minecraft:${infer R}` ? R : S;
type EffectId = StripMinecraftPrefix<EffectFullId>;

interface EffectSetting {
    enable: boolean;
    amplifier: number;
}

type EffectConfig = Partial<Record<EffectId, EffectSetting>>;

interface EffectEntry {
    id: EffectId;
    fullId: EffectFullId;
}

function toEffectId(fullId: EffectFullId): EffectId {
    return (fullId.startsWith("minecraft:") ? fullId.slice("minecraft:".length) : fullId) as EffectId;
}

const EFFECT_ENTRIES: ReadonlyArray<EffectEntry> = (Object.values(MinecraftEffectTypes) as EffectFullId[]).map(
    (fullId) => ({
        id: toEffectId(fullId),
        fullId,
    }),
);

const EFFECT_FULL_ID_MAP = new Map<EffectId, EffectFullId>(
    EFFECT_ENTRIES.map((entry) => [entry.id, entry.fullId]),
);

const EFFECT_IDS: EffectId[] = EFFECT_ENTRIES.map((entry) => entry.id);

const LEGACY_KEY_TO_EFFECT_ID = new Map<string, EffectId>(
    (Object.entries(MinecraftEffectTypes) as [string, EffectFullId][]).map(([legacyKey, fullId]) => [
        legacyKey,
        toEffectId(fullId),
    ]),
);

function normalizeEffectId(raw: string): EffectId | undefined {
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

function isValidAmplifier(value: unknown): value is number {
    return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= MIN_AMPLIFIER &&
        value <= MAX_AMPLIFIER
    );
}

function clampAmplifier(value: number): number {
    if (!Number.isFinite(value)) return DEFAULT_AMPLIFIER;
    return Math.min(MAX_AMPLIFIER, Math.max(MIN_AMPLIFIER, Math.trunc(value)));
}

const effectConfigProp = new PlayerDynamicProperty(EFFECT_CONFIG_KEY, "string");

const EConfig = {
    getAll(player: Player): EffectConfig | undefined {
        if (!player.isValid) return undefined;
        const rawJson = effectConfigProp.get(player);
        if (!rawJson) return undefined;
        let parsed: unknown;
        try {
            parsed = JSON.parse(rawJson);
        } catch {
            return undefined;
        }
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            return undefined;
        }
        const result: EffectConfig = {};
        for (const [rawKey, rawValue] of Object.entries(parsed as Record<string, unknown>)) {
            const effectId = normalizeEffectId(rawKey);
            if (!effectId) continue;
            if (typeof rawValue !== "object" || rawValue === null || Array.isArray(rawValue)) {
                continue;
            }
            const entry = rawValue as Record<string, unknown>;
            if (typeof entry.enable !== "boolean") continue;
            const amplifier =
                typeof entry.amplifier === "number" && Number.isFinite(entry.amplifier)
                    ? clampAmplifier(entry.amplifier)
                    : DEFAULT_AMPLIFIER;
            if (rawKey === effectId || !(effectId in result)) {
                result[effectId] = { enable: entry.enable, amplifier };
            }
        }
        return Object.keys(result).length > 0 ? result : undefined;
    },
    get(player: Player, effectId: EffectId): EffectSetting | undefined {
        return EConfig.getAll(player)?.[effectId];
    },
    setAll(player: Player, config: EffectConfig): void {
        if (!player.isValid) return;
        const compacted: EffectConfig = {};
        for (const [id, setting] of Object.entries(config) as [EffectId, EffectSetting | undefined][]) {
            if (!setting) continue;
            const normalized: EffectSetting = {
                enable: setting.enable,
                amplifier: clampAmplifier(setting.amplifier),
            };
            if (!normalized.enable && normalized.amplifier === DEFAULT_AMPLIFIER) {
                continue;
            }
            compacted[id] = normalized;
        }
        effectConfigProp.set(player, JSON.stringify(compacted));
    },
    set(player: Player, effectId: EffectId, setting: EffectSetting): void {
        const config = EConfig.getAll(player) ?? {};
        config[effectId] = {
            enable: setting.enable,
            amplifier: clampAmplifier(setting.amplifier),
        };
        EConfig.setAll(player, config);
    },
    applySingle(
        player: Player,
        effectId: EffectId,
        setting: EffectSetting,
        removeWhenDisabled = true,
    ): void {
        if (!player.isValid) return;
        const fullId = EFFECT_FULL_ID_MAP.get(effectId);
        if (!fullId) return;
        try {
            if (setting.enable) {
                player.removeEffect(fullId);
                player.addEffect(fullId, EFFECT_DURATION_TICKS, {
                    amplifier: clampAmplifier(setting.amplifier),
                    showParticles: false,
                });
            } else if (removeWhenDisabled) {
                player.removeEffect(fullId);
            }
        } catch (err) {
            Logger.warn(`[EffectManager] Failed to apply effect "${fullId}":`, err);
        }
    },
    applyAll(player: Player): void {
        if (!player.isValid) return;
        const config = EConfig.getAll(player);
        if (!config) return;
        for (const [id, setting] of Object.entries(config) as [EffectId, EffectSetting | undefined][]) {
            if (setting?.enable) {
                EConfig.applySingle(player, id, setting, false);
            }
        }
    },
    disableAll(player: Player): void {
        if (!player.isValid) return;
        const config = EConfig.getAll(player);
        if (!config) return;
        const nextConfig: EffectConfig = {};
        const disabledIds: EffectId[] = [];
        for (const [id, setting] of Object.entries(config) as [EffectId, EffectSetting | undefined][]) {
            if (!setting) continue;
            if (setting.enable) {
                disabledIds.push(id);
                nextConfig[id] = { enable: false, amplifier: setting.amplifier };
            } else {
                nextConfig[id] = setting;
            }
        }
        if (disabledIds.length === 0) return;
        EConfig.setAll(player, nextConfig);
        for (const id of disabledIds) {
            EConfig.applySingle(player, id, { enable: false, amplifier: DEFAULT_AMPLIFIER }, true);
        }
    },
};

function getAvailableEffectEntries(): ReadonlyArray<EffectEntry> {
    const availableEntries = EFFECT_ENTRIES.filter((entry) => EffectTypes.get(entry.fullId) !== undefined);
    return availableEntries.length > 0 ? availableEntries : EFFECT_ENTRIES;
}

type ListAction =
    | { type: "edit"; id: EffectId }
    | { type: "disableAll" }
    | undefined;

const showEffectListForm = async (player: Player): Promise<ListAction> => {
    if (!player.isValid) return undefined;
    const config = EConfig.getAll(player) ?? {};
    const entries = getAvailableEffectEntries();

    const activeEntries: EffectEntry[] = [];
    const inactiveEntries: EffectEntry[] = [];
    for (const entry of entries) {
        if (config[entry.id]?.enable === true) {
            activeEntries.push(entry);
        } else {
            inactiveEntries.push(entry);
        }
    }

    const form = new CustomForm(player, "Effect Manager");
    const state: { action: ListAction } = { action: undefined };

    if (activeEntries.length > 0) {
        form.header("Active Effects");
        for (const entry of activeEntries) {
            const amp = config[entry.id]?.amplifier ?? DEFAULT_AMPLIFIER;
            form.button(`[ON] ${entry.id} (amp: ${amp})`, () => {
                state.action = { type: "edit", id: entry.id };
                form.close();
            });
        }
        form.button("Disable All", () => {
            state.action = { type: "disableAll" };
            form.close();
        });
        form.divider();
        form.header("Other Effects");
    } else {
        form.header("All Effects");
    }

    for (const entry of inactiveEntries) {
        const amp = config[entry.id]?.amplifier ?? DEFAULT_AMPLIFIER;
        const ampSuffix = amp !== DEFAULT_AMPLIFIER ? ` (amp: ${amp})` : "";
        form.button(`[OFF] ${entry.id}${ampSuffix}`, () => {
            state.action = { type: "edit", id: entry.id };
            form.close();
        });
    }

    form.closeButton();

    let closedReason: DataDrivenScreenClosedReason;
    try {
        closedReason = await form.show();
    } catch (err) {
        Logger.warn("[EffectManager] Failed to show list form:", err);
        return undefined;
    }

    if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) return undefined;
    return state.action;
};

const showEditEffectForm = async (player: Player, effectId: EffectId): Promise<boolean> => {
    if (!player.isValid) return false;
    const before = EConfig.get(player, effectId) ?? { enable: false, amplifier: DEFAULT_AMPLIFIER };
    const enableObservable = new ObservableBoolean(before.enable, { clientWritable: true });
    const amplifierObservable = new ObservableNumber(before.amplifier, { clientWritable: true });

    const form = new CustomForm(player, effectId);
    const state: { action: "save" | "back" | undefined } = { action: undefined };

    form.toggle("Enable", enableObservable);
    form.slider("Amplifier (0-255)", amplifierObservable, MIN_AMPLIFIER, MAX_AMPLIFIER, {
        step: 1,
    });
    form.multiButtonRow([
        {
            label: "Save",
            onClick: () => {
                state.action = "save";
                form.close();
            },
        },
        {
            label: "Back",
            onClick: () => {
                state.action = "back";
                form.close();
            },
        },
    ]);

    let closedReason: DataDrivenScreenClosedReason;
    try {
        closedReason = await form.show();
    } catch (err) {
        Logger.warn(`[EffectManager] Failed to show edit form for "${effectId}":`, err);
        return false;
    }

    if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) return false;

    if (state.action === "save") {
        const nextSetting: EffectSetting = {
            enable: enableObservable.getData(),
            amplifier: clampAmplifier(amplifierObservable.getData()),
        };
        const prevEnabled = EConfig.get(player, effectId)?.enable ?? before.enable;
        EConfig.set(player, effectId, nextSetting);
        if (nextSetting.enable) {
            EConfig.applySingle(player, effectId, nextSetting, false);
        } else if (prevEnabled) {
            EConfig.applySingle(player, effectId, nextSetting, true);
        }
        return true;
    }

    return state.action === "back";
};

const effectManagerForm = async (player: Player): Promise<void> => {
    while (player.isValid) {
        const action = await showEffectListForm(player);
        if (!action || !player.isValid) return;

        if (action.type === "disableAll") {
            EConfig.disableAll(player);
            await system.waitTicks(1);
            continue;
        }

        if (action.type === "edit") {
            await system.waitTicks(1);
            if (!player.isValid) return;
            const backToList = await showEditEffectForm(player, action.id);
            if (!backToList || !player.isValid) return;
            await system.waitTicks(1);
        }
    }
};

mainFormManger.register({
    title: "EffectManager",
    requiredPermissionLevel: CommandPermissionLevel.Any,
    callback: effectManagerForm,
    active: true,
});

new CustomCommandBuilder()
    .setName("effectmanager")
    .setDescription("Manage persistent player effects")
    .setPermissionLevel(CommandPermissionLevel.Any)
    .enum("effectid", EFFECT_IDS, true)
    .boolean("enable", true)
    .integer("amplifier", true)
    .handler((origin, rawEffectId, rawEnable, rawAmplifier) => {
        if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure("This command can only be executed by a player.");
        }
        const player = origin.sourceEntity;

        if (rawEffectId === undefined) {
            system.run(() => {
                if (!player.isValid) return;
                void effectManagerForm(player);
            });
            return CustomCommandBuilder.success();
        }

        const effectId = typeof rawEffectId === "string" ? normalizeEffectId(rawEffectId) : undefined;
        if (!effectId) {
            return CustomCommandBuilder.failure(`Unknown effect id: ${String(rawEffectId)}`);
        }

        if (rawEnable === undefined && rawAmplifier === undefined) {
            const current = EConfig.get(player, effectId);
            const enabled = current?.enable ?? false;
            const amp = current?.amplifier ?? DEFAULT_AMPLIFIER;
            return CustomCommandBuilder.success(`${effectId}: enable=${enabled}, amplifier=${amp}`);
        }

        if (rawAmplifier !== undefined && !isValidAmplifier(rawAmplifier)) {
            return CustomCommandBuilder.failure(
                `amplifier must be an integer between ${MIN_AMPLIFIER} and ${MAX_AMPLIFIER}.`,
            );
        }

        const prev = EConfig.get(player, effectId);
        const nextSetting: EffectSetting = {
            enable: typeof rawEnable === "boolean" ? rawEnable : (prev?.enable ?? true),
            amplifier: rawAmplifier !== undefined ? rawAmplifier : (prev?.amplifier ?? DEFAULT_AMPLIFIER),
        };

        system.run(() => {
            if (!player.isValid) return;
            EConfig.set(player, effectId, nextSetting);
            EConfig.applySingle(player, effectId, nextSetting, true);
        });

        return CustomCommandBuilder.success(
            `${effectId}: enable=${nextSetting.enable}, amplifier=${nextSetting.amplifier}`,
        );
    })
    .register();

eventManager.worldAfterEvent.on("playerSpawn", (ev) => {
    if (!ev.player.isValid) return;
    EConfig.applyAll(ev.player);
});
