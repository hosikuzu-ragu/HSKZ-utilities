# Waypoint

[← モジュール一覧へ戻る](../README.md)

フォルダ階層（ツリー構造）と権限管理を備えた、ワールド共有のグローバルウェイポイント管理モジュールです。

## 概要

- フォルダとウェイポイントをファイルシステムのような階層で整理でき、ノードごとの権限（`any` / `admin`、フォルダの `admin` 権限は配下へ継承）を制御できます。
- プレイヤーごとに Quick TP・直前位置への帰還（`back`）・お気に入り（最大 30 件）・最近使った履歴（最大 5 件）を保持します。
- **MainForm 登録**:
  - カテゴリ `general` / タイトル `Waypoints` / `order: 10` / 必要権限 `CommandPermissionLevel.Any`（`browse` モード）
  - カテゴリ `admin` / タイトル `Waypoints Editor` / `order: 10` / 必要権限 `CommandPermissionLevel.Admin`（`editor` モード）
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:waypoint` | `[waypointaction: form \| editor \| tp \| back \| add \| mkdir \| list \| tree \| rm] [path: string] [waypointperm: any \| admin]` | `Any`（一部 `Admin` 必須） | サブコマンドでフォーム起動・移動・管理を行います。 |

| サブコマンド | 必要権限 | 説明 |
| :--- | :--- | :--- |
| `form [path]` | `Any` | 閲覧用エクスプローラーを開きます（フォルダパス指定可）。 |
| `editor [path]` | `Admin` | 編集用エクスプローラーを開きます。 |
| `tp <path>` | `Any` | 指定パスのウェイポイントへテレポートします。 |
| `back` | `Any` | テレポート直前の保存位置へ戻ります（現在の位置とスワップ）。 |
| `list [path]` | `Any` | 指定フォルダ直下の一覧を表示します（最大 20 件）。 |
| `tree [path]` | `Any` | 階層ツリーを表示します（最大 60 行）。 |
| `add <path> [any\|admin]` | `Admin` | 現在座標・向きでウェイポイントを作成します（途中フォルダは自動作成）。 |
| `mkdir <path> [any\|admin]` | `Admin` | フォルダを作成します（途中フォルダも作成、末尾のみ指定権限）。 |
| `rm <path>` | `Admin` | 対象フォルダ（中身ごと再帰削除）またはウェイポイントを削除します。ルート `/` は削除不可。 |

## 機能・UI 仕様

- **エクスプローラーフォーム**（`forms/explorer.ts`）
  - `browse` モード（ルート表示かつ非検索時）: `Back to Prev Pos`（直前位置がある場合）、`Favorites`（`[FAV]`）、`Recent`（`[REC]`）を表示します。
  - 一覧（10 件/ページ）: `[DIR]` / `[WP]` ボタンと下段のメタ情報（件数 / ディメンションと座標 / `[ADMIN]` タグ）。
  - 下部操作エリア:
    - `editor` モード（非検索時）: `+ Waypoint` / `+ Folder`、サブフォルダ内では `Manage Folder`。
    - `Search (all folders)` テキスト入力 + `Search`（検索中は `Clear` も表示）。名前・フルパス・説明文の部分一致検索。
    - `browse` モードのみ: `Quick TP` トグル（ON にすると一覧のウェイポイント選択で詳細画面を挟まず即テレポート）。
- **詳細・フォルダ管理フォーム**（`forms/detail.ts`）
  - ウェイポイント詳細: パス・ディメンション・座標・向き・権限（親からの継承時は `any (inherited: admin)` 表示）・メモ・作成者を表示。`Teleport` / `Add Favorite`・`Remove Favorite`、編集モードでは `Edit` / `Move` / `Delete`（確認ダイアログ付き）を表示。
  - フォルダ管理: 配下のフォルダ数・ウェイポイント数を表示し、`Edit` / `Move` / `Delete`（中身を再帰削除する確認ダイアログ付き）を提供。
- **作成・編集・移動フォーム**（`forms/editors.ts`）
  - ウェイポイント作成/編集: 名前・メモ・権限・ディメンション・`X`/`Y`/`Z`/`Pitch (-90 to 90)`/`Yaw` の数値入力・`Use Current Pos` ボタン。
  - フォルダ作成/編集: 名前・権限（`Admin Only (locks subtree)`）。
  - 移動フォーム: 自身・現在親・自身の子孫を除外した移動先フォルダを選択。

## 権限・設定

- `admin` 権限が付与されたフォルダは配下すべてのノードに対して `admin` 権限が継承されます（`getEffectivePermissionInStore`）。
- 名前は `1`〜`48` 文字、`/` および `.` / `..` は使用不可。同名ノードの重複は同一親フォルダ内で禁止（大文字小文字無視）。
- **設定ファイル**（[config.ts](../../src/modules/Waypoint/config.ts)）:
  - `WAYPOINT_STORE_KEY = "WAYPOINT_STORE"`
  - `WAYPOINT_QUICK_TP_KEY = "WAYPOINT_QUICK_TP"`
  - `WAYPOINT_PREV_POS_KEY = "WAYPOINT_PREV_POS"`
  - `WAYPOINT_FAVORITES_KEY = "WAYPOINT_FAVORITES"`
  - `WAYPOINT_RECENT_KEY = "WAYPOINT_RECENT"`
  - `MAX_NAME_LENGTH = 48` / `MAX_DESCRIPTION_LENGTH = 200`
  - `MAX_FAVORITES = 30` / `MAX_RECENT = 5`
  - `FORM_PAGE_SIZE = 10` / `CHAT_PAGE_SIZE = 20` / `MAX_TREE_LINES = 60`

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| World | `WAYPOINT_STORE`（`:__count` / `:__chunk_N`） | `CachedWorldJsonStore`（`chunked: true`） | `{ version: 1, nextId, nodes }`（全フォルダ・ウェイポイント） |
| Player | `WAYPOINT_QUICK_TP` | `PlayerDynamicProperty`（boolean） | Quick TP 有効フラグ |
| Player | `WAYPOINT_PREV_POS` | `CachedPlayerJsonStore` | 直前位置 `{ dimensionId, location, rotation }` |
| Player | `WAYPOINT_FAVORITES` | `CachedPlayerJsonStore` | お気に入り ID 配列（最大 30 件） |
| Player | `WAYPOINT_RECENT` | `CachedPlayerJsonStore` | 最近利用した ID 配列（最大 5 件） |

`AdminUtils` の `Manage World DPs`（チャンク一括削除対応）/ `Clear Self DPs` で削除できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/Waypoint/main.ts) | `commands.ts` / `form.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/Waypoint/commands.ts) | `/hkutilv2:waypoint` と各サブコマンドの実装 |
| [config.ts](../../src/modules/Waypoint/config.ts) | DP キー・上限値・名前/座標バリデーションと整形 |
| [form.ts](../../src/modules/Waypoint/form.ts) | 画面遷移ループと MainForm 登録（`Waypoints` / `Waypoints Editor`） |
| [forms/shared.ts](../../src/modules/Waypoint/forms/shared.ts) | フォーム共通定数・メタ情報整形ヘルパー |
| [forms/explorer.ts](../../src/modules/Waypoint/forms/explorer.ts) | フォルダ閲覧・検索・お気に入り・履歴フォーム |
| [forms/detail.ts](../../src/modules/Waypoint/forms/detail.ts) | ウェイポイント詳細・フォルダ管理・削除確認フォーム |
| [forms/editors.ts](../../src/modules/Waypoint/forms/editors.ts) | ウェイポイント/フォルダ作成・編集・移動フォーム |
| [manager.ts](../../src/modules/Waypoint/manager.ts) | CRUD・移動・再帰削除などのファサード |
| [playerActions.ts](../../src/modules/Waypoint/playerActions.ts) | テレポート・帰還・お気に入り・履歴操作 |
| [storage.ts](../../src/modules/Waypoint/storage.ts) | チャンク対応 World DP・Player DP 読み書きと破損/循環参照修復 |
| [treeHelpers.ts](../../src/modules/Waypoint/treeHelpers.ts) | ストレージ経由のツリー操作ラッパーと純粋関数の再エクスポート |
| [treePure.ts](../../src/modules/Waypoint/treePure.ts) | パス解析・権限継承・ツリー描画・検索・移動先計算の純粋関数群 |
| [types.ts](../../src/modules/Waypoint/types.ts) | ノード・ストア・保存位置の型定義 |

- **@hosikuzu/shared**: `CustomCommandManager`、`DynamicPropertyBuilder`（`CachedWorldJsonStore` / `CachedPlayerJsonStore` / `PlayerDynamicProperty`）、`Common`（`ActionResult` / `isAdmin` / `isRecord`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addPaginationRow` / `addTwoButtonRow` / `confirmDialog` / `indentLabel` / `paginate` / `parseFiniteNumber` / `showCustomForm` / `waitNextFormTick`）

## 注意点・補足

- `storage.ts` の `repairStore()` は、存在しない `parentId` や循環参照を検出した場合に自動でルート（`null`）へ修復します。
- `back` はテレポート実行前の位置を現在位置で上書きするため、連続で実行すると 2 地点間を往復できます。
- フォルダ削除時は `confirmDeleteNode()` に配下の総フォルダ数・総ウェイポイント数が表示され、確認後に再帰削除します。
