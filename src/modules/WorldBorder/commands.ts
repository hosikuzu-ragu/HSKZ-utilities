import { CommandPermissionLevel } from "@minecraft/server";
import { registerPlayerFormCommand } from "../../utils/commandHelpers.ts";
import { worldBorderForm } from "./form.ts";

registerPlayerFormCommand({
  name: "worldborder",
  description: "Configure world border settings",
  permissionLevel: CommandPermissionLevel.Admin,
  openForm: worldBorderForm,
});
