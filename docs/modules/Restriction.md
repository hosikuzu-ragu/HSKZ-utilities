# Restriction

[← モジュール一覧へ戻る](../README.md)

爆発・天候変化・危険アイテム/ブロックの使用・透明化・スペクテイター可視化など、ワールド全体の制限設定を管理するモジュールです。

## 概要

- ワールド内の破壊・妨害要因を抑止するためのルールを World DP に保存し、イベントフックと定期ループで強制します。
- **MainForm 登録**: カテゴリ `admin` / タイトル `Restriction` / `order: 40` / 必要権限 `CommandPermissionLevel.Admin`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:restriction` | なし | `Admin` | 制限設定フォームを開きます。 |

## 機能・UI 仕様

- **Restriction 設定フォーム**（`restrictionForm`）
  - **Explosion**:
    - `Prevent Block Damage`（初期値 `true`）: 爆発のブロック破壊を無効化（`ev.setImpactedBlocks([])`）。
    - `Cancel Explosions`（初期値 `false`）: 爆発イベント自体をキャンセル（こちらが有効な場合はブロック破壊無効化より優先）。
    - `Notify on Explosion`（初期値 `true`）: 抑止時に全体チャットへ通知（`"explosion prevented"`）。
  - **World & Items**:
    - `Lock Weather Changes`（初期値 `false`）: `weatherChange` イベントをキャンセル。
    - `Block Hazard Items (Non-Admin)`（初期値 `false`）: 非 Admin の危険ブロック設置（`tnt`, `fire`）および危険アイテム使用（`tnt`, `flint_and_steel`, `fire_charge`, `lava_bucket`, `end_crystal`）をキャンセルし通知。
  - **Players**:
    - `Invisibility (Non-Admin)` ドロップダウン（初期値 `off`）:
      - `Off`: 何もしない
      - `Reveal (Particles)`: 透明化中の非 Admin プレイヤー位置（`y + 1`）に `minecraft:small_flame_particle` を表示
      - `Block (Remove Effect)`: 透明化エフェクトを除去（通知は 3 秒クールダウン）
    - `Reveal Spectators (Non-Admin)`（初期値 `false`）: スペクテイターモードの非 Admin プレイヤー位置（`y + 1`）に同パーティクルを表示。
  - `Save` / `Reset` ボタン行（`Reset` でデフォルト値へ戻す）。
- **定期ループ**（`loop.ts`）
  - 5 ticks ごとに `invisibilityMode` と `revealSpectator` をチェックします（両方無効な場合は即 return）。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Admin`。
- プレイヤー制限（危険物・透明化・スペクテイター可視化）は `isAdmin(player)` を除外します。
- **設定ファイル**（[config.ts](../../src/modules/Restriction/config.ts)）:
  - `RESTRICTION_CONFIG_KEY = "RESTRICTION_CONFIG"`
  - `RESTRICTION_LOOP_INTERVAL_TICKS = 5`
  - `INVISIBILITY_NOTIFY_COOLDOWN_MS = 3000`
  - `REVEAL_PARTICLE_ID = "minecraft:small_flame_particle"`
  - `HAZARD_ITEM_IDS`: `tnt`, `flint_and_steel`, `fire_charge`, `lava_bucket`, `end_crystal`
  - `HAZARD_BLOCK_IDS`: `tnt`, `fire`

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| World | `RESTRICTION_CONFIG` | `CachedWorldJsonStore` | `RestrictionSettings`（全制限フラグと `invisibilityMode`） |

フォームの `Reset` または `AdminUtils` の `Manage World DPs` で初期化・削除できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/Restriction/main.ts) | `commands.ts` / `events.ts` / `form.ts` / `loop.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/Restriction/commands.ts) | `/hkutilv2:restriction` の登録 |
| [config.ts](../../src/modules/Restriction/config.ts) | DP キー・ループ間隔・デフォルト値・危険 ID 定義 |
| [events.ts](../../src/modules/Restriction/events.ts) | 爆発・天候・危険物設置/使用の before イベント制御 |
| [form.ts](../../src/modules/Restriction/form.ts) | `Restriction` 設定フォームと MainForm 登録 |
| [loop.ts](../../src/modules/Restriction/loop.ts) | 透明化・スペクテイター監視ループ（`PlayerCooldown` 使用） |
| [storage.ts](../../src/modules/Restriction/storage.ts) | `CachedWorldJsonStore` ベースの読み書きとサニタイズ |
| [types.ts](../../src/modules/Restriction/types.ts) | `InvisibilityRestrictionMode`, `RestrictionSettings` 型定義 |

- **@hosikuzu/shared**: `EventManager`、`Scheduler`（`TaskScheduler`）、`CooldownManager`（`PlayerCooldown`）、`DynamicPropertyBuilder`（`CachedWorldJsonStore`）、`Common`（`isAdmin`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addTwoButtonRow` / `showCustomForm`）、`commandHelpers.ts`（`registerPlayerFormCommand`）

## 注意点・補足

- 危険アイテム使用のキャンセル通知は `ev.isFirstEvent` 時のみ送信し、連続通知を防ぎます。
- 爆発はデフォルトで `preventExplosionBlocks: true` かつ `notifyExplosion: true` が有効になっています。
