import type { CommandPermissionLevel, Player } from "@minecraft/server";

export type MainFormCategory = "general" | "tools" | "admin";

export interface MainFormFormData {
  title: string;
  requiredPermissionLevel: CommandPermissionLevel;
  callback: (player: Player) => Promise<void>;
  active: boolean;
  category?: MainFormCategory;
  order?: number;
}

export interface MainFormRegistrationHandle {
  unregister: () => void;
  disable: () => void;
  enable: () => void;
}

export interface MainFormSection {
  key: MainFormCategory;
  label: string;
  items: MainFormFormData[];
}
