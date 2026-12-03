// node_modules/@hosikuzu/shared/src/core/CustomCommandManager/config.ts
var CustomCommandConfig = {
  // pack 側が setCustomCommandNameSpace() で設定するまで空。
  // 未設定のままコマンドを組み立てると名前が ":コマンド名" になってしまうので、
  // パックのエントリ冒頭で必ず設定すること。
  NAME_SPACE: "",
  defaultSettings: {
    cheatsRequired: true
  }
};
function setCustomCommandNameSpace(nameSpace) {
  CustomCommandConfig.NAME_SPACE = nameSpace;
}

// node_modules/@hosikuzu/shared/src/core/CustomCommandManager/main.ts
import {
  CustomCommandParamType,
  CustomCommandStatus,
  system
} from "@minecraft/server";
var config = CustomCommandConfig;
var CustomCommandLoaders = [];
system.beforeEvents.startup.subscribe((ev) => {
  for (const loader of CustomCommandLoaders) {
    loader(ev);
  }
});
var CustomCommandBuilder = class {
  static success(message) {
    return { message, status: CustomCommandStatus.Success };
  }
  static failure(message) {
    return { message, status: CustomCommandStatus.Failure };
  }
  name;
  description;
  permissionLevel;
  cheatsRequired;
  #mandatoryParameters;
  #optionalParameters;
  #CCenums;
  #handler;
  constructor() {
    this.name = void 0;
    this.description = void 0;
    this.permissionLevel = void 0;
    this.cheatsRequired = config.defaultSettings.cheatsRequired;
    this.#mandatoryParameters = [];
    this.#optionalParameters = [];
    this.#CCenums = [];
    this.#handler = null;
  }
  /**
   * Prepends the namespace to a given name and converts it to lower case.
   */
  #getNamespacedName(name) {
    return `${config.NAME_SPACE}:${name.toLowerCase()}`;
  }
  /**
   * Adds a command parameter, ensuring that mandatory parameters are not added after optional ones.
   */
  #addParameter(customCommandParameter, isOptional) {
    if (isOptional) {
      this.#optionalParameters.push(customCommandParameter);
      return;
    }
    if (this.#optionalParameters.length > 0) {
      throw new Error(
        "You cannot add a mandatory parameter after adding an optional parameter."
      );
    }
    this.#mandatoryParameters.push(customCommandParameter);
  }
  /**
   * Creates a parameter object and adds it to the command.
   */
  #createAndAddParameter(name, type, isOptional) {
    this.#addParameter(
      {
        name: this.#getNamespacedName(name),
        type
      },
      isOptional
    );
  }
  /** @deprecated */
  details(customCommandDetails) {
    this.name = this.#getNamespacedName(customCommandDetails.name);
    this.description = customCommandDetails.description;
    this.permissionLevel = customCommandDetails.permissionLevel;
    if (customCommandDetails.cheatsRequired !== void 0)
      this.cheatsRequired = customCommandDetails.cheatsRequired;
    return this;
  }
  setName(name) {
    this.name = this.#getNamespacedName(name);
    return this;
  }
  setDescription(contents) {
    this.description = contents;
    return this;
  }
  setPermissionLevel(permissionLevel) {
    this.permissionLevel = permissionLevel;
    return this;
  }
  setCheatsRequired(cheatsRequired) {
    this.cheatsRequired = cheatsRequired;
  }
  // ------parameters------
  blockType(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.BlockType,
      isOptional
    );
    return this;
  }
  boolean(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.Boolean,
      isOptional
    );
    return this;
  }
  entitySelector(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.EntitySelector,
      isOptional
    );
    return this;
  }
  entityType(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.EntityType,
      isOptional
    );
    return this;
  }
  enum(name, values, isOptional = false) {
    const namespacedName = this.#getNamespacedName(name);
    this.#addParameter(
      {
        name: namespacedName,
        type: CustomCommandParamType.Enum
      },
      isOptional
    );
    this.#CCenums.push({
      name: namespacedName,
      values
    });
    return this;
  }
  float(name, isOptional = false) {
    this.#createAndAddParameter(name, CustomCommandParamType.Float, isOptional);
    return this;
  }
  integer(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.Integer,
      isOptional
    );
    return this;
  }
  itemtype(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.ItemType,
      isOptional
    );
    return this;
  }
  location(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.Location,
      isOptional
    );
    return this;
  }
  playerSelector(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.PlayerSelector,
      isOptional
    );
    return this;
  }
  string(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.String,
      isOptional
    );
    return this;
  }
  // ------handler------
  handler(handler) {
    this.#handler = handler;
    return this;
  }
  register() {
    const loader = (ev) => {
      const customCommandRegistry = ev.customCommandRegistry;
      for (const CCenum of this.#CCenums) {
        customCommandRegistry.registerEnum(CCenum.name, CCenum.values);
      }
      if (this.name !== void 0 && this.description !== void 0 && this.permissionLevel !== void 0) {
        const customCommand = {
          name: this.name,
          description: this.description,
          permissionLevel: this.permissionLevel,
          cheatsRequired: this.cheatsRequired,
          mandatoryParameters: this.#mandatoryParameters,
          optionalParameters: this.#optionalParameters
        };
        if (this.#handler) {
          customCommandRegistry.registerCommand(customCommand, this.#handler);
        } else {
          throw new Error("The handler is undefined.");
        }
      } else {
        throw new Error(
          `The parameters name, description, or permissionLevel is missing.
name:${this.name}, description:${this.description}, permissionLevel:${this.permissionLevel}`
        );
      }
    };
    CustomCommandLoaders.push(loader);
  }
};

// node_modules/@hosikuzu/shared/src/core/CustomCommandManager/manager.ts
import {
  CustomCommandParamType as CustomCommandParamType2,
  CustomCommandStatus as CustomCommandStatus2,
  system as system2
} from "@minecraft/server";
var CustomCommandLoaders2 = [];
system2.beforeEvents.startup.subscribe((ev) => {
  for (const loader of CustomCommandLoaders2) {
    loader(ev);
  }
});

// src/globalConfig/globalConfig.ts
var globalConfig_default = {
  NAME_SPACE: "hkutilv2",
  LOG_PREFIX: "\xA7eHKUTIL \xA78|\xA7r"
};

// src/setup.ts
setCustomCommandNameSpace(globalConfig_default.NAME_SPACE);

// node_modules/@hosikuzu/shared/src/core/EventManager/EventRegistry.ts
var EventRegistry = class {
  constructor(signals) {
    this.signals = signals;
  }
  signals;
  id = 0;
  events = /* @__PURE__ */ new Map();
  /** 本物のAPIに渡したコールバックを保持（unsubscribe用） */
  subscriptions = /* @__PURE__ */ new Map();
  on(eventName, callback, options = {}) {
    const handler = {
      id: ++this.id,
      priority: options.priority ?? 0,
      callback
    };
    let list = this.events.get(eventName);
    if (!list) {
      list = [];
      this.events.set(eventName, list);
    }
    list.push(handler);
    list.sort((a, b) => b.priority - a.priority);
    if (!this.subscriptions.has(eventName)) {
      const signal = this.signals[eventName];
      if (signal) {
        const wrapperCallback = (event) => this.emit(eventName, event);
        signal.subscribe(wrapperCallback);
        this.subscriptions.set(eventName, wrapperCallback);
      } else {
        console.error(`${String(eventName)} is undefined`);
      }
    }
    return handler.id;
  }
  emit(eventName, event) {
    const list = this.events.get(eventName);
    if (!list) return;
    for (const handler of [...list]) {
      try {
        handler.callback(event);
      } catch (e) {
        console.error(e);
      }
    }
  }
  off(handlerId) {
    for (const [eventName, list] of this.events.entries()) {
      const index = list.findIndex((h) => h.id === handlerId);
      if (index !== -1) {
        list.splice(index, 1);
        if (list.length === 0) {
          this.events.delete(eventName);
          const wrapperCallback = this.subscriptions.get(eventName);
          const signal = this.signals[eventName];
          if (signal && wrapperCallback) {
            signal.unsubscribe(wrapperCallback);
          }
          this.subscriptions.delete(eventName);
        }
        return;
      }
    }
  }
};

// node_modules/@hosikuzu/shared/src/core/EventManager/factory.ts
function createEventManager(signals) {
  return {
    worldBeforeEvent: new EventRegistry(signals.worldBefore),
    worldAfterEvent: new EventRegistry(signals.worldAfter),
    systemBeforeEvent: new EventRegistry(signals.systemBefore),
    systemAfterEvent: new EventRegistry(signals.systemAfter)
  };
}

// node_modules/@hosikuzu/shared/src/core/EventManager/generated/beta/signals.ts
import { system as system3, world } from "@minecraft/server";
var WorldBeforeEventSignals = {
  chatSend: world.beforeEvents.chatSend,
  effectAdd: world.beforeEvents.effectAdd,
  entityHeal: world.beforeEvents.entityHeal,
  entityHurt: world.beforeEvents.entityHurt,
  entityItemPickup: world.beforeEvents.entityItemPickup,
  entityRemove: world.beforeEvents.entityRemove,
  entityTamed: world.beforeEvents.entityTamed,
  explosion: world.beforeEvents.explosion,
  itemUse: world.beforeEvents.itemUse,
  playerBreakBlock: world.beforeEvents.playerBreakBlock,
  playerGameModeChange: world.beforeEvents.playerGameModeChange,
  playerInteractWithBlock: world.beforeEvents.playerInteractWithBlock,
  playerInteractWithEntity: world.beforeEvents.playerInteractWithEntity,
  playerItemAttackEntity: world.beforeEvents.playerItemAttackEntity,
  playerLeave: world.beforeEvents.playerLeave,
  playerPlaceBlock: world.beforeEvents.playerPlaceBlock,
  weatherChange: world.beforeEvents.weatherChange,
  worldClockOnRestart: world.beforeEvents.worldClockOnRestart
};
var WorldAfterEventSignals = {
  blockContainerClosed: world.afterEvents.blockContainerClosed,
  blockContainerOpened: world.afterEvents.blockContainerOpened,
  blockExplode: world.afterEvents.blockExplode,
  buttonPush: world.afterEvents.buttonPush,
  chatSend: world.afterEvents.chatSend,
  dataDrivenEntityTrigger: world.afterEvents.dataDrivenEntityTrigger,
  effectAdd: world.afterEvents.effectAdd,
  entityContainerClosed: world.afterEvents.entityContainerClosed,
  entityContainerOpened: world.afterEvents.entityContainerOpened,
  entityDie: world.afterEvents.entityDie,
  entityHeal: world.afterEvents.entityHeal,
  entityHealthChanged: world.afterEvents.entityHealthChanged,
  entityHitBlock: world.afterEvents.entityHitBlock,
  entityHitEntity: world.afterEvents.entityHitEntity,
  entityHurt: world.afterEvents.entityHurt,
  entityItemDrop: world.afterEvents.entityItemDrop,
  entityItemPickup: world.afterEvents.entityItemPickup,
  entityLoad: world.afterEvents.entityLoad,
  entityRemove: world.afterEvents.entityRemove,
  entitySpawn: world.afterEvents.entitySpawn,
  entityStartSneaking: world.afterEvents.entityStartSneaking,
  entityStopSneaking: world.afterEvents.entityStopSneaking,
  entityTamed: world.afterEvents.entityTamed,
  entityUpgrade: world.afterEvents.entityUpgrade,
  explosion: world.afterEvents.explosion,
  gameRuleChange: world.afterEvents.gameRuleChange,
  itemCompleteUse: world.afterEvents.itemCompleteUse,
  itemReleaseUse: world.afterEvents.itemReleaseUse,
  itemStartUse: world.afterEvents.itemStartUse,
  itemStartUseOn: world.afterEvents.itemStartUseOn,
  itemStopUse: world.afterEvents.itemStopUse,
  itemStopUseOn: world.afterEvents.itemStopUseOn,
  itemUse: world.afterEvents.itemUse,
  leverAction: world.afterEvents.leverAction,
  messageReceive: world.afterEvents.messageReceive,
  packSettingChange: world.afterEvents.packSettingChange,
  pistonActivate: world.afterEvents.pistonActivate,
  playerBreakBlock: world.afterEvents.playerBreakBlock,
  playerButtonInput: world.afterEvents.playerButtonInput,
  playerCancelBreakingBlock: world.afterEvents.playerCancelBreakingBlock,
  playerCraftRecipe: world.afterEvents.playerCraftRecipe,
  playerCursorItemGrab: world.afterEvents.playerCursorItemGrab,
  playerCursorItemRelease: world.afterEvents.playerCursorItemRelease,
  playerDimensionChange: world.afterEvents.playerDimensionChange,
  playerEmote: world.afterEvents.playerEmote,
  playerGameModeChange: world.afterEvents.playerGameModeChange,
  playerHotbarSelectedSlotChange: world.afterEvents.playerHotbarSelectedSlotChange,
  playerInputModeChange: world.afterEvents.playerInputModeChange,
  playerInputPermissionCategoryChange: world.afterEvents.playerInputPermissionCategoryChange,
  playerInteractWithBlock: world.afterEvents.playerInteractWithBlock,
  playerInteractWithEntity: world.afterEvents.playerInteractWithEntity,
  playerInventoryItemChange: world.afterEvents.playerInventoryItemChange,
  playerJoin: world.afterEvents.playerJoin,
  playerLeave: world.afterEvents.playerLeave,
  playerPlaceBlock: world.afterEvents.playerPlaceBlock,
  playerSpawn: world.afterEvents.playerSpawn,
  playerStartBreakingBlock: world.afterEvents.playerStartBreakingBlock,
  playerSwingStart: world.afterEvents.playerSwingStart,
  playerUseNameTag: world.afterEvents.playerUseNameTag,
  pressurePlatePop: world.afterEvents.pressurePlatePop,
  pressurePlatePush: world.afterEvents.pressurePlatePush,
  projectileHitBlock: world.afterEvents.projectileHitBlock,
  projectileHitEntity: world.afterEvents.projectileHitEntity,
  soundCompleted: world.afterEvents.soundCompleted,
  targetBlockHit: world.afterEvents.targetBlockHit,
  tripWireTrip: world.afterEvents.tripWireTrip,
  weatherChange: world.afterEvents.weatherChange,
  worldClockOnPaused: world.afterEvents.worldClockOnPaused,
  worldClockOnResumed: world.afterEvents.worldClockOnResumed,
  worldClockOnTimeMarker: world.afterEvents.worldClockOnTimeMarker,
  worldClockOnTimeModified: world.afterEvents.worldClockOnTimeModified,
  worldLoad: world.afterEvents.worldLoad
};
var SystemBeforeEventSignals = {
  shutdown: system3.beforeEvents.shutdown,
  startup: system3.beforeEvents.startup,
  watchdogTerminate: system3.beforeEvents.watchdogTerminate
};
var SystemAfterEventSignals = {
  scriptEventReceive: system3.afterEvents.scriptEventReceive
};
var EventSignals = {
  WorldBeforeEventSignals,
  WorldAfterEventSignals,
  SystemBeforeEventSignals,
  SystemAfterEventSignals
};

// node_modules/@hosikuzu/shared/src/core/EventManager/beta.ts
var eventManager = createEventManager({
  worldBefore: EventSignals.WorldBeforeEventSignals,
  worldAfter: EventSignals.WorldAfterEventSignals,
  systemBefore: EventSignals.SystemBeforeEventSignals,
  systemAfter: EventSignals.SystemAfterEventSignals
});

// node_modules/@hosikuzu/shared/src/core/Scheduler/main.ts
import { system as system4 } from "@minecraft/server";
var nextId = 0;
var TaskScheduler = class _TaskScheduler {
  static tasks = /* @__PURE__ */ new Map();
  /**
   * タスクを登録する
   * @param callback 実行するコールバック
   * @param interval tick間隔（デフォルト 1）
   * @returns タスクID
   */
  static register(callback, interval = 1) {
    const task = {
      id: ++nextId,
      callback
    };
    if (!_TaskScheduler.tasks.has(interval)) {
      _TaskScheduler.tasks.set(interval, []);
    }
    _TaskScheduler.tasks.get(interval)?.push(task);
    return nextId;
  }
  /**
   * タスクを削除する
   * @param id タスクID
   */
  static delete(id) {
    for (const list of _TaskScheduler.tasks.values()) {
      const index = list.findIndex((t) => t.id === id);
      if (index !== -1) {
        list.splice(index, 1);
        return;
      }
    }
  }
};
system4.runInterval(() => {
  for (const [interval, tasks] of TaskScheduler.tasks) {
    if (system4.currentTick % interval !== 0) continue;
    for (const task of tasks) {
      try {
        task.callback();
      } catch (e) {
        console.error(`[TaskScheduler] Task ${task.id} failed:`, e);
      }
    }
  }
});

// src/modules/systemNotice.ts
import { world as world2 } from "@minecraft/server";

// src/utils/logger.ts
var LOG_PREFIX = globalConfig_default.LOG_PREFIX;
var Logger = {
  info: (...args) => {
    console.log(LOG_PREFIX, ...args);
  },
  warn: (...args) => {
    console.warn(LOG_PREFIX, ...args);
  },
  error: (...args) => {
    console.error(LOG_PREFIX, ...args);
  }
};
var messageBuilder = (content, sender = "SYSTEM") => {
  return `\xA7e${sender} \xA78| \xA7r${content}`;
};

// src/utils/time.ts
var getJST = (date = /* @__PURE__ */ new Date()) => new Date(date.getTime() + 9 * 60 * 60 * 1e3);
var formatDate = (formatStr, date = /* @__PURE__ */ new Date()) => {
  const jst = getJST(date);
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  const tokens = {
    YYYY: String(jst.getUTCFullYear()),
    YY: String(jst.getUTCFullYear()).slice(-2),
    MM: pad(jst.getUTCMonth() + 1),
    M: String(jst.getUTCMonth() + 1),
    DD: pad(jst.getUTCDate()),
    D: String(jst.getUTCDate()),
    HH: pad(jst.getUTCHours()),
    H: String(jst.getUTCHours()),
    mm: pad(jst.getUTCMinutes()),
    m: String(jst.getUTCMinutes()),
    ss: pad(jst.getUTCSeconds()),
    s: String(jst.getUTCSeconds()),
    SSS: pad(jst.getUTCMilliseconds(), 3)
  };
  const pattern = /YYYY|YY|MM|M|DD|D|HH|H|mm|m|ss|s|SSS/g;
  return formatStr.replace(pattern, (match) => tokens[match]);
};
var getStandardFormatedDate = formatDate.bind(null, "YYYY/MM/DD HH:mm:ss.SSS");
var getStandardFormatedTime = formatDate.bind(null, "HH:mm:ss");

// src/modules/systemNotice.ts
console.log(messageBuilder("loaded"));
eventManager.systemBeforeEvent.on("startup", () => {
  Logger.info("startup");
});
eventManager.worldAfterEvent.on("worldLoad", () => {
  Logger.info("world load");
  world2.sendMessage(messageBuilder(`World Load \xA78|\xA7r ${getStandardFormatedDate()}`));
});
eventManager.worldAfterEvent.on("playerJoin", (ev) => {
  Logger.info("player join", ev.playerName, ev.playerId);
  world2.sendMessage(
    messageBuilder(`<${ev.playerName}\xA7r> ${getStandardFormatedDate()}`, "JOIN")
  );
});
eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  Logger.info("player leave", ev.player.name, ev.player.id);
  world2.sendMessage(
    messageBuilder(`<${ev.player.name}\xA7r> \xA78|\xA7r ${getStandardFormatedDate()}`, "LEFT")
  );
});
eventManager.systemBeforeEvent.on("watchdogTerminate", (ev) => {
  Logger.info("watchdog terminate", ev.terminateReason);
  world2.sendMessage(
    messageBuilder(
      `watchdog terminate reason: ${ev.terminateReason} \xA78|\xA7r ${getStandardFormatedDate()}`
    )
  );
});
eventManager.systemBeforeEvent.on("shutdown", () => {
  Logger.info("shutdown");
  world2.sendMessage(messageBuilder(`shutdown \xA78|\xA7r ${getStandardFormatedDate()}`));
});

// src/modules/systemUtils.ts
import { CommandPermissionLevel, Player, system as system6 } from "@minecraft/server";

// src/utils/getTPS.ts
import { system as system5 } from "@minecraft/server";
var deltaTimes = [];
var lastTickAt;
system5.runInterval(() => {
  if (!lastTickAt) {
    lastTickAt = Date.now();
    return;
  }
  const now = Date.now();
  const delta = now - lastTickAt;
  if (deltaTimes.length > 20) deltaTimes.shift();
  deltaTimes.push(delta);
  lastTickAt = now;
});
function getTPS() {
  if (deltaTimes.length === 0) return 20;
  const ticks = deltaTimes.map((d) => 1e3 / d);
  const tps = ticks.reduce((a, b) => a + b, 0) / ticks.length;
  return Math.min(tps, 20);
}

// src/modules/systemUtils.ts
new CustomCommandBuilder().setName("currentTick").setDescription("show currentTick").setPermissionLevel(CommandPermissionLevel.Admin).handler((origin) => {
  if (origin.sourceEntity instanceof Player) {
    origin.sourceEntity.sendMessage(`currentTick : ${system6.currentTick}`);
  }
}).register();
new CustomCommandBuilder().setName("tps").setDescription("show current tps").setPermissionLevel(CommandPermissionLevel.Admin).handler((origin) => {
  if (origin.sourceEntity instanceof Player) {
    origin.sourceEntity.sendMessage(`tps: ${getTPS()}`);
  }
}).register();
new CustomCommandBuilder().setName("now").setDescription("show current JST").setPermissionLevel(CommandPermissionLevel.Any).handler((origin) => {
  if (origin.sourceEntity instanceof Player) {
    origin.sourceEntity.sendMessage(`current JST: ${getStandardFormatedDate()}`);
  }
}).register();

// src/modules/TPSCaution/main.ts
import { world as world3 } from "@minecraft/server";

// src/modules/TPSCaution/config.ts
var TPSCautionConfig = {
  /** TPSがこの値を下回ったら警告する */
  TPS_CAUTION_THRESHOLD: 15,
  /** TPS低下メッセージの再通知間隔 (ミリ秒) */
  TPS_NOTICE_INTERVAL_MS: 6e4
};

// src/modules/TPSCaution/main.ts
var TPS_CAUTION_THRESHOLD = TPSCautionConfig.TPS_CAUTION_THRESHOLD ?? 15;
var TPS_NOTICE_INTERVAL_MS = TPSCautionConfig.TPS_NOTICE_INTERVAL_MS ?? 6e4;
var isTpsLow = false;
var lastTPSNoticeTimeStamp = 0;
var tpsCaution = () => {
  const currentTPS = getTPS();
  const now = Date.now();
  if (currentTPS > TPS_CAUTION_THRESHOLD) {
    if (isTpsLow) {
      isTpsLow = false;
      lastTPSNoticeTimeStamp = 0;
      world3.sendMessage(messageBuilder("TPS\u304C\u56DE\u5FA9\u3057\u307E\u3057\u305F"));
    }
    return;
  }
  if (!isTpsLow) {
    isTpsLow = true;
    lastTPSNoticeTimeStamp = now;
    world3.sendMessage(
      messageBuilder(`TPS\u304C\u4F4E\u4E0B\u3057\u3066\u3044\u307E\u3059 TPS: ${Math.round(currentTPS)}`)
    );
    return;
  }
  if (now - lastTPSNoticeTimeStamp >= TPS_NOTICE_INTERVAL_MS) {
    lastTPSNoticeTimeStamp = now;
    world3.sendMessage(
      messageBuilder(`TPS\u304C\u4F4E\u4E0B\u3057\u3066\u3044\u307E\u3059 TPS: ${Math.round(currentTPS)}`)
    );
  }
};
TaskScheduler.register(tpsCaution);

// src/modules/Restriction/preventExplosion/main.ts
import { world as world4 } from "@minecraft/server";
eventManager.worldBeforeEvent.on("explosion", (ev) => {
  ev.setImpactedBlocks([]);
  world4.sendMessage(messageBuilder("explosion prevented"));
});

// src/modules/FormTests/main.ts
import { CommandPermissionLevel as CommandPermissionLevel2, Player as Player2, system as system7 } from "@minecraft/server";

// src/modules/FormTests/ddui/customForm.ts
import {
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
  ObservableString
} from "@minecraft/server-ui";
var showTestCustomForm = async (player) => {
  const form = new CustomForm(player, "title").button("button", () => {
    player.sendMessage("button clicked");
  }).closeButton().divider().dropdown("dropdown", new ObservableNumber(1, { clientWritable: true }), [
    {
      description: "description",
      label: "label",
      value: 0
    }
  ]).header("header").label("label").multiButtonRow([
    {
      label: "label",
      onClick: () => {
        player.sendMessage("buttonClicked");
      }
    }
  ]).slider("slider", new ObservableNumber(1, { clientWritable: true }), 0, 100).spacer().textField("textField", new ObservableString("string", { clientWritable: true })).toggle("toggle", new ObservableBoolean(true, { clientWritable: true }));
  const closedReason = await form.show();
  player.sendMessage([`closedReason: ${closedReason}`].join("\n"));
};

// src/modules/FormTests/ddui/messageBox.ts
import { MessageBox } from "@minecraft/server-ui";
var showTestMessageBox = async (player) => {
  const form = new MessageBox(player, "title", { showHorizontalButtons: true }).body("body").button1("button1").button2("button2").button1WithOptions("button1withOptions").button2WithOptions("button2withOptions").button3WithOptions("button3withOptions");
  const res = await form.show();
  player.sendMessage(
    [`closeReason: ${res.closeReason}`, `selection: ${res.selection}`].join("\n")
  );
};

// src/modules/FormTests/oldui/actionFormData.ts
import { ActionFormData } from "@minecraft/server-ui";
var showTestActionFormData = async (player) => {
  const form = new ActionFormData().body("this is body").button("this is button").divider().header("this is header").label("this is label").title("test action form data");
  const res = await form.show(player);
  player.sendMessage(
    [
      `canceletionReason: ${res.cancelationReason}`,
      `cnceled: ${res.canceled}`,
      `selection: ${res.selection}`
    ].join("\n")
  );
};

// src/modules/FormTests/oldui/messageFormData.ts
import { MessageFormData } from "@minecraft/server-ui";
var showTestMessageForm = async (player) => {
  const form = new MessageFormData().title("title").body("body").button1("button1").button2("button2");
  const res = await form.show(player);
  player.sendMessage(
    [
      `canceletionReason: ${res.cancelationReason}`,
      `canceled: ${res.canceled}`,
      `selection: ${res.selection}`
    ].join("\n")
  );
};

// src/modules/FormTests/oldui/modalFormData.ts
import { ModalFormData } from "@minecraft/server-ui";
var showTestModalForm = async (player) => {
  const form = new ModalFormData().title("title").divider().dropdown("dropdown", ["items1", "items2"]).header("header").label("label").slider("slider", 0, 100).textField("textField", "placeholderText").toggle("toggle").submitButton("submitButton");
  const res = await form.show(player);
  player.sendMessage(
    [
      `canceletionReason: ${res.cancelationReason}`,
      `canceled: ${res.canceled}`,
      `formValues: ${res.formValues?.join(", ")}`
    ].join("\n")
  );
};

// src/modules/FormTests/main.ts
var testForms = {
  actionFormData: showTestActionFormData,
  messageFormData: showTestMessageForm,
  modalFormData: showTestModalForm,
  customForm: showTestCustomForm,
  messageBox: showTestMessageBox
};
new CustomCommandBuilder().setName("test").setDescription("none").setPermissionLevel(CommandPermissionLevel2.Admin).enum("formkind", Object.keys(testForms)).handler((origin, formkind) => {
  if (origin.sourceEntity instanceof Player2) {
    const player = origin.sourceEntity;
    system7.run(() => {
      testForms[formkind](player);
    });
  }
}).register();

// src/modules/FlySpeedChanger/main.ts
import { ButtonState, InputButton, world as world5 } from "@minecraft/server";

// src/utils/Math/_Utils.ts
var _Utils = class {
  static radToDig(rad) {
    return rad * 180 / Math.PI;
  }
  static digToRad(dig) {
    return dig * Math.PI / 180;
  }
  static clamp(value, min, max) {
    if (min > max) throw new Error("clamp: min must be <= max");
    return value < min ? min : value > max ? max : value;
  }
  /**
   * 線形補間
   */
  static lerp(a, b, t) {
    return a + (b - a) * t;
  }
};
var _Math_Utils = _Utils;

// src/utils/Math/vec3utils.ts
var warnPrefix = "HKlibs.Math.Vector3.";
var _Vector3 = class {
  static NEGATIVE_ONE = Object.freeze({ x: -1, y: -1, z: -1 });
  static ZERO = Object.freeze({ x: 0, y: 0, z: 0 });
  static ONE = Object.freeze({ x: 1, y: 1, z: 1 });
  static WEST = Object.freeze({ x: -1, y: 0, z: 0 });
  static EAST = Object.freeze({ x: 1, y: 0, z: 0 });
  static NORTH = Object.freeze({ x: 0, y: 0, z: 1 });
  static SOUTH = Object.freeze({ x: 0, y: 0, z: -1 });
  static UP = Object.freeze({ x: 0, y: 1, z: 0 });
  static DOWN = Object.freeze({ x: 0, y: -1, z: 0 });
  static LEFT = Object.freeze({ x: -1, y: 0, z: 0 });
  static RIGHT = Object.freeze({ x: 1, y: 0, z: 0 });
  static FORWARD = Object.freeze({ x: 0, y: 0, z: 1 });
  static BACK = Object.freeze({ x: 0, y: 0, z: -1 });
  static #_Infinity = Object.freeze({
    x: Infinity,
    y: Infinity,
    z: Infinity
  });
  static create(x, y, z) {
    return { x, y, z };
  }
  static fromVector2(v, z = 0) {
    return { x: v.x, y: v.y, z };
  }
  static fromVectorXZ(v, y = 0) {
    return { x: v.x, y, z: v.z };
  }
  static convertToVector2(v) {
    return { x: v.x, y: v.y };
  }
  static convertToVectorXZ(v) {
    return { x: v.x, z: v.z };
  }
  static equals(v1, v2) {
    return v1.x === v2.x && v1.y === v2.y && v1.z === v2.z;
  }
  static toString(v, options) {
    const decimals = options?.decimals ?? 2;
    const str = [v.x.toFixed(decimals), v.y.toFixed(decimals), v.z.toFixed(decimals)];
    return str.join(options?.delimiter ?? ", ");
  }
  // === calculation ===
  static add(v1, v2) {
    return { x: v1.x + v2.x, y: v1.y + v2.y, z: v1.z + v2.z };
  }
  static sub(v1, v2) {
    return { x: v1.x - v2.x, y: v1.y - v2.y, z: v1.z - v2.z };
  }
  static inverse(v) {
    return { x: -v.x, y: -v.y, z: -v.z };
  }
  static normalize(v) {
    const length = this.length(v);
    if (length === 0) {
      console.warn(warnPrefix + "normalize: zero length vector - returning zero vector");
      return { ...this.ZERO };
    }
    const inv = 1 / length;
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv };
  }
  static lengthSquared(v) {
    return v.x ** 2 + v.y ** 2 + v.z ** 2;
  }
  static length(v) {
    return Math.sqrt(this.lengthSquared(v));
  }
  static distanceSquared(v1, v2) {
    return this.lengthSquared(this.sub(v1, v2));
  }
  static distance(v1, v2) {
    return this.length(this.sub(v1, v2));
  }
  /** @returns radian */
  static angle(v1, v2) {
    const denominator = Math.sqrt(this.lengthSquared(v1) * this.lengthSquared(v2));
    if (denominator === 0) {
      console.warn(warnPrefix + "angle: zero length vectors - returning infinity");
      return Infinity;
    }
    return Math.acos(_Math_Utils.clamp(this.dot(v1, v2) / denominator, -1, 1));
  }
  static rotateX(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c };
  }
  static rotateY(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return { x: v.x * c + v.z * s, y: v.y, z: -v.x * s + v.z * c };
  }
  static rotateZ(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z };
  }
  static dot(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  }
  static cross(v1, v2) {
    return {
      x: v1.y * v2.z - v1.z * v2.y,
      y: v1.z * v2.x - v1.x * v2.z,
      z: v1.x * v2.y - v1.y * v2.x
    };
  }
  static lerp(v1, v2, t) {
    return {
      x: _Math_Utils.lerp(v1.x, v2.x, t),
      y: _Math_Utils.lerp(v1.y, v2.y, t),
      z: _Math_Utils.lerp(v1.z, v2.z, t)
    };
  }
  static clamp(v, min, max) {
    return {
      x: _Math_Utils.clamp(v.x, min.x, max.x),
      y: _Math_Utils.clamp(v.y, min.y, max.y),
      z: _Math_Utils.clamp(v.z, min.z, max.z)
    };
  }
  static abs(v) {
    return { x: Math.abs(v.x), y: Math.abs(v.y), z: Math.abs(v.z) };
  }
  static floor(v) {
    return { x: Math.floor(v.x), y: Math.floor(v.y), z: Math.floor(v.z) };
  }
  static ceil(v) {
    return { x: Math.ceil(v.x), y: Math.ceil(v.y), z: Math.ceil(v.z) };
  }
  static round(v) {
    return { x: Math.round(v.x), y: Math.round(v.y), z: Math.round(v.z) };
  }
  // === scalar ===
  static addScalar(v, s) {
    return { x: v.x + s, y: v.y + s, z: v.z + s };
  }
  static subScalar(v, s) {
    return { x: v.x - s, y: v.y - s, z: v.z - s };
  }
  static multiplyScalar(v, s) {
    return { x: v.x * s, y: v.y * s, z: v.z * s };
  }
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(
        warnPrefix + "divideScalar: division by zero - returning infinite components"
      );
      return { ...this.#_Infinity };
    }
    const inv = 1 / s;
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv };
  }
};
var vec3utils = _Vector3;

// src/modules/FlySpeedChanger/command.ts
import { CommandPermissionLevel as CommandPermissionLevel3, Player as Player3 } from "@minecraft/server";

// src/modules/FlySpeedChanger/dp.ts
var DPKEY = "flyspeed";
var getFlySpeed = (player) => {
  return Number(player.getDynamicProperty(DPKEY)) ?? 0;
};
var setFlySpeed = (player, number = void 0) => {
  let fixed = void 0;
  if (typeof number === "number" && isFinite(number)) {
    fixed = Math.min(Math.max(number, 0), 16);
  }
  player.setDynamicProperty(DPKEY, fixed || void 0);
  return fixed;
};

// src/modules/FlySpeedChanger/command.ts
new CustomCommandBuilder().setName("flyspeed").setDescription("change fly speed").setPermissionLevel(CommandPermissionLevel3.Any).integer("speed").handler((origin, flyspeed) => {
  if (origin.sourceEntity instanceof Player3) {
    const player = origin.sourceEntity;
    setFlySpeed(player, flyspeed);
    return CustomCommandBuilder.success(`set flyspeed to ${flyspeed || "default"}`);
  }
}).register();

// src/modules/FlySpeedChanger/main.ts
var loop = () => {
  for (const player of world5.getPlayers()) {
    if (!player.isFlying) return;
    let speed = getFlySpeed(player) / 32;
    if (!speed) return;
    const inputVector = player.inputInfo.getMovementVector();
    const verticalInput = player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed ? 1 : player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed ? -1 : 0;
    if (inputVector.x === 0 && inputVector.y === 0 && verticalInput === 0) return;
    if (player.isSprinting) speed *= 1.25;
    const viewDirection = player.getViewDirection();
    viewDirection.y = 0;
    const oppositeViewDirection = vec3utils.multiplyScalar(viewDirection, -1);
    const rightDirection = vec3utils.normalize(
      vec3utils.cross(viewDirection, vec3utils.UP)
    );
    const leftDirection = vec3utils.multiplyScalar(rightDirection, -1);
    let moveDirection = vec3utils.ZERO;
    if (inputVector.x !== 0 && inputVector.y !== 0) {
      speed *= 0.5;
    }
    if (inputVector.y > 0) {
      moveDirection = vec3utils.normalize(viewDirection);
    }
    if (inputVector.y < 0) {
      moveDirection = vec3utils.normalize(oppositeViewDirection);
    }
    if (inputVector.x < 0) {
      moveDirection = moveDirection === void 0 ? rightDirection : vec3utils.add(moveDirection, vec3utils.multiplyScalar(rightDirection, 0.5));
    }
    if (inputVector.x > 0) {
      moveDirection = moveDirection === void 0 ? leftDirection : vec3utils.add(moveDirection, vec3utils.multiplyScalar(leftDirection, 0.5));
    }
    const impulse = vec3utils.multiplyScalar(moveDirection, speed);
    impulse.y = verticalInput * speed;
    player.applyImpulse(impulse);
  }
};
TaskScheduler.register(loop);

// src/modules/spectating/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel4, Player as Player6, system as system9 } from "@minecraft/server";

// src/modules/spectating/form.ts
import { GameMode as GameMode2, world as world6 } from "@minecraft/server";
import { ActionFormData as ActionFormData2 } from "@minecraft/server-ui";

// src/modules/spectating/manager.ts
import { GameMode, InputPermissionCategory, system as system8 } from "@minecraft/server";
var spectatingMap = /* @__PURE__ */ new WeakMap();
var SpectatingManager = class {
  static setSpectatingState(player, target, options = {}) {
    if (target) {
      const prevState = spectatingMap.get(player);
      spectatingMap.set(player, {
        target,
        zoom: options.zoom ?? (prevState ? prevState.zoom : 5),
        previousGameMode: options.previousGameMode ?? (prevState ? prevState.previousGameMode : player.getGameMode())
      });
      player.setGameMode(GameMode.Spectator);
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        false
      );
      player.sendMessage(`\xA77${target.name}\u306B\u8996\u70B9\u3092\u56FA\u5B9A\u3057\u307E\u3057\u305F`);
    } else {
      const state = spectatingMap.get(player);
      spectatingMap.delete(player);
      system8.run(() => {
        player.camera.clear();
      });
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        true
      );
      if (state) player.setGameMode(state.previousGameMode);
      if (!state) return;
      player.sendMessage(`\xA77\u8996\u70B9\u306E\u56FA\u5B9A\u3092\u89E3\u9664\u3057\u307E\u3057\u305F`);
    }
  }
  static getSpectatingState(player) {
    return spectatingMap.get(player);
  }
};

// src/modules/spectating/form.ts
var spectatingForm = async (player) => {
  const form = new ActionFormData2().title("spectating").button("unbind");
  const playersButton = [];
  const setPlayersToButton = (p) => {
    if (p === player) return;
    form.button(p.name);
    playersButton.push(p);
  };
  world6.getPlayers({ excludeGameModes: [GameMode2.Spectator] }).forEach(setPlayersToButton);
  const res = await form.show(player);
  if (res.selection !== void 0) {
    if (res.selection === 0) {
      SpectatingManager.setSpectatingState(player);
      return;
    }
    SpectatingManager.setSpectatingState(player, playersButton[res.selection - 1]);
  }
};

// src/modules/spectating/commands.ts
new CustomCommandBuilder().setName("setspectating").setDescription("setspectating").setPermissionLevel(CommandPermissionLevel4.Admin).playerSelector("player", true).handler((origin, selectedPlayers) => {
  if (!(origin.sourceEntity instanceof Player6)) {
    return CustomCommandBuilder.failure("this can only be called by the player");
  }
  const player = origin.sourceEntity;
  if (selectedPlayers === void 0) {
    system9.run(() => {
      SpectatingManager.setSpectatingState(player);
    });
    return CustomCommandBuilder.success();
  }
  if (selectedPlayers && selectedPlayers[0] instanceof Player6) {
    const targetPlayer = selectedPlayers[0];
    if (player === targetPlayer) {
      return CustomCommandBuilder.failure("the target is oneself");
    }
    system9.run(() => {
      SpectatingManager.setSpectatingState(player, targetPlayer);
    });
    return CustomCommandBuilder.success();
  }
}).register();
new CustomCommandBuilder().setName("spectating").setDescription("spectating").setPermissionLevel(CommandPermissionLevel4.Admin).handler((origin) => {
  if (!(origin.sourceEntity instanceof Player6)) {
    return CustomCommandBuilder.failure("this can only be called by the player");
  }
  const player = origin.sourceEntity;
  system9.run(() => {
    spectatingForm(player);
  });
}).register();

// src/modules/spectating/loop.ts
import {
  ButtonState as ButtonState2,
  EasingType,
  GameMode as GameMode3,
  InputButton as InputButton2,
  world as world7
} from "@minecraft/server";
TaskScheduler.register(() => {
  world7.getPlayers({ gameMode: GameMode3.Spectator }).forEach((p) => {
    const state = SpectatingManager.getSpectatingState(p);
    if (!state) return;
    if (!state.target.isValid) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage("\xA7e\u30D7\u30EC\u30A4\u30E4\u30FC\u304C\u9000\u51FA\u3057\u305F\u305F\u3081\u8996\u70B9\u306E\u56FA\u5B9A\u3092\u89E3\u9664\u3057\u307E\u3057\u305F");
      return;
    }
    const target = state.target;
    const center = target.getHeadLocation();
    const viewDirection = p.getViewDirection();
    const delta = vec3utils.multiplyScalar(viewDirection, -1 * state.zoom);
    p.camera.setCamera("minecraft:free", {
      location: vec3utils.add(center, delta),
      rotation: p.getRotation(),
      easeOptions: {
        easeTime: 0.1,
        easeType: EasingType.Linear
      }
    });
    if (p.inputInfo.getButtonState(InputButton2.Sneak) === ButtonState2.Pressed) {
      state.zoom += 0.1;
    }
    if (p.inputInfo.getButtonState(InputButton2.Jump) === ButtonState2.Pressed) {
      state.zoom -= 0.1;
    }
  });
});

// src/modules/CustomItemTools/tools/blockStateChecker.ts
import { ItemStack as ItemStack2 } from "@minecraft/server";

// src/core/CustomItemManager/main.ts
import {
  CommandPermissionLevel as CommandPermissionLevel5,
  EntityComponentTypes,
  Player as Player7,
  system as system10
} from "@minecraft/server";
var defineEvent = (subscribe, getItem, getPlayer) => {
  return { subscribe, getItem, getPlayer };
};
var eventDefinitions = {
  playerBreakBlockBefore: defineEvent(
    (callback) => eventManager.worldBeforeEvent.on("playerBreakBlock", callback),
    (event) => event.itemStack,
    (event) => event.player
  ),
  playerInteractWithBlockBefore: defineEvent(
    (callback) => eventManager.worldBeforeEvent.on("playerInteractWithBlock", callback),
    (event) => event.itemStack,
    (event) => event.player
  ),
  itemUseBefore: defineEvent(
    (callback) => eventManager.worldBeforeEvent.on("itemUse", callback),
    (event) => event.itemStack,
    (event) => event.source
  ),
  playerBreakBlockAfter: defineEvent(
    (callback) => eventManager.worldAfterEvent.on("playerBreakBlock", callback),
    (event) => event.itemStackBeforeBreak,
    (event) => event.player
  ),
  playerSwingStartAfter: defineEvent(
    (callback) => eventManager.worldAfterEvent.on("playerSwingStart", callback),
    (event) => event.heldItemStack,
    (event) => event.player
  )
};
var CustomItemBuilder = class {
  name;
  itemStackGetter;
  permissionLevel = CommandPermissionLevel5.Any;
  #registered = false;
  #hasHandler = false;
  constructor(name, itemStackGetter) {
    this.name = name;
    this.itemStackGetter = () => {
      const itemStack = itemStackGetter();
      itemStack.nameTag = `\xA76${this.name}`;
      const lores = itemStack.getLore();
      lores.unshift(`${name}`);
      itemStack.setLore(lores);
      return itemStack;
    };
  }
  setPermissionLevel(permissionLevel) {
    this.permissionLevel = permissionLevel;
    return this;
  }
  register() {
    new CustomCommandBuilder().setName(`customitem.${this.name}`).setDescription(`give ${this.name}`).setPermissionLevel(this.permissionLevel).handler((origin) => {
      if (origin.sourceEntity instanceof Player7) {
        const player = origin.sourceEntity;
        system10.run(() => {
          this.give(player);
        });
      }
    }).register();
    this.eventLoaders.forEach((l) => l());
    this.#registered = true;
  }
  // === methods ===
  is(itemStack) {
    if (itemStack && this.#registered) {
      return itemStack.getLore()[0] === `${this.name}`;
    }
  }
  give(player) {
    if (this.itemStackGetter() !== null) {
      player.getComponent(EntityComponentTypes.Inventory)?.container.addItem(this.itemStackGetter().clone());
    }
  }
  // === handler ===
  eventLoaders = [];
  addEventHandler(eventName, handler) {
    if (!this.#hasHandler) this.#hasHandler = true;
    this.eventLoaders.push(() => {
      const definition = eventDefinitions[eventName];
      definition.subscribe((event) => {
        const item = definition.getItem(event);
        const player = definition.getPlayer(event);
        if (!item || !this.is(item)) return;
        if (!(player instanceof Player7) || player.commandPermissionLevel < this.permissionLevel)
          return;
        handler(event);
      });
    });
    return this;
  }
};

// src/modules/CustomItemTools/tools/blockStateChecker.ts
var blockStateChecker = new CustomItemBuilder(
  "blockStateChecker",
  () => new ItemStack2("minecraft:stick")
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const element = [];
  element.push(`${ev.block.typeId} | ${Object.values(ev.block.location)}`);
  element.push(JSON.stringify(ev.block.permutation.getAllStates(), null, 1));
  ev.player.sendMessage(
    messageBuilder(element.join("\n"), blockStateChecker.name)
  );
});
blockStateChecker.register();

// src/modules/CustomItemTools/tools/signEditor.ts
import {
  BlockComponentTypes,
  DyeColor,
  ItemStack as ItemStack3,
  PlayerPermissionLevel,
  SignSide,
  system as system11
} from "@minecraft/server";
import { ModalFormData as ModalFormData2 } from "@minecraft/server-ui";
var signEditor = new CustomItemBuilder(
  "signEditor",
  () => new ItemStack3("stick")
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  const component = ev.block.getComponent(BlockComponentTypes.Sign);
  if (component?.isWaxed && ev.player.playerPermissionLevel !== PlayerPermissionLevel.Operator) {
    ev.player.sendMessage(
      messageBuilder("\xA7c\u6A29\u9650\u304C\u4E0D\u8DB3\u3057\u3066\u3044\u308B\u305F\u3081\u7DE8\u96C6\u3067\u304D\u307E\u305B\u3093")
    );
    return;
  }
  const sign_editor = async (player) => {
    const dyeColorArray = ["none", ...Object.keys(DyeColor)];
    const frontText = component?.getText(SignSide.Front)?.replace(/\r?\n/g, "\\n") ?? "";
    const frontColor = component?.getTextDyeColor(SignSide.Front) ?? "none";
    const backText = component?.getText(SignSide.Back)?.replace(/\r?\n/g, "\\n") ?? "";
    const backColor = component?.getTextDyeColor(SignSide.Back) ?? "none";
    const form = new ModalFormData2().title("sign editor").toggle("waxed", { defaultValue: component?.isWaxed ?? false }).label(SignSide.Front).textField("Text", "input text", { defaultValue: frontText }).dropdown("dyeColor", dyeColorArray, {
      defaultValueIndex: dyeColorArray.indexOf(frontColor)
    }).divider().label(SignSide.Back).textField("Text", "input text", { defaultValue: backText }).dropdown("dyeColor", dyeColorArray, {
      defaultValueIndex: dyeColorArray.indexOf(backColor)
    });
    const res = await form.show(player);
    if (res.canceled) return;
    if (!res.formValues) return;
    const [
      isWaxed,
      ,
      frontTextValue,
      frontColorIndex,
      ,
      ,
      backTextValue,
      backColorIndex
    ] = res.formValues;
    component?.setWaxed(isWaxed === true);
    component?.setText(
      String(frontTextValue).replaceAll("\\n", "\n"),
      SignSide.Front
    );
    if (frontColorIndex != void 0)
      component?.setTextDyeColor(
        DyeColor[dyeColorArray[Number(frontColorIndex)]] ?? void 0,
        SignSide.Front
      );
    component?.setText(
      String(backTextValue).replaceAll("\\n", "\n"),
      SignSide.Back
    );
    if (backColorIndex != void 0)
      component?.setTextDyeColor(
        DyeColor[dyeColorArray[Number(backColorIndex)]] ?? void 0,
        SignSide.Back
      );
  };
  system11.run(() => {
    sign_editor(ev.player);
  });
});
signEditor.register();

// src/modules/CustomItemTools/tools/teleporter.ts
import {
  EntityComponentTypes as EntityComponentTypes2,
  EquipmentSlot,
  ItemStack as ItemStack4,
  system as system12
} from "@minecraft/server";
var unstuck = (player) => {
  try {
    const topBlock = player.dimension.getBlockAbove(player.location, {
      maxDistance: 1
    });
    const bottomBlock = player.dimension.getBlock(player.location);
    if (topBlock?.isSolid) {
      player.teleport(
        vec3utils.add(
          player.location,
          vec3utils.multiplyScalar(vec3utils.UP, 2)
        )
      );
      return;
    } else if (bottomBlock?.isSolid) {
      player.teleport(vec3utils.add(player.location, vec3utils.UP));
      return;
    }
  } catch (e) {
    return;
  }
};
var teleporter = new CustomItemBuilder(
  "teleporter",
  () => new ItemStack4("minecraft:compass")
).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  let step = 0;
  const maxSteps = 200;
  const move = () => {
    if (step >= maxSteps || !teleporter.is(
      player.getComponent(EntityComponentTypes2.Equippable)?.getEquipment(EquipmentSlot.Mainhand)
    )) {
      return false;
    }
    try {
      const blockRaycastHit = player.getBlockFromViewDirection({
        maxDistance: 3
      });
      if (blockRaycastHit?.block) {
        return false;
      }
    } catch (e) {
      return false;
    }
    const pL = player.location;
    const rL = player.getViewDirection();
    const toLocation = vec3utils.add(pL, rL);
    player.teleport(toLocation, {
      dimension: player.dimension,
      checkForBlocks: true
    });
    step++;
    return true;
  };
  system12.run(() => {
    let flag = true;
    while (flag) {
      flag = move();
    }
    system12.run(() => {
      unstuck(player);
    });
  });
});
teleporter.register();

// src/modules/CustomItemTools/tools/chainDestructionTools.ts
import {
  CommandPermissionLevel as CommandPermissionLevel6,
  EntityComponentTypes as EntityComponentTypes3,
  EquipmentSlot as EquipmentSlot2,
  ItemStack as ItemStack5,
  Player as Player10,
  system as system13,
  world as world8
} from "@minecraft/server";
var chainDestruction = (ev, allowedBlockTypeIds, customItem, maxDistance = 16) => {
  const blockTypeId = ev.brokenBlockPermutation.type.id;
  const playerItem = ev.player.getComponent(EntityComponentTypes3.Equippable)?.getEquipment(EquipmentSlot2.Mainhand);
  if (!playerItem || !customItem.is(playerItem) || !allowedBlockTypeIds?.includes(blockTypeId) && allowedBlockTypeIds !== null)
    return;
  const dimension = ev.block.dimension;
  let jobId;
  const targets = /* @__PURE__ */ new Set();
  const firstLocation = ev.block.location;
  const interrupt = (interruptEv) => {
    if (interruptEv.source instanceof Player10) {
      const tempInterrupter = interruptEv.source;
      if (tempInterrupter.id === ev.player.id) {
        if (jobId !== void 0) {
          system13.clearJob(jobId);
          system13.run(() => {
            tempInterrupter.sendMessage(
              messageBuilder("interrupted", customItem.name)
            );
            world8.beforeEvents.itemUse.unsubscribe(interrupt);
          });
        }
      }
    }
  };
  jobId = system13.runJob(
    (function* () {
      world8.beforeEvents.itemUse.subscribe(interrupt);
      const blockQueue = [ev.block];
      while (blockQueue.length > 0) {
        const block = blockQueue.shift();
        if (block === void 0) continue;
        const locationStr = vec3utils.toString(block.location);
        if (targets.has(locationStr)) continue;
        const distance = vec3utils.length(
          vec3utils.sub(block.location, firstLocation)
        );
        if (distance >= Number(maxDistance) && maxDistance !== null) continue;
        block.setType("minecraft:air");
        targets.add(locationStr);
        const nextTargets = [];
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            for (let k = -1; k <= 1; k++) {
              nextTargets.push(
                dimension.getBlock(
                  vec3utils.add(block.location, { x: i, y: j, z: k })
                )
              );
            }
          }
        }
        for (const nextblock of nextTargets) {
          if (nextblock?.typeId === blockTypeId) {
            const nextLocationStr = vec3utils.toString(nextblock.location);
            if (!targets.has(nextLocationStr)) {
              blockQueue.push(nextblock);
            }
          }
        }
        yield;
      }
      ev.player.sendMessage(messageBuilder("finished", customItem.name));
      world8.beforeEvents.itemUse.unsubscribe(interrupt);
    })()
  );
};
var superAxe = new CustomItemBuilder("supreAxe", () => {
  const itemStack = new ItemStack5("minecraft:stone_axe");
  itemStack.setLore(["\u53F3\u30AF\u30EA\u30C3\u30AF\u3067\u4E2D\u65AD"]);
  return itemStack;
}).addEventHandler("playerBreakBlockAfter", (ev) => {
  const allowedBlockTypeId = [
    "minecraft:oak_log",
    "minecraft:spruce_log",
    "minecraft:birch_log",
    "minecraft:jungle_log",
    "minecraft:acacia_log",
    "minecraft:dark_oak_log",
    "minecraft:mangrove_log",
    "minecraft:cherry_log",
    "minecraft:pale_oak_log",
    "minecraft:crimson_stem",
    "minecraft:warped_stem",
    "minecraft:oak_leaves",
    "minecraft:spruce_leaves",
    "minecraft:birch_leaves",
    "minecraft:jungle_leaves",
    "minecraft:acacia_leaves",
    "minecraft:dark_oak_leaves",
    "minecraft:mangrove_leaves",
    "minecraft:cherry_leaves",
    "minecraft:pale_oak_leaves",
    "minecraft:azalea_leaves",
    "minecraft:azalea_leaves_flowered",
    "minecraft:nether_wart_block",
    "minecraft:warped_wart_block",
    "minecraft:leaf_litter"
  ];
  chainDestruction(ev, allowedBlockTypeId, superAxe);
});
superAxe.register();
var superPickaxe = new CustomItemBuilder("suprePickaxe", () => {
  const itemStack = new ItemStack5("minecraft:stone_pickaxe");
  itemStack.setLore(["\u53F3\u30AF\u30EA\u30C3\u30AF\u3067\u4E2D\u65AD"]);
  return itemStack;
}).addEventHandler("playerBreakBlockAfter", (ev) => {
  const allowedBlockTypeId = [
    "minecraft:gravel",
    "minecraft:coal_ore",
    "minecraft:deepslate_coal_ore",
    "minecraft:iron_ore",
    "minecraft:deepslate_iron_ore",
    "minecraft:copper_ore",
    "minecraft:deepslate_copper_ore",
    "minecraft:gold_ore",
    "minecraft:deepslate_gold_ore",
    "minecraft:redstone_ore",
    "minecraft:deepslate_redstone_ore",
    "minecraft:emerald_ore",
    "minecraft:deepslate_emerald_ore",
    "minecraft:lapis_ore",
    "minecraft:deepslate_lapis_ore",
    "minecraft:diamond_ore",
    "minecraft:deepslate_diamond_ore",
    "minecraft:nether_gold_ore",
    "minecraft:quartz_ore",
    "minecraft:granite",
    "minecraft:diorite",
    "minecraft:andesite",
    "minecraft:tuff",
    "minecraft:blackstone",
    "minecraft:basalt"
  ];
  chainDestruction(ev, allowedBlockTypeId, superPickaxe);
});
superPickaxe.register();
var hyperPickaxe = new CustomItemBuilder("hyperPickaxe", () => {
  const itemStack = new ItemStack5("minecraft:netherite_pickaxe");
  itemStack.setLore(["\u53F3\u30AF\u30EA\u30C3\u30AF\u3067\u4E2D\u65AD"]);
  return itemStack;
}).setPermissionLevel(CommandPermissionLevel6.Admin).addEventHandler("playerBreakBlockAfter", (ev) => {
  chainDestruction(ev, null, hyperPickaxe);
});
hyperPickaxe.register();

// src/modules/CustomItemTools/tools/ironDoorUnlocker.ts
import { ItemStack as ItemStack6, system as system14 } from "@minecraft/server";
var ironDoorUnlocker = new CustomItemBuilder(
  "ironDoorUnlocker",
  () => new ItemStack6("minecraft:tripwire_hook")
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  if (!ev.isFirstEvent) return;
  let { block } = ev;
  if (["minecraft:iron_door", "minecraft:iron_trapdoor"].includes(block.typeId)) {
    if (block.permutation.getState("upper_block_bit")) {
      block = block.dimension.getBlock(
        vec3utils.add(block.location, vec3utils.DOWN)
      );
    }
    const updated = block.permutation.withState(
      "open_bit",
      !block.permutation.getState("open_bit")
    );
    system14.run(() => {
      block.setPermutation(updated);
    });
  }
});
ironDoorUnlocker.register();

// src/modules/CustomItemTools/tools/measure.ts
import {
  ButtonState as ButtonState3,
  InputButton as InputButton3,
  ItemStack as ItemStack7
} from "@minecraft/server";
import {
  DebugBox,
  debugDrawer,
  DebugLine
} from "@minecraft/debug-utilities";
var CacheData = class {
  pos1 = null;
  pos2 = null;
  pos1Shape = null;
  pos2Shape = null;
  lineShape = null;
  boxes = [];
  constructor() {
  }
};
var cache = /* @__PURE__ */ new WeakMap();
var getData = (player) => {
  let data = cache.get(player);
  if (!data) {
    data = new CacheData();
    cache.set(player, data);
  }
  return data;
};
var getBlocksOnLine = (pos1, pos2) => {
  const start = { x: pos1.x + 0.5, y: pos1.y + 0.5, z: pos1.z + 0.5 };
  const end = { x: pos2.x + 0.5, y: pos2.y + 0.5, z: pos2.z + 0.5 };
  const d = {
    x: end.x - start.x,
    y: end.y - start.y,
    z: end.z - start.z
  };
  const step = {
    x: Math.sign(d.x),
    y: Math.sign(d.y),
    z: Math.sign(d.z)
  };
  const cell = {
    x: Math.floor(start.x),
    y: Math.floor(start.y),
    z: Math.floor(start.z)
  };
  const endCell = {
    x: Math.floor(end.x),
    y: Math.floor(end.y),
    z: Math.floor(end.z)
  };
  const deltaT = {
    x: d.x === 0 ? Infinity : Math.abs(1 / d.x),
    y: d.y === 0 ? Infinity : Math.abs(1 / d.y),
    z: d.z === 0 ? Infinity : Math.abs(1 / d.z)
  };
  const maxT = {
    x: d.x === 0 ? Infinity : deltaT.x * (step.x > 0 ? 1 - (start.x - cell.x) : start.x - cell.x),
    y: d.y === 0 ? Infinity : deltaT.y * (step.y > 0 ? 1 - (start.y - cell.y) : start.y - cell.y),
    z: d.z === 0 ? Infinity : deltaT.z * (step.z > 0 ? 1 - (start.z - cell.z) : start.z - cell.z)
  };
  const found = /* @__PURE__ */ new Map();
  const add = (p) => found.set(`${p.x},${p.y},${p.z}`, p);
  add(cell);
  while (cell.x !== endCell.x || cell.y !== endCell.y || cell.z !== endCell.z) {
    const nextT = Math.min(maxT.x, maxT.y, maxT.z);
    const eps = 1e-10;
    const axes = ["x", "y", "z"].filter(
      (axis) => Math.abs(maxT[axis] - nextT) < eps
    );
    for (let mask = 1; mask < 1 << axes.length; mask++) {
      const touched = { ...cell };
      for (let i = 0; i < axes.length; i++) {
        if (mask & 1 << i) {
          const axis = axes[i];
          touched[axis] += step[axis];
        }
      }
      add(touched);
    }
    for (const axis of axes) {
      cell[axis] += step[axis];
      maxT[axis] += deltaT[axis];
    }
  }
  return [...found.values()];
};
var measureAndRendering = (player) => {
  const data = getData(player);
  if (!data.pos1 || !data.pos2) {
    return;
  }
  const apos1 = vec3utils.add(data.pos1, vec3utils.create(0.5, 0.5, 0.5));
  const apos2 = vec3utils.add(data.pos2, vec3utils.create(0.5, 0.5, 0.5));
  const blocksOnLine = getBlocksOnLine(data.pos1, data.pos2);
  player.sendMessage(
    messageBuilder(
      `distance: ${vec3utils.distance(data.pos1, data.pos2)} / blocks: ${blocksOnLine.length}`,
      "measure"
    )
  );
  const line = new DebugLine({ dimension: player.dimension, ...apos1 }, apos2);
  if (data.lineShape) debugDrawer.removeShape(data.lineShape);
  debugDrawer.addShape(line, player.dimension);
  data.boxes.forEach((shape) => {
    shape.remove();
  });
  data.boxes = [];
  for (const location of blocksOnLine) {
    const block = player.dimension.getBlock(location);
    if (!block) continue;
    const box = new DebugBox(vec3utils.addScalar(location, 0.5));
    box.scale = 1.001;
    box.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 };
    debugDrawer.addShape(box, player.dimension);
    data.boxes.push(box);
    const outlineBox = new DebugBox(vec3utils.addScalar(location, 0.5));
    outlineBox.scale = 1.006;
    outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
    debugDrawer.addShape(outlineBox, player.dimension);
    data.boxes.push(outlineBox);
  }
  data.lineShape = line;
};
var measure = new CustomItemBuilder(
  "measure",
  () => new ItemStack7("minecraft:iron_chain")
).addEventHandler("playerBreakBlockBefore", (ev) => {
  ev.cancel = true;
  const player = ev.player;
  const data = getData(player);
  const pos1loc = ev.block.location;
  const box = new DebugBox({
    dimension: player.dimension,
    ...vec3utils.addScalar(pos1loc, 0.5)
  });
  box.color = { red: 0, green: 1, blue: 0, alpha: 1 };
  box.scale = 1.1;
  if (data.pos1Shape) data.pos1Shape.remove();
  debugDrawer.addShape(box, player.dimension);
  data.pos1 = pos1loc;
  data.pos1Shape = box;
  measureAndRendering(player);
}).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const player = ev.player;
  const data = getData(player);
  const pos2loc = ev.block.location;
  const box = new DebugBox({
    dimension: player.dimension,
    ...vec3utils.addScalar(pos2loc, 0.5)
  });
  box.color = { red: 1, green: 0, blue: 0, alpha: 1 };
  box.scale = 1.1;
  if (data.pos2Shape) data.pos2Shape.remove();
  debugDrawer.addShape(box, player.dimension);
  data.pos2 = pos2loc;
  data.pos2Shape = box;
  measureAndRendering(player);
}).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  const data = getData(player);
  if (player.inputInfo.getButtonState(InputButton3.Sneak) === ButtonState3.Pressed) {
    const shapes = [
      data.pos1Shape,
      data.pos2Shape,
      data.lineShape,
      ...data.boxes
    ];
    shapes.forEach((shape) => {
      if (shape) shape.remove();
    });
    cache.delete(player);
    player.sendMessage(messageBuilder("deleted", "measure"));
  }
});
measure.register();

// src/modules/CustomItemTools/tools/marker.ts
import {
  DebugBox as DebugBox2,
  debugDrawer as debugDrawer2,
  DebugLine as DebugLine2
} from "@minecraft/debug-utilities";
import {
  ButtonState as ButtonState4,
  EntitySwingSource,
  InputButton as InputButton4,
  ItemStack as ItemStack8
} from "@minecraft/server";
var MarkerData = class {
  mode = "both";
  boxes = [];
  previousLocation = null;
  previousBox = null;
  lines = [];
  constructor() {
  }
  setPrevious(location) {
    this.previousLocation = location;
    const previousBox = new DebugBox2(location);
    previousBox.color = { red: 1, green: 0, blue: 1, alpha: 1 };
    previousBox.scale = 1.01;
    debugDrawer2.addShape(previousBox);
    previousBox.timeLeft = 5;
    if (this.previousBox) this.previousBox.remove();
    this.previousBox = previousBox;
  }
};
var cache2 = /* @__PURE__ */ new WeakMap();
var getData2 = (player) => {
  let data = cache2.get(player);
  if (!data) {
    data = new MarkerData();
    cache2.set(player, data);
  }
  return data;
};
var drawBox = (player, location) => {
  const data = getData2(player);
  const inlineBox = new DebugBox2({ dimension: player.dimension, ...location });
  inlineBox.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 };
  inlineBox.scale = 0.99;
  debugDrawer2.addShape(inlineBox);
  data.boxes.push(inlineBox);
  const outlineBox = new DebugBox2({ dimension: player.dimension, ...location });
  outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
  outlineBox.scale = 1.01;
  debugDrawer2.addShape(outlineBox);
  data.boxes.push(outlineBox);
};
var drawLine = (player, location) => {
  const data = getData2(player);
  if (!data.previousLocation) {
    data.previousLocation = location;
    return;
  }
  const line = new DebugLine2(
    { dimension: player.dimension, ...data.previousLocation },
    { ...location }
  );
  line.color = { red: 1, green: 1, blue: 1, alpha: 1 };
  debugDrawer2.addShape(line);
  data.lines.push(line);
  data.setPrevious(location);
};
var marker = new CustomItemBuilder(
  "marker",
  () => new ItemStack8("minecraft:redstone_torch")
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  const player = ev.player;
  const data = getData2(player);
  const location = vec3utils.addScalar(ev.block.location, 0.5);
  if (data.mode === "both") {
    drawBox(player, location);
    drawLine(player, location);
  } else if (data.mode === "box") {
    drawBox(player, location);
  } else if (data.mode === "line") {
    drawLine(player, location);
  }
}).addEventHandler("playerBreakBlockBefore", (ev) => {
  ev.cancel = true;
  const player = ev.player;
  const data = getData2(player);
  const location = vec3utils.addScalar(ev.block.location, 0.5);
  data.setPrevious(location);
  if (data.mode === "both" || data.mode === "box") {
    drawBox(player, location);
  }
}).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  const data = getData2(player);
  if (player.inputInfo.getButtonState(InputButton4.Sneak) === ButtonState4.Pressed) {
    const shapes = [...data.boxes, ...data.lines];
    shapes.forEach((s) => {
      s.remove();
    });
    cache2.delete(player);
    player.sendMessage(messageBuilder("deleted", "marker"));
  }
}).addEventHandler("playerSwingStartAfter", (ev) => {
  const player = ev.player;
  if (ev.swingSource === EntitySwingSource.Attack && player.inputInfo.getButtonState(InputButton4.Sneak) === ButtonState4.Pressed) {
    const data = getData2(player);
    const currentMode = data.mode;
    let nextMode = "both";
    switch (currentMode) {
      case "both":
        nextMode = "box";
        break;
      case "box":
        nextMode = "line";
        break;
      case "line":
        nextMode = "both";
        break;
    }
    data.mode = nextMode;
    player.sendMessage(
      messageBuilder(`${currentMode} => ${nextMode}`, "marker")
    );
  }
});
marker.register();

// src/modules/timeSignal.ts
import { system as system15, world as world9 } from "@minecraft/server";
var intervalMinutes = 15;
var loop2 = () => {
  const now = /* @__PURE__ */ new Date();
  if (now.getMinutes() % intervalMinutes === 0 && now.getSeconds() === 0 && system15.currentTick % 20 === 0) {
    world9.sendMessage(messageBuilder(getStandardFormatedTime(), "\u6642\u5831"));
  }
};
TaskScheduler.register(loop2);
