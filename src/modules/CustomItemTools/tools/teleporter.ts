import {
  ItemStack,
  Player,
  system,
} from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import { itemUseBefore } from "../../../core/customItemEvents.ts";
import { vec3utils } from "@hosikuzu/shared/utils/Math";

const MAX_DISTANCE = 200;

const unstuck = (player: Player): void => {
  if (!player.isValid) return;
  try {
    const topBlock = player.dimension.getBlockAbove(player.location, {
      maxDistance: 1,
    });
    const bottomBlock = player.dimension.getBlock(player.location);

    if (topBlock?.isSolid) {
      player.teleport(
        vec3utils.add(
          player.location,
          vec3utils.multiplyScalar(vec3utils.UP, 2),
        ),
      );
      return;
    } else if (bottomBlock?.isSolid) {
      player.teleport(vec3utils.add(player.location, vec3utils.UP));
      return;
    }
  } catch {
    return;
  }
};

const teleporter = new CustomItemBuilder(
  "teleporter",
  () => new ItemStack(MinecraftItemTypes.Compass),
).on(itemUseBefore, (ev) => {
  ev.cancel = true;
  const player = ev.source;

  system.run(() => {
    if (!player.isValid) return;

    const headLocation = player.getHeadLocation();
    const viewDirection = player.getViewDirection();
    let destination = vec3utils.add(
      headLocation,
      vec3utils.multiplyScalar(viewDirection, MAX_DISTANCE),
    );

    try {
      const hit = player.getBlockFromViewDirection({
        maxDistance: MAX_DISTANCE,
      });
      if (hit?.block) {
        const hitLocation = vec3utils.add(hit.block.location, hit.faceLocation);
        const distance = vec3utils.distance(headLocation, hitLocation);
        const travelDistance = Math.max(0, distance - 1.0);
        destination = vec3utils.add(
          headLocation,
          vec3utils.multiplyScalar(viewDirection, travelDistance),
        );
      }
    } catch {
      return;
    }

    try {
      player.teleport(destination, {
        dimension: player.dimension,
        checkForBlocks: true,
      });
    } catch {
      return;
    }

    system.run(() => {
      unstuck(player);
    });
  });
});
CustomItemManager.register(teleporter);
