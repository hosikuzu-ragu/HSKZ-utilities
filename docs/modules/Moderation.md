# Moderation

[← モジュール一覧へ戻る](../README.md)

管理者向けのプレイヤー BAN 管理モジュールです。オンラインプレイヤーの ID 指定 BAN と、オフラインプレイヤーの名前指定 BAN（参加時に ID へ自動昇格）に対応します。

## 概要

- プレイヤーの BAN / UNBAN / 一覧確認をコマンドおよび管理フォームから行えます。
- BAN 済みプレイヤーが初回スポーン（`initialSpawn`）すると自動でキックされます。
- **MainForm 登録**: カテゴリ `admin` / タイトル `Moderation` / `order: 60` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:moderation` | `[moderationaction: form \| ban \| unban \| list] [target: string] [reason: string]` | `Admin` | `form`（省略時）で管理フォームを開きます。`ban` / `unban` / `list` はコンソール（サーバー）からも実行可能です。 |

- `ban <target> [reason]`: オンライン中なら ID BAN + キック、オフラインなら名前 BAN（`name:<lower>`）として登録します。
- `unban <target>`: プレイヤー ID または名前（大文字小文字無視）で解除します。
- `list`: BAN 一覧を最大 20 件表示します（`[NAME]` / `[ID]` タグ付き）。

## 機能・UI 仕様

- **Moderation フォーム**（`moderationForm`）
  - 上部ボタン行: `Ban Online` / `Ban by Name`
  - **Banned Players 一覧**（10 件/ページ）: 各項目に `[BAN]` または `[BAN/NAME]` ボタン（クリックで確認後に Unban）と、理由・実行者・マッチ種別を表示します。
- **Ban Online フロー**: 非 Admin のオンラインプレイヤー一覧 → 理由入力（最大 120 文字、デフォルト `"Banned by admin"`）→ 確認ダイアログ → BAN 実行＋キック。
- **Ban by Name フロー**: プレイヤー名と理由入力 → 確認ダイアログ → オンラインなら ID BAN、オフラインなら名前 BAN 登録。
- **自動キック**（`events.ts`）
  - `playerSpawn`（`ev.initialSpawn === true` かつ非 Admin）時に `findBanForPlayer()` で照合します。
  - 名前 BAN（`matchType: "name"`）に一致した場合は、そのプレイヤーの `id` に自動で書き換え（ID BAN へ昇格）てから `kick "<name>" <reason>` を実行します。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin`。
- 管理者（`isAdmin(player)`）は BAN 対象外であり、参加時キックもスキップされます。
- **設定ファイル**（[config.ts](../../src/modules/Moderation/config.ts)）:
  - `MODERATION_BAN_KEY = "MODERATION_BANS"`
  - `MAX_REASON_LENGTH = 120`
  - `FORM_PAGE_SIZE = 10`
  - `DEFAULT_BAN_REASON = "Banned by admin"`
- 内部定数: `MAX_PLAYER_NAME_LENGTH = 32`、`LIST_PREVIEW_LIMIT = 20`。

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| World | `MODERATION_BANS`（`:__count` / `:__chunk_N`） | `CachedWorldJsonStore`（`chunked: true`） | `{ version: 1, entries: Record<string, BanEntry> }` |

`BanEntry` は `id`, `matchType` (`"id" | "name"`), `name`, `reason`, `bannedBy`, `bannedAt` を保持します。`AdminUtils` の `Manage World DPs` でチャンクごと削除できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/Moderation/main.ts) | `commands.ts` / `events.ts` / `form.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/Moderation/commands.ts) | `/hkutilv2:moderation` の定義と登録 |
| [config.ts](../../src/modules/Moderation/config.ts) | DP キー・最大文字数・ページサイズ・デフォルト理由 |
| [events.ts](../../src/modules/Moderation/events.ts) | `playerSpawn`（`initialSpawn`）での BAN 照合とキック |
| [form.ts](../../src/modules/Moderation/form.ts) | 一覧・BAN・UNBAN フォームと MainForm 登録 |
| [manager.ts](../../src/modules/Moderation/manager.ts) | BAN/UNBAN ロジック、名前→ID 昇格、`kick` コマンド実行 |
| [storage.ts](../../src/modules/Moderation/storage.ts) | チャンク対応 `CachedWorldJsonStore` とサニタイズ |
| [types.ts](../../src/modules/Moderation/types.ts) | `BanMatchType`, `BanEntry`, `BanStoreData` 型定義 |

- **@hosikuzu/shared**: `CustomCommandManager`、`EventManager`、`DynamicPropertyBuilder`（`CachedWorldJsonStore`）、`Common`（`ActionResult` / `isAdmin`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addPaginationRow` / `addTwoButtonRow` / `confirmDialog` / `indentLabel` / `paginate` / `showCustomForm` / `waitNextFormTick`）

## 注意点・補足

- キックは Overworld ディメンション経由で `kick "<safeName>" <safeReason>` を実行します（`"`・`\`・改行をサニタイズ）。サーバー環境等で `kick` が失敗した場合は再参加時の制御のみ有効になる旨をフィードバックします。
- 名前指定 BAN のキーは `name:<lowercase>` 形式です。同名プレイヤーの ID BAN が実行された場合は古い名前キーが自動削除されます。
