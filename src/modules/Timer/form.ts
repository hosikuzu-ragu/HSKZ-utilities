import { CommandPermissionLevel } from "@minecraft/server";
import type { Player } from "@minecraft/server";
import {
  CustomForm,
  ObservableBoolean,
  ObservableString,
} from "@minecraft/server-ui";
import { mainFormManager } from "../../core/MainForm/main.ts";
import {
  addTwoButtonRow,
  indentLabel,
  parseFiniteNumber,
  showCustomForm,
  waitNextFormTick,
} from "../../utils/FormUI/main.ts";
import { messageBuilder } from "../../shared/utils/Logger/index.ts";
import { TimerManager } from "./manager.ts";

type TimerAction =
  | "toggleRun"
  | "reset"
  | "refresh"
  | "startCountdown"
  | "startStopwatch"
  | undefined;

export const timerForm = async (player: Player): Promise<void> => {
  if (!player.isValid) return;

  while (player.isValid) {
    const snap = TimerManager.getSnapshot();
    const labelObs = new ObservableString(snap.active ? snap.label : "Timer", {
      clientWritable: true,
    });
    const minutesObs = new ObservableString("5", { clientWritable: true });
    const secondsObs = new ObservableString("0", { clientWritable: true });
    const actionBarObs = new ObservableBoolean(snap.showActionBar, {
      clientWritable: true,
    });

    const form = new CustomForm(player, "Timer");
    const state: { action: TimerAction } = { action: undefined };

    const statusText = snap.running
      ? "Running"
      : snap.active
        ? "Paused / Finished"
        : "Idle";
    const modeText = snap.mode === "countdown" ? "Countdown" : "Stopwatch";

    form.header("Status");
    form.label(
      indentLabel(
        `State: ${statusText}\nMode: ${modeText}\nLabel: ${snap.label}\nTime: ${snap.displayText}`,
      ),
    );

    if (snap.active) {
      addTwoButtonRow(
        form,
        snap.running ? "Pause" : "Resume",
        () => {
          state.action = "toggleRun";
        },
        "Reset",
        () => {
          state.action = "reset";
        },
      );
    }

    form.button("Refresh", () => {
      state.action = "refresh";
      form.close();
    });

    form.divider();
    form.header("Start New");
    form.textField("Label", labelObs);
    form.textField("Minutes (Countdown)", minutesObs);
    form.textField("Seconds (Countdown)", secondsObs);
    form.toggle("Show Action Bar", actionBarObs);

    addTwoButtonRow(
      form,
      "Countdown",
      () => {
        state.action = "startCountdown";
      },
      "Stopwatch",
      () => {
        state.action = "startStopwatch";
      },
    );

    form.closeButton();

    const closedReason = await showCustomForm(player, form, "Timer");
    if (closedReason === undefined || !state.action) return;

    if (state.action === "toggleRun") {
      if (snap.running) {
        TimerManager.pause();
        player.sendMessage(messageBuilder("Timer paused.", "Timer"));
      } else if (TimerManager.resume()) {
        player.sendMessage(messageBuilder("Timer resumed.", "Timer"));
      } else {
        player.sendMessage(messageBuilder("Cannot resume a finished countdown.", "Timer"));
      }
    } else if (state.action === "reset") {
      TimerManager.reset();
      player.sendMessage(messageBuilder("Timer reset.", "Timer"));
    } else if (state.action === "startStopwatch") {
      TimerManager.startStopwatch(labelObs.getData(), actionBarObs.getData());
      player.sendMessage(
        messageBuilder(`Stopwatch "${TimerManager.getSnapshot().label}" started.`, "Timer"),
      );
    } else if (state.action === "startCountdown") {
      const minutes = parseFiniteNumber(minutesObs.getData());
      const seconds = parseFiniteNumber(secondsObs.getData());
      if (minutes === undefined || seconds === undefined || minutes < 0 || seconds < 0) {
        player.sendMessage(
          messageBuilder("Invalid minutes or seconds value.", "Timer"),
        );
      } else {
        const totalMs = Math.round((minutes * 60 + seconds) * 1000);
        if (totalMs < 1000) {
          player.sendMessage(
            messageBuilder("Countdown duration must be at least 1 second.", "Timer"),
          );
        } else {
          TimerManager.startCountdown(
            totalMs,
            labelObs.getData(),
            actionBarObs.getData(),
          );
          const next = TimerManager.getSnapshot();
          player.sendMessage(
            messageBuilder(
              `Countdown "${next.label}" started (${next.displayText}).`,
              "Timer",
            ),
          );
        }
      }
    }

    if (!(await waitNextFormTick(player))) return;
  }
};

mainFormManager.register({
  title: "Timer",
  requiredPermissionLevel: CommandPermissionLevel.Admin,
  callback: timerForm,
  active: true,
  category: "admin",
  order: 80,
});
