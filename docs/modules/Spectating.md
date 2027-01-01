# Spectating

[← モジュール一覧へ戻る](../README.md)

管理者向けに、指定プレイヤーの周囲へフリーカメラ（`minecraft:free`）を追従固定・ズーム操作できるスペクテイト機能を提供するモジュールです。

## 概要

- 対象プレイヤーの頭部位置を中心に、自身の視線方向を保ったまま距離（ズーム `1.0`～`20.0`、初期値 `5.0`）を調整して観戦できます。
- **MainForm 登録**: カテゴリ `admin` / タイトル `Spectating` / `order: 30` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:setspectating` | `[player: playerSelector]` | `Admin` | 対象プレイヤーにカメラを固定します。引数なしの場合は固定を解除して元のゲームモードと移動権限に戻します。自分自身は指定不可。 |
| `/hkutilv2:spectating` | なし | `Admin` | 観戦対象選択フォームを開きます。 |

## 機能・UI 仕様

- **Spectating フォーム**（`spectatingForm`）
  - 現在のターゲット名（または `Not spectating`）と `Unbind` ボタンを表示します。
  - スペクテイター以外の他プレイヤー一覧をページネーション（10 件/ページ）で表示し、クリックで観戦開始します。
- **カメラ追従・操作**（`loop.ts`）
  - 観戦中は自動で `GameMode.Spectator` に切り替え、`InputPermissionCategory.Movement` を無効化します。
  - `Sneak`: ズームアウト（`+0.1` / tick）、`Jump`: ズームイン（`-0.1` / tick）、範囲 `1.0`～`20.0`。
  - 対象がログアウトまたは別ディメンションへ移動した場合、自動で解除して通知します。
  - 観戦者自身がスペクテイター以外のゲームモードにある間はカメラ更新をスキップします。
  - 退出時（`playerLeave`）は `createPlayerStore` の `onLeave` フックにより移動権限・ゲームモード・カメラを復元します。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin`。
- 設定ファイルなし（内部定数: `PAGE_SIZE = 10`、`MIN_ZOOM = 1.0`、`MAX_ZOOM = 20.0`、初期ズーム `5.0`）。

## 永続データ（DynamicProperty）

なし（`createPlayerStore` によるインメモリ管理のみ。ワールド再起動時はリセットされます）。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/Spectating/main.ts) | `commands.ts` / `events.ts` / `form.ts` / `loop.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/Spectating/commands.ts) | `/hkutilv2:setspectating`・`/hkutilv2:spectating` の定義と登録 |
| [events.ts](../../src/modules/Spectating/events.ts) | `playerLeave` でのクリーンアップ呼び出し |
| [form.ts](../../src/modules/Spectating/form.ts) | 観戦対象選択フォームと MainForm 登録 |
| [loop.ts](../../src/modules/Spectating/loop.ts) | 毎 tick のフリーカメラ追従・ズーム処理 |
| [manager.ts](../../src/modules/Spectating/manager.ts) | `PlayerStore` 管理、カメラ・移動権限・ゲームモードの切り替えと復元 |

- **@hosikuzu/shared**: `CustomCommandManager`、`EventManager`、`Scheduler`（`TaskScheduler`）、`PlayerStore`（`createPlayerStore`）、`Math`（`vec3utils`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addPaginationRow` / `indentLabel` / `paginate` / `showCustomForm` / `waitNextFormTick`）、`commandHelpers.ts`

## 注意点・補足

- アクティブな観戦者が 0 人のとき、`loop.ts` は `hasActiveSpectators()` で即 return するため負荷は最小限です。
- すでに別プレイヤーを観戦中にターゲットを切り替えた場合、元の `previousGameMode` と `zoom` を引き継ぎます。
