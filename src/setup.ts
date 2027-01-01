// CustomCommandManager / Logger を
// パック設定（globalConfig）で初期化するモジュール。
//
// src/main.ts の先頭で最初に import される前提。
import { setCustomCommandNameSpace } from "@hosikuzu/shared/core/CustomCommandManager";
import { setLoggerLogPrefix } from "@hosikuzu/shared/utils/Logger";
import globalConfig from "./globalConfig/globalConfig.ts";

setCustomCommandNameSpace(globalConfig.NAME_SPACE);
setLoggerLogPrefix(globalConfig.LOG_PREFIX);
