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
} from "@minecraft/debug-utilities";
import {
  CustomItemBuilder,
  CustomItemManager,
} from "../../../core/CustomItemManager/index.ts";
import {
  itemUseBefore,
  playerBreakBlockBefore,
  playerInteractWithBlockBefore,
} from "../../../core/customItemEvents.ts";
import { messageBuilder } from "@hosikuzu/shared/utils/Logger";
import { vec3utils } from "@hosikuzu/shared/utils/Math";
import { TwoPointSelectionManager } from "./selectionHelper.ts";

const MAX_HIGHLIGHT_BLOCKS = 256;
const selection = new TwoPointSelectionManager({ posScale: 1.1 });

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
  const data = selection.get(player);
  if (!data.pos1 || !data.pos2) {
    return;
  }
  const apos1 = vec3utils.add(data.pos1, vec3utils.create(0.5, 0.5, 0.5));
  const apos2 = vec3utils.add(data.pos2, vec3utils.create(0.5, 0.5, 0.5));
  const blocksOnLine = getBlocksOnLine(data.pos1, data.pos2);
  player.sendMessage(
    messageBuilder(
      `distance: ${vec3utils.distance(data.pos1, data.pos2)} / blocks: ${blocksOnLine.length}`,
      "Measure",
    ),
  );

  selection.clearExtraShapes(player);

  const line = new DebugLine({ dimension: player.dimension, ...apos1 }, apos2);
  debugDrawer.addShape(line, player.dimension);
  selection.addExtraShape(player, line);

  if (blocksOnLine.length > MAX_HIGHLIGHT_BLOCKS) {
    player.sendMessage(
      messageBuilder(
        `block highlights omitted (>${MAX_HIGHLIGHT_BLOCKS} blocks)`,
        "Measure",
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
    selection.addExtraShape(player, box);

    const outlineBox = new DebugBox(vec3utils.addScalar(location, 0.5));
    outlineBox.scale = 1.006;
    outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
    debugDrawer.addShape(outlineBox, player.dimension);
    selection.addExtraShape(player, outlineBox);
  }
};

const measure = new CustomItemBuilder(
  "measure",
  () => new ItemStack(MinecraftItemTypes.IronChain),
)
  .on(playerBreakBlockBefore, (ev) => {
    ev.cancel = true;
    selection.setPos1(ev.player, ev.block.location);
    measureAndRendering(ev.player);
  })
  .on(playerInteractWithBlockBefore, (ev) => {
    ev.cancel = true;
    if (!ev.isFirstEvent) return;
    selection.setPos2(ev.player, ev.block.location);
    measureAndRendering(ev.player);
  })
  .on(itemUseBefore, (ev) => {
    ev.cancel = true;
    const player = ev.source;
    if (
      player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed
    ) {
      selection.clearAll(player);
      player.sendMessage(messageBuilder("Cleared measurement.", "Measure"));
    }
  });
CustomItemManager.register(measure);
