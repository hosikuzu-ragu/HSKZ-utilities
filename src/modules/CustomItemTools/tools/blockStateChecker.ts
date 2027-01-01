import { ItemStack } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data"
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import { messageBuilder } from "../../../shared/utils/Logger/index.ts";

const blockStateChecker = new CustomItemBuilder(
  "blockStateChecker",
  () => new ItemStack(MinecraftItemTypes.Stick),
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const element: string[] = [];
  element.push(`${ev.block.typeId} | ${Object.values(ev.block.location)}`);
  element.push(JSON.stringify(ev.block.permutation.getAllStates(), null, 1));
  ev.player.sendMessage(
    messageBuilder(element.join("\n"), "BlockStateChecker"),
  );
});
blockStateChecker.register();
