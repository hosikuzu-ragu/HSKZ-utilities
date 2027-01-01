# SystemUtils

[← モジュール一覧へ戻る](../README.md)

現在のワールド Tick、TPS、および日本標準時（JST）を確認するためのシンプルなユーティリティコマンド群を提供するモジュールです。

## 概要

- サーバー状態・時刻の確認コマンド 3 つを登録します。
- **MainForm 登録**: 未登録
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:currenttick` | なし | `Admin` | 現在の `system.currentTick` を表示します。 |
| `/hkutilv2:tps` | なし | `Admin` | 現在の TPS（小数点 2 桁）を表示します。 |
| `/hkutilv2:now` | なし | `Any` | 現在の JST 日時（`getStandardFormattedDate()`）を表示します。 |

すべてのコマンドはプレイヤーからの実行のみ許可されます。

## 機能・UI 仕様

UI はありません。実行結果を実行者本人に `messageBuilder(..., "SystemUtils")` 形式で送信します。

## 権限・設定

- `/hkutilv2:currenttick`・`/hkutilv2:tps`: `CommandPermissionLevel.Admin`
- `/hkutilv2:now`: `CommandPermissionLevel.Any`
- 設定ファイルなし。

## 永続データ（DynamicProperty）

なし

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/SystemUtils/main.ts) | `commands.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/SystemUtils/commands.ts) | `/hkutilv2:currenttick`・`/hkutilv2:tps`・`/hkutilv2:now` の定義と登録 |

- **@hosikuzu/shared**: `CustomCommandManager`、`TPS`（`getTPS`）、`Logger`（`messageBuilder`）、`Time`（`getStandardFormattedDate`）
