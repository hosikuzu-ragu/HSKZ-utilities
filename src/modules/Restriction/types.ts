export type InvisibilityRestrictionMode = "off" | "reveal" | "block";

export interface RestrictionSettings {
  preventExplosionBlocks: boolean;
  cancelExplosion: boolean;
  notifyExplosion: boolean;
  preventWeatherChange: boolean;
  preventHazardUseForNonAdmin: boolean;
  invisibilityMode: InvisibilityRestrictionMode;
  revealSpectator: boolean;
}
