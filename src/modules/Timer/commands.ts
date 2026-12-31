import { CommandPermissionLevel } from "@minecraft/server";
import { registerPlayerFormCommand } from "../../utils/commandHelpers.ts";
import { timerForm } from "./form.ts";

registerPlayerFormCommand({
  name: "timer",
  description: "Manage global countdown timer and stopwatch",
  permissionLevel: CommandPermissionLevel.Admin,
  openForm: timerForm,
});
