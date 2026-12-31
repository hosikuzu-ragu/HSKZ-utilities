import { CommandPermissionLevel, GameMode, Player, world } from "@minecraft/server";
import { CustomForm } from "@minecraft/server-ui";
import {
  addPaginationRow,
  indentLabel,
  paginate,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { mainFormManager } from "../../core/MainForm/main.ts";
import { SpectatingManager } from "./manager.ts";

const PAGE_SIZE = 10;

type SpectatingAction =
  | { type: "unbind" }
  | { type: "bind"; target: Player }
  | { type: "page"; page: number }
  | undefined;

export const spectatingForm = async (player: Player): Promise<void> => {
  let page = 0;

  while (player.isValid) {
    const current = SpectatingManager.getSpectatingState(player);
    const players = world
      .getPlayers({ excludeGameModes: [GameMode.Spectator] })
      .filter((p) => p !== player && p.isValid)
      .sort((a, b) => a.name.localeCompare(b.name));

    const paged = paginate(players, page, PAGE_SIZE);
    page = paged.page;

    const form = new CustomForm(player, "Spectating");
    const state: { action: SpectatingAction } = { action: undefined };

    form.label(
      indentLabel(
        current && current.target.isValid
          ? `Target: ${current.target.name}`
          : "Not spectating",
      ),
    );
    form.button("Unbind", () => {
      state.action = { type: "unbind" };
      form.close();
    });

    form.divider();
    form.header(`${paged.totalItems} players (Page ${paged.page + 1}/${paged.totalPages})`);

    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No available players."));
    } else {
      for (const target of paged.pageItems) {
        form.button(target.name, () => {
          state.action = { type: "bind", target };
          form.close();
        });
      }
    }

    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state.action = { type: "page", page: nextPage };
    });

    form.closeButton();

    const closedReason = await showCustomForm(player, form, "Spectating");
    if (closedReason === undefined || !state.action) return;

    if (state.action.type === "page") {
      page = state.action.page;
      if (!(await waitNextFormTick(player))) return;
      continue;
    }

    if (state.action.type === "unbind") {
      SpectatingManager.setSpectatingState(player);
      return;
    }

    const target = state.action.target;
    if (!target.isValid) {
      if (!(await waitNextFormTick(player))) return;
      continue;
    }
    SpectatingManager.setSpectatingState(player, target);
    return;
  }
};

mainFormManager.register({
  title: "Spectating",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: spectatingForm,
  active: true,
  category: "admin",
  order: 30,
});
