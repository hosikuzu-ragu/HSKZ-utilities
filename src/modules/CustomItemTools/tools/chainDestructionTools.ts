import {
  CommandPermissionLevel,
  EntityComponentTypes,
  EquipmentSlot,
  ItemStack,
  Player,
  system,
  world,
} from "@minecraft/server";
import { MinecraftBlockTypes, MinecraftItemTypes } from "@minecraft/vanilla-data"
import type {
  ItemUseBeforeEvent,
  PlayerBreakBlockAfterEvent,
} from "@minecraft/server";
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import { messageBuilder } from "../../../utils/logger.ts";
import { vec3utils } from "../../../utils/Math/vec3utils.ts";

/**
 * @param ev - プレイヤーがブロックを破壊した後のイベントオブジェクト。
 * @param allowedBlockTypeIds - 連鎖破壊の対象となるブロックIDの配列。 nullを指定すると無制限
 * @param customItem - この機能を発動させるために使用されるべき特定のItemUtilityインスタンス。
 * @param maxDistance - 連鎖して破壊するブロックの最大数。最初のブロックは含みません。nullを指定すると無制限
 */
const chainDestruction = (
  ev: PlayerBreakBlockAfterEvent,
  allowedBlockTypeIds: string[] | null,
  customItem: CustomItemBuilder,
  maxDistance: number | null = 16,
): void => {
  const blockTypeId = ev.brokenBlockPermutation.type.id;
  const playerItem = ev.player
    .getComponent(EntityComponentTypes.Equippable)
    ?.getEquipment(EquipmentSlot.Mainhand);
  if (
    !playerItem ||
    !customItem.is(playerItem) ||
    (!allowedBlockTypeIds?.includes(blockTypeId) &&
      allowedBlockTypeIds !== null)
  )
    return;
  const dimension = ev.block.dimension;
  let jobId: number;

  const targets = new Set<string>();
  const firstLocation = ev.block.location;
  const interrupt = (interruptEv: ItemUseBeforeEvent) => {
    if (interruptEv.source instanceof Player) {
      const tempInterrupter = interruptEv.source;
      if (tempInterrupter.id === ev.player.id) {
        if (jobId !== undefined) {
          system.clearJob(jobId);
          system.run(() => {
            tempInterrupter.sendMessage(
              messageBuilder("interrupted", customItem.name),
            );
            world.beforeEvents.itemUse.unsubscribe(interrupt);
          });
        }
      }
    }
  };
  jobId = system.runJob(
    (function* () {
      world.beforeEvents.itemUse.subscribe(interrupt);
      const blockQueue = [ev.block];

      while (blockQueue.length > 0) {
        const block = blockQueue.shift();
        if (block === undefined) continue;
        const locationStr = vec3utils.toString(block.location);
        if (targets.has(locationStr)) continue;
        const distance = vec3utils.length(
          vec3utils.sub(block.location, firstLocation),
        );
        if (distance >= Number(maxDistance) && maxDistance !== null) continue;

        block.setType(MinecraftBlockTypes.Air);
        targets.add(locationStr);

        const nextTargets = [];
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            for (let k = -1; k <= 1; k++) {
              nextTargets.push(
                dimension.getBlock(
                  vec3utils.add(block.location, { x: i, y: j, z: k }),
                ),
              );
            }
          }
        }

        for (const nextblock of nextTargets) {
          if (nextblock?.typeId === blockTypeId) {
            const nextLocationStr = vec3utils.toString(nextblock.location);
            if (!targets.has(nextLocationStr)) {
              blockQueue.push(nextblock);
            }
          }
        }
        yield;
      }
      ev.player.sendMessage(messageBuilder("finished", customItem.name));
      world.beforeEvents.itemUse.unsubscribe(interrupt);
    })(),
  );
};

const superAxe = new CustomItemBuilder("supreAxe", () => {
  const itemStack = new ItemStack(MinecraftItemTypes.StoneAxe);
  itemStack.setLore(["右クリックで中断"]);
  return itemStack;
}).addEventHandler("playerBreakBlockAfter", (ev) => {
  const allowedBlockTypeId = [
    MinecraftBlockTypes.OakLog,
    MinecraftBlockTypes.SpruceLog,
    MinecraftBlockTypes.BirchLog,
    MinecraftBlockTypes.JungleLog,
    MinecraftBlockTypes.AcaciaLog,
    MinecraftBlockTypes.DarkOakLog,
    MinecraftBlockTypes.MangroveLog,
    MinecraftBlockTypes.CherryLog,
    MinecraftBlockTypes.PaleOakLog,
    MinecraftBlockTypes.CrimsonStem,
    MinecraftBlockTypes.WarpedStem,
    MinecraftBlockTypes.OakLeaves,
    MinecraftBlockTypes.SpruceLeaves,
    MinecraftBlockTypes.BirchLeaves,
    MinecraftBlockTypes.JungleLeaves,
    MinecraftBlockTypes.AcaciaLeaves,
    MinecraftBlockTypes.DarkOakLeaves,
    MinecraftBlockTypes.MangroveLeaves,
    MinecraftBlockTypes.CherryLeaves,
    MinecraftBlockTypes.PaleOakLeaves,
    MinecraftBlockTypes.AzaleaLeaves,
    MinecraftBlockTypes.AzaleaLeavesFlowered,
    MinecraftBlockTypes.NetherWartBlock,
    MinecraftBlockTypes.WarpedWartBlock,
    MinecraftBlockTypes.LeafLitter,
  ];

  chainDestruction(ev, allowedBlockTypeId, superAxe);
});
superAxe.register();

const superPickaxe = new CustomItemBuilder("suprePickaxe", () => {
  const itemStack = new ItemStack(MinecraftItemTypes.StonePickaxe);
  itemStack.setLore(["右クリックで中断"]);
  return itemStack;
}).addEventHandler("playerBreakBlockAfter", (ev) => {
  const allowedBlockTypeId = [
    MinecraftBlockTypes.Gravel,
    MinecraftBlockTypes.CoalOre,
    MinecraftBlockTypes.DeepslateCoalOre,
    MinecraftBlockTypes.IronOre,
    MinecraftBlockTypes.DeepslateIronOre,
    MinecraftBlockTypes.CopperOre,
    MinecraftBlockTypes.DeepslateCopperOre,
    MinecraftBlockTypes.GoldOre,
    MinecraftBlockTypes.DeepslateGoldOre,
    MinecraftBlockTypes.RedstoneOre,
    MinecraftBlockTypes.DeepslateRedstoneOre,
    MinecraftBlockTypes.EmeraldOre,
    MinecraftBlockTypes.DeepslateEmeraldOre,
    MinecraftBlockTypes.LapisOre,
    MinecraftBlockTypes.DeepslateLapisOre,
    MinecraftBlockTypes.DiamondOre,
    MinecraftBlockTypes.DeepslateDiamondOre,
    MinecraftBlockTypes.NetherGoldOre,
    MinecraftBlockTypes.QuartzOre,
    MinecraftBlockTypes.Granite,
    MinecraftBlockTypes.Diorite,
    MinecraftBlockTypes.Andesite,
    MinecraftBlockTypes.Tuff,
    MinecraftBlockTypes.Blackstone,
    MinecraftBlockTypes.Basalt,
  ];

  chainDestruction(ev, allowedBlockTypeId, superPickaxe);
});
superPickaxe.register();

const hyperPickaxe = new CustomItemBuilder("hyperPickaxe", () => {
  const itemStack = new ItemStack(MinecraftItemTypes.NetheritePickaxe);
  itemStack.setLore(["右クリックで中断"]);
  return itemStack;
})
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .addEventHandler("playerBreakBlockAfter", (ev) => {
    chainDestruction(ev, null, hyperPickaxe);
  });
hyperPickaxe.register();
