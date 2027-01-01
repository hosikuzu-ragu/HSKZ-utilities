# HSKZ-utilities ドキュメント

[← パック README へ戻る](../README.md)

Minecraft Bedrock 用ビヘイビアパック **HSKZ-utilities**（beta ライン）のモジュール別リファレンスです。

- **コマンド名前空間**: `hkutilv2`（[src/globalConfig/globalConfig.ts](../src/globalConfig/globalConfig.ts) の `NAME_SPACE`）
- **ログ／チャットプレフィックス**: `§eHKUTIL §8|§r`（同 `LOG_PREFIX`）
- **エントリポイント**: [src/main.ts](../src/main.ts)（モジュール読み込みは [src/modules/index.ts](../src/modules/index.ts)、一覧定義は [src/modules/manifest.ts](../src/modules/manifest.ts) に集約）

---

## 共通エントリーポイント（コア機能）

パック内の共有 UI / アイテム登録基盤は `src/core/` に配置されています。

### MainForm（[src/core/MainForm/main.ts](../src/core/MainForm/main.ts)）

各モジュールが登録したメニューをカテゴリ（`General` / `Tools` / `Admin`）と権限別にまとめて表示する統合ハブフォームです。登録簿（[registry.ts](../src/core/MainForm/registry.ts)、UI 非依存・stable 互換）と beta DDUI レンダラ（[renderer.ts](../src/core/MainForm/renderer.ts)）に分離されています。

- **コマンド**: `/hkutilv2:mainform`（`Any`）
- **カスタムアイテム**: `mainMenu`（`/hkutilv2:customitem.mainMenu`、`minecraft:book`、`Any`）— 右クリックで `MainForm` を開きます。
- 登録アイテムはカテゴリ内で `order` 昇順・`title` 昇順で並び、実行者の `commandPermissionLevel` でフィルタされます。

### CustomItemManager（[src/core/CustomItemManager/index.ts](../src/core/CustomItemManager/index.ts)）

カスタムアイテムの定義（`CustomItemBuilder`）と登録・イベント購読・コマンド生成（`CustomItemManager`）を分離した v2 構成です。組み込みイベントは持たず、イベントアダプタはパック側（[src/core/customItemEvents.ts](../src/core/customItemEvents.ts)）で定義します。

- `CustomItemManager.register(builder)` / `registerAll(...builders)` は副作用（購読・コマンド登録）の前に全件検証を完了させます。
- `CustomItemManager.configure({ commandPrefix })` でコマンドプレフィックスを変更できます（既定 `"customitem."`）。二重呼び出しおよびアイテム登録後の呼び出しは例外として拒否します。
- アイテム識別・刻印は [identifier.ts](../src/core/CustomItemManager/identifier.ts) に集約しています（既存ワールド互換のため `lore[0]` に `<name>`、表示名は既定で `§6<name>`）。
- イベント登録は `defineCustomItemEvent()` で作成したアダプタと `.on(adapter, handler)` に一本化しています（`subscribe` は `unsubscribe` 関数を返す）。
- イベントハンドラ実行時に `player.commandPermissionLevel >= registered.permissionLevel` を検証します。

---

## モジュール一覧

`src/modules/` にある全 18 モジュールの一覧です（[src/modules/manifest.ts](../src/modules/manifest.ts) から `npm run docs:sync` で自動生成）。

<!-- BEGIN:MODULE_TABLE -->
| モジュール | 概要 | MainForm | 主なコマンド | DP |
| :--- | :--- | :--- | :--- | :--- |
| [AdminUtils](./modules/AdminUtils.md) | 診断フォーム・DP 管理・ディメンション TP・ID 指定アイテム付与 | `admin` (70) | `/hkutilv2:dimtp`, `/hkutilv2:giveid` | 参照・削除のみ |
| [CustomItemTools](./modules/CustomItemTools.md) | 建築・調査・編集・移動用カスタムアイテム 11 種と取得フォーム | `tools` (10) | `/hkutilv2:customitem.<name>` | なし |
| [EffectManager](./modules/EffectManager.md) | プレイヤー別の永続エフェクト管理（amplifier 0〜255） | `general` (20) | `/hkutilv2:effectmanager` | Player |
| [FlySpeedChanger](./modules/FlySpeedChanger.md) | 飛行移動速度のカスタマイズ（0〜16 段階） | `general` (30) | `/hkutilv2:flyspeed` | Player |
| [FormTests](./modules/FormTests.md) | 開発・検証用の旧 UI / beta DDUI テストフォーム集 | 未登録 | `/hkutilv2:test` | なし |
| [InfoBar](./modules/InfoBar.md) | 座標・向き・チャンク・TPS・時刻等のアクションバー表示 | `general` (40) | `/hkutilv2:infobar` | Player |
| [ItemPalette](./modules/ItemPalette.md) | `VirtualContainer` タブ式アイテムパレットと編集機能 | `tools` (20) | `/hkutilv2:palette` | World / Player |
| [Moderation](./modules/Moderation.md) | ID / オフライン名前指定 BAN 管理と参加時自動キック | `admin` (60) | `/hkutilv2:moderation` | World |
| [Restriction](./modules/Restriction.md) | 爆発・天候・危険物・透明化・スペクテイター可視化の制限 | `admin` (40) | `/hkutilv2:restriction` | World |
| [Spectating](./modules/Spectating.md) | 対象プレイヤーへのフリーカメラ追従・ズーム観戦 | `admin` (30) | `/hkutilv2:setspectating`, `/hkutilv2:spectating` | なし |
| [StructureList](./modules/StructureList.md) | ワールド／パックのストラクチャー一覧・詳細・配置・削除 | `admin` (20) | `/hkutilv2:structurelist` | なし |
| [SystemNotice](./modules/SystemNotice.md) | 起動・参加/退出・ゲームルール変更・停止等の自動通知 | 未登録 | なし | なし |
| [SystemUtils](./modules/SystemUtils.md) | Tick・TPS・JST 時刻の確認コマンド群 | 未登録 | `/hkutilv2:currenttick`, `/hkutilv2:tps`, `/hkutilv2:now` | なし |
| [Timer](./modules/Timer.md) | 全体共有カウントダウンタイマー／ストップウォッチ | `admin` (80) | `/hkutilv2:timer` | なし |
| [TimeSignal](./modules/TimeSignal.md) | 一定間隔（既定 15 分）の JST 時報通知 | 未登録 | なし | なし |
| [TPSCaution](./modules/TPSCaution.md) | 継続的な TPS 低下の警告・回復通知 | 未登録 | なし | なし |
| [Waypoint](./modules/Waypoint.md) | フォルダ階層・権限付きグローバルウェイポイント | `general` (10) / `admin` (10) | `/hkutilv2:waypoint` | World / Player |
| [WorldBorder](./modules/WorldBorder.md) | 円形／正方形ワールドボーダー（騎乗抜け対策付き） | `admin` (50) | `/hkutilv2:worldborder` | World |
<!-- END:MODULE_TABLE -->

---

## コマンド早見表

名前空間はすべて `/hkutilv2:` です。

| コマンド | 権限 | モジュール | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:mainform` | `Any` | MainForm（コア） | 統合メインフォームを開く |
| `/hkutilv2:customitem.mainMenu` | `Any` | MainForm（コア） | メインメニュー本を取得 |
| `/hkutilv2:dimtp <targets> <destination> [dimtpdimension]` | `Admin` | [AdminUtils](./modules/AdminUtils.md) | ディメンション指定 TP |
| `/hkutilv2:giveid <targets> <itemid> [amount]` | `Admin` | [AdminUtils](./modules/AdminUtils.md) | 文字列 ID 指定でアイテム付与 |
| `/hkutilv2:customitem.blockStateChecker` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | ブロックステート確認スティック取得 |
| `/hkutilv2:customitem.blockStateEditor` | `Admin` | [CustomItemTools](./modules/CustomItemTools.md) | ブロックステート編集ロッド取得 |
| `/hkutilv2:customitem.signEditor` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | 看板編集スティック取得 |
| `/hkutilv2:customitem.teleporter` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | 視線先テレポートコンパス取得 |
| `/hkutilv2:customitem.superAxe` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | 連鎖破壊オノ取得 |
| `/hkutilv2:customitem.superPickaxe` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | 鉱石等連鎖破壊ツルハシ取得 |
| `/hkutilv2:customitem.hyperPickaxe` | `Admin` | [CustomItemTools](./modules/CustomItemTools.md) | 無制限連鎖破壊ツルハシ取得 |
| `/hkutilv2:customitem.ironDoorUnlocker` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | 鉄のドア開閉フック取得 |
| `/hkutilv2:customitem.measure` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | 2 点間距離計測チェーン取得 |
| `/hkutilv2:customitem.marker` | `Any` | [CustomItemTools](./modules/CustomItemTools.md) | デバッグマーカートーチ取得 |
| `/hkutilv2:customitem.structureSaver` | `Admin` | [CustomItemTools](./modules/CustomItemTools.md) | ストラクチャー保存ツール取得 |
| `/hkutilv2:effectmanager [effectid] [enable] [amplifier]` | `Any` | [EffectManager](./modules/EffectManager.md) | 永続エフェクト管理 |
| `/hkutilv2:flyspeed [speed]` | `Any` | [FlySpeedChanger](./modules/FlySpeedChanger.md) | 飛行速度設定フォーム／直接変更 |
| `/hkutilv2:test <formkind>` | `Admin` | [FormTests](./modules/FormTests.md) | 開発用 UI テスト画面を表示 |
| `/hkutilv2:infobar [form\|toggle]` | `Any` | [InfoBar](./modules/InfoBar.md) | アクションバー表示設定／切替 |
| `/hkutilv2:palette [open\|manage] [name]` | `Any` | [ItemPalette](./modules/ItemPalette.md) | アイテムパレットを開く／管理 |
| `/hkutilv2:moderation [form\|ban\|unban\|list] [target] [reason]` | `Admin` | [Moderation](./modules/Moderation.md) | プレイヤー BAN 管理 |
| `/hkutilv2:restriction` | `Admin` | [Restriction](./modules/Restriction.md) | ワールド制限設定フォーム |
| `/hkutilv2:setspectating [player]` | `Admin` | [Spectating](./modules/Spectating.md) | スペクテイトカメラ固定／解除 |
| `/hkutilv2:spectating` | `Admin` | [Spectating](./modules/Spectating.md) | スペクテイト選択フォーム |
| `/hkutilv2:structurelist [form\|world\|pack\|all] [filter] [page]` | `Admin` | [StructureList](./modules/StructureList.md) | ストラクチャー一覧・配置・削除 |
| `/hkutilv2:currenttick` | `Admin` | [SystemUtils](./modules/SystemUtils.md) | 現在の Tick を表示 |
| `/hkutilv2:tps` | `Admin` | [SystemUtils](./modules/SystemUtils.md) | 現在の TPS を表示 |
| `/hkutilv2:now` | `Any` | [SystemUtils](./modules/SystemUtils.md) | 現在の JST 日時を表示 |
| `/hkutilv2:timer` | `Admin` | [Timer](./modules/Timer.md) | グローバルタイマー管理フォーム |
| `/hkutilv2:waypoint [action] [path] [any\|admin]` | `Any`（一部 `Admin`） | [Waypoint](./modules/Waypoint.md) | ウェイポイント閲覧・移動・管理 |
| `/hkutilv2:worldborder` | `Admin` | [WorldBorder](./modules/WorldBorder.md) | ワールドボーダー設定フォーム |

---

## DynamicProperty 一覧

チャンク分割ストア（`chunked: true`）は実キーとして `<KEY>:__count` と `<KEY>:__chunk_N` を使用します。[AdminUtils](./modules/AdminUtils.md) の `Manage World DPs` では論理キー単位にグルーピングされ一括削除できます。

| スコープ | キー | チャンク分割 | モジュール | 用途 |
| :--- | :--- | :--- | :--- | :--- |
| World | `ITEM_PALETTE_GLOBAL` | あり | [ItemPalette](./modules/ItemPalette.md) | グローバルカスタムパレット |
| World | `MODERATION_BANS` | あり | [Moderation](./modules/Moderation.md) | BAN エントリ一覧 |
| World | `RESTRICTION_CONFIG` | なし | [Restriction](./modules/Restriction.md) | ワールド制限設定 |
| World | `WAYPOINT_STORE` | あり | [Waypoint](./modules/Waypoint.md) | フォルダ・ウェイポイント階層データ |
| World | `WORLD_BORDER_CONFIG` | なし | [WorldBorder](./modules/WorldBorder.md) | ワールドボーダー設定 |
| Player | `EFFECT_CONFIG` | なし | [EffectManager](./modules/EffectManager.md) | 永続エフェクト設定 |
| Player | `FLY_SPEED`（旧 `flyspeed`） | なし | [FlySpeedChanger](./modules/FlySpeedChanger.md) | 飛行速度（`0` で削除、旧キーは読込フォールバック） |
| Player | `INFOBAR_CONFIG` | なし | [InfoBar](./modules/InfoBar.md) | アクションバー表示項目設定 |
| Player | `ITEM_PALETTE_PERSONAL` | あり | [ItemPalette](./modules/ItemPalette.md) | 個人カスタムパレット |
| Player | `WAYPOINT_QUICK_TP` | なし | [Waypoint](./modules/Waypoint.md) | Quick TP 有効フラグ |
| Player | `WAYPOINT_PREV_POS` | なし | [Waypoint](./modules/Waypoint.md) | 直前の TP 前座標 |
| Player | `WAYPOINT_FAVORITES` | なし | [Waypoint](./modules/Waypoint.md) | お気に入りウェイポイント ID 一覧 |
| Player | `WAYPOINT_RECENT` | なし | [Waypoint](./modules/Waypoint.md) | 最近利用したウェイポイント ID 一覧 |

---

## モジュールの有効化・無効化

モジュール一覧は [src/modules/manifest.ts](../src/modules/manifest.ts)、読み込みは [src/modules/index.ts](../src/modules/index.ts) で一元管理しており、CI（`npm run check:docs`）で両者と `docs/README.md` のモジュール表・MainForm 紐付けの一致を検証します。

モジュールを無効化（取り外し）する場合は、`src/modules/index.ts` のコメントアウトではなく、次の手順に統一してください。

1. [src/modules/manifest.ts](../src/modules/manifest.ts) の `MODULE_MANIFEST` から該当エントリを削除する
2. [src/modules/index.ts](../src/modules/index.ts) から該当モジュールの `import` を削除する
3. `npm run docs:sync` で `docs/README.md` のモジュール表を再生成する
4. `npm run check` / `npm run check:docs` / `npm run build` を実行する

> **注記**: モジュールディレクトリ（`src/modules/<Name>/`）を残したまま無効化すると `docs/modules/<Name>.md` の孤立チェックと合わせて CI の整合性チェックに引っかかるため、完全に取り除く場合はディレクトリと個別ドキュメントも削除してください。また、`ActionBarManager` は `InfoBar`（優先度 `10`）と `Timer`（優先度 `50`）で共有しています。`InfoBar` を外した場合、`ActionBarManager.addMuteItem()` による `wooden_axe` / `mc:debug_stick` 保持時のミュートも登録されなくなります。
