import {
  CommandPermissionLevel,
  EntityComponentTypes,
  EquipmentSlot,
  ItemStack,
  Player,
  system,
  world,
} from "@minecraft/server";
import { MinecraftBlockTypes, MinecraftItemTypes } from "@minecraft/vanilla-data";
import type {
  ItemUseBeforeEvent,
  PlayerBreakBlockAfterEvent,
} from "@minecraft/server";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import type { RegisteredCustomItem } from "../../../core/CustomItemManager/index.ts";
import { playerBreakBlockAfter } from "../../../core/customItemEvents.ts";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";
import { vec3utils } from "@hosikuzu/shared/utils/Math";

/**
 * @param ev - プレイヤーがブロックを破壊した後のイベントオブジェクト。
 * @param allowedBlockTypeIds - 連鎖破壊の対象となるブロックIDの配列。 nullを指定すると無制限
 * @param customItem - この機能を発動させるために使用されるべき特定のItemUtilityインスタンス。
 * @param maxDistance - 連鎖して破壊するブロックの最大距離。nullを指定すると無制限
 */
const chainDestruction = (
  ev: PlayerBreakBlockAfterEvent,
  allowedBlockTypeIds: string[] | null,
  customItem: RegisteredCustomItem,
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
  const targets = new Set<string>();
  const firstLocation = ev.block.location;
  let jobId: number;
  let interrupted = false;
  let finished = false;

  const interrupt = (interruptEv: ItemUseBeforeEvent) => {
    if (interrupted || finished) return;
    if (!(interruptEv.source instanceof Player)) return;
    const tempInterrupter = interruptEv.source;
    if (tempInterrupter.id !== ev.player.id) return;
    if (jobId === undefined) return;

    interrupted = true;
    system.clearJob(jobId);
    system.run(() => {
      world.beforeEvents.itemUse.unsubscribe(interrupt);
      if (tempInterrupter.isValid) {
        tempInterrupter.sendMessage(
          messageBuilder("Chain destruction interrupted.", customItem.name),
        );
      }
    });
  };

  jobId = system.runJob(
    (function* () {
      world.beforeEvents.itemUse.subscribe(interrupt);
      try {
        const blockQueue = [ev.block];
        let queueIndex = 0;

        while (queueIndex < blockQueue.length) {
          const block = blockQueue[queueIndex++];
          if (!block || !block.isValid) continue;
          const locationStr = vec3utils.toString(block.location);
          if (targets.has(locationStr)) continue;
          const distance = vec3utils.length(
            vec3utils.sub(block.location, firstLocation),
          );
          if (maxDistance !== null && distance >= maxDistance) continue;

          block.setType(MinecraftBlockTypes.Air);
          targets.add(locationStr);

          for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
              for (let k = -1; k <= 1; k++) {
                if (i === 0 && j === 0 && k === 0) continue;
                const nextBlock = dimension.getBlock(
                  vec3utils.add(block.location, { x: i, y: j, z: k }),
                );
                if (nextBlock?.typeId === blockTypeId) {
                  const nextLocationStr = vec3utils.toString(nextBlock.location);
                  if (!targets.has(nextLocationStr)) {
                    blockQueue.push(nextBlock);
                  }
                }
              }
            }
          }
          yield;
        }
        if (ev.player.isValid) {
          ev.player.sendMessage(
            messageBuilder("Chain destruction finished.", customItem.name),
          );
        }
      } finally {
        finished = true;
        world.beforeEvents.itemUse.unsubscribe(interrupt);
      }
    })(),
  );
};

const superAxe = CustomItemManager.register(
  new CustomItemBuilder("superAxe", () => {
    const itemStack = new ItemStack(MinecraftItemTypes.StoneAxe);
    itemStack.setLore(["Right-click to stop"]);
    return itemStack;
  }).on(playerBreakBlockAfter, (ev) => {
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
  }),
);

const superPickaxe = CustomItemManager.register(
  new CustomItemBuilder("superPickaxe", () => {
    const itemStack = new ItemStack(MinecraftItemTypes.StonePickaxe);
    itemStack.setLore(["Right-click to stop"]);
    return itemStack;
  }).on(playerBreakBlockAfter, (ev) => {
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
  }),
);

const hyperPickaxe = CustomItemManager.register(
  new CustomItemBuilder("hyperPickaxe", () => {
    const itemStack = new ItemStack(MinecraftItemTypes.NetheritePickaxe);
    itemStack.setLore(["Right-click to stop"]);
    return itemStack;
  })
    .setPermissionLevel(CommandPermissionLevel.Admin)
    .on(playerBreakBlockAfter, (ev) => {
      chainDestruction(ev, null, hyperPickaxe);
    }),
);
