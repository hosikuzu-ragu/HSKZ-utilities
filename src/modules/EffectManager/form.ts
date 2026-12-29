import { CommandPermissionLevel, type Player, system } from "@minecraft/server";
import {
    CustomForm,
    DataDrivenScreenClosedReason,
    ObservableBoolean,
    ObservableNumber,
} from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { Logger } from "../../utils/logger.ts";
import {
    clampAmplifier,
    DEFAULT_AMPLIFIER,
    getAvailableEffectEntries,
    MAX_AMPLIFIER,
    MIN_AMPLIFIER,
} from "./config.ts";
import { EffectManager } from "./manager.ts";
import { EffectStorage } from "./storage.ts";
import type { EffectEntry, EffectId, EffectSetting } from "./types.ts";

type ListAction =
    | { type: "edit"; id: EffectId }
    | { type: "disableAll" }
    | undefined;

const showEffectListForm = async (player: Player): Promise<ListAction> => {
    if (!player.isValid) return undefined;
    const config = EffectStorage.getAll(player) ?? {};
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
    const before = EffectStorage.get(player, effectId) ?? { enable: false, amplifier: DEFAULT_AMPLIFIER };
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
        const prevEnabled = EffectStorage.get(player, effectId)?.enable ?? before.enable;
        EffectStorage.set(player, effectId, nextSetting);
        if (nextSetting.enable) {
            EffectManager.applySingle(player, effectId, nextSetting, false);
        } else if (prevEnabled) {
            EffectManager.applySingle(player, effectId, nextSetting, true);
        }
        return true;
    }

    return state.action === "back";
};

export const effectManagerForm = async (player: Player): Promise<void> => {
    while (player.isValid) {
        const action = await showEffectListForm(player);
        if (!action || !player.isValid) return;

        if (action.type === "disableAll") {
            EffectManager.disableAll(player);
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

mainFormManager.register({
    title: "EffectManager",
    requiredPermissionLevel: CommandPermissionLevel.Any,
    callback: effectManagerForm,
    active: true,
});
