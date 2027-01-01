# EffectManager

[← モジュール一覧へ戻る](../README.md)

プレイヤーごとにステータスエフェクトの有効/無効と強さ（amplifier 0〜255）を永続化し、スポーン時に自動再付与するモジュールです。

## 概要

- 選択したエフェクトをほぼ無期限（`20_000_000` ticks、パーティクル非表示）で付与し、リスポーン・再参加時（`playerSpawn`）にも設定を自動適用します。
- **MainForm 登録**: カテゴリ `general` / タイトル `Effect Manager` / `order: 20` / 必要権限 `CommandPermissionLevel.Any`
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:effectmanager` | `[effectid: enum] [enable: boolean] [amplifier: integer]` | `Any` | 引数なしでフォームを開きます。`effectid` のみ指定すると現在値を表示し、`enable` や `amplifier`（`0`～`255`）を指定すると保存して即座に適用します。 |

`effectid` の enum 値は `MinecraftEffectTypes` から `minecraft:` プレフィックスを除いた全 ID です。内部の `normalizeEffectId` は `minecraft:` 付きや旧キー名（`MinecraftEffectTypes` のプロパティ名）も正規化します。

## 機能・UI 仕様

- **Effect Manager 一覧フォーム**（`showEffectListForm`）
  - 有効なエフェクトがある場合、`Active Effects` セクションに `[ON] <id> (amp: <n>)` と `Disable All` ボタンを表示し、その下に `Other Effects` を並べます。
  - 有効なエフェクトがない場合は `All Effects` として一覧表示します（amplifier が 0 以外の無効項目には `(amp: <n>)` を付記）。
  - 実行環境で `EffectTypes.get(fullId)` が取得できるエフェクトのみを抽出して表示します。
- **個別編集フォーム**（`showEditEffectForm`）
  - `Enable` トグル、`Amplifier (0-255)` スライダー、`Save` / `Back` ボタン行を提供します。
  - 保存時は有効なら即座に再適用（既存を削除後に再付与）、有効→無効へ切り替えた場合は該当エフェクトを削除します。
- **自動再適用**（`events.ts`）
  - `playerSpawn` 後に `EffectManager.applyAll(player)` を呼び出し、有効な全エフェクトを適用します。

## 権限・設定

- コマンド・MainForm ともに `CommandPermissionLevel.Any`（全プレイヤー利用可）。
- **設定ファイル**（[config.ts](../../src/modules/EffectManager/config.ts)）:
  - `EFFECT_CONFIG_KEY = "EFFECT_CONFIG"`
  - `MIN_AMPLIFIER = 0` / `MAX_AMPLIFIER = 255` / `DEFAULT_AMPLIFIER = 0`
  - `EFFECT_DURATION_TICKS = 20_000_000`

## 永続データ（DynamicProperty）

| スコープ | キー | 方式 | 内容 |
| :--- | :--- | :--- | :--- |
| Player | `EFFECT_CONFIG` | `CachedPlayerJsonStore` | `{ [effectId]: { enable: boolean, amplifier: number } }` |

無効かつ `amplifier === 0` のエントリはサニタイズ時に除外されます。`AdminUtils` の `Clear Self DPs` で消去できます。

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/EffectManager/main.ts) | `commands.ts` / `events.ts` / `form.ts` を読み込むエントリポイント |
| [commands.ts](../../src/modules/EffectManager/commands.ts) | `/hkutilv2:effectmanager` の定義と登録 |
| [config.ts](../../src/modules/EffectManager/config.ts) | DP キー・amplifier 範囲・エフェクト ID 正規化と一覧取得 |
| [events.ts](../../src/modules/EffectManager/events.ts) | `playerSpawn` での自動再適用 |
| [form.ts](../../src/modules/EffectManager/form.ts) | 一覧・個別編集フォームと MainForm 登録 |
| [manager.ts](../../src/modules/EffectManager/manager.ts) | `applySingle` / `applyAll` / `disableAll` の適用ロジック |
| [storage.ts](../../src/modules/EffectManager/storage.ts) | `CachedPlayerJsonStore` ベースの読み書きとサニタイズ |
| [types.ts](../../src/modules/EffectManager/types.ts) | 型定義（`EffectId`, `EffectSetting`, `EffectConfig` など） |

- **@hosikuzu/shared**: `CustomCommandManager`、`EventManager`、`DynamicPropertyBuilder`（`CachedPlayerJsonStore`）、`Common`（`isRecord`）、`Logger`
- **パック内コア / util**: `MainForm`、`FormUI`（`addTwoButtonRow` / `showCustomForm` / `waitNextFormTick`）
- **その他**: `@minecraft/vanilla-data`（`MinecraftEffectTypes`）

## 注意点・補足

- 付与時は常に `showParticles: false` です。また既存レベルより低い設定への変更が効くよう、`player.removeEffect()` の直後に `addEffect()` しています。
- `Disable All` は `enable` を `false` に変更しますが、設定していた `amplifier` 値は保持されます。
- コマンドで `enable` を省略し `amplifier` のみ指定した場合、未保存なら `enable: true`、保存済みなら既存の `enable` 値を維持します。
