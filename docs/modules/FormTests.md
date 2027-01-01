# FormTests

[← モジュール一覧へ戻る](../README.md)

`@minecraft/server-ui` の旧 UI（`ActionFormData` 等）および beta DDUI（`CustomForm` / `MessageBox`）の挙動を確認するための**開発・検証用モジュール**です。本番運用では無効化しても他モジュールに影響しません。

## 概要

- 各種フォーム部品のテスト画面を呼び出すコマンド `/hkutilv2:test` を登録します。
- **MainForm 登録**: 未登録
- **無効化方法**: [src/modules/manifest.ts](../../src/modules/manifest.ts) と [src/modules/index.ts](../../src/modules/index.ts) の両方から外し、`npm run docs:sync` と `npm run build` を実行します。

## コマンド

| コマンド | 引数 | 権限 | 説明 |
| :--- | :--- | :--- | :--- |
| `/hkutilv2:test` | `<formkind: actionFormData \| messageFormData \| modalFormData \| customForm \| messageBox>` | `Admin` | 指定した種類のテストフォームを表示し、結果（キャンセル理由や選択値）をチャットに出力します。 |

## 機能・UI 仕様

- `ddui/customForm.ts`: DDUI `CustomForm`（button, closeButton, divider, dropdown, header, label, multiButtonRow, slider, spacer, textField, toggle）
- `ddui/messageBox.ts`: DDUI `MessageBox`（`showHorizontalButtons: true`, button1/2, button1/2/3WithOptions）
- `oldui/actionFormData.ts`: `ActionFormData`
- `oldui/messageFormData.ts`: `MessageFormData`
- `oldui/modalFormData.ts`: `ModalFormData`

## 権限・設定

- `CommandPermissionLevel.Admin`。設定ファイルなし。

## 永続データ（DynamicProperty）

なし

## ファイル構成と依存

| ファイル | 役割 |
| :--- | :--- |
| [main.ts](../../src/modules/FormTests/main.ts) | `/hkutilv2:test` の登録とディスパッチ |
| [ddui/customForm.ts](../../src/modules/FormTests/ddui/customForm.ts) | DDUI `CustomForm` サンプル |
| [ddui/messageBox.ts](../../src/modules/FormTests/ddui/messageBox.ts) | DDUI `MessageBox` サンプル |
| [oldui/actionFormData.ts](../../src/modules/FormTests/oldui/actionFormData.ts) | `ActionFormData` サンプル |
| [oldui/messageFormData.ts](../../src/modules/FormTests/oldui/messageFormData.ts) | `MessageFormData` サンプル |
| [oldui/modalFormData.ts](../../src/modules/FormTests/oldui/modalFormData.ts) | `ModalFormData` サンプル |

- **@hosikuzu/shared**: `CustomCommandManager`
