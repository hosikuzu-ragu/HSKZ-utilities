# TPSCaution

[← モジュール一覧へ戻る](../README.md)

サーバー TPS の継続的な低下を検知し、全体チャットへ警告通知・回復通知を送る監視モジュールです。

## 概要

- 一時的なスパイクやポーズ画面による誤検知を防ぐため、しきい値未満の状態が指定時間・指定 tick 数ともに継続した場合のみ警告を発火します。
- **MainForm 登録**: 未登録
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

なし

## 機能・UI 仕様

UI はありません。`TaskScheduler` で毎 tick `getTPS()` を確認し、以下の状態遷移で通知します。

1. `currentTPS <= TPS_CAUTION_THRESHOLD`（`15`）になった時点を記録し、連続 tick 数をカウントします。
2. 連続 tick 数が `TPS_CAUTION_MIN_TICKS`（`21`）以上、かつ継続時間が `TPS_CAUTION_SUSTAIN_MS`（`3000` ms）以上に達したら `TPS is low (TPS: <n>).` を送信し、低 TPS 状態に入ります。
3. 低 TPS 状態が継続する間は `CooldownManager` により `TPS_NOTICE_INTERVAL_MS`（`60000` ms）ごとに再通知します。
4. `currentTPS > TPS_CAUTION_THRESHOLD` に戻るとカウンタとクールダウンをリセットし、低 TPS 状態だった場合は `TPS has recovered.` を送信します。

## 権限・設定

- 権限チェックなし（全プレイヤーへブロードキャスト）。
- **設定ファイル**（[config.ts](../../src/modules/TPSCaution/config.ts)）:
  - `TPS_CAUTION_THRESHOLD = 15`
  - `TPS_CAUTION_SUSTAIN_MS = 3000`
  - `TPS_CAUTION_MIN_TICKS = 21`（`getTPS()` の 20 tick 窓より大きく設定）
  - `TPS_NOTICE_INTERVAL_MS = 60000`

## 永続データ（DynamicProperty）

なし

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/TPSCaution/main.ts) | `loop.ts` を読み込むエントリポイント |
| [config.ts](../../src/modules/TPSCaution/config.ts) | しきい値・継続条件・再通知間隔の設定 |
| [loop.ts](../../src/modules/TPSCaution/loop.ts) | 毎 tick の TPS 監視と `CooldownManager` による通知制御 |

- **@hosikuzu/shared**: `CooldownManager`、`Scheduler`（`TaskScheduler`）、`TPS`（`getTPS`）、`Logger`（`messageBuilder`）

## 注意点・補足

- シングルプレイヤーのポーズ画面では tick ごと停止するため実時間が経過しますが、`TPS_CAUTION_MIN_TICKS = 21` 条件により復帰直後の 1 回きりの誤検知を防いでいます。
- 判定は `currentTPS <= TPS_CAUTION_THRESHOLD`（以下）で低下扱い、`>`（超過）で回復扱いです。
