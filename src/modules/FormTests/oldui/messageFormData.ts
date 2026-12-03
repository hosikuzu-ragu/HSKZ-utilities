import type { Player } from "@minecraft/server";
import { MessageFormData } from "@minecraft/server-ui";

export const showTestMessageForm = async (player: Player): Promise<void> => {
  const form = new MessageFormData()
    .title("title")
    .body("body")
    .button1("button1")
    .button2("button2");

  const res = await form.show(player);

  player.sendMessage(
    [
      `canceletionReason: ${res.cancelationReason}`,
      `canceled: ${res.canceled}`,
      `selection: ${res.selection}`,
    ].join("\n"),
  );
};
