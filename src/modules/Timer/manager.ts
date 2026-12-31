import type { TimerSnapshot, TimerState, TimerTickResult } from "./types.ts";

const DEFAULT_LABEL = "Timer";

function createInitialState(): TimerState {
  return {
    mode: "countdown",
    running: false,
    elapsedMs: 0,
    durationMs: 0,
    lastUpdatedMs: 0,
    label: DEFAULT_LABEL,
    showActionBar: true,
  };
}

let state: TimerState = createInitialState();

function normalizeLabel(raw: string): string {
  const trimmed = raw.trim().replace(/[\r\n]+/g, " ");
  return trimmed.length > 0 ? trimmed.slice(0, 40) : DEFAULT_LABEL;
}

function getEffectiveElapsedMs(now: number): number {
  if (!state.running) return state.elapsedMs;
  const elapsed = state.elapsedMs + Math.max(0, now - state.lastUpdatedMs);
  if (state.mode === "countdown") {
    return Math.min(elapsed, state.durationMs);
  }
  return elapsed;
}

function getDisplayMs(elapsedMs: number): number {
  if (state.mode === "countdown") {
    return Math.max(0, state.durationMs - elapsedMs);
  }
  return elapsedMs;
}

export const TimerManager = {
  formatMs(ms: number): string {
    const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const mm = String(minutes).padStart(2, "0");
    const ss = String(seconds).padStart(2, "0");
    if (hours > 0) {
      return `${hours}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
  },

  isRunning(): boolean {
    return state.running;
  },

  getSnapshot(): TimerSnapshot {
    const elapsedMs = getEffectiveElapsedMs(Date.now());
    const displayMs = getDisplayMs(elapsedMs);
    const active = state.running || state.elapsedMs > 0 || state.durationMs > 0;
    return {
      mode: state.mode,
      running: state.running,
      active,
      label: state.label,
      showActionBar: state.showActionBar,
      elapsedMs,
      durationMs: state.durationMs,
      displayMs,
      displayText: this.formatMs(displayMs),
    };
  },

  startCountdown(durationMs: number, label: string, showActionBar: boolean): void {
    const safeDuration = Math.max(1000, Math.round(durationMs));
    state = {
      mode: "countdown",
      running: true,
      elapsedMs: 0,
      durationMs: safeDuration,
      lastUpdatedMs: Date.now(),
      label: normalizeLabel(label),
      showActionBar,
    };
  },

  startStopwatch(label: string, showActionBar: boolean): void {
    state = {
      mode: "stopwatch",
      running: true,
      elapsedMs: 0,
      durationMs: 0,
      lastUpdatedMs: Date.now(),
      label: normalizeLabel(label),
      showActionBar,
    };
  },

  pause(): boolean {
    if (!state.running) return false;
    state.elapsedMs = getEffectiveElapsedMs(Date.now());
    state.running = false;
    return true;
  },

  resume(): boolean {
    if (state.running) return false;
    if (state.mode === "countdown" && state.durationMs <= state.elapsedMs) {
      return false;
    }
    state.lastUpdatedMs = Date.now();
    state.running = true;
    return true;
  },

  reset(): void {
    state = createInitialState();
  },

  tick(): TimerTickResult | undefined {
    if (!state.running) return undefined;
    const now = Date.now();
    state.elapsedMs = getEffectiveElapsedMs(now);
    state.lastUpdatedMs = now;

    if (state.mode === "countdown" && state.elapsedMs >= state.durationMs) {
      state.running = false;
      return {
        finished: true,
        label: state.label,
        mode: state.mode,
        displayText: this.formatMs(0),
        showActionBar: state.showActionBar,
      };
    }

    const displayMs = getDisplayMs(state.elapsedMs);
    return {
      finished: false,
      label: state.label,
      mode: state.mode,
      displayText: this.formatMs(displayMs),
      showActionBar: state.showActionBar,
    };
  },
};
