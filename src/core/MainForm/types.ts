import type { CommandPermissionLevel, Player } from "@minecraft/server";

export interface MainFormFormData {
  title: string;
  requiredPermissionLevel: CommandPermissionLevel;
  callback: (player: Player) => Promise<void>;
  active: boolean;
}
