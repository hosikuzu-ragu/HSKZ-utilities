# CustomItemTools

[← モジュール一覧へ戻る](../README.md)

建築・調査・編集・移動を支援する 11 種のカスタムアイテム群と、それらを一覧から取得できるフォームを提供するモジュールです。

## 概要

- `CustomItemBuilder` を使ってカスタムアイテムを自己登録し、各アイテムに `/hkutilv2:customitem.<name>` コマンドを自動生成します。
- **MainForm 登録**: カテゴリ `tools` / タイトル `Custom Items` / `order: 10` / 必要権限 `CommandPermissionLevel.Any`（各アイテムの表示・付与は個別の `permissionLevel` でフィルタ）
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します（個別ツールのみ無効化する場合は [src/modules/CustomItemTools/main.ts](../../src/modules/CustomItemTools/main.ts) の該当 import をコメントアウトし、コマンド一覧と整合させてください）。

## コマンド

本モジュール独自の管理コマンドはありませんが、`CustomItemBuilder.register()` により以下のアイテム付与コマンドが自動登録されます。

| コマンド | 引数 | 権限 | ベースアイテム | 説明 |
| :--- | :--- | :--- | :--- | :--- |
| `/hkutilv2:customitem.blockStateChecker` | なし | `Any` | `minecraft:stick` | ブロックの ID・座標・全ステートを表示 |
| `/hkutilv2:customitem.blockStateEditor` | なし | `Admin` | `minecraft:blaze_rod` | ブロックステート編集フォームを開く |
| `/hkutilv2:customitem.signEditor` | なし | `Any` | `minecraft:stick` | 看板テキスト・色・ロウ引き編集フォームを開く |
| `/hkutilv2:customitem.teleporter` | なし | `Any` | `minecraft:compass` | 視線先へテレポート（最大 200 ブロック） |
| `/hkutilv2:customitem.superAxe` | なし | `Any` | `minecraft:stone_axe` | 原木・葉などの連鎖破壊 |
| `/hkutilv2:customitem.superPickaxe` | なし | `Any` | `minecraft:stone_pickaxe` | 鉱石・砂利・石材系の連鎖破壊 |
| `/hkutilv2:customitem.hyperPickaxe` | なし | `Admin` | `minecraft:netherite_pickaxe` | 全種ブロック対象の無制限連鎖破壊 |
| `/hkutilv2:customitem.ironDoorUnlocker` | なし | `Any` | `minecraft:tripwire_hook` | 鉄のドア／トラップドアを開閉 |
| `/hkutilv2:customitem.measure` | なし | `Any` | `minecraft:iron_chain` | 2 点間距離と直線通過ブロック数を計測 |
| `/hkutilv2:customitem.marker` | なし | `Any` | `minecraft:redstone_torch` | デバッグボックス／ラインを描画 |
| `/hkutilv2:customitem.structureSaver` | なし | `Admin` | `minecraft:echo_shard` | 2 点選択範囲をストラクチャー保存 |

## 機能・UI 仕様

### Custom Items フォーム（`form.ts`）

- 実行者の `commandPermissionLevel` で実行可能なカスタムアイテム（コアの `mainMenu` を含む `CustomItemBuilder.getAll()` の全項目）を 10 件/ページで表示します。
- ボタンクリックでアイテムをインベントリへ付与します（`Admin` 権限アイテムには `[ADMIN]` ラベルが付記されます）。

### 各ツールの操作方法

- **`blockStateChecker`**: ブロックを右クリックすると、タイプ ID・座標・`permutation.getAllStates()` の JSON をチャット出力します。
- **`blockStateEditor`** (`Admin`): ブロックを右クリックすると `Block State Editor` フォームを開きます。`boolean` はトグル、`BlockStates.get(key).validValues` がある項目はドロップダウン、その他は読み取り専用ラベルで表示します。
- **`signEditor`**: 看板を右クリックすると `Sign Editor` フォーム（`Waxed`、`Front`/`Back` のテキストと `Dye Color`）を開きます。改行は `\n` で入力します。ロウ引き済み看板の編集には `isAdmin(player)` が必要です。
- **`teleporter`**: 右クリックで視線先のブロック手前（1 ブロック手前、ヒットなしの場合は 200 ブロック先）へ `checkForBlocks: true` でテレポートし、直後に埋まり解除（`unstuck`）を試行します。
- **`superAxe` / `superPickaxe` / `hyperPickaxe`**: 対象ブロックを破壊すると、`system.runJob` による BFS（26 近傍・最大距離 `16`）で同種ブロックを連鎖破壊します。処理中に右クリック（`itemUse`）すると中断できます。
- **`ironDoorUnlocker`**: 鉄のドア／トラップドアを右クリックすると `open_bit` を反転します（ドアの上段をクリックした場合は下段に作用します）。
- **`measure`**: 左クリック（破壊）で Pos1、右クリックで Pos2 を設定し、距離・直線通過ブロック数・デバッグラインと通過ブロックのハイライト（`256` ブロック以下のみ）を表示します。スニーク＋右クリック（空中）で消去します。
- **`marker`**: 右クリックでボックス／ラインを描画、左クリックで直前位置を更新（`both`/`box` モード時はボックスも描画）、スニーク＋左クリック（攻撃スイング）でモード切り替え（`both` → `box` → `line`）、スニーク＋右クリック（空中）で全マーカーを消去します。
- **`structureSaver`** (`Admin`): 左クリックで Pos1、右クリックで Pos2 を設定（白い境界ボックスを表示）。スニーク＋右クリック（空中）で `Structure Saver` フォームを開き、ID（名前空間省略時は `mystructure:<id>`）・`Include Blocks`・`Include Entities`・`Save Mode`（`World` / `Memory`）を指定して保存します。既存 ID がある場合は上書き確認ダイアログが出ます。

## 権限・設定

- `blockStateEditor`、`hyperPickaxe`、`structureSaver`: `CommandPermissionLevel.Admin`
- `signEditor`: 付与・通常看板は `Any`、ロウ引き済み看板（`isWaxed`）は `isAdmin(player)` が必須。
- その他: `CommandPermissionLevel.Any`
- 設定ファイルなし（主な内部定数: `teleporter` の `MAX_DISTANCE = 200`、`measure` の `MAX_HIGHLIGHT_BLOCKS = 256`、`chainDestruction` のデフォルト `maxDistance = 16`、`form.ts` の `PAGE_SIZE = 10`）。

## 永続データ（DynamicProperty）

なし（`marker` と `TwoPointSelectionManager` の選択状態・描画シェイプは `createPlayerStore` によるインメモリ管理で、`playerLeave` 時に自動削除されます）。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/CustomItemTools/main.ts) | 全ツールと `form.ts` を読み込むエントリポイント |
| [form.ts](../../src/modules/CustomItemTools/form.ts) | `Custom Items` 一覧フォームと MainForm 登録 |
| [tools/blockStateChecker.ts](../../src/modules/CustomItemTools/tools/blockStateChecker.ts) | `blockStateChecker` 実装 |
| [tools/blockStateEditor.ts](../../src/modules/CustomItemTools/tools/blockStateEditor.ts) | `blockStateEditor` 実装 |
| [tools/chainDestruction.ts](../../src/modules/CustomItemTools/tools/chainDestruction.ts) | `superAxe` / `superPickaxe` / `hyperPickaxe` と共通連鎖破壊処理 |
| [tools/ironDoorUnlocker.ts](../../src/modules/CustomItemTools/tools/ironDoorUnlocker.ts) | `ironDoorUnlocker` 実装 |
| [tools/marker.ts](../../src/modules/CustomItemTools/tools/marker.ts) | `marker` 実装 |
| [tools/measure.ts](../../src/modules/CustomItemTools/tools/measure.ts) | `measure` 実装（`TwoPointSelectionManager` 使用） |
| [tools/selectionHelper.ts](../../src/modules/CustomItemTools/tools/selectionHelper.ts) | 2 点選択範囲・デバッグボックス管理の共通ヘルパー |
| [tools/signEditor.ts](../../src/modules/CustomItemTools/tools/signEditor.ts) | `signEditor` 実装 |
| [tools/structureSaver.ts](../../src/modules/CustomItemTools/tools/structureSaver.ts) | `structureSaver` 実装（`TwoPointSelectionManager` 使用） |
| [tools/teleporter.ts](../../src/modules/CustomItemTools/tools/teleporter.ts) | `teleporter` 実装 |

- **@hosikuzu/shared**: `PlayerStore`（`createPlayerStore`）、`Common`（`isAdmin`）、`Math`（`vec3utils`）、`Logger`（`messageBuilder`）
- **パック内コア / util**: `CustomItemManager`、`MainForm`、`FormUI`（`addPaginationRow` / `addTwoButtonRow` / `confirmDialog` / `indentLabel` / `paginate` / `showCustomForm` / `waitNextFormTick`）
- **その他**: `@minecraft/debug-utilities`（`DebugBox` / `DebugLine` / `debugDrawer`）、`@minecraft/vanilla-data`

## 注意点・補足

- `measure` / `marker` / `structureSaver` の描画には `@minecraft/debug-utilities` の `debugDrawer` を使用します。
- `chainDestruction` は中断監視のために `world.beforeEvents.itemUse` を直接一時購読し、`finally` ブロックまたは中断コールバックで購読解除します。
- `TwoPointSelectionManager` はディメンション移動時に選択座標とシェイプを自動リセットします。
