# AdminUtils

[← モジュール一覧へ戻る](../README.md)

管理者向けの診断フォーム（TPS・Tick・オンライン人数・DynamicProperty 管理・ランタイム統計）と、ディメンション指定テレポート／アイテム ID 指定付与コマンドを提供するモジュールです。

## 概要

- サーバー状態の簡易確認、World / 自身の DynamicProperty（DP）の一覧表示・個別削除・全消去、`@minecraft/debug-utilities` を用いたランタイム / プラグイン統計の出力を行います。
- `/hkutilv2:dimtp`（ディメンション指定 TP）と `/hkutilv2:giveid`（文字列 ID 指定アイテム付与）を提供します。
- **MainForm 登録**: カテゴリ `admin` / タイトル `Admin Diagnostics` / `order: 70` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します（詳細は [docs/README.md](../README.md#モジュールの有効化無効化)）。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:dimtp` | `<targets: entitySelector> <destination: location> [dimtpdimension: overworld \| nether \| the_end]` | `Admin` | 対象エンティティを指定ディメンションの座標へテレポートします。ディメンション省略時は実行者の現在ディメンション（未取得時は `minecraft:overworld`）。 |
| `/hkutilv2:giveid` | `<targets: playerSelector> <itemid: string> [amount: integer]` | `Admin` | 文字列 ID でアイテムを生成して対象プレイヤーに付与します。`amount` は `1`～`2304`（省略時 `1`）。 |

## 機能・UI 仕様

- **Admin Diagnostics フォーム**（`adminDiagnosticsForm`、MainForm の `admin` カテゴリから起動）
  - **Server**: `TPS`、`Tick`、`Online Players` を表示します。
  - **Dynamic Properties**: World と実行者自身（Self）の DP キー数と合計バイト数を表示します。
  - **DP Management**:
    - `Manage World DPs`: World DP の一覧をページネーション（10 件/ページ）で表示し、項目クリック後に確認ダイアログを経て削除します。チャンク分割キー（`:__count` / `:__chunk_N`）は論理キー単位にグルーピングされ、一括削除されます。削除後は `invalidateWorldDpCaches()` でキャッシュを無効化します。
    - `Clear Self DPs`: 確認ダイアログ後に `player.clearDynamicProperties()` を実行し、`invalidatePlayerDpCaches(player)` でキャッシュを無効化します。
  - **その他の操作**:
    - `Refresh`: フォームの値を再取得して再描画します。
    - `Print Runtime Stats`: `collectRuntimeStats()`（メモリ使用量・確保量・上限・オブジェクト数等）と `collectPluginStats()`（アクティブプラグインとハンドル数）をチャットに出力します。
    - `List World DP Keys`: 論理キー一覧（最大 40 件プレビュー）と総バイト数をチャットに出力します。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin` が必要です。
- 設定ファイルなし（内部定数: `DP_LIST_PREVIEW_LIMIT = 40`、`DP_MANAGER_PAGE_SIZE = 10`、`MIN_GIVE_AMOUNT = 1`、`MAX_GIVE_AMOUNT = 2304`）。

## 永続データ（DynamicProperty）

このモジュール自体は独自の DP キーを保持しません。代わりに他モジュールが保存する World / Player DP の参照・削除を行います。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/AdminUtils/main.ts) | `commands.ts` / `form.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/AdminUtils/commands.ts) | `/hkutilv2:dimtp`・`/hkutilv2:giveid` の定義と登録 |
| [form.ts](../../src/modules/AdminUtils/form.ts) | `Admin Diagnostics`・`Manage World DPs` フォームと MainForm 登録 |
| [dpUtils.ts](../../src/modules/AdminUtils/dpUtils.ts) | DP キーのチャンクグルーピング・バイト数整形の純粋関数群 |

- **@hosikuzu/shared**: `CustomCommandManager`、`DynamicPropertyBuilder`（`invalidateWorldDpCaches` / `invalidatePlayerDpCaches`）、`TPS`（`getTPS`）、`Logger`（`messageBuilder`）
- **パック内コア / util**: `MainForm`、`FormUI`（`addPaginationRow` / `confirmDialog` / `indentLabel` / `paginate` / `showCustomForm` / `waitNextFormTick`）
- **その他**: `@minecraft/debug-utilities`（`collectRuntimeStats` / `collectPluginStats`）

## 注意点・補足

- `/hkutilv2:giveid` はアイテムの `maxAmount` ごとにスタック分割して付与し、インベントリに入りきらなかった個数はチャット通知（`(... could not fit)`）に出力します。
- `Clear Self DPs` は実行者プレイヤー上の全 DP（HSKZ-utilities 由来）を消去するため、元に戻せません。
- チャンク分割キーの判定正規表現は `/^(.+):(__count|__chunk_\d+)$/` です。
