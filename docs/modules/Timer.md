# Timer

[← モジュール一覧へ戻る](../README.md)

全プレイヤー共通のカウントダウンタイマーおよびストップウォッチを提供するモジュールです。

## 概要

- 実時間（`Date.now()`）ベースでカウントダウン／ストップウォッチを計測し、`ActionBarManager`（優先度 `50`）で全プレイヤーのアクションバーへ表示できます。
- カウントダウン終了時はチャット通知と全プレイヤーへのタイトル表示を行います。
- **MainForm 登録**: カテゴリ `admin` / タイトル `Timer` / `order: 80` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:timer` | なし | `Admin` | タイマー管理フォームを開きます。 |

## 機能・UI 仕様

- **Timer フォーム**（`timerForm`）
  - **Status**: `State`（`Idle` / `Running` / `Paused / Finished`）、`Mode`（`Countdown` / `Stopwatch`）、`Label`、`Time`（`mm:ss` または `h:mm:ss`）を表示します。
  - 稼働中・一時停止中・終了後（`active === true`）は `Pause` / `Resume` と `Reset` ボタン行を表示します。
  - `Refresh` ボタンで最新状態を反映します。
  - **Start New**: `Label`（最大 40 文字、デフォルト `"Timer"`）、`Minutes (Countdown)`（初期値 `5`）、`Seconds (Countdown)`（初期値 `0`）、`Show Action Bar` トグルを設定し、`Countdown` または `Stopwatch` ボタンで開始します。
- **定期更新・終了通知**（`loop.ts`）
  - 稼働中は 4 ticks ごとに `TimerManager.tick()` を呼び出します。
  - カウントダウン完了時は全体チャット通知と `setTitle("§eTimer Finished", { subtitle: label })`（fadeIn `5` / stay `40` / fadeOut `10`）を表示します。
  - `ActionBarManager` プロバイダ（`id: "timer"`, `priority: 50`）で `§e<label>§r §f<displayText>` を返します。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin`。
- 設定ファイルなし（内部定数: `TIMER_UPDATE_INTERVAL_TICKS = 4`、`DEFAULT_LABEL = "Timer"`、ラベル最大 40 文字、最小カウントダウン 1 秒）。

## 永続データ（DynamicProperty）

なし（インメモリ管理のため、ワールド再起動時は `Idle` に戻ります）。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/Timer/main.ts) | `commands.ts` / `form.ts` / `loop.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/Timer/commands.ts) | `/hkutilv2:timer` の登録 |
| [form.ts](../../src/modules/Timer/form.ts) | `Timer` 管理フォームと MainForm 登録 |
| [loop.ts](../../src/modules/Timer/loop.ts) | 4 ticks 更新ループ、終了通知、`ActionBarManager` プロバイダ登録 |
| [manager.ts](../../src/modules/Timer/manager.ts) | カウントダウン／ストップウォッチ状態管理と時刻フォーマット |
| [types.ts](../../src/modules/Timer/types.ts) | `TimerMode`, `TimerState`, `TimerSnapshot`, `TimerTickResult` 型定義 |

- **@hosikuzu/shared**: `ActionBarManager`、`Scheduler`（`TaskScheduler`）、`Logger`（`messageBuilder`）
- **パック内コア / util**: `MainForm`、`FormUI`（`addTwoButtonRow` / `indentLabel` / `parseFiniteNumber` / `showCustomForm` / `waitNextFormTick`）、`commandHelpers.ts`

## 注意点・補足

- 優先度 `50` でアクションバーへ登録されるため、タイマー稼働中かつ `Show Action Bar` がオンの間は `InfoBar`（優先度 `10`）より優先表示されます。
- 終了済みカウントダウンでは `Resume` はできません（`Reset` または新規開始が必要）。
- 実時間ベースのため、サーバーの TPS 低下や一時停止の間も経過時間は壁時計で進みます。
