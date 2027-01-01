import { system } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  DataDrivenScreenClosedReason,
} from "@minecraft/server-ui";
import { Logger } from "../../shared/utils/Logger/index.ts";
import type { ConfirmDialogOptions, PaginatedResult } from "./types.ts";

/** OreUI の label 先頭が潰れないようノーブレークスペースでインデントする */
export const LABEL_INDENT = "\u00A0\u00A0";

export function indentLabel(text: string): string {
  return text
    .split("\n")
    .map((line) => `${LABEL_INDENT}${line}`)
    .join("\n");
}

export function parseFiniteNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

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

export function paginate<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number,
): PaginatedResult<T> {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safePageSize));
  const page = Math.min(Math.max(0, requestedPage), totalPages - 1);
  const pageItems = items.slice(page * safePageSize, (page + 1) * safePageSize);
  return {
    pageItems,
    page,
    totalPages,
    totalItems: items.length,
  };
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
