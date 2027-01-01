# WorldBorder

[← モジュール一覧へ戻る](../README.md)

円形または正方形のワールドボーダー（移動制限境界）を設定し、範囲外に出たプレイヤー（騎乗中を含む）を押し戻し・強制テレポートするモジュールです。

## 概要

- 中心座標 `(centerX, centerZ)` と半径 `radius` を基準にボーダー外への逸脱を検知します。
- 境界超過が `hardMargin` 以下なら警告タイトル＋押し戻し、超過時は内側（`radius - 3`）へ強制テレポートします。
- **MainForm 登録**: カテゴリ `admin` / タイトル `World Border` / `order: 50` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:worldborder` | なし | `Admin` | ワールドボーダー設定フォームを開きます。 |

## 機能・UI 仕様

- **World Border 設定フォーム**（`worldBorderForm`）
  - **Status**: `Enabled`（初期値 `false`）、`Shape`（`Circle` / `Square`、初期値 `Circle`）、`Exempt Admins`（初期値 `true`）
  - **Center**: `Center X` / `Center Z`（数値入力、`Use Current Center` ボタン付き）
  - **Bounds**: `Radius (10-1000000)`（初期値 `1000`）、`Teleport Margin (5-500)`（初期値 `20`）
  - `Save` / `Reset` ボタン行（`Reset` でデフォルト値へ戻す）
- **境界チェックループ**（`loop.ts`）
  - 4 ticks ごとに全プレイヤーの距離をチェックします（`enabled === false` なら即 return）。
  - **押し戻し**（`0 < overshoot <= hardMargin`）: タイトル `§cOutside World Border` を表示し、内側方向へノックバック（強さ `2.5`, 垂直 `0.3`）。
  - **強制テレポート**（`overshoot > hardMargin`）: ボーダー内側 `Math.max(1, radius - 3)` 地点へ `checkForBlocks: true` でテレポートします。
  - **騎乗抜け対策**: 騎乗エンティティ（`Riding`）がある場合、まず騎乗物をノックバック／インパルス／テレポートし、失敗した場合のみ `ejectRider(player)` で降車させてからプレイヤーへ適用します（騎乗物は削除・kill しません）。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin`。
- `exemptAdmins: true`（初期値）のとき、`isAdmin(player)` はボーダー判定から除外されます。
- **設定ファイル**（[config.ts](../../src/modules/WorldBorder/config.ts)）:
  - `WORLD_BORDER_CONFIG_KEY = "WORLD_BORDER_CONFIG"`
  - `WORLD_BORDER_CHECK_INTERVAL_TICKS = 4`
  - `MIN_RADIUS = 10` / `MAX_RADIUS = 1_000_000`
  - `MIN_HARD_MARGIN = 5` / `MAX_HARD_MARGIN = 500`
  - `DEFAULT_WORLD_BORDER_SETTINGS`: `enabled: false`, `shape: "circle"`, `centerX: 0`, `centerZ: 0`, `radius: 1000`, `hardMargin: 20`, `exemptAdmins: true`

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| World | `WORLD_BORDER_CONFIG` | `CachedWorldJsonStore` | `WorldBorderSettings`（有効フラグ・形状・中心・半径・マージン・管理者除外） |

フォームの `Reset` または `AdminUtils` の `Manage World DPs` で初期化・削除できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/WorldBorder/main.ts) | `commands.ts` / `form.ts` / `loop.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/WorldBorder/commands.ts) | `/hkutilv2:worldborder` の登録 |
| [config.ts](../../src/modules/WorldBorder/config.ts) | DP キー・チェック間隔・クランプ範囲・デフォルト設定 |
| [form.ts](../../src/modules/WorldBorder/form.ts) | `World Border` 設定フォームと MainForm 登録 |
| [loop.ts](../../src/modules/WorldBorder/loop.ts) | 4 ticks ごとの境界判定・押し戻し・テレポート・騎乗対策 |
| [storage.ts](../../src/modules/WorldBorder/storage.ts) | `CachedWorldJsonStore` ベースの読み書きとサニタイズ |
| [types.ts](../../src/modules/WorldBorder/types.ts) | `WorldBorderShape`, `WorldBorderSettings` 型定義 |

- **@hosikuzu/shared**: `Scheduler`（`TaskScheduler`）、`DynamicPropertyBuilder`（`CachedWorldJsonStore`）、`Common`（`isAdmin`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addTwoButtonRow` / `indentLabel` / `parseFiniteNumber` / `showCustomForm`）、`commandHelpers.ts`

## 注意点・補足

- ボーダー判定は全ディメンション共通の中心座標・半径で水平距離（`x, z`）に対して行われます。
- 範囲外の非モブ騎乗物（ボート・トロッコ等）で `applyKnockback` が失敗した場合は `applyImpulse` へフォールバックします。
