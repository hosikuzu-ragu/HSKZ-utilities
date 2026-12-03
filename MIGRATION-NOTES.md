# HSKZ-utilities TS 移行ノート

HSKZ-utilities（旧 hosikuzu-utilities-v2、scripts 配下 全61ファイル・約4,294行の JS）を
TypeScript 化した際の判断と注意点。移行シリーズ最後のパック。
元の挙動は変えていない（ロジックの改善・リネームなし、型付けと共通部品の
shared 化のための最小限の書き換えのみ）。

## 構成の判断
- repo ルート = パックルート。`scripts/` の階層をそのまま `src/` に写した
  （`src/main.ts`、`src/core/…`、`src/globalConfig/…`、`src/utils/…`、`src/modules/…`）。
  ビルド成果物は従来どおり `scripts/main.js`（esbuild バンドル、manifest の entry と一致）。
- manifest.json は内容を変更していない。repo には既存のものがあるため、
  このステージングには含めていない（push 時にそのまま使われる想定）。
- package.json の version は manifest の 1.0.0 に合わせた。
- import の拡張子は元の混在（`.js` 付き / 拡張子なし）から `.ts` 付きに統一した。
  バンドル時に解決されるため成果物への影響はない。
- 型だけの import（各種イベント型、`Player`（型位置のみの箇所）等）は
  `import type` に分けた。実行時に必要なもの（`instanceof Player` 等）は通常 import のまま。
- `@minecraft/vanilla-data` を参照するコードは存在しないため、依存には入れていない
  （先行パックと同じ判断）。

## beta モジュールの版選定（devDependencies、全て exact 固定）
manifest が全モジュール `beta` 宣言の beta ライン。npm の最新版を引くと
preview 系の beta に飛ぶため、ゲーム 1.26.66 安定版 + Beta API のラインで揃えた:
- `@minecraft/server`: `2.12.0-beta.1.26.66-stable`
- `@minecraft/server-ui`: `2.4.0-beta.1.26.66-stable`
- `@minecraft/debug-utilities`: `1.0.0-beta.1.26.66-stable`
- `@minecraft/diagnostics`: `1.0.0-beta.1.26.66-stable`
- `@minecraft/server-gametest`: `1.0.0-beta.1.26.66-stable`

5モジュールとも同じ 1.26.66-stable 系が npm に実在し、そのまま採用した。
なおコードが実際に import するのは server / server-ui / debug-utilities の3つで、
diagnostics / server-gametest は manifest 宣言のみ（コードからの import は無い。
型の供給源として devDependencies には入れてある）。

## 共通部品は shared import 化した
このパック自身が Scheduler / CustomCommandManager / EventManager の出どころだが、
移行後は shared が正本という方針で、全て import に置き換えた
（パック内コピーは移植していない。対象は9ファイル）:
- EventManager → `@hosikuzu/shared/core/EventManager/beta`
  （生成スクリプト `util-generate-types-n-signals.js` も持ち込んでいない。shared 側の責務）
- Scheduler → `@hosikuzu/shared/core/Scheduler`
- CustomCommandManager → `@hosikuzu/shared/core/CustomCommandManager`
  - v2manager.js（作りかけ）は shared 側に WIP として取り込み済みのため、
    in-pack には移植していない。

### 名前空間の渡し方（globalConfig を単一の出どころに維持）
- 元は CCM の config.js が `globalConfig.NAME_SPACE`（"hkutilv2"）を読んでいた。
  shared の Builder は `setName()` の時点で NAME_SPACE を読むため、設定は
  「コマンドを組み立てるモジュールの評価より前」に終わっている必要がある。
- そこで `src/setup.ts` を新設し、globalConfig から読み取って
  `setCustomCommandNameSpace(globalConfig.NAME_SPACE)` を呼ぶ形にした。
  `src/main.ts` の **先頭の import** に置いてあるため、ESM の評価順により
  全モジュールより先に実行される（main.ts の本体に書くと import 済み
  モジュールの評価が先に終わってしまう。general-timer / Siege が
  「組み立てるモジュール自身の冒頭」に置いたのと同じ制約への、集約版の対処）。
- 名前空間の値そのものは従来どおり globalConfig が唯一の出どころ。
  logger の LOG_PREFIX も引き続き globalConfig から読む（元のまま）。

### install 時の注意（.npmrc に legacy-peer-deps=true）
- `@hosikuzu/shared` の peerDependencies は stable ライン向けの範囲指定
  （`@minecraft/server ^2.10.0`）で、beta の exact 固定
  （`2.12.0-beta.1.26.66-stable` はプレリリース版で範囲にマッチしない）と
  npm の解決で競合し、そのままでは ERESOLVE で install が失敗する。
- 型の実物はこのパックの devDependencies が供給するため、`.npmrc` に
  `legacy-peer-deps=true` を入れて peer の自動解決を無効化した。
  （shared 側の peer 範囲を beta 消費できる形に広げるかどうかは shared 側の判断事項として残す）

## パック内に残したもの
- **CustomItemManager**（`src/core/CustomItemManager/`）: 本体はパック内移植。
  依存する CustomCommandManager と EventManager は shared import に付け替えた。
  config.ts（logPrefix）は元の config.js の移植だが、元の時点でも
  どこからも import されていない（記録のみ）。
- **MainForm**（`src/core/MainForm/`、WIP）: 下記「WIP・未実装部分の扱い」参照。
- **DynamicPropertyBuilder**: 本人の分類指定により core ではなく utils として
  `src/utils/DynamicPropertyBuilder/` へ移した（元の置き場は scripts/core/）。
  パック内のどこからも使われていない（下記）。
- logger / time / getTPS / Math（vec2/vec3/vecXZ/_Utils）/ globalConfig は
  パック固有のため元のまま移植した。

## WIP・未実装部分の扱い（本人の指示により、動作可能な状態までは仕上げていない）
- **MainForm は未稼働の WIP**（元の JS でも同様）:
  - `src/core/MainForm/main.ts` の builder チェーンには最後の **`.register()` が無い**
    （v2 の CustomCommandManager が防ごうとしている、まさにその書き忘れパターン）。
    忠実移植のため補っていない。
  - このファイル自体、パック内のどこからも import されていない。
  - export 名の typo `mainFormManger` も元のまま保持した。
  - 稼働させる時は `.register()` の補完と、エントリ等からの import が必要。
- **DynamicPropertyBuilder は未使用**: フォルダ外から import されていない
  （Player/World 専用サブクラスともども）。そのまま移植した。
- **InfoBar は全ファイル空**: 元の JS は3ファイルとも0行で、エントリの
  import もコメントアウトされたまま。TS 側もコメントのみのファイルとして
  置き、import のコメントアウトも元のまま残した。
- **effectManager/main.js は中身なし**: 元は `// @ts-check` のみ。
  エントリからも import されていない。コメントのみのファイルとして移植。
- **test.ts は import のみ**: 元の test.js も import だけで本体が無い
  （ButtonState / world / eventManager / TaskScheduler / vec3utils を
  読み込むだけ）。そのまま移植した。
- CustomCommandManager の v2manager（作りかけ）は shared 側の WIP を正とし、
  ここには持ち込んでいない（上記）。

## 型付けで判断した箇所
- CustomItemManager の `addEventHandler` は、元の JS で
  getItem / getPlayer / handler 呼び出しの3箇所に `@ts-ignore` が付いていた
  （イベント定義とハンドラの型の対応付けを緩く扱う元の設計）。
  TS でも同じ継ぎ目だけ、定義を `EventDefinition<any>` として緩めた。
  公開側のシグネチャ（イベント名ごとのハンドラ型）は元の JSDoc どおり
  ジェネリクスで担保している。それ以外の場所に新しい `any` は入れていない。
- CustomCommandManager のハンドラ引数は、shared の `CustomCommandHandler` の
  設計どおり `...args: any[]` 経由で `any` になる（先行パックと同じ判断）。
- CustomItemManager の constructor にあった `return this` は落とした
  （JS でも返値は同じインスタンスで意味のない書き方。TS では書けない）。
- ironDoorUnlocker の `block` 再代入は、元の `@ts-ignore` の代わりに
  `as Block` の型表明にした（実行時の値は元のまま。getBlock が undefined を
  返した場合の挙動も元と同一）。
- signEditor の `DyeColor[...]` 索引は、元の `@ts-ignore` の代わりに
  `as keyof typeof DyeColor` で型を付けた（実行時の値は元のまま）。
- measure の軸インデックスアクセス（元の `@ts-ignore` 3箇所）は、
  軸を `"x" | "y" | "z"` のリテラル型にすることで型どおりに通した。
  DebugLine 生成箇所の `@ts-ignore` は元どおり残してある。
- FlySpeedChanger/main の `moveDirection` は ZERO で初期化されるため、
  元の `=== undefined` 比較は常に false のデッド分岐（元のまま保持）。
- DynamicPropertyBuilder の `get` の戻り値は、元の JSDoc キャストを
  TS の `as` に置き換えた（getDynamicProperty の戻り値ユニオンから
  ValueTypeMap の該当型への表明。実行時は元のまま素通し）。

## 挙動に関する注意（元のコードの癖・移行でもそのまま保持）
- FlySpeedChanger の loop は `for` の中で `return` するため、飛んでいない
  プレイヤーが1人でもいると以降のプレイヤーが処理されない（元のまま）。
- FlySpeedChanger の dp `getFlySpeed` は `Number(...) ?? 0` で、
  `??` の右辺は実際には効かない（元のまま）。`setFlySpeed` の
  `fixed || undefined` により 0 は undefined として保存される（元のまま）。
- chainDestructionTools のアイテム名は `supreAxe` / `suprePickaxe`
  （"super" ではない綴り。元のまま）。
- CustomItemBuilder.is() は未登録・アイテム無しの場合に `undefined` を
  返す（boolean に潰していない。元のまま）。
- TPSCaution の閾値は config に値があるため `?? 15` / `?? 60000` の
  フォールバックは効かない（元のまま）。
- systemNotice の `playerLeave` は worldBeforeEvent 側で購読している
  （元のまま）。

## 検証結果（ステージングで実施）
- `npm install` 成功（`@hosikuzu/shared` は GitHub のタグ
  `v2.12.0-beta.1.26.66-1` から取得 ＝ beta 配布チェーンの実証。
  peer 競合の回避に `.npmrc` の `legacy-peer-deps=true` が必要だった点は上記）。
- `npm run check`（tsc --noEmit）: **エラー 0 件**。
  WIP 分（MainForm、DynamicPropertyBuilder、ddui の CustomForm / MessageBox 等）
  を含め、全ファイルが beta 型（上記の exact 固定）で通った。
  残存エラーは無い。
- `npm run build`（esbuild）: 成功、`scripts/main.js`（63.1kb）生成。
  バンドル内を確認し、`@minecraft/server` / `@minecraft/server-ui` /
  `@minecraft/debug-utilities` は external の import として残ること、
  shared の EventManager（beta）/ Scheduler / CustomCommandManager が
  バンドルに含まれていること、`setCustomCommandNameSpace` の呼び出しと
  名前空間 "hkutilv2"（globalConfig 経由）が入っていることを確認した。
  `node --check` でも構文 OK。
  なお MainForm / DynamicPropertyBuilder は元のとおり到達不能なため
  バンドルには含まれない（型チェックの対象には含まれる）。
- 実機（ゲーム内）での動作確認は未実施（今回の対象外）。
