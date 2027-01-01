// CustomCommandManager / Logger / CustomItemManager を
// パック設定（globalConfig）や shared 部品で初期化するモジュール。
//
// src/main.ts の先頭で最初に import される前提。
import { Player, system } from "@minecraft/server";
import {
  CustomCommandBuilder,
  CustomCommandManager,
  setCustomCommandNameSpace,
} from "@hosikuzu/shared/core/CustomCommandManager";
import { eventManager } from "@hosikuzu/shared/core/EventManager/beta";
import { Logger, setLoggerLogPrefix } from "@hosikuzu/shared/utils/Logger";
import {
  CustomItemManager,
  createDefaultCustomItemEventAdapters,
} from "./core/CustomItemManager/index.ts";
import globalConfig from "./globalConfig/globalConfig.ts";

setCustomCommandNameSpace(globalConfig.NAME_SPACE);
setLoggerLogPrefix(globalConfig.LOG_PREFIX);

CustomItemManager.configure({
  commandPrefix: "customitem.",
  eventAdapters: createDefaultCustomItemEventAdapters(eventManager),
  logger: Logger,
  registerCommand: ({ name, description, permissionLevel, onExecute }) => {
    CustomCommandManager.register(
      new CustomCommandBuilder()
        .setName(name)
        .setDescription(description)
        .setPermissionLevel(permissionLevel)
        .handler((origin) => {
          if (!(origin.sourceEntity instanceof Player)) {
            return CustomCommandBuilder.failure(
              "This command can only be executed by a player.",
            );
          }
          const player = origin.sourceEntity;
          system.run(() => {
            if (!player.isValid) return;
            onExecute(player);
          });
          return CustomCommandBuilder.success();
        }),
    );
  },
});
