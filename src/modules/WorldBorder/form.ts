import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
} from "@minecraft/server-ui";
import type { DropdownItemData } from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import {
  addTwoButtonRow,
  indentLabel,
  parseFiniteNumber,
  showCustomForm,
} from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import {
  MAX_HARD_MARGIN,
  MAX_RADIUS,
  MIN_HARD_MARGIN,
  MIN_RADIUS,
} from "./config.ts";
import { WorldBorderStorage } from "./storage.ts";
import type { WorldBorderShape } from "./types.ts";

const SHAPE_VALUES: readonly WorldBorderShape[] = ["circle", "square"];
const SHAPE_ITEMS: DropdownItemData[] = [
  { label: "Circle", value: 0 },
  { label: "Square", value: 1 },
];

export const worldBorderForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  const current = WorldBorderStorage.get();
  const enabledObs = new ObservableBoolean(current.enabled, { clientWritable: true });
  const shapeObs = new ObservableNumber(
    Math.max(0, SHAPE_VALUES.indexOf(current.shape)),
    { clientWritable: true },
  );
  const exemptAdminsObs = new ObservableBoolean(current.exemptAdmins, {
    clientWritable: true,
  });
  const centerXObs = new ObservableString(String(current.centerX), {
    clientWritable: true,
  });
  const centerZObs = new ObservableString(String(current.centerZ), {
    clientWritable: true,
  });
  const radiusObs = new ObservableString(String(current.radius), {
    clientWritable: true,
  });
  const hardMarginObs = new ObservableString(String(current.hardMargin), {
    clientWritable: true,
  });

  const form = new CustomForm(player, "World Border");
  const state: { action: "save" | "reset" | undefined } = { action: undefined };

  form.header("Status");
  form.toggle("Enabled", enabledObs);
  form.dropdown("Shape", shapeObs, SHAPE_ITEMS);
  form.toggle("Exempt Admins", exemptAdminsObs);

  form.divider();
  form.header("Center");
  form.textField("Center X", centerXObs);
  form.textField("Center Z", centerZObs);
  form.button("Use Current Center", () => {
    if (!player.isValid) return;
    centerXObs.setData(String(Math.round(player.location.x)));
    centerZObs.setData(String(Math.round(player.location.z)));
  });

  form.divider();
  form.header("Bounds");
  form.textField(`Radius (${MIN_RADIUS}-${MAX_RADIUS})`, radiusObs);
  form.textField(
    `Teleport Margin (${MIN_HARD_MARGIN}-${MAX_HARD_MARGIN})`,
    hardMarginObs,
  );
  form.label(
    indentLabel(
      "Players outside the radius are pushed back; beyond the margin they are teleported inside.",
    ),
  );

  addTwoButtonRow(
    form,
    "Save",
    () => {
      state.action = "save";
    },
    "Reset",
    () => {
      state.action = "reset";
    },
  );
  form.closeButton();

  const closedReason = await showCustomForm(player, form, "WorldBorder");
  if (closedReason === undefined) return;

  if (state.action === "reset") {
    WorldBorderStorage.reset();
    player.sendMessage(
      messageBuilder("World border settings reset to defaults.", "WorldBorder"),
    );
    return;
  }

  if (state.action !== "save") return;

  const centerX = parseFiniteNumber(centerXObs.getData());
  const centerZ = parseFiniteNumber(centerZObs.getData());
  const radius = parseFiniteNumber(radiusObs.getData());
  const hardMargin = parseFiniteNumber(hardMarginObs.getData());

  if (
    centerX === undefined ||
    centerZ === undefined ||
    radius === undefined ||
    hardMargin === undefined
  ) {
    player.sendMessage(
      messageBuilder("Invalid number input. Settings were not saved.", "WorldBorder"),
    );
    return;
  }

  const shapeIndex = Math.round(shapeObs.getData());
  const shape: WorldBorderShape = SHAPE_VALUES[shapeIndex] ?? "circle";

  const saved = WorldBorderStorage.set({
    enabled: enabledObs.getData(),
    shape,
    centerX,
    centerZ,
    radius,
    hardMargin,
    exemptAdmins: exemptAdminsObs.getData(),
  });

  player.sendMessage(
    messageBuilder(
      `Saved (${saved.enabled ? "ON" : "OFF"}, ${saved.shape}, center ${saved.centerX},${saved.centerZ}, r=${saved.radius}, margin=${saved.hardMargin}).`,
      "WorldBorder",
    ),
  );
};

mainFormManager.register({
  title: "World Border",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: worldBorderForm,
  active: true,
  category: "admin",
  order: 50,
});
