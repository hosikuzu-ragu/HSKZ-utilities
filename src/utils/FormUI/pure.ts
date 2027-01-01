import type { PaginatedResult } from "./types.ts";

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
