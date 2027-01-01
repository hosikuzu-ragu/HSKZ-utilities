// 初期化（CustomCommandManager の名前空間を globalConfig から渡す。
// コマンドを組み立てるモジュールより先に評価される必要があるため先頭に置く）
import "./setup.ts";

// Core (副作用あり: イベントブリッジ・スケジューラループを初期化)
import "@hosikuzu/shared/core/EventManager/beta";
import "@hosikuzu/shared/core/Scheduler";

// Core (副作用なし: モジュール側で必要に応じて import する)
// CustomCommandManager は startup イベントで自動登録されるため、
// コマンドを利用するモジュールが import する

// Modules (src/modules/index.ts に集約)
import "./modules/index.ts";
