// @ts-check

// Core (副作用あり: イベントブリッジ・スケジューラループを初期化)
import "./core/EventManager/main.js";
import "./core/Scheduler/main.js";

// Core (副作用なし: モジュール側で必要に応じて import する)
// CustomCommandManager は startup イベントで自動登録されるため、
// コマンドを利用するモジュールが import する

// Modules (自己登録型: import するだけで機能が有効になる)
import "./modules/systemNotice.js";
import "./modules/systemUtils.js";
import "./modules/TPSCaution/main.js";
import "./modules/Restriction/main.js";
import "./modules/FormTests/main.js";
import "./modules/FlySpeedChanger/main.js";
import "./modules/spectating/main.js";
import "./modules/CustomItemTools/main.js";
import "./modules/timeSignal.js";
import "./modules/test.js";
//import './modules/InfoBar/main.js'
