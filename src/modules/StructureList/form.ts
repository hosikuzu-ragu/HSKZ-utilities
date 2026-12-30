import {
  CommandPermissionLevel,
  StructureMirrorAxis,
  StructureRotation,
  system,
} from "@minecraft/server";
import type { Player, StructurePlaceOptions } from "@minecraft/server";
import {
  CustomForm,
  DataDrivenScreenClosedReason,
  MessageBox,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { ButtonData, DropdownItemData, MessageBoxResult } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { Logger, messageBuilder } from "../../utils/logger.ts";
import { StructureService } from "./manager.ts";
import type { StructureEntry, StructureSource } from "./types.ts";

const FORM_PAGE_SIZE = 10;

const SOURCE_VALUES: readonly StructureSource[] = ["world", "pack", "all"];

const ROTATION_VALUES: readonly StructureRotation[] = [
  StructureRotation.None,
  StructureRotation.Rotate90,
  StructureRotation.Rotate180,
  StructureRotation.Rotate270,
];

const ROTATION_ITEMS: DropdownItemData[] = [
  { label: "0 deg (None)", value: 0 },
  { label: "90 deg", value: 1 },
  { label: "180 deg", value: 2 },
  { label: "270 deg", value: 3 },
];

const MIRROR_VALUES: readonly StructureMirrorAxis[] = [
  StructureMirrorAxis.None,
  StructureMirrorAxis.X,
  StructureMirrorAxis.Z,
  StructureMirrorAxis.XZ,
];

const MIRROR_ITEMS: DropdownItemData[] = [
  { label: "None", value: 0 },
  { label: "X", value: 1 },
  { label: "Z", value: 2 },
  { label: "XZ", value: 3 },
];

interface ListUIState {
  source: StructureSource;
  keyword: string;
  page: number;
}

type ListAction =
  | { type: "filter"; source: StructureSource; keyword: string }
  | { type: "page"; page: number }
  | { type: "detail"; entry: StructureEntry }
  | undefined;

const showStructureListForm = async (
  player: Player,
  uiState: ListUIState,
): Promise<ListAction> => {
  if (!player.isValid) return undefined;

  const counts = StructureService.getCounts();
  const entries = StructureService.list(uiState.source, uiState.keyword);
  const totalPages = Math.max(1, Math.ceil(entries.length / FORM_PAGE_SIZE));
  const currentPage = Math.min(Math.max(0, uiState.page), totalPages - 1);
  uiState.page = currentPage;

  const pageEntries = entries.slice(
    currentPage * FORM_PAGE_SIZE,
    (currentPage + 1) * FORM_PAGE_SIZE,
  );

  const form = new CustomForm(player, "Structure List");
  const state: { action: ListAction } = { action: undefined };

  const sourceItems: DropdownItemData[] = [
    { label: `World (${counts.world})`, value: 0 },
    { label: `Pack (${counts.pack})`, value: 1 },
    { label: `All (${counts.all})`, value: 2 },
  ];
  const initialSourceIndex = Math.max(0, SOURCE_VALUES.indexOf(uiState.source));
  const sourceObs = new ObservableNumber(initialSourceIndex, { clientWritable: true });
  const keywordObs = new ObservableString(uiState.keyword, { clientWritable: true });

  const onSourceChange = (value: number) => {
    const nextSource = SOURCE_VALUES[value] ?? "world";
    if (nextSource === uiState.source) return;
    state.action = { type: "filter", source: nextSource, keyword: keywordObs.getData() };
    if (form.isShowing()) {
      form.close();
    }
  };
  const sourceListener = sourceObs.subscribe(onSourceChange);

  form.dropdown("Source", sourceObs, sourceItems);
  form.textField("Filter", keywordObs);
  form.button("Apply Filter", () => {
    const selectedSource = SOURCE_VALUES[sourceObs.getData()] ?? uiState.source;
    state.action = { type: "filter", source: selectedSource, keyword: keywordObs.getData() };
    form.close();
  });

  form.divider();
  const sourceTitle = uiState.source.toUpperCase();
  form.header(`${sourceTitle} - ${entries.length} items (Page ${currentPage + 1}/${totalPages})`);

  if (pageEntries.length === 0) {
    form.label("No structures found.");
  } else {
    for (let i = 0; i < pageEntries.length; i++) {
      if (i > 0) {
        form.divider();
      }
      const entry = pageEntries[i];
      const prefix = uiState.source === "all" ? `[${entry.source}] ` : "";
      form.label(`${prefix}${entry.id}`);
      form.button("Open", () => {
        state.action = { type: "detail", entry };
        form.close();
      });
    }
  }

  if (totalPages > 1) {
    form.divider();
    form.multiButtonRow([
      {
        label: "Prev",
        onClick: () => {
          state.action = { type: "page", page: currentPage - 1 };
          form.close();
        },
        options: { disabled: currentPage <= 0 },
      },
      {
        label: "Next",
        onClick: () => {
          state.action = { type: "page", page: currentPage + 1 };
          form.close();
        },
        options: { disabled: currentPage >= totalPages - 1 },
      },
    ]);
  }

  form.closeButton();

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn("[StructureList] Failed to show list form:", err);
    return undefined;
  } finally {
    sourceObs.unsubscribe(sourceListener);
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return undefined;
  }

  return state.action;
};

const showStructureDetailForm = async (
  player: Player,
  entry: StructureEntry,
): Promise<"back" | "exit"> => {
  if (!player.isValid) return "exit";

  const detail = StructureService.getDetail(entry);
  const sizeLabel = detail.size
    ? `${detail.size.x} x ${detail.size.y} x ${detail.size.z}`
    : "N/A (pack)";

  const xObs = new ObservableString(String(Math.floor(player.location.x)), {
    clientWritable: true,
  });
  const yObs = new ObservableString(String(Math.floor(player.location.y)), {
    clientWritable: true,
  });
  const zObs = new ObservableString(String(Math.floor(player.location.z)), {
    clientWritable: true,
  });
  const rotationObs = new ObservableNumber(0, { clientWritable: true });
  const mirrorObs = new ObservableNumber(0, { clientWritable: true });
  const includeBlocksObs = new ObservableBoolean(true, { clientWritable: true });
  const includeEntitiesObs = new ObservableBoolean(true, { clientWritable: true });
  const integrityObs = new ObservableNumber(100, { clientWritable: true });

  const form = new CustomForm(player, entry.id);
  const state: { action: "place" | "delete" | "back" | undefined } = { action: undefined };

  form.label(`ID: ${detail.id}`);
  form.label(`Source: ${detail.source}`);
  form.label(`Size: ${sizeLabel}`);
  form.divider();
  form.header("Place Options");
  form.textField("X", xObs);
  form.textField("Y", yObs);
  form.textField("Z", zObs);
  form.button("Use Current Pos", () => {
    if (!player.isValid) return;
    xObs.setData(String(Math.floor(player.location.x)));
    yObs.setData(String(Math.floor(player.location.y)));
    zObs.setData(String(Math.floor(player.location.z)));
  });
  form.dropdown("Rotation", rotationObs, ROTATION_ITEMS);
  form.dropdown("Mirror", mirrorObs, MIRROR_ITEMS);
  form.toggle("Include Blocks", includeBlocksObs);
  form.toggle("Include Entities", includeEntitiesObs);
  form.slider("Integrity (%)", integrityObs, 1, 100, { step: 1 });

  form.button("Place", () => {
    state.action = "place";
    form.close();
  });

  if (entry.source === "world") {
    const secondaryButtons: ButtonData[] = [
      {
        label: "Delete",
        onClick: () => {
          state.action = "delete";
          form.close();
        },
      },
      {
        label: "Back",
        onClick: () => {
          state.action = "back";
          form.close();
        },
      },
    ];
    form.multiButtonRow(secondaryButtons);
  } else {
    form.button("Back", () => {
      state.action = "back";
      form.close();
    });
  }

  let closedReason: DataDrivenScreenClosedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn(`[StructureList] Failed to show detail form for "${entry.id}":`, err);
    return "exit";
  }

  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return "exit";
  }

  if (state.action === "place") {
    const parseCoord = (raw: string): number | undefined => {
      const trimmed = raw.trim();
      if (trimmed.length === 0) return undefined;
      const num = Number(trimmed);
      return Number.isFinite(num) ? num : undefined;
    };

    const x = parseCoord(xObs.getData());
    const y = parseCoord(yObs.getData());
    const z = parseCoord(zObs.getData());
    if (x === undefined || y === undefined || z === undefined) {
      player.sendMessage(
        messageBuilder("Coordinates X, Y, Z must be valid numbers.", "StructureList"),
      );
      return "back";
    }

    const rotation = ROTATION_VALUES[rotationObs.getData()] ?? StructureRotation.None;
    const mirror = MIRROR_VALUES[mirrorObs.getData()] ?? StructureMirrorAxis.None;
    const integrity = Math.min(1, Math.max(0.01, integrityObs.getData() / 100));
    const options: StructurePlaceOptions = {
      rotation,
      mirror,
      includeBlocks: includeBlocksObs.getData(),
      includeEntities: includeEntitiesObs.getData(),
      integrity,
    };

    const result = StructureService.placeAtLocation(player, entry.id, { x, y, z }, options);
    if (result.ok) {
      const { x, y, z } = result.location;
      player.sendMessage(
        messageBuilder(`Placed "${entry.id}" at (${x}, ${y}, ${z}).`, "StructureList"),
      );
    } else {
      player.sendMessage(
        messageBuilder(`Failed to place "${entry.id}": ${result.error}`, "StructureList"),
      );
    }
    return "back";
  }

  if (state.action === "delete") {
    await system.waitTicks(1);
    if (!player.isValid) return "exit";

    let confirmRes: MessageBoxResult;
    try {
      confirmRes = await new MessageBox(player, "Delete Structure", {
        showHorizontalButtons: true,
      })
        .body(`Delete "${entry.id}" from this world?`)
        .button1("Delete")
        .button2("Cancel")
        .show();
    } catch (err) {
      Logger.warn(`[StructureList] Failed to show delete confirmation for "${entry.id}":`, err);
      return "exit";
    }

    if (
      confirmRes.closeReason !== DataDrivenScreenClosedReason.UserBusy &&
      confirmRes.selection === 0 &&
      player.isValid
    ) {
      const deleteResult = StructureService.deleteWorldStructure(entry.id);
      if (deleteResult.ok) {
        player.sendMessage(messageBuilder(`Deleted "${entry.id}".`, "StructureList"));
      } else {
        player.sendMessage(
          messageBuilder(`Failed to delete "${entry.id}": ${deleteResult.error}`, "StructureList"),
        );
      }
    }
    return "back";
  }

  return state.action === "back" ? "back" : "exit";
};

export const structureListForm = async (
  player: Player,
  initialSource: StructureSource = "world",
  initialKeyword = "",
): Promise<void> => {
  const uiState: ListUIState = {
    source: initialSource,
    keyword: initialKeyword,
    page: 0,
  };

  while (player.isValid) {
    const action = await showStructureListForm(player, uiState);
    if (!action || !player.isValid) return;

    if (action.type === "filter") {
      uiState.source = action.source;
      uiState.keyword = action.keyword.trim();
      uiState.page = 0;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "page") {
      uiState.page = action.page;
      await system.waitTicks(1);
      continue;
    }

    if (action.type === "detail") {
      await system.waitTicks(1);
      if (!player.isValid) return;
      const result = await showStructureDetailForm(player, action.entry);
      if (result === "exit" || !player.isValid) return;
      await system.waitTicks(1);
    }
  }
};

mainFormManager.register({
  title: "StructureList",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: (player) => structureListForm(player),
  active: true,
});
