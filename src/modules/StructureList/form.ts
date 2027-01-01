import {
  CommandPermissionLevel,
  StructureMirrorAxis,
  StructureRotation,
} from "@minecraft/server";
import type { Player, StructurePlaceOptions } from "@minecraft/server";
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import {
  addPaginationRow,
  addTwoButtonRow,
  confirmDialog,
  indentLabel,
  paginate,
  parseFiniteNumber,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { StructureListManager } from "./manager.ts";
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

  const counts = StructureListManager.getCounts();
  const entries = StructureListManager.list(uiState.source, uiState.keyword);
  const paged = paginate(entries, uiState.page, FORM_PAGE_SIZE);
  uiState.page = paged.page;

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

  const sourceListener = sourceObs.subscribe((value) => {
    const nextSource = SOURCE_VALUES[value] ?? "world";
    if (nextSource === uiState.source) return;
    state.action = { type: "filter", source: nextSource, keyword: keywordObs.getData() };
    if (form.isShowing()) {
      form.close();
    }
  });

  form.dropdown("Source", sourceObs, sourceItems);
  form.textField("Filter", keywordObs);
  form.button("Apply Filter", () => {
    const selectedSource = SOURCE_VALUES[sourceObs.getData()] ?? uiState.source;
    state.action = { type: "filter", source: selectedSource, keyword: keywordObs.getData() };
    form.close();
  });

  form.divider();
  const sourceTitle = uiState.source.toUpperCase();
  form.header(`${sourceTitle} - ${paged.totalItems} items (Page ${paged.page + 1}/${paged.totalPages})`);

  if (paged.pageItems.length === 0) {
    form.label(indentLabel("No structures found."));
  } else {
    for (let i = 0; i < paged.pageItems.length; i++) {
      if (i > 0) {
        form.divider();
      }
      const entry = paged.pageItems[i];
      const prefix = uiState.source === "all" ? `[${entry.source}] ` : "";
      form.label(indentLabel(`${prefix}${entry.id}`));
      form.button("Open", () => {
        state.action = { type: "detail", entry };
        form.close();
      });
    }
  }

  addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
    state.action = { type: "page", page: nextPage };
  });

  form.closeButton();

  const closedReason = await showCustomForm(player, form, "StructureList", () => {
    sourceObs.unsubscribe(sourceListener);
  });
  if (closedReason === undefined) return undefined;
  return state.action;
};

const showStructureDetailForm = async (
  player: Player,
  entry: StructureEntry,
): Promise<"back" | "exit"> => {
  if (!player.isValid) return "exit";

  const detail = StructureListManager.getDetail(entry);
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

  form.label(indentLabel(`ID: ${detail.id}`));
  form.label(indentLabel(`Source: ${detail.source}`));
  form.label(indentLabel(`Size: ${sizeLabel}`));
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
    addTwoButtonRow(
      form,
      "Delete",
      () => {
        state.action = "delete";
      },
      "Back",
      () => {
        state.action = "back";
      },
    );
  } else {
    form.button("Back", () => {
      state.action = "back";
      form.close();
    });
  }

  const closedReason = await showCustomForm(player, form, "StructureList");
  if (closedReason === undefined) return "exit";

  if (state.action === "place") {
    const x = parseFiniteNumber(xObs.getData());
    const y = parseFiniteNumber(yObs.getData());
    const z = parseFiniteNumber(zObs.getData());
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

    const result = StructureListManager.placeAtLocation(player, entry.id, { x, y, z }, options);
    if (result.ok) {
      const { x: px, y: py, z: pz } = result.location;
      player.sendMessage(
        messageBuilder(`Placed "${entry.id}" at (${px}, ${py}, ${pz}).`, "StructureList"),
      );
    } else {
      player.sendMessage(
        messageBuilder(`Failed to place "${entry.id}": ${result.error}`, "StructureList"),
      );
    }
    return "back";
  }

  if (state.action === "delete") {
    if (!(await waitNextFormTick(player))) return "exit";

    const confirmed = await confirmDialog(player, {
      title: "Delete Structure",
      body: `Delete "${entry.id}" from this world?`,
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      logTag: "StructureList",
    });

    if (confirmed && player.isValid) {
      const deleteResult = StructureListManager.deleteWorldStructure(entry.id);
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
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "page") {
      uiState.page = action.page;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (action.type === "detail") {
      if (!(await waitNextFormTick(player))) return;
      const result = await showStructureDetailForm(player, action.entry);
      if (result === "exit" || !player.isValid) return;
      if (!(await waitNextFormTick(player))) return;
    }
  }
};

mainFormManager.register({
  title: "Structure List",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: (player) => structureListForm(player),
  active: true,
  category: "admin",
  order: 20,
});
