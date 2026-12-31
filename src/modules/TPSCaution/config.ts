export const TPSCautionConfig = {
  /** TPSがこの値を下回ったら警告対象にする */
  TPS_CAUTION_THRESHOLD: 15,
  /** 警告を発火するまでの継続時間 (ミリ秒) */
  TPS_CAUTION_SUSTAIN_MS: 3000,
  /** 警告を発火するまでの最小連続 tick 数 (getTPS の 20 tick 窓より大きくする) */
  TPS_CAUTION_MIN_TICKS: 21,
  /** TPS低下メッセージの再通知間隔 (ミリ秒) */
  TPS_NOTICE_INTERVAL_MS: 60000,
};
