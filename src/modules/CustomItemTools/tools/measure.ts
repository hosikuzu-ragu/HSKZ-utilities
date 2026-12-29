import {
  ButtonState,
  InputButton,
  ItemStack,
  Player,
} from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import {
  DebugBox,
  debugDrawer,
  DebugLine,
  DebugShape,
} from "@minecraft/debug-utilities";
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import { messageBuilder } from "../../../utils/logger.ts";
import { vec3utils } from "../../../utils/Math/vec3utils.ts";

const MAX_HIGHLIGHT_BLOCKS = 256;

class CacheData {
  dimensionId: string | null = null;
  pos1: Vector3 | null = null;
  pos2: Vector3 | null = null;
  pos1Shape: DebugShape | null = null;
  pos2Shape: DebugShape | null = null;
  lineShape: DebugShape | null = null;
  boxes: DebugShape[] = [];
}

const cache = new WeakMap<Player, CacheData>();

const getData = (player: Player): CacheData => {
  let data = cache.get(player);
  if (!data) {
    data = new CacheData();
    cache.set(player, data);
  }
  return data;
};

const clearHighlights = (data: CacheData): void => {
  if (data.lineShape) {
    debugDrawer.removeShape(data.lineShape);
    data.lineShape = null;
  }
  data.boxes.forEach((shape) => {
    shape.remove();
  });
  data.boxes = [];
};

const resetIfDimensionChanged = (data: CacheData, dimensionId: string): void => {
  if (data.dimensionId === null || data.dimensionId === dimensionId) {
    data.dimensionId = dimensionId;
    return;
  }
  if (data.pos1Shape) data.pos1Shape.remove();
  if (data.pos2Shape) data.pos2Shape.remove();
  clearHighlights(data);
  data.pos1 = null;
  data.pos2 = null;
  data.pos1Shape = null;
  data.pos2Shape = null;
  data.dimensionId = dimensionId;
};

const getBlocksOnLine = (pos1: Vector3, pos2: Vector3): Vector3[] => {
  const start = { x: pos1.x + 0.5, y: pos1.y + 0.5, z: pos1.z + 0.5 };
  const end = { x: pos2.x + 0.5, y: pos2.y + 0.5, z: pos2.z + 0.5 };

  const d = {
    x: end.x - start.x,
    y: end.y - start.y,
    z: end.z - start.z,
  };
  const step = {
    x: Math.sign(d.x),
    y: Math.sign(d.y),
    z: Math.sign(d.z),
  };

  const cell = {
    x: Math.floor(start.x),
    y: Math.floor(start.y),
    z: Math.floor(start.z),
  };
  const endCell = {
    x: Math.floor(end.x),
    y: Math.floor(end.y),
    z: Math.floor(end.z),
  };

  const deltaT = {
    x: d.x === 0 ? Infinity : Math.abs(1 / d.x),
    y: d.y === 0 ? Infinity : Math.abs(1 / d.y),
    z: d.z === 0 ? Infinity : Math.abs(1 / d.z),
  };

  const maxT = {
    x:
      d.x === 0
        ? Infinity
        : deltaT.x * (step.x > 0 ? 1 - (start.x - cell.x) : start.x - cell.x),
    y:
      d.y === 0
        ? Infinity
        : deltaT.y * (step.y > 0 ? 1 - (start.y - cell.y) : start.y - cell.y),
    z:
      d.z === 0
        ? Infinity
        : deltaT.z * (step.z > 0 ? 1 - (start.z - cell.z) : start.z - cell.z),
  };

  const found = new Map<string, Vector3>();
  const add = (p: Vector3) => found.set(`${p.x},${p.y},${p.z}`, { ...p });
  add(cell);

  while (cell.x !== endCell.x || cell.y !== endCell.y || cell.z !== endCell.z) {
    const nextT = Math.min(maxT.x, maxT.y, maxT.z);
    const eps = 1e-10;

    const axes = (["x", "y", "z"] as const).filter(
      (axis) => Math.abs(maxT[axis] - nextT) < eps,
    );

    // 同時に越える軸の全組み合わせを追加
    for (let mask = 1; mask < 1 << axes.length; mask++) {
      const touched = { ...cell };
      for (let i = 0; i < axes.length; i++) {
        if (mask & (1 << i)) {
          const axis = axes[i];
          touched[axis] += step[axis];
        }
      }
      add(touched);
    }

    // 線が次に進むセルへ移動
    for (const axis of axes) {
      cell[axis] += step[axis];
      maxT[axis] += deltaT[axis];
    }
  }

  return [...found.values()];
};

const measureAndRendering = (player: Player): void => {
  const data = getData(player);
  if (!data.pos1 || !data.pos2) {
    return;
  }
  const apos1 = vec3utils.add(data.pos1, vec3utils.create(0.5, 0.5, 0.5));
  const apos2 = vec3utils.add(data.pos2, vec3utils.create(0.5, 0.5, 0.5));
  const blocksOnLine = getBlocksOnLine(data.pos1, data.pos2);
  player.sendMessage(
    messageBuilder(
      `distance: ${vec3utils.distance(data.pos1, data.pos2)} / blocks: ${blocksOnLine.length}`,
      "measure",
    ),
  );

  clearHighlights(data);

  const line = new DebugLine({ dimension: player.dimension, ...apos1 }, apos2);
  debugDrawer.addShape(line, player.dimension);
  data.lineShape = line;

  if (blocksOnLine.length > MAX_HIGHLIGHT_BLOCKS) {
    player.sendMessage(
      messageBuilder(
        `block highlights omitted (>${MAX_HIGHLIGHT_BLOCKS} blocks)`,
        "measure",
      ),
    );
    return;
  }

  for (const location of blocksOnLine) {
    const block = player.dimension.getBlock(location);
    if (!block) continue;

    const box = new DebugBox(vec3utils.addScalar(location, 0.5));
    box.scale = 1.001;
    box.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 };
    debugDrawer.addShape(box, player.dimension);
    data.boxes.push(box);
    const outlineBox = new DebugBox(vec3utils.addScalar(location, 0.5));
    outlineBox.scale = 1.006;
    outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
    debugDrawer.addShape(outlineBox, player.dimension);
    data.boxes.push(outlineBox);
  }
};

const measure = new CustomItemBuilder(
  "measure",
  () => new ItemStack(MinecraftItemTypes.IronChain),
)
  .addEventHandler("playerBreakBlockBefore", (ev) => {
    ev.cancel = true;
    const player = ev.player;
    const data = getData(player);
    resetIfDimensionChanged(data, player.dimension.id);
    const pos1loc = ev.block.location;
    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos1loc, 0.5),
    });
    box.color = { red: 0, green: 1, blue: 0, alpha: 1 };
    box.scale = 1.1;
    if (data.pos1Shape) data.pos1Shape.remove();
    debugDrawer.addShape(box, player.dimension);
    data.pos1 = pos1loc;
    data.pos1Shape = box;
    measureAndRendering(player);
  })
  .addEventHandler("playerInteractWithBlockBefore", (ev) => {
    ev.cancel = true;
    if (!ev.isFirstEvent) return;
    const player = ev.player;
    const data = getData(player);
    resetIfDimensionChanged(data, player.dimension.id);
    const pos2loc = ev.block.location;
    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos2loc, 0.5),
    });
    box.color = { red: 1, green: 0, blue: 0, alpha: 1 };
    box.scale = 1.1;
    if (data.pos2Shape) data.pos2Shape.remove();
    debugDrawer.addShape(box, player.dimension);
    data.pos2 = pos2loc;
    data.pos2Shape = box;
    measureAndRendering(player);
  })
  .addEventHandler("itemUseBefore", (ev) => {
    ev.cancel = true;
    const player = ev.source;
    const data = getData(player);
    if (
      player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed
    ) {
      const shapes = [
        data.pos1Shape,
        data.pos2Shape,
        data.lineShape,
        ...data.boxes,
      ];
      shapes.forEach((shape) => {
        if (shape) shape.remove();
      });
      cache.delete(player);
      player.sendMessage(messageBuilder("deleted", "measure"));
    }
  });
measure.register();
