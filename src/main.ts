// 初期化（CustomCommandManager の名前空間を globalConfig から渡す。
// コマンドを組み立てるモジュールより先に評価される必要があるため先頭に置く）
import "./setup.ts";

// Core (副作用あり: イベントブリッジ・スケジューラループを初期化)
import "@hosikuzu/shared/core/EventManager/beta";
import "@hosikuzu/shared/core/Scheduler";

// Core (副作用なし: モジュール側で必要に応じて import する)
// CustomCommandManager は startup イベントで自動登録されるため、
// コマンドを利用するモジュールが import する

// Modules (自己登録型: import するだけで機能が有効になる)
import "./modules/SystemNotice/main.ts";
import "./modules/SystemUtils/main.ts";
import "./modules/TPSCaution/main.ts";
import "./modules/Restriction/main.ts";
import "./modules/FormTests/main.ts";
import "./modules/FlySpeedChanger/main.ts";
import "./modules/Spectating/main.ts";
import "./modules/CustomItemTools/main.ts";
import "./modules/TimeSignal/main.ts";
import "./modules/EffectManager/main.ts";
import "./modules/StructureList/main.ts";
import "./modules/Waypoint/main.ts";
import "./modules/test.ts";
import "./modules/InfoBar/main.ts";
import "./modules/WorldBorder/main.ts";
import "./modules/Moderation/main.ts";
import "./modules/AdminUtils/main.ts";
import "./modules/Timer/main.ts";
import "./modules/ItemPalette/main.ts";
