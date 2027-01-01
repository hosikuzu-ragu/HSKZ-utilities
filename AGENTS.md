# AGENTS.md — 作業ルール

このリポジトリで作業するエージェント（agy 等）は、作業前にこのファイルを読むこと。
パックの基本ルールは `README.md`、移行時の判断は `MIGRATION-NOTES.md` にある。

## 共通部品（@hosikuzu/shared）

- EventManager / Scheduler / CustomCommandManager / PlayerStore /
  CooldownManager / ActionBarManager と、Logger / Time / Common / Math /
  DynamicPropertyBuilder / TPS は、別リポジトリ
  `minecraft-beta-script-shared`（stable ラインは `minecraft-script-shared`）
  から `@hosikuzu/shared` として git 依存（タグ固定）で取り込んでいる。
- **shared の中身をこのリポジトリで直接編集しない**（node_modules 内も含む）。
  コア自体のリファクタ・更新が必要になったら、その旨を報告して止めること。
  取り込み直して作業する手順は担当者が用意する。
- import は `@hosikuzu/shared/core/...` / `@hosikuzu/shared/utils/...` の
  サブパスから。TPS は import 時に `system.runInterval` が回り始める
  副作用があるため、`@hosikuzu/shared/utils` ルートには含まれていない。
- CustomCommandManager は v2 構成: `CustomCommandBuilder` は定義の
  組み立て専用で、登録は `CustomCommandManager.register(builder)` /
  `registerAll(...builders)`。Builder に `.register()` は無い。
- 名前空間は globalConfig の `NAME_SPACE` が単一の出どころ。
  `src/main.ts` 先頭の `src/setup.ts` が `setCustomCommandNameSpace()` で渡す。

## パック内の部品

- `src/core/CustomItemManager/` と `src/core/MainForm/`（WIP）は
  パック側の部品。shared へ昇格させたくなったら、勝手に移さず提案として報告する。
- `src/utils/FormUI/` は beta DDUI 依存のためパック側に残してある。

## バージョンとビルド

- `@minecraft/*` の devDependencies は beta 版に **exact 固定**する
  （`^` を付けると preview 系の別版に飛ぶ）。API 世代を上げる作業を
  指示された場合のみ、package.json と manifest.json の対応を揃えて上げる。
- ソースは `src/` の TypeScript のみ。相対 import は `.ts` 拡張子付き。
  `scripts/main.js` はビルド成果物で手で触らないが、ソース変更と一緒に
  コミットする（clone しただけでゲームが読める状態を保つ）。
- 作業の区切りごとに次を通すこと:
  - `npm run check`（tsc --noEmit、エラー 0）
  - `npm run build`（prebuild で型チェックも走る）
- コミットは話題ごとに分ける。
