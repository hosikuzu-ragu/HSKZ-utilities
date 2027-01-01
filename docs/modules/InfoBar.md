# InfoBar

[← モジュール一覧へ戻る](../README.md)

座標・チャンク・向き・手持ちアイテム・TPS・時刻（JST）・視線先ブロックをアクションバーに定期表示するモジュールです。

## 概要

- プレイヤーごとに表示項目の ON/OFF と詳細表示モード（小数点付き座標/向き、完全なアイテム/ブロック ID）を設定できます。
- 共有コアの `ActionBarManager` にプロバイダ（`id: "infobar"`, `priority: 10`）として登録されるため、`Timer` などの高優先度表示と競合せずに切り替わります。
- **MainForm 登録**: カテゴリ `general` / タイトル `Info Bar` / `order: 40` / 必要権限 `CommandPermissionLevel.Any`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:infobar` | `[infobaraction: form \| toggle]` | `Any` | `form`（または省略）で設定フォームを開きます。`toggle` で表示の有効/無効を切り替えます。 |

## 機能・UI 仕様

- **Info Bar 設定フォーム**（`infoBarForm`）
  - `Enabled`: 全体 ON/OFF（初期値 `false`）
  - 表示項目トグル:
    - `Coordinates`（初期値 `true`）: 現在座標（通常は整数、詳細モードは小数点 2 桁）
    - `Chunk`（初期値 `false`）: `Chunk cx, cz (lx, lz)`（16×16 チャンクとチャンク内座標）
    - `Facing`（初期値 `true`）: 8 方位（`N`/`NE`/`E`/`SE`/`S`/`SW`/`W`/`NW`）と `yaw/pitch`（詳細モードは小数点 1 桁）
    - `Held Item`（初期値 `false`）: メインハンドのアイテム ID
    - `TPS`（初期値 `true`）: TPS 色分け表示（18 以上: 緑、15 以上: 黄、それ未満: 赤）
    - `Time (JST)`（初期値 `true`）: `getStandardFormattedTime()` による時刻表示
    - `Target Block`（初期値 `false`）: 最大 8 ブロック先の視線先ブロック ID
  - `Detail Mode`:
    - `Detailed Mode (All)`: 以下の 2 トグルと双方向同期する一括トグル
    - `Precise Coords & Facing`（初期値 `false`）
    - `Full Item / Block ID`（初期値 `false`）: `minecraft:` プレフィックスを省略せず表示
  - `Save` / `Cancel` ボタン行
- **アクションバー更新とミュートアイテム**（`loop.ts`）
  - 更新間隔は `ActionBarManager.setUpdateInterval(4)`（4 ticks）。
  - TPS と時刻は `system.currentTick` 単位でキャッシュし、複数プレイヤー表示時の再計算を抑えます。
  - `minecraft:wooden_axe` と `mc:debug_stick` を `ActionBarManager.addMuteItem()` で登録し、所持中はアクションバー表示を譲ります。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Any`。
- **設定ファイル**（[config.ts](../../src/modules/InfoBar/config.ts)）:
  - `INFOBAR_CONFIG_KEY = "INFOBAR_CONFIG"`
  - `INFOBAR_UPDATE_INTERVAL_TICKS = 4`
  - `TARGET_BLOCK_MAX_DISTANCE = 8`
  - `CONFLICTING_ACTIONBAR_ITEMS`: `"minecraft:wooden_axe"`, `"mc:debug_stick"`
  - `DEFAULT_INFOBAR_SETTINGS`: `enabled: false`, `coords: true`, `facing: true`, `tps: true`, `time: true`, その他 `false`

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| Player | `INFOBAR_CONFIG` | `CachedPlayerJsonStore` | `InfoBarSettings` オブジェクト（表示項目・詳細モードの全フラグ） |

`AdminUtils` の `Clear Self DPs` で初期化できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/InfoBar/main.ts) | `commands.ts` / `form.ts` / `loop.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/InfoBar/commands.ts) | `/hkutilv2:infobar` の定義と登録 |
| [config.ts](../../src/modules/InfoBar/config.ts) | DP キー・更新間隔・デフォルト設定・競合アイテム定義 |
| [form.ts](../../src/modules/InfoBar/form.ts) | `Info Bar` 設定フォームと MainForm 登録 |
| [loop.ts](../../src/modules/InfoBar/loop.ts) | `ActionBarManager` プロバイダ登録と文字列生成 |
| [storage.ts](../../src/modules/InfoBar/storage.ts) | `CachedPlayerJsonStore` ベースの読み書きとサニタイズ |
| [types.ts](../../src/modules/InfoBar/types.ts) | `InfoBarSettings` 型定義 |

- **@hosikuzu/shared**: `ActionBarManager`、`CustomCommandManager`、`DynamicPropertyBuilder`（`CachedPlayerJsonStore`）、`TPS`（`getTPS`）、`Time`（`getStandardFormattedTime`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addTwoButtonRow` / `showCustomForm`）

## 注意点・補足

- アクションバーの優先順位は `InfoBar`（`10`）より `Timer`（`50`）の方が高いため、タイマー稼働中はタイマー表示が優先されます。
- `ActionBarManager.addMuteItem()` の影響はアクションバー全体（`ActionBarManager` 経由の他プロバイダ含む）に及びます。
- 視線先レイキャストに失敗した場合はその項目をスキップし、他項目のみ表示します。
