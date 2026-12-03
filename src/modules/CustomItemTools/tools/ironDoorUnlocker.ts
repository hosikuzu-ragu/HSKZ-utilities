import { ItemStack, system } from "@minecraft/server";
import type { Block } from "@minecraft/server";
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import { vec3utils } from "../../../utils/Math/vec3utils.ts";

const ironDoorUnlocker = new CustomItemBuilder(
  "ironDoorUnlocker",
  () => new ItemStack("minecraft:tripwire_hook"),
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  if (!ev.isFirstEvent) return;
  let { block } = ev;
  if (
    ["minecraft:iron_door", "minecraft:iron_trapdoor"].includes(block.typeId)
  ) {
    if (block.permutation.getState("upper_block_bit")) {
      // 元の JS ではこの代入に @ts-ignore が付いていた（getBlock は
      // Block | undefined を返す）。TS では型だけ Block に寄せ、実行時の
      // 値は元のままにする。
      block = block.dimension.getBlock(
        vec3utils.add(block.location, vec3utils.DOWN),
      ) as Block;
    }
    const updated = block.permutation.withState(
      "open_bit",
      !block.permutation.getState("open_bit"),
    );
    system.run(() => {
      block.setPermutation(updated);
    });
  }
});
ironDoorUnlocker.register();
