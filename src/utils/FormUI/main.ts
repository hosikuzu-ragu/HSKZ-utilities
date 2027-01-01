import { system } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  DataDrivenScreenClosedReason,
} from "@minecraft/server-ui";
import { Logger } from "@hosikuzu/shared/utils/Logger";
import type { ConfirmDialogOptions } from "./types.ts";
export {
  LABEL_INDENT,
  indentLabel,
  paginate,
  parseFiniteNumber,
} from "./pure.ts";
import { indentLabel } from "./pure.ts";

export async function waitNextFormTick(player: Player): Promise<boolean> {
  await system.waitTicks(1);
  return player.isValid;
}

export async function showCustomForm(
  player: Player,
  form: CustomForm,
  logTag: string,
  onCleanup?: () => void,
): Promise<DataDrivenScreenClosedReason | undefined> {
  if (!player.isValid) {
    onCleanup?.();
    return undefined;
  }

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn(`[${logTag}] Failed to show form:`, err);
    return undefined;
  } finally {
    onCleanup?.();
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return undefined;
  }

  return closedReason;
}

export async function confirmDialog(
  player: Player,
  options: ConfirmDialogOptions,
): Promise<boolean> {
  if (!player.isValid) return false;

  const form = new CustomForm(player, options.title);
  const state: { confirmed: boolean } = { confirmed: false };

  form.label(indentLabel(options.body));
  form.divider();
  addTwoButtonRow(
    form,
    options.confirmLabel ?? "Confirm",
    () => {
      state.confirmed = true;
    },
    options.cancelLabel ?? "Cancel",
    () => {
      state.confirmed = false;
    },
  );

  const closedReason = await showCustomForm(
    player,
    form,
    options.logTag ?? "FormUI",
  );
  if (closedReason === undefined) return false;

  return state.confirmed;
}

export function addPaginationRow(
  form: CustomForm,
  currentPage: number,
  totalPages: number,
  onSelectPage: (nextPage: number) => void,
): void {
  if (totalPages <= 1) return;
  form.divider();
  form.multiButtonRow([
    {
      label: "Prev",
      onClick: () => {
        onSelectPage(currentPage - 1);
        form.close();
      },
      options: { disabled: currentPage <= 0 },
    },
    {
      label: "Next",
      onClick: () => {
        onSelectPage(currentPage + 1);
        form.close();
      },
      options: { disabled: currentPage >= totalPages - 1 },
    },
  ]);
}

export function addTwoButtonRow(
  form: CustomForm,
  leftLabel: string,
  onLeft: () => void,
  rightLabel: string,
  onRight: () => void,
): void {
  form.multiButtonRow([
    {
      label: leftLabel,
      onClick: () => {
        onLeft();
        form.close();
      },
    },
    {
      label: rightLabel,
      onClick: () => {
        onRight();
        form.close();
      },
    },
  ]);
}
