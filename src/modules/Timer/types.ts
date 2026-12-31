export type TimerMode = "countdown" | "stopwatch";

export interface TimerState {
  mode: TimerMode;
  running: boolean;
  elapsedMs: number;
  durationMs: number;
  lastUpdatedMs: number;
  label: string;
  showActionBar: boolean;
}

export interface TimerSnapshot {
  mode: TimerMode;
  running: boolean;
  active: boolean;
  label: string;
  showActionBar: boolean;
  elapsedMs: number;
  durationMs: number;
  displayMs: number;
  displayText: string;
}

export interface TimerTickResult {
  finished: boolean;
  label: string;
  mode: TimerMode;
  displayText: string;
  showActionBar: boolean;
}
