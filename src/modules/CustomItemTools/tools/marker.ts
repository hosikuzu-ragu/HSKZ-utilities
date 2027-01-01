import {
  DebugBox,
  debugDrawer,
  DebugLine,
  DebugShape,
} from "@minecraft/debug-utilities";
import {
  ButtonState,
  EntitySwingSource,
  InputButton,
  ItemStack,
  Player,
} from "@minecraft/server";
import type { Dimension, Vector3 } from "@minecraft/server";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";
import { eventManager } from "../../../shared/core/EventManager/beta.ts";
import { CustomItemBuilder } from "../../../core/CustomItemManager/main.ts";
import { messageBuilder } from "../../../shared/utils/Logger/index.ts";
import { vec3utils } from "../../../shared/utils/Math/index.ts";

type MarkerMode = "box" | "line" | "both";

function safeRemove(shape: DebugShape | null): void {
  if (!shape) return;
  try {
    shape.remove();
  } catch {
    // 既に削除済み・期限切れの場合は無視
  }
}

class MarkerData {
  mode: MarkerMode = "both";
  dimensionId: string | null = null;
  boxes: DebugShape[] = [];
  previousLocation: Vector3 | null = null;
  previousBox: DebugShape | null = null;
  lines: DebugShape[] = [];

  setPrevious(dimension: Dimension, location: Vector3): void {
    this.dimensionId = dimension.id;
    this.previousLocation = location;
    const previousBox = new DebugBox({ dimension, ...location });
    previousBox.color = { red: 1, green: 0, blue: 1, alpha: 1 };
    previousBox.scale = 1.01;
    debugDrawer.addShape(previousBox);
    previousBox.timeLeft = 5;
    safeRemove(this.previousBox);
    this.previousBox = previousBox;
  }
}

const cache = new WeakMap<Player, MarkerData>();
const activePlayers = new Set<Player>();

const getData = (player: Player): MarkerData => {
  let data = cache.get(player);
  if (!data) {
    data = new MarkerData();
    cache.set(player, data);
  }
  activePlayers.add(player);
  return data;
};

const clearPlayerShapes = (player: Player): void => {
  const data = cache.get(player);
  activePlayers.delete(player);
  if (!data) return;
  for (const shape of data.boxes) {
    safeRemove(shape);
  }
  for (const shape of data.lines) {
    safeRemove(shape);
  }
  safeRemove(data.previousBox);
  cache.delete(player);
};

eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  clearPlayerShapes(ev.player);
});

const drawBox = (player: Player, location: Vector3): void => {
  const data = getData(player);
  const inlineBox = new DebugBox({ dimension: player.dimension, ...location });
  inlineBox.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 };
  inlineBox.scale = 0.99;
  debugDrawer.addShape(inlineBox);
  data.boxes.push(inlineBox);
  const outlineBox = new DebugBox({ dimension: player.dimension, ...location });
  outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
  outlineBox.scale = 1.01;
  debugDrawer.addShape(outlineBox);
  data.boxes.push(outlineBox);
};

const drawLine = (player: Player, location: Vector3): void => {
  const data = getData(player);
  if (!data.previousLocation || data.dimensionId !== player.dimension.id) {
    data.setPrevious(player.dimension, location);
    return;
  }
  const line = new DebugLine(
    { dimension: player.dimension, ...data.previousLocation },
    { ...location },
  );
  line.color = { red: 1, green: 1, blue: 1, alpha: 1 };
  debugDrawer.addShape(line);
  data.lines.push(line);
  data.setPrevious(player.dimension, location);
};

const marker = new CustomItemBuilder(
  "marker",
  () => new ItemStack(MinecraftItemTypes.RedstoneTorch),
)
  .addEventHandler("playerInteractWithBlockBefore", (ev) => {
    ev.cancel = true;
    if (!ev.isFirstEvent) return;
    const player = ev.player;
    const data = getData(player);
    const location = vec3utils.addScalar(ev.block.location, 0.5);
    if (data.mode === "both") {
      drawBox(player, location);
      drawLine(player, location);
    } else if (data.mode === "box") {
      drawBox(player, location);
    } else if (data.mode === "line") {
      drawLine(player, location);
    }
  })
  .addEventHandler("playerBreakBlockBefore", (ev) => {
    ev.cancel = true;
    const player = ev.player;
    const data = getData(player);
    const location = vec3utils.addScalar(ev.block.location, 0.5);
    data.setPrevious(player.dimension, location);
    if (data.mode === "both" || data.mode === "box") {
      drawBox(player, location);
    }
  })
  .addEventHandler("itemUseBefore", (ev) => {
    ev.cancel = true;
    const player = ev.source;
    if (
      player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed
    ) {
      clearPlayerShapes(player);
      player.sendMessage(messageBuilder("Cleared markers.", "Marker"));
    }
  })
  .addEventHandler("playerSwingStartAfter", (ev) => {
    const player = ev.player;
    if (
      ev.swingSource === EntitySwingSource.Attack &&
      player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed
    ) {
      const data = getData(player);
      const currentMode = data.mode;
      let nextMode: MarkerMode = "both";
      switch (currentMode) {
        case "both":
          nextMode = "box";
          break;
        case "box":
          nextMode = "line";
          break;
        case "line":
          nextMode = "both";
          break;
      }
      data.mode = nextMode;
      player.sendMessage(
        messageBuilder(`${currentMode} => ${nextMode}`, "Marker"),
      );
    }
  });
marker.register();
