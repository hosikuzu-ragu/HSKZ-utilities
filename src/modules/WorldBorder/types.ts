export type WorldBorderShape = "circle" | "square";

export interface WorldBorderSettings {
  enabled: boolean;
  shape: WorldBorderShape;
  centerX: number;
  centerZ: number;
  radius: number;
  hardMargin: number;
  exemptAdmins: boolean;
}
