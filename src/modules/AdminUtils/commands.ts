import {
  CommandPermissionLevel,
  Entity,
  EntityComponentTypes,
  ItemStack,
  Player,
  system,
  world,
} from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
} from "../../shared/core/CustomCommandManager/index.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";

const MIN_GIVE_AMOUNT = 1;
const MAX_GIVE_AMOUNT = 2304;

function isVector3(value: unknown): value is Vector3 {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.x === "number" &&
    typeof v.y === "number" &&
    typeof v.z === "number" &&
    Number.isFinite(v.x) &&
    Number.isFinite(v.y) &&
    Number.isFinite(v.z)
  );
}

const dimtpCommand = new CustomCommandBuilder()
  .setName("dimtp")
  .setDescription("Teleport entities to coordinates in a specified dimension")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .entitySelector("targets")
  .location("destination")
  .enum("dimtpdimension", ["overworld", "nether", "the_end"], true)
  .handler((origin, rawTargets, rawDestination, rawDimension) => {
    const targets = Array.isArray(rawTargets)
      ? rawTargets.filter((e): e is Entity => e instanceof Entity)
      : [];
    if (targets.length === 0) {
      return CustomCommandBuilder.failure("No valid target entities found.");
    }
    if (!isVector3(rawDestination)) {
      return CustomCommandBuilder.failure("Invalid destination coordinates.");
    }

    const dimensionId =
      typeof rawDimension === "string"
        ? rawDimension
        : origin.sourceEntity?.dimension.id ?? "minecraft:overworld";

    const destination: Vector3 = {
      x: rawDestination.x,
      y: rawDestination.y,
      z: rawDestination.z,
    };
    const sender = origin.sourceEntity instanceof Player ? origin.sourceEntity : undefined;

    system.run(() => {
      let targetDimension;
      try {
        targetDimension = world.getDimension(dimensionId);
      } catch {
        sender?.sendMessage(
          messageBuilder(`Unknown dimension: ${dimensionId}`, "AdminUtils"),
        );
        return;
      }

      let moved = 0;
      for (const entity of targets) {
        if (!entity.isValid) continue;
        try {
          entity.teleport(destination, {
            dimension: targetDimension,
            forceProvidedPositionOnDimensionChange: true,
          });
          moved++;
        } catch {
          // 個別エンティティのTP失敗は無視
        }
      }

      sender?.sendMessage(
        messageBuilder(
          `Teleported ${moved}/${targets.length} entity(ies) to ${targetDimension.id} (${destination.x.toFixed(1)}, ${destination.y.toFixed(1)}, ${destination.z.toFixed(1)}).`,
          "AdminUtils",
        ),
      );
    });

    return CustomCommandBuilder.success();
  });

const giveidCommand = new CustomCommandBuilder()
  .setName("giveid")
  .setDescription("Give an item by string ID to target players")
  .setPermissionLevel(CommandPermissionLevel.Admin)
  .playerSelector("targets")
  .string("itemid")
  .integer("amount", true)
  .handler((origin, rawTargets, rawItemId, rawAmount) => {
    const targets = Array.isArray(rawTargets)
      ? rawTargets.filter((p): p is Player => p instanceof Player)
      : [];
    if (targets.length === 0) {
      return CustomCommandBuilder.failure("No valid target players found.");
    }

    const itemId = typeof rawItemId === "string" ? rawItemId.trim() : "";
    if (itemId.length === 0) {
      return CustomCommandBuilder.failure("Item ID is required.");
    }

    const amount = rawAmount === undefined ? 1 : Number(rawAmount);
    if (
      !Number.isInteger(amount) ||
      amount < MIN_GIVE_AMOUNT ||
      amount > MAX_GIVE_AMOUNT
    ) {
      return CustomCommandBuilder.failure(
        `Amount must be an integer between ${MIN_GIVE_AMOUNT} and ${MAX_GIVE_AMOUNT}.`,
      );
    }

    const sender = origin.sourceEntity instanceof Player ? origin.sourceEntity : undefined;

    system.run(() => {
      let probeStack: ItemStack;
      try {
        probeStack = new ItemStack(itemId, 1);
      } catch {
        sender?.sendMessage(
          messageBuilder(`Invalid item ID: "${itemId}".`, "AdminUtils"),
        );
        return;
      }

      const maxStack = Math.max(1, probeStack.maxAmount);
      let playersGiven = 0;
      let totalFailed = 0;

      for (const target of targets) {
        if (!target.isValid) continue;
        const container = target.getComponent(EntityComponentTypes.Inventory)?.container;
        if (!container) continue;

        let remaining = amount;
        while (remaining > 0) {
          const stackCount = Math.min(remaining, maxStack);
          const stack = new ItemStack(itemId, stackCount);
          const leftover = container.addItem(stack);
          if (leftover) {
            totalFailed += leftover.amount;
          }
          remaining -= stackCount;
        }
        playersGiven++;
      }

      const overflowNote =
        totalFailed > 0 ? ` (${totalFailed} could not fit)` : "";
      sender?.sendMessage(
        messageBuilder(
          `Gave ${amount}x ${itemId} to ${playersGiven} player(s)${overflowNote}.`,
          "AdminUtils",
        ),
      );
    });

    return CustomCommandBuilder.success();
  });

CustomCommandManager.registerAll(dimtpCommand, giveidCommand);
