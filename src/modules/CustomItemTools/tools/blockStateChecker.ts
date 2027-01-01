import { ItemStack } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data"
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import { playerInteractWithBlockBefore } from "../../../core/customItemEvents.ts";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";

const blockStateChecker = new CustomItemBuilder(
  "blockStateChecker",
  () => new ItemStack(MinecraftItemTypes.Stick),
).on(playerInteractWithBlockBefore, (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const element: string[] = [];
  element.push(`${ev.block.typeId} | ${Object.values(ev.block.location)}`);
  element.push(JSON.stringify(ev.block.permutation.getAllStates(), null, 1));
  ev.player.sendMessage(
    messageBuilder(element.join("\n"), "BlockStateChecker"),
  );
});
CustomItemManager.register(blockStateChecker);
