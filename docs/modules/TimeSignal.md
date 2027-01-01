# TimeSignal

[← モジュール一覧へ戻る](../README.md)

一定間隔（デフォルト 15 分ごと）に現在の日本標準時（JST）を全体チャットへ自動通知する時報モジュールです。

## 概要

- 20 ticks（約 1 秒）ごとに JST 時刻をチェックし、`INTERVAL_MINUTES` の倍数分の `0`〜`2` 秒の間に 1 回だけ時報を送信します。
- **MainForm 登録**: 未登録
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

なし

## 機能・UI 仕様

UI はありません。`TaskScheduler` で動作し、条件一致時に `world.sendMessage(messageBuilder(getStandardFormattedTime(now), "TimeSignal"))` を送信します。

同じ年・月・日・時・分のキー（`lastNotifiedKey`）を記憶して重複通知を防ぎます。

## 権限・設定

- 権限チェックなし（全プレイヤーへブロードキャスト）。
- **設定ファイル**（[config.ts](../../src/modules/TimeSignal/config.ts)）:
  - `TimeSignalConfig.INTERVAL_MINUTES = 15`（通知間隔・分）

## 永続データ（DynamicProperty）

なし

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/TimeSignal/main.ts) | `loop.ts` を読み込むエントリポイント |
| [config.ts](../../src/modules/TimeSignal/config.ts) | 通知間隔（`INTERVAL_MINUTES`）の定義 |
| [loop.ts](../../src/modules/TimeSignal/loop.ts) | 20 ticks ごとの JST 監視と重複防止付き通知 |

- **@hosikuzu/shared**: `Scheduler`（`TaskScheduler`）、`Logger`（`messageBuilder`）、`Time`（`getJST` / `getStandardFormattedTime`）

## 注意点・補足

- サーバーが極端に遅延して `seconds <= 2` のウィンドウをスキップした場合、その回の時報は送信されません。
