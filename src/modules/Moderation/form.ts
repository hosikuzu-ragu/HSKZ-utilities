import { CommandPermissionLevel, world } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import { CustomForm, ObservableString } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import {
  addPaginationRow,
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  paginate,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { DEFAULT_BAN_REASON, FORM_PAGE_SIZE, MAX_REASON_LENGTH } from "./config.ts";
import { ModerationManager } from "./manager.ts";
import type { BanEntry } from "./types.ts";

type MainAction =
  | { type: "banOnline" }
  | { type: "banByName" }
  | { type: "unban"; entry: BanEntry }
  | { type: "page"; page: number }
  | undefined;

const showBanReasonForm = async (
  admin: Player,
  target: Player,
): Promise<string | undefined> => {
  if (!admin.isValid) return undefined;

  const reasonObs = new ObservableString(DEFAULT_BAN_REASON, {
    clientWritable: true,
  });
  const form = new CustomForm(admin, "Ban Player");
  const state: { confirmed: boolean } = { confirmed: false };

  form.label(indentLabel(`Target: ${target.name}`));
  form.textField(`Reason (max ${MAX_REASON_LENGTH} chars)`, reasonObs);

  addTwoButtonRow(
    form,
    "Next",
    () => {
      state.confirmed = true;
    },
    "Cancel",
    () => {
      state.confirmed = false;
    },
  );

  const closedReason = await showCustomForm(admin, form, "Moderation");
  if (closedReason === undefined || !state.confirmed) return undefined;
  return reasonObs.getData();
};

const showBanByNameForm = async (admin: Player): Promise<void> => {
  if (!admin.isValid) return;

  const nameObs = new ObservableString("", { clientWritable: true });
  const reasonObs = new ObservableString(DEFAULT_BAN_REASON, {
    clientWritable: true,
  });

  const form = new CustomForm(admin, "Ban by Name");
  const state: { confirmed: boolean } = { confirmed: false };

  form.textField("Player Name", nameObs);
  form.textField(`Reason (max ${MAX_REASON_LENGTH} chars)`, reasonObs);

  addTwoButtonRow(
    form,
    "Next",
    () => {
      state.confirmed = true;
    },
    "Cancel",
    () => {
      state.confirmed = false;
    },
  );

  const closedReason = await showCustomForm(admin, form, "Moderation");
  if (closedReason === undefined || !state.confirmed) return;

  const targetName = nameObs.getData().trim();
  if (targetName.length === 0) {
    admin.sendMessage(messageBuilder("Player name is required.", "Moderation"));
    return;
  }

  const reason = reasonObs.getData().trim() || DEFAULT_BAN_REASON;
  if (!(await waitNextFormTick(admin))) return;

  const approved = await confirmDialog(admin, {
    title: "Confirm Ban",
    body: `Ban "${targetName}"?\nReason: ${reason.slice(0, MAX_REASON_LENGTH)}`,
    confirmLabel: "Ban",
    cancelLabel: "Cancel",
    logTag: "Moderation",
  });
  if (!approved) return;

  const res = ModerationManager.banByName(targetName, reason, admin.name);
  if (res.ok) {
    const suffix = res.offline
      ? " (offline name ban; binds to ID on join)"
      : res.kicked
        ? ""
        : " (kick command failed; enforced on rejoin)";
    admin.sendMessage(
      messageBuilder(
        `Banned "${res.entry.name}": ${res.entry.reason}${suffix}`,
        "Moderation",
      ),
    );
  } else {
    admin.sendMessage(messageBuilder(res.error, "Moderation"));
  }
};

const showSelectBanTargetForm = async (admin: Player): Promise<void> => {
  if (!admin.isValid) return;

  const targets = world
    .getPlayers()
    .filter(
      (p) =>
        p.isValid &&
        p.id !== admin.id &&
        p.commandPermissionLevel < CommandPermissionLevel.Admin,
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const form = new CustomForm(admin, "Select Player to Ban");
  const state: { target: Player | undefined; back: boolean } = {
    target: undefined,
    back: false,
  };

  if (targets.length === 0) {
    form.label(indentLabel("No non-admin online players available."));
  } else {
    for (const target of targets) {
      form.button(target.name, () => {
        state.target = target;
        form.close();
      });
    }
  }

  form.divider();
  form.button("Back", () => {
    state.back = true;
    form.close();
  });

  const closedReason = await showCustomForm(admin, form, "Moderation");
  if (closedReason === undefined) return;
  if (!(await waitNextFormTick(admin))) return;

  if (state.back || !state.target) return;

  const target = state.target;
  if (!target.isValid) {
    admin.sendMessage(
      messageBuilder("Selected player is no longer online.", "Moderation"),
    );
    return;
  }

  const rawReason = await showBanReasonForm(admin, target);
  if (rawReason === undefined) return;
  if (!(await waitNextFormTick(admin))) return;

  const reason = rawReason.trim() || DEFAULT_BAN_REASON;
  const approved = await confirmDialog(admin, {
    title: "Confirm Ban",
    body: `Ban "${target.name}"?\nReason: ${reason.slice(0, MAX_REASON_LENGTH)}`,
    confirmLabel: "Ban",
    cancelLabel: "Cancel",
    logTag: "Moderation",
  });
  if (!approved) return;

  const res = ModerationManager.banPlayer(target, reason, admin.name);
  if (res.ok) {
    const kickNote = res.kicked ? "" : " (kick command failed; enforced on rejoin)";
    admin.sendMessage(
      messageBuilder(
        `Banned "${res.entry.name}": ${res.entry.reason}${kickNote}`,
        "Moderation",
      ),
    );
  } else {
    admin.sendMessage(messageBuilder(res.error, "Moderation"));
  }
};

export const moderationForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  let page = 0;

  while (player.isValid) {
    const bans = ModerationManager.listBans();
    const paged = paginate(bans, page, FORM_PAGE_SIZE);
    page = paged.page;

    const form = new CustomForm(player, "Moderation");
    const state: { action: MainAction } = { action: undefined };

    addTwoButtonRow(
      form,
      "Ban Online",
      () => {
        state.action = { type: "banOnline" };
      },
      "Ban by Name",
      () => {
        state.action = { type: "banByName" };
      },
    );

    form.divider();
    form.header(`Banned Players (${paged.totalItems})`);

    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No banned players."));
    } else {
      for (let i = 0; i < paged.pageItems.length; i++) {
        if (i > 0) {
          form.divider();
        }
        const entry = paged.pageItems[i];
        const prefix = entry.matchType === "name" ? "[BAN/NAME]" : "[BAN]";
        const matchLabel =
          entry.matchType === "name" ? "Offline name" : "Player ID";
        form.button(`${prefix} ${entry.name}`, () => {
          state.action = { type: "unban", entry };
          form.close();
        });
        form.label(
          indentLabel(
            `${entry.reason}\nBy: ${entry.bannedBy} (${matchLabel})`,
          ),
        );
      }
    }

    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state.action = { type: "page", page: nextPage };
    });

    form.closeButton();

    const closedReason = await showCustomForm(player, form, "Moderation");
    if (closedReason === undefined || !state.action) return;

    if (state.action.type === "page") {
      page = state.action.page;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "banOnline") {
      if (!(await waitNextFormTick(player))) return;
      await showSelectBanTargetForm(player);
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "banByName") {
      if (!(await waitNextFormTick(player))) return;
      await showBanByNameForm(player);
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "unban") {
      const targetEntry = state.action.entry;
      if (!(await waitNextFormTick(player))) return;
      const confirmed = await confirmDialog(player, {
        title: "Confirm Unban",
        body: `Unban "${targetEntry.name}"?`,
        confirmLabel: "Unban",
        cancelLabel: "Cancel",
        logTag: "Moderation",
      });
      if (confirmed) {
        const removed = ModerationManager.unbanById(targetEntry.id);
        if (removed) {
          player.sendMessage(
            messageBuilder(`Unbanned "${removed.name}".`, "Moderation"),
          );
        }
      }
      if (!(await waitNextFormTick(player))) return;
    }
  }
};

mainFormManager.register({
  title: "Moderation",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: moderationForm,
  active: true,
  category: "admin",
  order: 60,
});
