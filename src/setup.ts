// CustomCommandManager の名前空間を、パック設定の単一の出どころである
// globalConfig.NAME_SPACE から渡すための初期化モジュール。
//
// src/main.ts の先頭で最初に import される前提。
// CustomCommandManager は startup 時に NAME_SPACE を解決するが、
// 初期化の一貫性のため main.ts の冒頭で設定しておく。
import { setCustomCommandNameSpace } from "./shared/core/CustomCommandManager/index.ts";
import globalConfig from "./globalConfig/globalConfig.ts";
import { setLoggerLogPrefix } from "./shared/utils/Logger/index.ts";

setCustomCommandNameSpace(globalConfig.NAME_SPACE);
setLoggerLogPrefix(globalConfig.LOG_PREFIX)