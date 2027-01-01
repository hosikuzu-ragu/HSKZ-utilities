# StructureList

[← モジュール一覧へ戻る](../README.md)

ワールド内・パック内に登録されているストラクチャーを一覧表示し、詳細確認・配置・ワールドストラクチャー削除を行えるモジュールです。

## 概要

- `world.structureManager` を通じて `world` / `pack` / `all` のストラクチャーをキーワード検索・ページネーション付きで確認できます。
- 詳細画面から座標・回転・反転・ブロック/エンティティ含有・Integrity を指定して配置でき、`world` ソースの場合は削除も可能です。
- **MainForm 登録**: カテゴリ `admin` / タイトル `Structure List` / `order: 20` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:structurelist` | `[structurelistmode: form \| world \| pack \| all] [filter: string] [page: integer]` | `Admin` | `form`（省略時）でフォームを開きます。`world` / `pack` / `all` を指定するとチャットに 20 件/ページで出力します（`world` はサイズも付記）。 |

`page` は 1 以上の整数。`filter` は大文字小文字を区別しない部分一致。

## 機能・UI 仕様

- **Structure List フォーム**（`showStructureListForm`）
  - `Source` ドロップダウン（`World (n)` / `Pack (n)` / `All (n)`）: 変更すると自動で再取得・再表示します。
  - `Filter` テキスト入力 + `Apply Filter` ボタン。
  - 一覧は 10 件/ページで表示し、各エントリの `Open` ボタンで詳細画面へ進みます（`all` 表示時は `[world]` / `[pack]` プレフィックス付き）。
- **詳細・配置フォーム**（`showStructureDetailForm`）
  - `ID`, `Source`, `Size`（`pack` は `N/A (pack)`）を表示します。
  - `Place Options`: `X`/`Y`/`Z`（数値入力、`Use Current Pos` ボタン付き）、`Rotation`（0/90/180/270 deg）、`Mirror`（None/X/Z/XZ）、`Include Blocks`、`Include Entities`、`Integrity (%)`（1〜100）。
  - `Place` ボタンで配置座標を `Math.floor` して現在ディメンションに配置します。
  - `world` ソースのみ `Delete` ボタン（確認ダイアログ付き）を表示します。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin`。
- 設定ファイルなし（内部定数: `CHAT_PAGE_SIZE = 20`、`FORM_PAGE_SIZE = 10`）。

## 永続データ（DynamicProperty）

なし（`world.structureManager` のデータを直接参照・操作します）。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/StructureList/main.ts) | `commands.ts` / `form.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/StructureList/commands.ts) | `/hkutilv2:structurelist` の定義と登録 |
| [form.ts](../../src/modules/StructureList/form.ts) | 一覧・詳細/配置フォームと MainForm 登録 |
| [manager.ts](../../src/modules/StructureList/manager.ts) | `world.structureManager` ラッパー（一覧・件数・詳細・配置・削除） |
| [types.ts](../../src/modules/StructureList/types.ts) | `StructureSource`, `StructureEntry`, `StructureDetail` 型定義 |

- **@hosikuzu/shared**: `CustomCommandManager`、`Common`（`ActionResult`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addPaginationRow` / `addTwoButtonRow` / `confirmDialog` / `indentLabel` / `paginate` / `parseFiniteNumber` / `showCustomForm` / `waitNextFormTick`）

## 注意点・補足

- `all` ソースで同名 ID が `world` と `pack` の両方に存在する場合、`world` 側を優先して重複排除します。
- `pack` ストラクチャーは読み取り専用のため削除できません。
- `Integrity (%)` は内部で `0.01`～`1.0` に正規化して渡します。
