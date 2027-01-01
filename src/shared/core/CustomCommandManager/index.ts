// CustomCommandManager の入口。
// パック側はここから import する:
//   import { CustomCommandBuilder, CustomCommandManager, setCustomCommandNameSpace } from "@hosikuzu/shared/core/CustomCommandManager";
//
// CustomCommandBuilder は定義の組み立て専用（.register() は持たない）。
// 登録は必ず CustomCommandManager.register(builder) を通す。
export * from "./config.ts";
export * from "./types.ts";
export { CustomCommandBuilder } from "./builder.ts";
export { CustomCommandManager } from "./manager.ts";
