# FlySpeedChanger

[← モジュール一覧へ戻る](../README.md)

飛行中の移動速度をプレイヤーごとにカスタマイズ（0〜16 段階）できるモジュールです。

## 概要

- プレイヤーの飛行状態（`player.isFlying`）と移動・ジャンプ・スニーク入力に応じて `player.applyImpulse()` を毎 tick 適用し、標準より高速な飛行移動を実現します。
- **MainForm 登録**: カテゴリ `general` / タイトル `Fly Speed` / `order: 30` / 必要権限 `CommandPermissionLevel.Any`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:flyspeed` | `[speed: integer]` | `Any` | 引数なしでフォームを開きます。`speed` を指定すると `0`～`16` にクランプして設定します（`0` でデフォルトに戻す）。 |

## 機能・UI 仕様

- **Fly Speed フォーム**（`flySpeedForm`）
  - 現在の設定値（`0` の場合は `Default`）を表示し、`Speed (0 = Default)` スライダー（`0`～`16`、step `1`）で変更します。
  - `Save` で保存、`Reset` で `0`（デフォルト）へリセットします。
- **飛行加速ループ**（`loop.ts`）
  - `TaskScheduler.register(loop)` により毎 tick 実行されます。
  - `speed = getFlySpeed(player) / 32`。ダッシュ中（`player.isSprinting`）は `1.25` 倍になります。
  - 水平移動は視線方向ベクトルを基準に移動入力を合成・正規化し、垂直移動は `Jump`（`+1`）/ `Sneak`（`-1`）で与えます。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Any`。
- 設定ファイルなし（内部定数: 速度範囲 `0`～`16`）。

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| Player | `FLY_SPEED` | `PlayerDynamicProperty`（number）+ `WeakMap` キャッシュ | 飛行速度（`1`～`16`）。`0` 設定時は DP を削除します。 |
| Player | `flyspeed`（旧キー） | 読み込みフォールバックのみ | `FLY_SPEED` が未設定の場合に参照し、書き込み時に自動削除されます。 |

`registerPlayerCacheInvalidator` に登録されているため、`AdminUtils` の `Clear Self DPs` 時に `WeakMap` キャッシュも破棄されます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/FlySpeedChanger/main.ts) | `commands.ts` / `form.ts` / `loop.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/FlySpeedChanger/commands.ts) | `/hkutilv2:flyspeed` の定義と登録 |
| [form.ts](../../src/modules/FlySpeedChanger/form.ts) | `Fly Speed` フォームと MainForm 登録 |
| [loop.ts](../../src/modules/FlySpeedChanger/loop.ts) | 毎 tick の飛行インパルス適用処理 |
| [storage.ts](../../src/modules/FlySpeedChanger/storage.ts) | `FLY_SPEED` DP 読み書き、旧キーフォールバック、`WeakMap` キャッシュ |

- **@hosikuzu/shared**: `CustomCommandManager`、`Scheduler`（`TaskScheduler`）、`Math`（`vec3utils`）、`DynamicPropertyBuilder`（`PlayerDynamicProperty` / `registerPlayerCacheInvalidator`）、`Logger`（`messageBuilder`）
- **パック内コア / util**: `MainForm`、`FormUI`（`addTwoButtonRow` / `indentLabel` / `showCustomForm`）

## 注意点・補足

- 水平入力がなく上下入力もない tick はスキップします。
- 旧キー `flyspeed` を保持するプレイヤーは、一度 `setFlySpeed` が呼ばれると新キー `FLY_SPEED` へ移行し旧キーが削除されます。
