export const WAYPOINT_STORE_KEY = "WAYPOINT_STORE";
export const WAYPOINT_QUICK_TP_KEY = "WAYPOINT_QUICK_TP";
export const WAYPOINT_PREV_POS_KEY = "WAYPOINT_PREV_POS";
export const WAYPOINT_FAVORITES_KEY = "WAYPOINT_FAVORITES";
export const WAYPOINT_RECENT_KEY = "WAYPOINT_RECENT";

export const MAX_NAME_LENGTH = 48;
export const MAX_DESCRIPTION_LENGTH = 200;
export const MAX_FAVORITES = 30;
export const MAX_RECENT = 5;
export const FORM_PAGE_SIZE = 10;
export const CHAT_PAGE_SIZE = 20;
export const MAX_TREE_LINES = 60;

export function formatDimensionShort(dimensionId: string): string {
  switch (dimensionId) {
    case "minecraft:overworld":
      return "Overworld";
    case "minecraft:nether":
      return "Nether";
    case "minecraft:the_end":
      return "The End";
    default:
      return dimensionId.startsWith("minecraft:")
        ? dimensionId.slice("minecraft:".length)
        : dimensionId;
  }
}

export function validateNodeName(
  raw: string,
): { ok: true; name: string } | { ok: false; error: string } {
  const name = raw.trim();
  if (name.length === 0) {
    return { ok: false, error: "Name cannot be empty." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` };
  }
  if (name.includes("/")) {
    return { ok: false, error: 'Name cannot contain "/".' };
  }
  if (name === "." || name === "..") {
    return { ok: false, error: 'Name cannot be "." or "..".' };
  }
  return { ok: true, name };
}

export function sanitizeDescription(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.length > MAX_DESCRIPTION_LENGTH
    ? trimmed.slice(0, MAX_DESCRIPTION_LENGTH)
    : trimmed;
}

export function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

export function roundRot(value: number): number {
  return Math.round(value * 10) / 10;
}

export function clampPitch(pitch: number): number {
  return roundRot(Math.min(90, Math.max(-90, pitch)));
}

export { parseFiniteNumber } from "../../utils/FormUI/main.ts";
