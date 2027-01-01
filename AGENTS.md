# AGENTS.md — コア更新期間の作業ルール

このリポジトリで作業するエージェント（agy 等）は、作業前にこのファイルを読むこと。
通常のパックのルールは `README.md`、移行時の判断は `MIGRATION-NOTES.md` にある。
ここには「コア更新期間だけの事情」を書く。

## いま何が起きているか

- 共通部品（CustomCommandManager / EventManager / Scheduler / Logger）は通常
  別リポジトリ `minecraft-beta-script-shared` から `@hosikuzu/shared` として
  git 依存（タグ固定）で取り込んでいる。
- コアのリファクタ・更新のため、一時的にその `src/` をこのリポジトリの
  `src/shared/` へ丸ごと写し、import を相対パスに書き換えた状態にある
  （写した元: `minecraft-beta-script-shared` の `v2.13.0-beta.1.26.70-1`）。
- この期間は **このリポジトリが共通部品の唯一の正**。shared 側リポジトリ
  （beta / stable 両方）は凍結されており、直接編集しない。
- 作業が終わったら、担当者が `src/shared/` を shared 側へ切り戻し
  （beta / stable 両ラインへ移植、EventManager 生成層の再生成、新タグ発行）、
  import を `@hosikuzu/shared/...` に戻して通常状態へ復帰させる。
  切り戻しはディレクトリ単位の差分で行うため、下の境界ルールが重要になる。

## 境界ルール（切り戻しを壊さないため）

- `src/shared/` は自己完結させる。**`src/shared/` の中から、このパック側
  （`src/modules/`、`src/core/`、`src/globalConfig/` 等）を import しない。**
  依存の向きは常にパック側 → `src/shared/` の一方向。
  パック固有の値が必要になったら、import ではなく引数や setter で渡す
  （既存例: `setCustomCommandNameSpace()` を `src/setup.ts` から呼ぶ形）。
- `@hosikuzu/shared` への依存を package.json に戻さない。import は相対パス
  （`.ts` 拡張子付き、既存コードと同じ書き方）で書く。
  なお `src/shared/` 内のコメントに残る `@hosikuzu/shared/...` 表記は
  切り戻し後の姿を示すものなので、そのまま残してよい。
- ファイルを境界の向こう側へ移動しない（`src/shared/` ⇔ パック側）。
  どうしても必要なら、下の引き継ぎメモに理由と移動内容を書くこと。
  `src/shared/` 内でのリネーム・分割・統合は自由だが、引き継ぎメモに残す。
- パック内に元からある core（`src/core/CustomItemManager/`、
  `src/core/MainForm/`）と `src/utils/DynamicPropertyBuilder/` は
  パック側の部品として自由に触ってよい。shared へ昇格させたくなったら、
  勝手に `src/shared/` へ移さず引き継ぎメモに提案として書く。

## EventManager の生成層

- `src/shared/core/EventManager/generated/` は生成物。**手で編集しない**
  （再生成で上書きされる。ファイル冒頭にも明記してある）。
- 新しいイベントや API 変更で生成層の更新が必要になったら、手修正で
  ごまかさず、引き継ぎメモに「何が・なぜ必要か」を書いて止める。
  再生成は切り戻し時に担当者が行う。
- 生成スクリプトの例外表で吸収すべき誤変換を見つけたら、それも
  引き継ぎメモに書く（生成スクリプト自体は shared 側にある）。

## stable ラインへの配慮

- このパックは beta ラインだが、共通部品の実装は stable ライン
  （`minecraft-script-shared`）と同内容を保つ決まりになっている。
  切り戻し時に stable 側へも移植される。
- そのため `src/shared/` の手書きコードでは、beta 専用 API を無条件に
  使わない。使う必要がある場合は、引き継ぎメモにその箇所と理由を書く。
- EventManager の beta / stable エントリ分離の構造
  （`beta.ts` が生成層を選ぶ形）は崩さない。

## 公開 API を変えるとき

- `src/shared/` の公開 API（export 名・シグネチャ・挙動）を変えたら、
  このパック側の利用箇所を同じ変更の中で追随させる。
- 破壊的変更は引き継ぎメモに一覧で残す（切り戻し後、他のパック
  （HSKZ-spectating / HSKZ-general-timer / Siege-Addon-static）が
  追随する際の材料になる）。
- CustomCommandManager の正式実装（v2 構成）: 旧 WIP だった `v2manager.js` の構想を完成させ、`builder.ts`（`CustomCommandBuilder`: 定義の組み立て専用）と `manager.ts`（`CustomCommandManager`: `register(builder)` / `registerAll(...builders)` による一括登録）へ分離済み。旧 `main.ts` と `CustomCommandBuilderV2` は廃止。

## バージョンとビルド

- `@minecraft/*` の devDependencies は beta 版に **exact 固定**する
  （`^` を付けると preview 系の別版に飛ぶ）。API 世代を上げる作業を
  指示された場合のみ、package.json と manifest.json の対応を揃えて上げ、
  引き継ぎメモに記録する。指示なく上げない。
- ソースは `src/` の TypeScript のみ。`scripts/main.js` はビルド成果物で、
  手で触らないが、ソース変更と一緒にコミットする
  （clone しただけでゲームが読める状態を保つ）。
- 作業の区切りごとに次を通すこと:
  - `npm run check`（tsc --noEmit、エラー 0）
  - `npm run build`（prebuild で型チェックも走る）
- コミットは話題ごとに分ける。vendor 状態への移行コミットと
  リファクタのコミットを混ぜない（切り戻しの差分を取るため）。

## 引き継ぎメモ

エージェントは、上のルールで「引き継ぎメモに書く」とされた事項を
ここへ追記すること。日付と、関係するファイル名を添える。

- **2027-01-01** `src/shared/` 内部リファクタ（非破壊・stable 互換）
  - `src/shared/utils/Logger/logger.ts`: `setLoggerLogPrefix(logPrefix: string)` を追加。パック側の重複ファイル `src/utils/logger.ts` を廃止し、`src/shared/utils/Logger/index.ts` に一本化。
  - `src/shared/core/Scheduler/main.ts`: `interval` の下限・整数正規化（`Math.max(1, Math.floor(interval))`）、`delete()` 時の空バケット削除、実行中 `delete()` 安全化のためのスナップショット走査を追加。
  - `src/shared/core/EventManager/EventRegistry.ts`: `handlerIndex`（`handlerId -> eventName`）を追加して `off()` を O(1) 化、エラーログに `[EventManager]` プレフィックスを付与。`generated/` および `beta.ts` は未変更。
- **2027-01-01** stable 互換ユーティリティの `src/shared/utils/` への昇格・移動（ユーザー承認済み）
  - `src/utils/time.ts` → `src/shared/utils/Time/`（`time.ts`, `index.ts`）
  - `src/utils/common.ts` → `src/shared/utils/Common/`（`common.ts`, `index.ts`: `ActionResult`, `isRecord`, `isAdmin`）
  - `src/utils/Math/` → `src/shared/utils/Math/`（`_Utils.ts`, `vec2utils.ts`, `vec3utils.ts`, `vecXZutils.ts`, `index.ts`）
  - `src/utils/DynamicPropertyBuilder/` → `src/shared/utils/DynamicPropertyBuilder/`（`DynamicPropertyBuilder.ts`, `cachedStore.ts`, `index.ts`）。`EntityDynamicProperty` / `EntityChunkedStringProperty` / `EntityChunkedJsonProperty` を追加し、`DynamicPropertyBuilder` / `Chunked*` 本体・型も re-export。
  - `src/utils/getTPS.ts` → `src/shared/utils/TPS/`（`getTPS.ts`, `index.ts`）。import 時に `system.runInterval` を登録する副作用があるため、`src/shared/utils/index.ts` からは re-export せずサブパス専用とした。
  - 昇格したコードはいずれも stable API のみを使用（beta 専用 API なし）。`src/utils/FormUI/`（beta DDUI 依存）および `src/utils/commandHelpers.ts`（CustomCommandManager 分離予定のため保留）はパック側に残した。
  - **切り戻し時の注意**: shared 側 `package.json` の `exports` に `"./utils/TPS"`（必要に応じて `./utils/Time`, `./utils/Common`, `./utils/Math`, `./utils/DynamicPropertyBuilder` も）のサブパス定義を追加し、`src/shared/utils/index.ts` からは TPS を除外したまま維持すること。
- **2027-01-01** `src/shared/core/CustomCommandManager/` の Builder / Manager 分離・v2 完成（**破壊的変更あり**・stable 互換）
  - 位置づけ: かつて WIP だった `v2manager.js` の設計意図（fluent な `.register()` の書き忘れ防止、クラス名と責務の一致）を formal な v2 構成として完成させたもの。
  - ファイル構成: `main.ts` を廃止し、`builder.ts`（`CustomCommandBuilder`: 純粋なビルダー、`build()` で即時検証）と `manager.ts`（`CustomCommandManager`: `startup` 購読と一括登録、`register(builder)` / `registerAll(...builders)`）に分離。`types.ts` へ `CustomCommandHandler` / `RawCustomCommandParameter` / `RawCustomCommandEnum` / `BuiltCustomCommand` を集約。
  - **破壊的変更**（切り戻し後に `HSKZ-spectating` / `HSKZ-general-timer` / `Siege-Addon-static` で追随が必要）:
    - `CustomCommandBuilder.prototype.register()` を廃止。登録は `CustomCommandManager.register(builder)` または `CustomCommandManager.registerAll(...builders)` に移行すること。
    - WIP だった `CustomCommandBuilderV2` の re-export を廃止。
  - 非破壊の改善:
    - `CustomCommandBuilder.setCheatsRequired()` が `this` を返すよう修正。
    - `itemType()` を追加（互換のため `itemtype()` も `@deprecated` として維持）。
    - `CustomCommandManager.success()` / `failure()` のエイリアスを追加（`CustomCommandBuilder.success()` / `failure()` も引き続き利用可能）。
    - `NAME_SPACE` の付与を `startup` 登録時に遅延解決するよう変更（未設定時は例外送出）。enum 名重複は同一値ならスキップ、異なる値なら例外送出。必須項目の不足・handler 未設定は `register()` 呼び出し時点で即 throw。
- **2027-01-01** `src/shared/core/` に 3 つの stable 互換コアを追加（ユーザー承認済み）
  - `src/shared/core/PlayerStore/`（`main.ts`, `index.ts`）: `WeakMap` + `Set` による退出時自動クリーンアップ付き状態ストア（`createPlayerStore` / `PlayerStore`）。`world.beforeEvents.playerLeave` を 1 度だけ購読。
  - `src/shared/core/CooldownManager/`（`main.ts`, `index.ts`）: グローバル用 `CooldownManager` と `PlayerStore` ベースの `PlayerCooldown`。
  - `src/shared/core/ActionBarManager/`（`types.ts`, `main.ts`, `index.ts`）: 優先度付き合成・`exclusive` 単独表示・一時メッセージ `push` / `pushAll`・競合アイテムによる自動ミュート・差し替え可能な `setSink()` を備えたアクションバー調停役（`TaskScheduler` + `PlayerStore` 依存）。
  - **切り戻し時の注意**: shared 側 `package.json` の `exports` に `"./core/PlayerStore"`, `"./core/CooldownManager"`, `"./core/ActionBarManager"` を追加すること。
- **2027-01-01** 将来のコア検討メモ（未実装・保留）
  - 保留: `CustomItemManager` の shared 昇格（任意イベントを柔軟に購読できる登録設計にしてから）、`ItemSerializer` / `InventoryUtils`（後日検討）。
  - 将来案: `ScoreboardManager`, `TimerEngine`, `JobManager`。アクションバー調停を複数アドオン横断で単体アドオン化（`scriptevent` 経由）する場合は `ActionBarManager.setSink()` をトランスポート送信に差し替える構成を想定。
