import type { CommandPermissionLevel } from "@minecraft/server";
import type { MainFormCategory } from "../core/MainForm/types.ts";

/**
 * MainFormCategory の正の定義は src/core/MainForm/types.ts に置く。
 * 依存方向は modules -> core の一方向を維持する。
 */
export type CommandPermissionLevelName = keyof typeof CommandPermissionLevel;

export interface ModuleMainFormMeta {
  readonly key: string;
  readonly title: string;
  readonly category: MainFormCategory;
  readonly order: number;
  readonly permission: CommandPermissionLevelName;
}

export interface ModuleManifestEntry {
  readonly id: string;
  readonly summary: string;
  readonly mainForm: readonly ModuleMainFormMeta[];
  readonly commandsSummary: string;
  readonly dpSummary: string;
}

export const MODULE_MANIFEST = [
  {
    id: "AdminUtils",
    summary: "診断フォーム・DP 管理・ディメンション TP・ID 指定アイテム付与",
    mainForm: [
      {
        key: "AdminUtils.diagnostics",
        title: "Admin Diagnostics",
        category: "admin",
        order: 70,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:dimtp`, `/hkutilv2:giveid`",
    dpSummary: "参照・削除のみ",
  },
  {
    id: "CustomItemTools",
    summary: "建築・調査・編集・移動用カスタムアイテム 11 種と取得フォーム",
    mainForm: [
      {
        key: "CustomItemTools.items",
        title: "Custom Items",
        category: "tools",
        order: 10,
        permission: "Any",
      },
    ],
    commandsSummary: "`/hkutilv2:customitem.<name>`",
    dpSummary: "なし",
  },
  {
    id: "EffectManager",
    summary: "プレイヤー別の永続エフェクト管理（amplifier 0〜255）",
    mainForm: [
      {
        key: "EffectManager.main",
        title: "Effect Manager",
        category: "general",
        order: 20,
        permission: "Any",
      },
    ],
    commandsSummary: "`/hkutilv2:effectmanager`",
    dpSummary: "Player",
  },
  {
    id: "FlySpeedChanger",
    summary: "飛行移動速度のカスタマイズ（0〜16 段階）",
    mainForm: [
      {
        key: "FlySpeedChanger.main",
        title: "Fly Speed",
        category: "general",
        order: 30,
        permission: "Any",
      },
    ],
    commandsSummary: "`/hkutilv2:flyspeed`",
    dpSummary: "Player",
  },
  {
    id: "FormTests",
    summary: "開発・検証用の旧 UI / beta DDUI テストフォーム集",
    mainForm: [],
    commandsSummary: "`/hkutilv2:test`",
    dpSummary: "なし",
  },
  {
    id: "InfoBar",
    summary: "座標・向き・チャンク・TPS・時刻等のアクションバー表示",
    mainForm: [
      {
        key: "InfoBar.main",
        title: "Info Bar",
        category: "general",
        order: 40,
        permission: "Any",
      },
    ],
    commandsSummary: "`/hkutilv2:infobar`",
    dpSummary: "Player",
  },
  {
    id: "ItemPalette",
    summary: "`VirtualContainer` タブ式アイテムパレットと編集機能",
    mainForm: [
      {
        key: "ItemPalette.browser",
        title: "Item Palette",
        category: "tools",
        order: 20,
        permission: "Any",
      },
    ],
    commandsSummary: "`/hkutilv2:palette`",
    dpSummary: "World / Player",
  },
  {
    id: "Moderation",
    summary: "ID / オフライン名前指定 BAN 管理と参加時自動キック",
    mainForm: [
      {
        key: "Moderation.main",
        title: "Moderation",
        category: "admin",
        order: 60,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:moderation`",
    dpSummary: "World",
  },
  {
    id: "Restriction",
    summary: "爆発・天候・危険物・透明化・スペクテイター可視化の制限",
    mainForm: [
      {
        key: "Restriction.main",
        title: "Restriction",
        category: "admin",
        order: 40,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:restriction`",
    dpSummary: "World",
  },
  {
    id: "Spectating",
    summary: "対象プレイヤーへのフリーカメラ追従・ズーム観戦",
    mainForm: [
      {
        key: "Spectating.main",
        title: "Spectating",
        category: "admin",
        order: 30,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:setspectating`, `/hkutilv2:spectating`",
    dpSummary: "なし",
  },
  {
    id: "StructureList",
    summary: "ワールド／パックのストラクチャー一覧・詳細・配置・削除",
    mainForm: [
      {
        key: "StructureList.main",
        title: "Structure List",
        category: "admin",
        order: 20,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:structurelist`",
    dpSummary: "なし",
  },
  {
    id: "SystemNotice",
    summary: "起動・参加/退出・ゲームルール変更・停止等の自動通知",
    mainForm: [],
    commandsSummary: "なし",
    dpSummary: "なし",
  },
  {
    id: "SystemUtils",
    summary: "Tick・TPS・JST 時刻の確認コマンド群",
    mainForm: [],
    commandsSummary: "`/hkutilv2:currenttick`, `/hkutilv2:tps`, `/hkutilv2:now`",
    dpSummary: "なし",
  },
  {
    id: "Timer",
    summary: "全体共有カウントダウンタイマー／ストップウォッチ",
    mainForm: [
      {
        key: "Timer.main",
        title: "Timer",
        category: "admin",
        order: 80,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:timer`",
    dpSummary: "なし",
  },
  {
    id: "TimeSignal",
    summary: "一定間隔（既定 15 分）の JST 時報通知",
    mainForm: [],
    commandsSummary: "なし",
    dpSummary: "なし",
  },
  {
    id: "TPSCaution",
    summary: "継続的な TPS 低下の警告・回復通知",
    mainForm: [],
    commandsSummary: "なし",
    dpSummary: "なし",
  },
  {
    id: "Waypoint",
    summary: "フォルダ階層・権限付きグローバルウェイポイント",
    mainForm: [
      {
        key: "Waypoint.browse",
        title: "Waypoints",
        category: "general",
        order: 10,
        permission: "Any",
      },
      {
        key: "Waypoint.editor",
        title: "Waypoints Editor",
        category: "admin",
        order: 10,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:waypoint`",
    dpSummary: "World / Player",
  },
  {
    id: "WorldBorder",
    summary: "円形／正方形ワールドボーダー（騎乗抜け対策付き）",
    mainForm: [
      {
        key: "WorldBorder.main",
        title: "World Border",
        category: "admin",
        order: 50,
        permission: "Admin",
      },
    ],
    commandsSummary: "`/hkutilv2:worldborder`",
    dpSummary: "World",
  },
] as const satisfies readonly ModuleManifestEntry[];

export type ModuleId = (typeof MODULE_MANIFEST)[number]["id"];
export type MainFormEntryKey =
  (typeof MODULE_MANIFEST)[number]["mainForm"][number]["key"];

export const MAIN_FORM_META_MAP: ReadonlyMap<MainFormEntryKey, ModuleMainFormMeta> =
  new Map(
    MODULE_MANIFEST.flatMap((entry) =>
      entry.mainForm.map((meta) => [meta.key, meta] as const),
    ),
  );

export function getMainFormMeta(key: MainFormEntryKey): ModuleMainFormMeta {
  const meta = MAIN_FORM_META_MAP.get(key);
  if (!meta) {
    throw new Error(`[manifest] Unknown MainForm entry key: ${key}`);
  }
  return meta;
}
