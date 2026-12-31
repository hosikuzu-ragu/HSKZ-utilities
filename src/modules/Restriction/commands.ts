import { CommandPermissionLevel } from "@minecraft/server";
import { registerPlayerFormCommand } from "../../utils/commandHelpers.ts";
import { restrictionForm } from "./form.ts";

registerPlayerFormCommand({
  name: "restriction",
  description: "Configure world restriction settings",
  permissionLevel: CommandPermissionLevel.Admin,
  openForm: restrictionForm,
});
