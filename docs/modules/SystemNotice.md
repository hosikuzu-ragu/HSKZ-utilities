# SystemNotice

[← モジュール一覧へ戻る](../README.md)

ワールドの起動・停止・プレイヤーの参加/退出・ゲームルール変更・ウォッチドッグ停止などのシステムイベントをログ出力および全体チャットへ通知するモジュールです。

## 概要

- 読み込み時に `Logger.info("loaded")` を出力し、各種システム・ワールドイベントを購読してログ記録および `world.sendMessage()` で通知します（`startup` のみログ出力のみ）。
- **MainForm 登録**: 未登録
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

なし

## 機能・UI 仕様

UI はありません。以下のイベントを購読して自動通知します。

| イベント | ログ出力 | チャット通知（タグ） |
| :--- | :--- | :--- |
| モジュール読み込み時 | `Logger.info("loaded")` | なし |
| `systemBeforeEvent.startup` | `Logger.info("startup")` | なし |
| `worldAfterEvent.worldLoad` | `Logger.info("world load")` | `World Load \| <JST>`（デフォルトプレフィックス） |
| `worldAfterEvent.playerJoin` | `Logger.info("player join", name, id)` | `<<name>> \| <JST>`（`JOIN`） |
| `worldBeforeEvent.playerLeave` | `Logger.info("player leave", name, id)` | `<<name>> \| <JST>`（`LEFT`） |
| `worldAfterEvent.gameRuleChange` | `Logger.info("gameRule change", rule, value)` | `GameRule <rule> => <value>`（`RULE`） |
| `systemBeforeEvent.watchdogTerminate` | `Logger.info("watchdog terminate", reason)` | `watchdog terminate reason: <reason> \| <JST>`（デフォルトプレフィックス） |
| `systemBeforeEvent.shutdown` | `Logger.info("shutdown")` | `shutdown \| <JST>`（デフォルトプレフィックス） |

時刻はすべて `getStandardFormattedDate()`（JST）を使用します。

## 権限・設定

- 権限チェックなし（全プレイヤーへブロードキャスト）。
- 設定ファイルなし。

## 永続データ（DynamicProperty）

なし

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/SystemNotice/main.ts) | `events.ts` を読み込むエントリポイント |
| [events.ts](../../src/modules/SystemNotice/events.ts) | システム・ワールドイベントの購読と通知処理 |

- **@hosikuzu/shared**: `EventManager`（beta エントリ）、`Logger`（`Logger` / `messageBuilder`）、`Time`（`getStandardFormattedDate`）
