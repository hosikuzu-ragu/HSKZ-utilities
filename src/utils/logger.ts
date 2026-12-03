import globalConfig from "../globalConfig/globalConfig.ts";

const LOG_PREFIX = globalConfig.LOG_PREFIX;

export const Logger = {
  info: (...args: unknown[]) => {
    console.log(LOG_PREFIX, ...args);
  },
  warn: (...args: unknown[]) => {
    console.warn(LOG_PREFIX, ...args);
  },
  error: (...args: unknown[]) => {
    console.error(LOG_PREFIX, ...args);
  },
};

/**
 * ゲーム内メッセージを構築する
 */
export const messageBuilder = (content: string, sender = "SYSTEM"): string => {
  return `§e${sender} §8| §r${content}`;
};
