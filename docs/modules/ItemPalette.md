# ItemPalette

[← モジュール一覧へ戻る](../README.md)

`VirtualContainer` を用いたタブ切り替え式アイテムパレット（無限補充ブラウザ）と、グローバル／個人カスタムパレットの作成・編集機能を提供するモジュールです。

## 概要

- 54 スロット（6×9）の仮想コンテナで、上 5 行（45 スロット）からアイテムを無限に取り出せ、最下行（スロット 45〜53）でタブ切り替え・ページ送り・管理画面遷移ができます。
- 組み込みパレット（カスタムアイテム自動収集・レッドストーン・管理者/技術・建築）に加え、World 共有の `Global` パレットとプレイヤー専用の `Personal` パレットを自由に作成・編集（45 スロットのチェスト形式）できます。
- **MainForm 登録**: カテゴリ `tools` / タイトル `Item Palette` / `order: 20` / 必要権限 `CommandPermissionLevel.Any`（コールバックはブラウザを直接開く）
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:palette` | `[paletteaction: open \| manage] [name: string]` | `Any` | `open`（省略時）でパレットブラウザを開きます。`name` を指定すると ID / キー一致または名前の部分一致で初期タブを選択します。`manage` で管理フォームを開きます。 |

## 機能・UI 仕様

- **パレットブラウザ**（`openPaletteBrowser` / 54 スロット `VirtualContainer`）
  - スロット `0`～`44`: アイテム取り出し領域。取り出しや置き換えが発生すると即座にテンプレートから復元（無限補充）され、外部アイテムを入れられた場合はインベントリまたは足元へ返却します。
  - スロット `45`（`◀ Prev Tabs`）/ `52`（`Next Tabs ▶`）: タブのページ送り（1 ページ 6 タブ）。
  - スロット `46`～`51`: タブ切り替えボタン（権限に応じた `Built-in` → `Global` → `Personal` の順）。
  - スロット `53`（`Manage Palettes`）: ブラウザを閉じて管理フォーム（`itemPaletteForm`）を開きます。
  - UI 用マーカーアイテム（lore に `§8[ItemPalette:UI]` を付与）はクリック後にカーソル・インベントリから自動除去されます。
- **パレットエディタ**（`openPaletteEditor` / 45 スロット `VirtualContainer`）
  - スロットにアイテムを自由に配置して閉じると自動保存されます（`UserBusy` で閉じられた場合は保存をスキップ）。
  - 以下の情報をシリアライズして保持します: `typeId`, `amount`, `nameTag`, `lore`, `keepOnDeath`, `lockMode`（`inventory`/`slot`）, `damage`, `enchantments`, `dyeColor`。
- **組み込みパレット**（[presets.ts](../../src/modules/ItemPalette/presets.ts)）
  - `Custom Items`（`custom_items`, `any`）: `CustomItemBuilder.getAll()` から権限に合うカスタムアイテムを自動収集
  - `Redstone`（`redstone`, `any`）: レッドストーン回路・装置関連
  - `Admin / Tech`（`technical`, `admin`）: コマンドブロック・ストラクチャーブロック・バリア・ライトブロック等
  - `Building`（`building`, `any`）: 足場・光源・収納・建材等
  - 静的アイテムのデフォルト個数は `1`（`StaticItemEntry.amount` で数値や `"stack"` を指定可能）。
- **管理フォーム**（`itemPaletteForm`）
  - `Open Palette Container`、`Built-in Palettes`（各タブを直接開く）、`Global Palettes`（Admin のみ作成/編集/削除可、非 Admin は `any` 権限のみ閲覧・開くことが可能）、`Personal Palettes`（作成/編集/削除可）。
  - メタ情報編集（`showPaletteMetaForm`）では名前・アイコン ID（`Use Held Item as Icon` ボタン付き）・Global の場合は `Permission`（`Any` / `Admin Only`）を設定できます。新規作成後はそのままエディタが開きます。

## 権限・設定

- コマンド・MainForm 自体は `CommandPermissionLevel.Any`。
- `Global` パレットの作成・情報編集・スロット編集・削除、および `Admin / Tech` や `permission: "admin"` のパレット閲覧には `isAdmin(player)` が必要です。
- **設定ファイル**（[config.ts](../../src/modules/ItemPalette/config.ts)）:
  - `GLOBAL_PALETTE_KEY = "ITEM_PALETTE_GLOBAL"`
  - `PERSONAL_PALETTE_KEY = "ITEM_PALETTE_PERSONAL"`
  - `PALETTE_CONTENT_SLOTS = 45` / `BROWSER_CONTAINER_SIZE = 54` / `VISIBLE_TAB_COUNT = 6`
  - `MAX_GLOBAL_PALETTES = 20` / `MAX_PERSONAL_PALETTES = 10` / `MAX_PALETTE_NAME_LENGTH = 32`
  - `DEFAULT_PALETTE_ICON = MinecraftItemTypes.Chest`
  - `UI_MARKER_LORE = "§8[ItemPalette:UI]"`

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| World | `ITEM_PALETTE_GLOBAL`（`:__count` / `:__chunk_N`） | `CachedWorldJsonStore`（`chunked: true`） | `{ version: 1, nextId, palettes }`（Global パレット） |
| Player | `ITEM_PALETTE_PERSONAL`（`:__count` / `:__chunk_N`） | `CachedPlayerJsonStore`（`chunked: true`） | `{ version: 1, nextId, palettes }`（Personal パレット） |

`AdminUtils` の `Manage World DPs`（チャンク一括削除対応）/ `Clear Self DPs` から削除できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/ItemPalette/main.ts) | `commands.ts` / `form.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/ItemPalette/commands.ts) | `/hkutilv2:palette` の定義と登録 |
| [config.ts](../../src/modules/ItemPalette/config.ts) | DP キー・スロット番号・上限値定数 |
| [container.ts](../../src/modules/ItemPalette/container.ts) | `VirtualContainer` のブラウザ・エディタ制御とリトライ処理 |
| [form.ts](../../src/modules/ItemPalette/form.ts) | 管理フォーム群と MainForm 登録 |
| [manager.ts](../../src/modules/ItemPalette/manager.ts) | タブ解決、CRUD、権限チェック、上限チェック |
| [presets.ts](../../src/modules/ItemPalette/presets.ts) | 組み込みパレット定義 |
| [serializer.ts](../../src/modules/ItemPalette/serializer.ts) | `ItemStack` シリアライズ／デシリアライズ／静的生成 |
| [sanitize.ts](../../src/modules/ItemPalette/sanitize.ts) | `SerializedItem` サニタイズ・RGB / lockMode 検証の純粋関数群 |
| [storage.ts](../../src/modules/ItemPalette/storage.ts) | チャンク対応 `CachedWorldJsonStore` / `CachedPlayerJsonStore` とサニタイズ |
| [types.ts](../../src/modules/ItemPalette/types.ts) | 型定義 |

- **@hosikuzu/shared**: `CustomCommandManager`、`DynamicPropertyBuilder`（`CachedWorldJsonStore` / `CachedPlayerJsonStore`）、`Common`（`ActionResult` / `isAdmin` / `isRecord`）、`Logger`
- **パック内コア / util**: `MainForm`、`CustomItemManager`（`CustomItemBuilder.getAll()`）、`FormUI`（`addTwoButtonRow` / `confirmDialog` / `indentLabel` / `showCustomForm` / `waitNextFormTick`）
- **その他**: `@minecraft/vanilla-data`（`MinecraftItemTypes`）、beta `VirtualContainer` API

## 注意点・補足

- 他の画面が閉じかけの場合など（`PreviousScreenClosing` / `ContainerScreenOpen` / `PlayerNotReady`）、`openVirtualContainerWithRetry()` が 2 ticks 間隔で最大 6 回リトライします。
- `container.ts` は `world.afterEvents.virtualContainerItemChange` と `virtualContainerClose` を直接購読しています（shared の `EventManager` には未収録の beta API）。
- `form.ts` 起動時に `setOpenManageHandler(itemPaletteForm)` を呼んで循環 import を回避しています。
