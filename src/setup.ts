// CustomCommandManager の名前空間を、パック設定の単一の出どころである
// globalConfig.NAME_SPACE から渡すための初期化モジュール。
//
// src/main.ts の先頭で最初に import される前提。
// shared の CustomCommandBuilder は setName() の時点で NAME_SPACE を読むため、
// コマンドを組み立てるモジュールが評価される前にこの呼び出しが終わっている
// 必要がある。ESM は import の並び順にモジュールを評価するので、
// 「main.ts の冒頭の import」として置くことで全モジュールより先に実行される
// （main.ts の本体に書くと、import 済みモジュールの評価が先に終わってしまう）。
import { setCustomCommandNameSpace } from "./shared/core/CustomCommandManager/index.ts";
import globalConfig from "./globalConfig/globalConfig.ts";
import { setLoggerLogPrefix } from "./shared/utils/Logger/index.ts";

setCustomCommandNameSpace(globalConfig.NAME_SPACE);
setLoggerLogPrefix(globalConfig.LOG_PREFIX)