import type { CommandPermissionLevel } from "@minecraft/server";

export type CustomItemPermissionLevel =
  | CommandPermissionLevel.Any
  | CommandPermissionLevel.Admin
  | CommandPermissionLevel.Host;
