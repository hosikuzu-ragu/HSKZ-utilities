# HSKZ-utilities

Minecraft Bedrock 用ビヘイビアパック（Script API / TypeScript）。
repo のルート = パックのルート。旧名 hosikuzu-utilities-v2。

汎用ユーティリティ集（beta ライン）。カスタムアイテム道具一式
（測量・マーキング・連鎖破壊・看板編集・テレポーター等）、
スペクテイト視点固定、フライ速度変更、TPS 監視、フォームテスト、
システム通知などを実装する。manifest のモジュール依存は全て
`beta` 宣言で、ゲームの Beta API を有効にして使う。

## 置き方
- `development_behavior_packs/HSKZ-utilities` からこの repo フォルダへ
  ジャンクションを張ると、ビルド結果がそのままゲームに読まれる。

## 使い方
```
npm install
npm run watch   # 保存のたびに scripts/main.js を再バンドル
npm run check   # 型チェック（tsc --noEmit）
npm run build   # 一回だけバンドル
```

## ルール
- ソースは `src/` の TypeScript のみ。`scripts/` はビルド成果物なので手で触らない。
- `scripts/main.js` はコミットする（clone しただけでゲームが読める状態にする）。
- manifest.json の script モジュールの entry は `scripts/main.js` を指す。
- `@minecraft/*` の devDependencies は beta を **exact に固定** する
  （`^` を付けると preview 系の別版に飛ぶ）:
  - `@minecraft/server`: `2.13.0-beta.1.26.70-stable`
  - `@minecraft/server-ui`: `2.5.0-beta.1.26.70-stable`
  - `@minecraft/debug-utilities` / `diagnostics` / `server-gametest`:
    `1.0.0-beta.1.26.70-stable`
- 共通部品はパック内に持たず、`@hosikuzu/shared`（git 依存、タグ固定）
  から import する。core は EventManager（beta エントリ）/ Scheduler /
  CustomCommandManager / PlayerStore / CooldownManager / ActionBarManager、
  utils は Logger / Time / Common / Math / DynamicPropertyBuilder / TPS
  （TPS は副作用があるためサブパス専用）。作業ルールは `AGENTS.md` を参照。
  （名前空間は globalConfig の `NAME_SPACE`（"hkutilv2"）を単一の
  出どころとし、`src/main.ts` の先頭で import される `src/setup.ts` が
  `setCustomCommandNameSpace` で渡す）
- パック内に残る core / utils: CustomItemManager（core）、
  MainForm（core、WIP）、FormUI（utils）、commandHelpers.ts（utils）。
- 移行時の判断や注意点は `MIGRATION-NOTES.md` を参照。

## ドキュメント
- 各モジュールの仕様・コマンド・権限・DynamicProperty・ファイル構成は
  [`docs/README.md`](./docs/README.md) を参照してください。
