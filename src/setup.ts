// CustomCommandManager / Logger / CustomItemManager を
// パック設定（globalConfig）や shared 部品で初期化するモジュール。
//
// src/main.ts の先頭で最初に import される前提。
import { setCustomCommandNameSpace } from "@hosikuzu/shared/core/CustomCommandManager";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { setLoggerLogPrefix } from "@hosikuzu/shared/utils/Logger";
import {
  CustomItemManager,
  createDefaultCustomItemEventAdapters,
} from "./core/CustomItemManager/index.ts";
import globalConfig from "./globalConfig/globalConfig.ts";

setCustomCommandNameSpace(globalConfig.NAME_SPACE);
setLoggerLogPrefix(globalConfig.LOG_PREFIX);

CustomItemManager.configure({
  namespace: globalConfig.NAME_SPACE,
  dpKey: `${globalConfig.NAME_SPACE}:customitem`,
  commandPrefix: "customitem.",
  eventAdapters: createDefaultCustomItemEventAdapters(eventManager),
});
