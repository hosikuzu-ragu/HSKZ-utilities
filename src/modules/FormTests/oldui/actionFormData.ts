import type { Player } from "@minecraft/server";
import { ActionFormData, FormCancelationReason } from "@minecraft/server-ui";

export const showTestActionFormData = async (player: Player): Promise<void> => {
  const form = new ActionFormData()
    .body("this is body")
    .button("this is button")
    .divider()
    .header("this is header")
    .label("this is label")
    .title("test action form data");

  const res = await form.show(player);

  player.sendMessage(
    [
      `canceletionReason: ${res.cancelationReason}`,
      `cnceled: ${res.canceled}`,
      `selection: ${res.selection}`,
    ].join("\n"),
  );
};
