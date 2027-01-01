import { ItemStack, system } from "@minecraft/server";
import { MinecraftBlockTypes, MinecraftItemTypes } from "@minecraft/vanilla-data";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import { playerInteractWithBlockBefore } from "../../../core/customItemEvents.ts";
import { vec3utils } from "@hosikuzu/shared/utils/Math";

const ironDoorUnlocker = new CustomItemBuilder(
  "ironDoorUnlocker",
  () => new ItemStack(MinecraftItemTypes.TripwireHook),
).on(playerInteractWithBlockBefore, (ev) => {
  if (!ev.isFirstEvent) return;
  let { block } = ev;
  if (
    block.typeId === MinecraftBlockTypes.IronDoor ||
    block.typeId === MinecraftBlockTypes.IronTrapdoor
  ) {
    ev.cancel = true;
    if (block.permutation.getState("upper_block_bit")) {
      const lowerBlock = block.dimension.getBlock(
        vec3utils.add(block.location, vec3utils.DOWN),
      );
      if (!lowerBlock) return;
      block = lowerBlock;
    }
    const updated = block.permutation.withState(
      "open_bit",
      !block.permutation.getState("open_bit"),
    );
    system.run(() => {
      if (!block.isValid) return;
      block.setPermutation(updated);
    });
  }
});
CustomItemManager.register(ironDoorUnlocker);
