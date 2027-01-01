// node_modules/@hosikuzu/shared/src/core/CustomCommandManager/config.ts
var CustomCommandConfig = {
  // pack 側が setCustomCommandNameSpace() で設定するまで空。
  // CustomCommandManager が startup 登録時に NAME_SPACE を解決し、
  // 未設定（空文字）のままなら例外を投げて起動時に検知する。
  NAME_SPACE: "",
  defaultSettings: {
    cheatsRequired: true
  }
};
function setCustomCommandNameSpace(nameSpace) {
  CustomCommandConfig.NAME_SPACE = nameSpace;
}

// node_modules/@hosikuzu/shared/src/core/CustomCommandManager/builder.ts
import { CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";
var CustomCommandBuilder = class {
  static success(message) {
    return { message, status: CustomCommandStatus.Success };
  }
  static failure(message) {
    return { message, status: CustomCommandStatus.Failure };
  }
  #name;
  #description;
  #permissionLevel;
  #cheatsRequired;
  #mandatoryParameters;
  #optionalParameters;
  #enums;
  #handler;
  constructor() {
    this.#name = void 0;
    this.#description = void 0;
    this.#permissionLevel = void 0;
    this.#cheatsRequired = CustomCommandConfig.defaultSettings.cheatsRequired;
    this.#mandatoryParameters = [];
    this.#optionalParameters = [];
    this.#enums = [];
    this.#handler = null;
  }
  #addParameter(parameter, isOptional) {
    if (isOptional) {
      this.#optionalParameters.push(parameter);
      return;
    }
    if (this.#optionalParameters.length > 0) {
      throw new Error(
        "You cannot add a mandatory parameter after adding an optional parameter."
      );
    }
    this.#mandatoryParameters.push(parameter);
  }
  #createAndAddParameter(name, type, isOptional) {
    this.#addParameter({ rawName: name, type }, isOptional);
  }
  /** @deprecated setName / setDescription / setPermissionLevel を使用すること */
  details(customCommandDetails) {
    this.#name = customCommandDetails.name;
    this.#description = customCommandDetails.description;
    this.#permissionLevel = customCommandDetails.permissionLevel;
    if (customCommandDetails.cheatsRequired !== void 0) {
      this.#cheatsRequired = customCommandDetails.cheatsRequired;
    }
    return this;
  }
  setName(name) {
    this.#name = name;
    return this;
  }
  setDescription(contents) {
    this.#description = contents;
    return this;
  }
  setPermissionLevel(permissionLevel) {
    this.#permissionLevel = permissionLevel;
    return this;
  }
  setCheatsRequired(cheatsRequired) {
    this.#cheatsRequired = cheatsRequired;
    return this;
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
    this.#addParameter(
      { rawName: name, type: CustomCommandParamType.Enum },
      isOptional
    );
    this.#enums.push({ rawName: name, values: [...values] });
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
  itemType(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.ItemType,
      isOptional
    );
    return this;
  }
  /** @deprecated itemType() を使用すること */
  itemtype(name, isOptional = false) {
    return this.itemType(name, isOptional);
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
  // ------build------
  build() {
    if (this.#name === void 0 || this.#name.trim().length === 0 || this.#description === void 0 || this.#permissionLevel === void 0) {
      throw new Error(
        `[CustomCommandBuilder] The parameters name, description, or permissionLevel is missing.
name:${this.#name}, description:${this.#description}, permissionLevel:${this.#permissionLevel}`
      );
    }
    if (!this.#handler) {
      throw new Error(
        `[CustomCommandBuilder] The handler is undefined for command "${this.#name}".`
      );
    }
    return Object.freeze({
      rawName: this.#name,
      description: this.#description,
      permissionLevel: this.#permissionLevel,
      cheatsRequired: this.#cheatsRequired,
      mandatoryParameters: this.#mandatoryParameters.map((p) => ({ ...p })),
      optionalParameters: this.#optionalParameters.map((p) => ({ ...p })),
      enums: this.#enums.map((e) => ({ rawName: e.rawName, values: [...e.values] })),
      handler: this.#handler
    });
  }
};

// node_modules/@hosikuzu/shared/src/core/CustomCommandManager/manager.ts
import { CustomCommandStatus as CustomCommandStatus2, system } from "@minecraft/server";
var registeredCommands = [];
function toNamespaced(namespace2, rawName) {
  return `${namespace2}:${rawName.toLowerCase()}`;
}
function areStringArraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
system.beforeEvents.startup.subscribe((ev) => {
  if (registeredCommands.length === 0) return;
  const namespace2 = CustomCommandConfig.NAME_SPACE.trim();
  if (namespace2.length === 0) {
    throw new Error(
      "[CustomCommandManager] NAME_SPACE is empty. Call setCustomCommandNameSpace() before startup."
    );
  }
  const registry3 = ev.customCommandRegistry;
  const registeredEnums = /* @__PURE__ */ new Map();
  for (const command of registeredCommands) {
    for (const enumDef of command.enums) {
      const enumName = toNamespaced(namespace2, enumDef.rawName);
      const existing = registeredEnums.get(enumName);
      if (existing) {
        if (!areStringArraysEqual(existing, enumDef.values)) {
          throw new Error(
            `[CustomCommandManager] Conflicting enum values for "${enumName}".`
          );
        }
        continue;
      }
      registry3.registerEnum(enumName, enumDef.values);
      registeredEnums.set(enumName, enumDef.values);
    }
    registry3.registerCommand(
      {
        name: toNamespaced(namespace2, command.rawName),
        description: command.description,
        permissionLevel: command.permissionLevel,
        cheatsRequired: command.cheatsRequired,
        mandatoryParameters: command.mandatoryParameters.map((p) => ({
          name: toNamespaced(namespace2, p.rawName),
          type: p.type
        })),
        optionalParameters: command.optionalParameters.map((p) => ({
          name: toNamespaced(namespace2, p.rawName),
          type: p.type
        }))
      },
      command.handler
    );
  }
});
var CustomCommandManager = class _CustomCommandManager {
  static success(message) {
    return { message, status: CustomCommandStatus2.Success };
  }
  static failure(message) {
    return { message, status: CustomCommandStatus2.Failure };
  }
  static register(builder) {
    registeredCommands.push(builder.build());
  }
  static registerAll(...builders) {
    for (const builder of builders) {
      _CustomCommandManager.register(builder);
    }
  }
};

// node_modules/@hosikuzu/shared/src/core/EventManager/EventRegistry.ts
var EventRegistry = class {
  constructor(signals) {
    this.signals = signals;
  }
  signals;
  id = 0;
  events = /* @__PURE__ */ new Map();
  /** handlerId → eventName の逆引き（off() を O(1) 化） */
  handlerIndex = /* @__PURE__ */ new Map();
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
    this.handlerIndex.set(handler.id, eventName);
    if (!this.subscriptions.has(eventName)) {
      const signal = this.signals[eventName];
      if (signal) {
        const wrapperCallback = (event) => this.emit(eventName, event);
        signal.subscribe(wrapperCallback);
        this.subscriptions.set(eventName, wrapperCallback);
      } else {
        console.error(`[EventManager] ${String(eventName)} is undefined`);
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
        console.error(`[EventManager] Handler error in ${String(eventName)}:`, e);
      }
    }
  }
  off(handlerId) {
    const eventName = this.handlerIndex.get(handlerId);
    if (eventName === void 0) return;
    this.handlerIndex.delete(handlerId);
    const list = this.events.get(eventName);
    if (!list) return;
    const index = list.findIndex((h) => h.id === handlerId);
    if (index === -1) return;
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
import { system as system2, world } from "@minecraft/server";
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
  portalActivate: world.afterEvents.portalActivate,
  pressurePlatePop: world.afterEvents.pressurePlatePop,
  pressurePlatePush: world.afterEvents.pressurePlatePush,
  projectileHitBlock: world.afterEvents.projectileHitBlock,
  projectileHitEntity: world.afterEvents.projectileHitEntity,
  soundCompleted: world.afterEvents.soundCompleted,
  targetBlockHit: world.afterEvents.targetBlockHit,
  tripWireTrip: world.afterEvents.tripWireTrip,
  virtualContainerClose: world.afterEvents.virtualContainerClose,
  virtualContainerItemChange: world.afterEvents.virtualContainerItemChange,
  weatherChange: world.afterEvents.weatherChange,
  worldClockOnPaused: world.afterEvents.worldClockOnPaused,
  worldClockOnResumed: world.afterEvents.worldClockOnResumed,
  worldClockOnTimeMarker: world.afterEvents.worldClockOnTimeMarker,
  worldClockOnTimeModified: world.afterEvents.worldClockOnTimeModified,
  worldLoad: world.afterEvents.worldLoad
};
var SystemBeforeEventSignals = {
  shutdown: system2.beforeEvents.shutdown,
  startup: system2.beforeEvents.startup,
  watchdogTerminate: system2.beforeEvents.watchdogTerminate
};
var SystemAfterEventSignals = {
  scriptEventReceive: system2.afterEvents.scriptEventReceive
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

// node_modules/@hosikuzu/shared/src/utils/Logger/logger.ts
var LOG_PREFIX = "HSKZ-LOGGER";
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
var setLoggerLogPrefix = (logPrefix) => {
  LOG_PREFIX = logPrefix;
};
var messageBuilder = (content, sender = "SYSTEM") => {
  return `\xA7e${sender} \xA78| \xA7r${content}`;
};

// src/core/CustomItemManager/builder.ts
import { CommandPermissionLevel } from "@minecraft/server";
var CustomItemBuilder = class {
  #name;
  #displayName;
  #itemStackFactory;
  #permissionLevel = CommandPermissionLevel.Any;
  #eventBindings = [];
  constructor(name, itemStackFactory) {
    this.#name = name;
    this.#itemStackFactory = itemStackFactory;
  }
  setPermissionLevel(permissionLevel) {
    this.#permissionLevel = permissionLevel;
    return this;
  }
  setDisplayName(displayName) {
    this.#displayName = displayName;
    return this;
  }
  addEventHandler(eventName, handler) {
    this.#eventBindings.push({
      kind: "named",
      eventName,
      handler
    });
    return this;
  }
  on(adapter, handler) {
    this.#eventBindings.push({
      kind: "adapter",
      adapter,
      handler
    });
    return this;
  }
  build() {
    if (this.#name.trim().length === 0) {
      throw new Error("[CustomItemBuilder] Custom item name cannot be empty.");
    }
    return Object.freeze({
      name: this.#name,
      displayName: this.#displayName,
      itemStackFactory: this.#itemStackFactory,
      permissionLevel: this.#permissionLevel,
      eventBindings: Object.freeze(this.#eventBindings.map((b) => ({ ...b })))
    });
  }
};

// src/core/CustomItemManager/manager.ts
import { EntityComponentTypes, Player, system as system3 } from "@minecraft/server";

// src/core/CustomItemManager/identifier.ts
function buildCustomItemDisplayName(name, displayName) {
  return displayName ?? `\xA76${name}`;
}
function stampCustomItem(itemStack, name, displayName) {
  itemStack.nameTag = buildCustomItemDisplayName(name, displayName);
  const lores = [...itemStack.getLore()];
  if (lores[0] !== name) {
    lores.unshift(name);
  }
  itemStack.setLore(lores);
  return itemStack;
}
function matchCustomItem(itemStack, name) {
  return Boolean(itemStack && itemStack.getLore()[0] === name);
}

// src/core/CustomItemManager/manager.ts
var registry = /* @__PURE__ */ new Map();
var eventAdapters = /* @__PURE__ */ new Map();
var configured = false;
var commandPrefix = "customitem.";
var namespace = "";
var dpKey = "";
function subscribeBinding(adapter, handler, registered) {
  return adapter.subscribe((event) => {
    const item = adapter.getItem(event);
    const player = adapter.getPlayer(event);
    if (!item || !registered.is(item)) return;
    if (!(player instanceof Player) || player.commandPermissionLevel < registered.permissionLevel) {
      return;
    }
    handler(event);
  });
}
function createRegisteredItem(built) {
  const registered = {
    name: built.name,
    permissionLevel: built.permissionLevel,
    createItemStack() {
      return stampCustomItem(
        built.itemStackFactory(),
        built.name,
        built.displayName
      );
    },
    is(itemStack) {
      return matchCustomItem(itemStack, built.name);
    },
    give(player) {
      if (!player.isValid) return;
      const container = player.getComponent(
        EntityComponentTypes.Inventory
      )?.container;
      if (!container) {
        Logger.warn(
          `[CustomItemManager] Could not access inventory for player "${player.name}".`
        );
        return;
      }
      container.addItem(registered.createItemStack());
    }
  };
  return registered;
}
function registerItems(builders) {
  if (builders.length === 0) return [];
  const builtItems = [];
  const seenInBatch = /* @__PURE__ */ new Set();
  for (const builder of builders) {
    const built = builder.build();
    if (registry.has(built.name) || seenInBatch.has(built.name)) {
      throw new Error(
        `[CustomItemManager] Duplicate custom item name: "${built.name}".`
      );
    }
    for (const binding of built.eventBindings) {
      if (binding.kind === "named" && !eventAdapters.has(binding.eventName)) {
        const hint = configured ? `Unknown event adapter "${binding.eventName}"` : `Not configured; missing event adapter "${binding.eventName}" (call CustomItemManager.configure() before registering)`;
        throw new Error(
          `[CustomItemManager] ${hint} for item "${built.name}".`
        );
      }
    }
    seenInBatch.add(built.name);
    builtItems.push(built);
  }
  const registeredItems = [];
  const subscribedCleanups = [];
  try {
    for (const built of builtItems) {
      const registered = createRegisteredItem(built);
      for (const binding of built.eventBindings) {
        const adapter = binding.kind === "adapter" ? binding.adapter : eventAdapters.get(binding.eventName);
        subscribedCleanups.push(
          subscribeBinding(adapter, binding.handler, registered)
        );
      }
      registeredItems.push(registered);
    }
  } catch (err) {
    for (const unsubscribe of subscribedCleanups) {
      try {
        unsubscribe();
      } catch {
      }
    }
    throw err;
  }
  for (const registered of registeredItems) {
    const commandName = `${commandPrefix}${registered.name}`;
    CustomCommandManager.register(
      new CustomCommandBuilder().setName(commandName).setDescription(`give ${registered.name}`).setPermissionLevel(registered.permissionLevel).handler((origin) => {
        if (!(origin.sourceEntity instanceof Player)) {
          return CustomCommandBuilder.failure(
            "This command can only be executed by a player."
          );
        }
        const player = origin.sourceEntity;
        system3.run(() => {
          if (!player.isValid) return;
          registered.give(player);
        });
        return CustomCommandBuilder.success();
      })
    );
    registry.set(registered.name, registered);
  }
  return registeredItems;
}
var CustomItemManager = {
  configure(config) {
    if (configured) {
      throw new Error(
        "[CustomItemManager] configure() has already been called."
      );
    }
    if (registry.size > 0) {
      throw new Error(
        "[CustomItemManager] configure() cannot be called after items have been registered."
      );
    }
    if (config.commandPrefix !== void 0) {
      commandPrefix = config.commandPrefix;
    }
    if (config.namespace !== void 0) {
      namespace = config.namespace;
    }
    if (config.dpKey !== void 0) {
      dpKey = config.dpKey;
    }
    for (const [name, adapter] of Object.entries(config.eventAdapters)) {
      eventAdapters.set(name, adapter);
    }
    configured = true;
  },
  getNamespace() {
    return namespace;
  },
  getDpKey() {
    return dpKey;
  },
  register(builder) {
    return registerItems([builder])[0];
  },
  registerAll(...builders) {
    return registerItems(builders);
  },
  getAll() {
    return [...registry.values()];
  },
  get(name) {
    return registry.get(name);
  }
};

// src/core/CustomItemManager/adapters.ts
function defineCustomItemEvent(subscribe, getItem, getPlayer) {
  return { subscribe, getItem, getPlayer };
}
function createDefaultCustomItemEventAdapters(eventManagerLike) {
  return {
    playerBreakBlockBefore: defineCustomItemEvent(
      (callback) => {
        const id = eventManagerLike.worldBeforeEvent.on(
          "playerBreakBlock",
          callback
        );
        return () => eventManagerLike.worldBeforeEvent.off(id);
      },
      (event) => event.itemStack,
      (event) => event.player
    ),
    playerInteractWithBlockBefore: defineCustomItemEvent(
      (callback) => {
        const id = eventManagerLike.worldBeforeEvent.on(
          "playerInteractWithBlock",
          callback
        );
        return () => eventManagerLike.worldBeforeEvent.off(id);
      },
      (event) => event.itemStack,
      (event) => event.player
    ),
    itemUseBefore: defineCustomItemEvent(
      (callback) => {
        const id = eventManagerLike.worldBeforeEvent.on("itemUse", callback);
        return () => eventManagerLike.worldBeforeEvent.off(id);
      },
      (event) => event.itemStack,
      (event) => event.source
    ),
    playerBreakBlockAfter: defineCustomItemEvent(
      (callback) => {
        const id = eventManagerLike.worldAfterEvent.on(
          "playerBreakBlock",
          callback
        );
        return () => eventManagerLike.worldAfterEvent.off(id);
      },
      (event) => event.itemStackBeforeBreak,
      (event) => event.player
    ),
    playerSwingStartAfter: defineCustomItemEvent(
      (callback) => {
        const id = eventManagerLike.worldAfterEvent.on(
          "playerSwingStart",
          callback
        );
        return () => eventManagerLike.worldAfterEvent.off(id);
      },
      (event) => event.heldItemStack,
      (event) => event.player
    )
  };
}

// src/globalConfig/globalConfig.ts
var globalConfig_default = {
  NAME_SPACE: "hkutilv2",
  LOG_PREFIX: "\xA7eHKUTIL \xA78|\xA7r"
};

// src/setup.ts
setCustomCommandNameSpace(globalConfig_default.NAME_SPACE);
setLoggerLogPrefix(globalConfig_default.LOG_PREFIX);
CustomItemManager.configure({
  namespace: globalConfig_default.NAME_SPACE,
  dpKey: `${globalConfig_default.NAME_SPACE}:customitem`,
  commandPrefix: "customitem.",
  eventAdapters: createDefaultCustomItemEventAdapters(eventManager)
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
    const safeInterval = Number.isFinite(interval) ? Math.max(1, Math.floor(interval)) : 1;
    const task = {
      id: ++nextId,
      callback
    };
    let list = _TaskScheduler.tasks.get(safeInterval);
    if (!list) {
      list = [];
      _TaskScheduler.tasks.set(safeInterval, list);
    }
    list.push(task);
    return task.id;
  }
  /**
   * タスクを削除する
   * @param id タスクID
   */
  static delete(id) {
    for (const [interval, list] of _TaskScheduler.tasks) {
      const index = list.findIndex((t) => t.id === id);
      if (index !== -1) {
        list.splice(index, 1);
        if (list.length === 0) {
          _TaskScheduler.tasks.delete(interval);
        }
        return;
      }
    }
  }
};
system4.runInterval(() => {
  for (const [interval, tasks] of [...TaskScheduler.tasks]) {
    if (system4.currentTick % interval !== 0) continue;
    for (const task of [...tasks]) {
      try {
        task.callback();
      } catch (e) {
        console.error(`[TaskScheduler] Task ${task.id} failed:`, e);
      }
    }
  }
});

// src/modules/SystemNotice/events.ts
import { world as world2 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/utils/Time/time.ts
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
var getStandardFormattedDate = formatDate.bind(null, "YYYY/MM/DD HH:mm:ss.SSS");
var getStandardFormattedTime = formatDate.bind(null, "HH:mm:ss");

// src/modules/SystemNotice/events.ts
Logger.info("loaded");
eventManager.systemBeforeEvent.on("startup", () => {
  Logger.info("startup");
});
eventManager.worldAfterEvent.on("worldLoad", () => {
  Logger.info("world load");
  world2.sendMessage(messageBuilder(`World Load \xA78|\xA7r ${getStandardFormattedDate()}`));
});
eventManager.worldAfterEvent.on("playerJoin", (ev) => {
  Logger.info("player join", ev.playerName, ev.playerId);
  world2.sendMessage(
    messageBuilder(`<${ev.playerName}\xA7r> \xA78|\xA7r ${getStandardFormattedDate()}`, "JOIN")
  );
});
eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  Logger.info("player leave", ev.player.name, ev.player.id);
  world2.sendMessage(
    messageBuilder(`<${ev.player.name}\xA7r> \xA78|\xA7r ${getStandardFormattedDate()}`, "LEFT")
  );
});
eventManager.worldAfterEvent.on("gameRuleChange", (ev) => {
  Logger.info("gameRule change", ev.rule, ev.value);
  world2.sendMessage(messageBuilder(`GameRule ${ev.rule} => ${ev.value}`, "RULE"));
});
eventManager.systemBeforeEvent.on("watchdogTerminate", (ev) => {
  Logger.info("watchdog terminate", ev.terminateReason);
  world2.sendMessage(
    messageBuilder(
      `watchdog terminate reason: ${ev.terminateReason} \xA78|\xA7r ${getStandardFormattedDate()}`
    )
  );
});
eventManager.systemBeforeEvent.on("shutdown", () => {
  Logger.info("shutdown");
  world2.sendMessage(messageBuilder(`shutdown \xA78|\xA7r ${getStandardFormattedDate()}`));
});

// src/modules/SystemUtils/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel2, Player as Player2, system as system6 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/utils/TPS/getTPS.ts
import { system as system5 } from "@minecraft/server";
var MAX_SAMPLES = 20;
var PAUSE_GAP_MS = 1500;
var HEALTHY_AVG_DELTA_MS = 1e3 / 15;
var deltaTimes = [];
var lastTickAt;
var resetOnLastTick = false;
system5.runInterval(() => {
  const now = Date.now();
  if (lastTickAt === void 0) {
    lastTickAt = now;
    return;
  }
  const delta = now - lastTickAt;
  lastTickAt = now;
  if (delta >= PAUSE_GAP_MS && !resetOnLastTick) {
    const avgDelta = deltaTimes.length > 0 ? deltaTimes.reduce((a, b) => a + b, 0) / deltaTimes.length : 50;
    if (avgDelta <= HEALTHY_AVG_DELTA_MS) {
      deltaTimes.length = 0;
      resetOnLastTick = true;
      return;
    }
  }
  resetOnLastTick = false;
  if (deltaTimes.length >= MAX_SAMPLES) deltaTimes.shift();
  deltaTimes.push(delta);
});
function getTPS() {
  if (deltaTimes.length === 0) return 20;
  const totalMs = deltaTimes.reduce((a, b) => a + b, 0);
  if (totalMs <= 0) return 20;
  return Math.min(deltaTimes.length * 1e3 / totalMs, 20);
}

// src/modules/SystemUtils/commands.ts
var currentTickCommand = new CustomCommandBuilder().setName("currenttick").setDescription("Show current world tick").setPermissionLevel(CommandPermissionLevel2.Admin).handler((origin) => {
  if (!(origin.sourceEntity instanceof Player2)) {
    return CustomCommandBuilder.failure(
      "This command can only be executed by a player."
    );
  }
  origin.sourceEntity.sendMessage(
    messageBuilder(`Current tick: ${system6.currentTick}`, "SystemUtils")
  );
  return CustomCommandBuilder.success();
});
var tpsCommand = new CustomCommandBuilder().setName("tps").setDescription("Show current TPS").setPermissionLevel(CommandPermissionLevel2.Admin).handler((origin) => {
  if (!(origin.sourceEntity instanceof Player2)) {
    return CustomCommandBuilder.failure(
      "This command can only be executed by a player."
    );
  }
  origin.sourceEntity.sendMessage(
    messageBuilder(`TPS: ${getTPS().toFixed(2)}`, "SystemUtils")
  );
  return CustomCommandBuilder.success();
});
var nowCommand = new CustomCommandBuilder().setName("now").setDescription("Show current JST time").setPermissionLevel(CommandPermissionLevel2.Any).handler((origin) => {
  if (!(origin.sourceEntity instanceof Player2)) {
    return CustomCommandBuilder.failure(
      "This command can only be executed by a player."
    );
  }
  origin.sourceEntity.sendMessage(
    messageBuilder(`Current JST: ${getStandardFormattedDate()}`, "SystemUtils")
  );
  return CustomCommandBuilder.success();
});
CustomCommandManager.registerAll(currentTickCommand, tpsCommand, nowCommand);

// src/modules/TPSCaution/loop.ts
import { world as world4 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/core/PlayerStore/main.ts
import { world as world3 } from "@minecraft/server";
var activeStores = /* @__PURE__ */ new Set();
world3.beforeEvents.playerLeave.subscribe((ev) => {
  for (const store of activeStores) {
    store.handleLeave(ev.player);
  }
});
var PlayerStore = class {
  #map = /* @__PURE__ */ new WeakMap();
  #players = /* @__PURE__ */ new Set();
  #options;
  constructor(options = {}) {
    this.#options = options;
    activeStores.add(this);
  }
  get size() {
    return this.#players.size;
  }
  has(player) {
    return this.#players.has(player) && this.#map.has(player);
  }
  get(player) {
    return this.#map.get(player);
  }
  getOrCreate(player, factory) {
    const existing = this.#map.get(player);
    if (existing !== void 0) {
      this.#players.add(player);
      return existing;
    }
    const created = factory();
    this.#map.set(player, created);
    this.#players.add(player);
    return created;
  }
  set(player, value) {
    this.#map.set(player, value);
    this.#players.add(player);
    return value;
  }
  delete(player) {
    const existed = this.#players.delete(player);
    const value = this.#map.get(player);
    this.#map.delete(player);
    if (existed && value !== void 0 && this.#options.onDelete) {
      try {
        this.#options.onDelete(player, value);
      } catch (err) {
        console.error("[PlayerStore] onDelete error:", err);
      }
    }
    return existed;
  }
  players() {
    return [...this.#players];
  }
  entries() {
    const result = [];
    for (const player of this.#players) {
      const value = this.#map.get(player);
      if (value !== void 0) {
        result.push([player, value]);
      }
    }
    return result;
  }
  forEach(callback) {
    for (const [player, value] of this.entries()) {
      callback(value, player);
    }
  }
  clear() {
    const snapshot = this.entries();
    this.#players.clear();
    for (const [player, value] of snapshot) {
      this.#map.delete(player);
      if (this.#options.onDelete) {
        try {
          this.#options.onDelete(player, value);
        } catch (err) {
          console.error("[PlayerStore] onDelete error:", err);
        }
      }
    }
  }
  handleLeave(player) {
    const existed = this.#players.delete(player);
    const value = this.#map.get(player);
    this.#map.delete(player);
    if (existed && value !== void 0 && this.#options.onLeave) {
      try {
        this.#options.onLeave(player, value);
      } catch (err) {
        console.error("[PlayerStore] onLeave error:", err);
      }
    }
  }
};
function createPlayerStore(options = {}) {
  return new PlayerStore(options);
}

// node_modules/@hosikuzu/shared/src/core/CooldownManager/main.ts
var CooldownManager = class {
  #expiresAt = /* @__PURE__ */ new Map();
  isReady(key = "default", now = Date.now()) {
    const expires = this.#expiresAt.get(key);
    if (expires === void 0) return true;
    if (now >= expires) {
      this.#expiresAt.delete(key);
      return true;
    }
    return false;
  }
  getRemainingMs(key = "default", now = Date.now()) {
    const expires = this.#expiresAt.get(key);
    if (expires === void 0) return 0;
    const remaining = expires - now;
    if (remaining <= 0) {
      this.#expiresAt.delete(key);
      return 0;
    }
    return remaining;
  }
  trigger(key, durationMs, now = Date.now()) {
    const safeDuration = Number.isFinite(durationMs) ? Math.max(0, durationMs) : 0;
    if (safeDuration === 0) {
      this.#expiresAt.delete(key);
      return;
    }
    this.#expiresAt.set(key, now + safeDuration);
  }
  consume(key, durationMs, now = Date.now()) {
    if (!this.isReady(key, now)) return false;
    this.trigger(key, durationMs, now);
    return true;
  }
  reset(key) {
    this.#expiresAt.delete(key);
  }
  clear() {
    this.#expiresAt.clear();
  }
};
var PlayerCooldown = class {
  #store = createPlayerStore();
  isReady(player, key = "default", now = Date.now()) {
    const map = this.#store.get(player);
    if (!map) return true;
    const expires = map.get(key);
    if (expires === void 0) return true;
    if (now >= expires) {
      map.delete(key);
      if (map.size === 0) this.#store.delete(player);
      return true;
    }
    return false;
  }
  getRemainingMs(player, key = "default", now = Date.now()) {
    const map = this.#store.get(player);
    if (!map) return 0;
    const expires = map.get(key);
    if (expires === void 0) return 0;
    const remaining = expires - now;
    if (remaining <= 0) {
      map.delete(key);
      if (map.size === 0) this.#store.delete(player);
      return 0;
    }
    return remaining;
  }
  trigger(player, durationMs, key = "default", now = Date.now()) {
    const safeDuration = Number.isFinite(durationMs) ? Math.max(0, durationMs) : 0;
    if (safeDuration === 0) {
      this.reset(player, key);
      return;
    }
    const map = this.#store.getOrCreate(player, () => /* @__PURE__ */ new Map());
    map.set(key, now + safeDuration);
  }
  consume(player, durationMs, key = "default", now = Date.now()) {
    if (!this.isReady(player, key, now)) return false;
    this.trigger(player, durationMs, key, now);
    return true;
  }
  reset(player, key) {
    if (key === void 0) {
      this.#store.delete(player);
      return;
    }
    const map = this.#store.get(player);
    if (!map) return;
    map.delete(key);
    if (map.size === 0) {
      this.#store.delete(player);
    }
  }
  clear() {
    this.#store.clear();
  }
};

// src/modules/TPSCaution/config.ts
var TPSCautionConfig = {
  /** TPSがこの値を下回ったら警告対象にする */
  TPS_CAUTION_THRESHOLD: 15,
  /** 警告を発火するまでの継続時間 (ミリ秒) */
  TPS_CAUTION_SUSTAIN_MS: 3e3,
  /** 警告を発火するまでの最小連続 tick 数 (getTPS の 20 tick 窓より大きくする) */
  TPS_CAUTION_MIN_TICKS: 21,
  /** TPS低下メッセージの再通知間隔 (ミリ秒) */
  TPS_NOTICE_INTERVAL_MS: 6e4
};

// src/modules/TPSCaution/loop.ts
var TPS_CAUTION_THRESHOLD = TPSCautionConfig.TPS_CAUTION_THRESHOLD ?? 15;
var TPS_CAUTION_SUSTAIN_MS = TPSCautionConfig.TPS_CAUTION_SUSTAIN_MS ?? 3e3;
var TPS_CAUTION_MIN_TICKS = TPSCautionConfig.TPS_CAUTION_MIN_TICKS ?? 21;
var TPS_NOTICE_INTERVAL_MS = TPSCautionConfig.TPS_NOTICE_INTERVAL_MS ?? 6e4;
var TPS_NOTICE_KEY = "tps_low";
var tpsNoticeCooldown = new CooldownManager();
var isTpsLow = false;
var lowStartedAt;
var lowTickCount = 0;
var tpsCaution = () => {
  const currentTPS = getTPS();
  const now = Date.now();
  if (currentTPS > TPS_CAUTION_THRESHOLD) {
    lowStartedAt = void 0;
    lowTickCount = 0;
    if (isTpsLow) {
      isTpsLow = false;
      tpsNoticeCooldown.reset(TPS_NOTICE_KEY);
      world4.sendMessage(messageBuilder("TPS has recovered.", "TPSCaution"));
    }
    return;
  }
  lowStartedAt ??= now;
  lowTickCount++;
  if (!isTpsLow) {
    if (lowTickCount >= TPS_CAUTION_MIN_TICKS && now - lowStartedAt >= TPS_CAUTION_SUSTAIN_MS) {
      isTpsLow = true;
      tpsNoticeCooldown.trigger(TPS_NOTICE_KEY, TPS_NOTICE_INTERVAL_MS, now);
      world4.sendMessage(
        messageBuilder(`TPS is low (TPS: ${Math.round(currentTPS)}).`, "TPSCaution")
      );
    }
    return;
  }
  if (tpsNoticeCooldown.consume(TPS_NOTICE_KEY, TPS_NOTICE_INTERVAL_MS, now)) {
    world4.sendMessage(
      messageBuilder(`TPS is low (TPS: ${Math.round(currentTPS)}).`, "TPSCaution")
    );
  }
};
TaskScheduler.register(tpsCaution);

// src/modules/Restriction/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel5 } from "@minecraft/server";

// src/utils/commandHelpers.ts
import { Player as Player3, system as system7 } from "@minecraft/server";
function registerPlayerFormCommand(options) {
  CustomCommandManager.register(
    new CustomCommandBuilder().setName(options.name).setDescription(options.description).setPermissionLevel(options.permissionLevel).handler((origin) => {
      if (!(origin.sourceEntity instanceof Player3)) {
        return CustomCommandBuilder.failure(
          "This command can only be executed by a player."
        );
      }
      const player = origin.sourceEntity;
      system7.run(() => {
        if (!player.isValid) return;
        void options.openForm(player);
      });
      return CustomCommandBuilder.success();
    })
  );
}

// src/modules/Restriction/form.ts
import {
  CustomForm as CustomForm3,
  ObservableBoolean,
  ObservableNumber
} from "@minecraft/server-ui";

// src/modules/registerMainForm.ts
import { CommandPermissionLevel as CommandPermissionLevel4 } from "@minecraft/server";

// src/core/MainForm/main.ts
import { CommandPermissionLevel as CommandPermissionLevel3, ItemStack, system as system9 } from "@minecraft/server";

// node_modules/@minecraft/vanilla-data/lib/index.js
var MinecraftBiomeTypes = ((MinecraftBiomeTypes2) => {
  MinecraftBiomeTypes2["BambooJungle"] = "minecraft:bamboo_jungle";
  MinecraftBiomeTypes2["BambooJungleHills"] = "minecraft:bamboo_jungle_hills";
  MinecraftBiomeTypes2["BasaltDeltas"] = "minecraft:basalt_deltas";
  MinecraftBiomeTypes2["Beach"] = "minecraft:beach";
  MinecraftBiomeTypes2["BirchForest"] = "minecraft:birch_forest";
  MinecraftBiomeTypes2["BirchForestHills"] = "minecraft:birch_forest_hills";
  MinecraftBiomeTypes2["BirchForestHillsMutated"] = "minecraft:birch_forest_hills_mutated";
  MinecraftBiomeTypes2["BirchForestMutated"] = "minecraft:birch_forest_mutated";
  MinecraftBiomeTypes2["CherryGrove"] = "minecraft:cherry_grove";
  MinecraftBiomeTypes2["ColdBeach"] = "minecraft:cold_beach";
  MinecraftBiomeTypes2["ColdOcean"] = "minecraft:cold_ocean";
  MinecraftBiomeTypes2["ColdTaiga"] = "minecraft:cold_taiga";
  MinecraftBiomeTypes2["ColdTaigaHills"] = "minecraft:cold_taiga_hills";
  MinecraftBiomeTypes2["ColdTaigaMutated"] = "minecraft:cold_taiga_mutated";
  MinecraftBiomeTypes2["CrimsonForest"] = "minecraft:crimson_forest";
  MinecraftBiomeTypes2["DappledForest"] = "minecraft:dappled_forest";
  MinecraftBiomeTypes2["DeepColdOcean"] = "minecraft:deep_cold_ocean";
  MinecraftBiomeTypes2["DeepDark"] = "minecraft:deep_dark";
  MinecraftBiomeTypes2["DeepFrozenOcean"] = "minecraft:deep_frozen_ocean";
  MinecraftBiomeTypes2["DeepLukewarmOcean"] = "minecraft:deep_lukewarm_ocean";
  MinecraftBiomeTypes2["DeepOcean"] = "minecraft:deep_ocean";
  MinecraftBiomeTypes2["DeepWarmOcean"] = "minecraft:deep_warm_ocean";
  MinecraftBiomeTypes2["Desert"] = "minecraft:desert";
  MinecraftBiomeTypes2["DesertHills"] = "minecraft:desert_hills";
  MinecraftBiomeTypes2["DesertMutated"] = "minecraft:desert_mutated";
  MinecraftBiomeTypes2["DripstoneCaves"] = "minecraft:dripstone_caves";
  MinecraftBiomeTypes2["ExtremeHills"] = "minecraft:extreme_hills";
  MinecraftBiomeTypes2["ExtremeHillsEdge"] = "minecraft:extreme_hills_edge";
  MinecraftBiomeTypes2["ExtremeHillsMutated"] = "minecraft:extreme_hills_mutated";
  MinecraftBiomeTypes2["ExtremeHillsPlusTrees"] = "minecraft:extreme_hills_plus_trees";
  MinecraftBiomeTypes2["ExtremeHillsPlusTreesMutated"] = "minecraft:extreme_hills_plus_trees_mutated";
  MinecraftBiomeTypes2["FlowerForest"] = "minecraft:flower_forest";
  MinecraftBiomeTypes2["Forest"] = "minecraft:forest";
  MinecraftBiomeTypes2["ForestHills"] = "minecraft:forest_hills";
  MinecraftBiomeTypes2["FrozenOcean"] = "minecraft:frozen_ocean";
  MinecraftBiomeTypes2["FrozenPeaks"] = "minecraft:frozen_peaks";
  MinecraftBiomeTypes2["FrozenRiver"] = "minecraft:frozen_river";
  MinecraftBiomeTypes2["Grove"] = "minecraft:grove";
  MinecraftBiomeTypes2["Hell"] = "minecraft:hell";
  MinecraftBiomeTypes2["IceCaves"] = "minecraft:ice_caves";
  MinecraftBiomeTypes2["IceMountains"] = "minecraft:ice_mountains";
  MinecraftBiomeTypes2["IcePlains"] = "minecraft:ice_plains";
  MinecraftBiomeTypes2["IcePlainsSpikes"] = "minecraft:ice_plains_spikes";
  MinecraftBiomeTypes2["JaggedPeaks"] = "minecraft:jagged_peaks";
  MinecraftBiomeTypes2["Jungle"] = "minecraft:jungle";
  MinecraftBiomeTypes2["JungleEdge"] = "minecraft:jungle_edge";
  MinecraftBiomeTypes2["JungleEdgeMutated"] = "minecraft:jungle_edge_mutated";
  MinecraftBiomeTypes2["JungleHills"] = "minecraft:jungle_hills";
  MinecraftBiomeTypes2["JungleMutated"] = "minecraft:jungle_mutated";
  MinecraftBiomeTypes2["LegacyFrozenOcean"] = "minecraft:legacy_frozen_ocean";
  MinecraftBiomeTypes2["LukewarmOcean"] = "minecraft:lukewarm_ocean";
  MinecraftBiomeTypes2["LushCaves"] = "minecraft:lush_caves";
  MinecraftBiomeTypes2["MangroveSwamp"] = "minecraft:mangrove_swamp";
  MinecraftBiomeTypes2["Meadow"] = "minecraft:meadow";
  MinecraftBiomeTypes2["MegaTaiga"] = "minecraft:mega_taiga";
  MinecraftBiomeTypes2["MegaTaigaHills"] = "minecraft:mega_taiga_hills";
  MinecraftBiomeTypes2["Mesa"] = "minecraft:mesa";
  MinecraftBiomeTypes2["MesaBryce"] = "minecraft:mesa_bryce";
  MinecraftBiomeTypes2["MesaPlateau"] = "minecraft:mesa_plateau";
  MinecraftBiomeTypes2["MesaPlateauMutated"] = "minecraft:mesa_plateau_mutated";
  MinecraftBiomeTypes2["MesaPlateauStone"] = "minecraft:mesa_plateau_stone";
  MinecraftBiomeTypes2["MesaPlateauStoneMutated"] = "minecraft:mesa_plateau_stone_mutated";
  MinecraftBiomeTypes2["MushroomIsland"] = "minecraft:mushroom_island";
  MinecraftBiomeTypes2["MushroomIslandShore"] = "minecraft:mushroom_island_shore";
  MinecraftBiomeTypes2["Ocean"] = "minecraft:ocean";
  MinecraftBiomeTypes2["PaleGarden"] = "minecraft:pale_garden";
  MinecraftBiomeTypes2["Plains"] = "minecraft:plains";
  MinecraftBiomeTypes2["RedwoodTaigaHillsMutated"] = "minecraft:redwood_taiga_hills_mutated";
  MinecraftBiomeTypes2["RedwoodTaigaMutated"] = "minecraft:redwood_taiga_mutated";
  MinecraftBiomeTypes2["River"] = "minecraft:river";
  MinecraftBiomeTypes2["RoofedForest"] = "minecraft:roofed_forest";
  MinecraftBiomeTypes2["RoofedForestMutated"] = "minecraft:roofed_forest_mutated";
  MinecraftBiomeTypes2["Savanna"] = "minecraft:savanna";
  MinecraftBiomeTypes2["SavannaMutated"] = "minecraft:savanna_mutated";
  MinecraftBiomeTypes2["SavannaPlateau"] = "minecraft:savanna_plateau";
  MinecraftBiomeTypes2["SavannaPlateauMutated"] = "minecraft:savanna_plateau_mutated";
  MinecraftBiomeTypes2["SnowySlopes"] = "minecraft:snowy_slopes";
  MinecraftBiomeTypes2["SoulsandValley"] = "minecraft:soulsand_valley";
  MinecraftBiomeTypes2["StoneBeach"] = "minecraft:stone_beach";
  MinecraftBiomeTypes2["StonyPeaks"] = "minecraft:stony_peaks";
  MinecraftBiomeTypes2["SulfurCaves"] = "minecraft:sulfur_caves";
  MinecraftBiomeTypes2["SunflowerPlains"] = "minecraft:sunflower_plains";
  MinecraftBiomeTypes2["Swampland"] = "minecraft:swampland";
  MinecraftBiomeTypes2["SwamplandMutated"] = "minecraft:swampland_mutated";
  MinecraftBiomeTypes2["Taiga"] = "minecraft:taiga";
  MinecraftBiomeTypes2["TaigaHills"] = "minecraft:taiga_hills";
  MinecraftBiomeTypes2["TaigaMutated"] = "minecraft:taiga_mutated";
  MinecraftBiomeTypes2["TheEnd"] = "minecraft:the_end";
  MinecraftBiomeTypes2["WarmOcean"] = "minecraft:warm_ocean";
  MinecraftBiomeTypes2["WarpedForest"] = "minecraft:warped_forest";
  return MinecraftBiomeTypes2;
})(MinecraftBiomeTypes || {});
var MinecraftBlockTypes = ((MinecraftBlockTypes2) => {
  MinecraftBlockTypes2["AcaciaButton"] = "minecraft:acacia_button";
  MinecraftBlockTypes2["AcaciaDoor"] = "minecraft:acacia_door";
  MinecraftBlockTypes2["AcaciaDoubleSlab"] = "minecraft:acacia_double_slab";
  MinecraftBlockTypes2["AcaciaFence"] = "minecraft:acacia_fence";
  MinecraftBlockTypes2["AcaciaFenceGate"] = "minecraft:acacia_fence_gate";
  MinecraftBlockTypes2["AcaciaHangingSign"] = "minecraft:acacia_hanging_sign";
  MinecraftBlockTypes2["AcaciaLeaves"] = "minecraft:acacia_leaves";
  MinecraftBlockTypes2["AcaciaLog"] = "minecraft:acacia_log";
  MinecraftBlockTypes2["AcaciaPlanks"] = "minecraft:acacia_planks";
  MinecraftBlockTypes2["AcaciaPressurePlate"] = "minecraft:acacia_pressure_plate";
  MinecraftBlockTypes2["AcaciaSapling"] = "minecraft:acacia_sapling";
  MinecraftBlockTypes2["AcaciaShelf"] = "minecraft:acacia_shelf";
  MinecraftBlockTypes2["AcaciaSlab"] = "minecraft:acacia_slab";
  MinecraftBlockTypes2["AcaciaStairs"] = "minecraft:acacia_stairs";
  MinecraftBlockTypes2["AcaciaStandingSign"] = "minecraft:acacia_standing_sign";
  MinecraftBlockTypes2["AcaciaTrapdoor"] = "minecraft:acacia_trapdoor";
  MinecraftBlockTypes2["AcaciaWallSign"] = "minecraft:acacia_wall_sign";
  MinecraftBlockTypes2["AcaciaWood"] = "minecraft:acacia_wood";
  MinecraftBlockTypes2["ActivatorRail"] = "minecraft:activator_rail";
  MinecraftBlockTypes2["Air"] = "minecraft:air";
  MinecraftBlockTypes2["Allium"] = "minecraft:allium";
  MinecraftBlockTypes2["Allow"] = "minecraft:allow";
  MinecraftBlockTypes2["AmethystBlock"] = "minecraft:amethyst_block";
  MinecraftBlockTypes2["AmethystCluster"] = "minecraft:amethyst_cluster";
  MinecraftBlockTypes2["AncientDebris"] = "minecraft:ancient_debris";
  MinecraftBlockTypes2["Andesite"] = "minecraft:andesite";
  MinecraftBlockTypes2["AndesiteDoubleSlab"] = "minecraft:andesite_double_slab";
  MinecraftBlockTypes2["AndesiteSlab"] = "minecraft:andesite_slab";
  MinecraftBlockTypes2["AndesiteStairs"] = "minecraft:andesite_stairs";
  MinecraftBlockTypes2["AndesiteWall"] = "minecraft:andesite_wall";
  MinecraftBlockTypes2["Anvil"] = "minecraft:anvil";
  MinecraftBlockTypes2["Azalea"] = "minecraft:azalea";
  MinecraftBlockTypes2["AzaleaLeaves"] = "minecraft:azalea_leaves";
  MinecraftBlockTypes2["AzaleaLeavesFlowered"] = "minecraft:azalea_leaves_flowered";
  MinecraftBlockTypes2["AzureBluet"] = "minecraft:azure_bluet";
  MinecraftBlockTypes2["Bamboo"] = "minecraft:bamboo";
  MinecraftBlockTypes2["BambooBlock"] = "minecraft:bamboo_block";
  MinecraftBlockTypes2["BambooButton"] = "minecraft:bamboo_button";
  MinecraftBlockTypes2["BambooDoor"] = "minecraft:bamboo_door";
  MinecraftBlockTypes2["BambooDoubleSlab"] = "minecraft:bamboo_double_slab";
  MinecraftBlockTypes2["BambooFence"] = "minecraft:bamboo_fence";
  MinecraftBlockTypes2["BambooFenceGate"] = "minecraft:bamboo_fence_gate";
  MinecraftBlockTypes2["BambooHangingSign"] = "minecraft:bamboo_hanging_sign";
  MinecraftBlockTypes2["BambooMosaic"] = "minecraft:bamboo_mosaic";
  MinecraftBlockTypes2["BambooMosaicDoubleSlab"] = "minecraft:bamboo_mosaic_double_slab";
  MinecraftBlockTypes2["BambooMosaicSlab"] = "minecraft:bamboo_mosaic_slab";
  MinecraftBlockTypes2["BambooMosaicStairs"] = "minecraft:bamboo_mosaic_stairs";
  MinecraftBlockTypes2["BambooPlanks"] = "minecraft:bamboo_planks";
  MinecraftBlockTypes2["BambooPressurePlate"] = "minecraft:bamboo_pressure_plate";
  MinecraftBlockTypes2["BambooSapling"] = "minecraft:bamboo_sapling";
  MinecraftBlockTypes2["BambooShelf"] = "minecraft:bamboo_shelf";
  MinecraftBlockTypes2["BambooSlab"] = "minecraft:bamboo_slab";
  MinecraftBlockTypes2["BambooStairs"] = "minecraft:bamboo_stairs";
  MinecraftBlockTypes2["BambooStandingSign"] = "minecraft:bamboo_standing_sign";
  MinecraftBlockTypes2["BambooTrapdoor"] = "minecraft:bamboo_trapdoor";
  MinecraftBlockTypes2["BambooWallSign"] = "minecraft:bamboo_wall_sign";
  MinecraftBlockTypes2["Barrel"] = "minecraft:barrel";
  MinecraftBlockTypes2["Barrier"] = "minecraft:barrier";
  MinecraftBlockTypes2["Basalt"] = "minecraft:basalt";
  MinecraftBlockTypes2["Beacon"] = "minecraft:beacon";
  MinecraftBlockTypes2["Bed"] = "minecraft:bed";
  MinecraftBlockTypes2["Bedrock"] = "minecraft:bedrock";
  MinecraftBlockTypes2["BeeNest"] = "minecraft:bee_nest";
  MinecraftBlockTypes2["Beehive"] = "minecraft:beehive";
  MinecraftBlockTypes2["Beetroot"] = "minecraft:beetroot";
  MinecraftBlockTypes2["Bell"] = "minecraft:bell";
  MinecraftBlockTypes2["BigDripleaf"] = "minecraft:big_dripleaf";
  MinecraftBlockTypes2["BirchButton"] = "minecraft:birch_button";
  MinecraftBlockTypes2["BirchDoor"] = "minecraft:birch_door";
  MinecraftBlockTypes2["BirchDoubleSlab"] = "minecraft:birch_double_slab";
  MinecraftBlockTypes2["BirchFence"] = "minecraft:birch_fence";
  MinecraftBlockTypes2["BirchFenceGate"] = "minecraft:birch_fence_gate";
  MinecraftBlockTypes2["BirchHangingSign"] = "minecraft:birch_hanging_sign";
  MinecraftBlockTypes2["BirchLeaves"] = "minecraft:birch_leaves";
  MinecraftBlockTypes2["BirchLog"] = "minecraft:birch_log";
  MinecraftBlockTypes2["BirchPlanks"] = "minecraft:birch_planks";
  MinecraftBlockTypes2["BirchPressurePlate"] = "minecraft:birch_pressure_plate";
  MinecraftBlockTypes2["BirchSapling"] = "minecraft:birch_sapling";
  MinecraftBlockTypes2["BirchShelf"] = "minecraft:birch_shelf";
  MinecraftBlockTypes2["BirchSlab"] = "minecraft:birch_slab";
  MinecraftBlockTypes2["BirchStairs"] = "minecraft:birch_stairs";
  MinecraftBlockTypes2["BirchStandingSign"] = "minecraft:birch_standing_sign";
  MinecraftBlockTypes2["BirchTrapdoor"] = "minecraft:birch_trapdoor";
  MinecraftBlockTypes2["BirchWallSign"] = "minecraft:birch_wall_sign";
  MinecraftBlockTypes2["BirchWood"] = "minecraft:birch_wood";
  MinecraftBlockTypes2["BlackCandle"] = "minecraft:black_candle";
  MinecraftBlockTypes2["BlackCandleCake"] = "minecraft:black_candle_cake";
  MinecraftBlockTypes2["BlackCarpet"] = "minecraft:black_carpet";
  MinecraftBlockTypes2["BlackConcrete"] = "minecraft:black_concrete";
  MinecraftBlockTypes2["BlackConcreteDoubleSlab"] = "minecraft:black_concrete_double_slab";
  MinecraftBlockTypes2["BlackConcretePowder"] = "minecraft:black_concrete_powder";
  MinecraftBlockTypes2["BlackConcreteSlab"] = "minecraft:black_concrete_slab";
  MinecraftBlockTypes2["BlackConcreteStairs"] = "minecraft:black_concrete_stairs";
  MinecraftBlockTypes2["BlackGlazedTerracotta"] = "minecraft:black_glazed_terracotta";
  MinecraftBlockTypes2["BlackShulkerBox"] = "minecraft:black_shulker_box";
  MinecraftBlockTypes2["BlackStainedGlass"] = "minecraft:black_stained_glass";
  MinecraftBlockTypes2["BlackStainedGlassPane"] = "minecraft:black_stained_glass_pane";
  MinecraftBlockTypes2["BlackTerracotta"] = "minecraft:black_terracotta";
  MinecraftBlockTypes2["BlackWool"] = "minecraft:black_wool";
  MinecraftBlockTypes2["BlackWoolDoubleSlab"] = "minecraft:black_wool_double_slab";
  MinecraftBlockTypes2["BlackWoolSlab"] = "minecraft:black_wool_slab";
  MinecraftBlockTypes2["BlackWoolStairs"] = "minecraft:black_wool_stairs";
  MinecraftBlockTypes2["Blackstone"] = "minecraft:blackstone";
  MinecraftBlockTypes2["BlackstoneDoubleSlab"] = "minecraft:blackstone_double_slab";
  MinecraftBlockTypes2["BlackstoneSlab"] = "minecraft:blackstone_slab";
  MinecraftBlockTypes2["BlackstoneStairs"] = "minecraft:blackstone_stairs";
  MinecraftBlockTypes2["BlackstoneWall"] = "minecraft:blackstone_wall";
  MinecraftBlockTypes2["BlastFurnace"] = "minecraft:blast_furnace";
  MinecraftBlockTypes2["BlueCandle"] = "minecraft:blue_candle";
  MinecraftBlockTypes2["BlueCandleCake"] = "minecraft:blue_candle_cake";
  MinecraftBlockTypes2["BlueCarpet"] = "minecraft:blue_carpet";
  MinecraftBlockTypes2["BlueConcrete"] = "minecraft:blue_concrete";
  MinecraftBlockTypes2["BlueConcreteDoubleSlab"] = "minecraft:blue_concrete_double_slab";
  MinecraftBlockTypes2["BlueConcretePowder"] = "minecraft:blue_concrete_powder";
  MinecraftBlockTypes2["BlueConcreteSlab"] = "minecraft:blue_concrete_slab";
  MinecraftBlockTypes2["BlueConcreteStairs"] = "minecraft:blue_concrete_stairs";
  MinecraftBlockTypes2["BlueGlazedTerracotta"] = "minecraft:blue_glazed_terracotta";
  MinecraftBlockTypes2["BlueIce"] = "minecraft:blue_ice";
  MinecraftBlockTypes2["BlueOrchid"] = "minecraft:blue_orchid";
  MinecraftBlockTypes2["BlueShulkerBox"] = "minecraft:blue_shulker_box";
  MinecraftBlockTypes2["BlueStainedGlass"] = "minecraft:blue_stained_glass";
  MinecraftBlockTypes2["BlueStainedGlassPane"] = "minecraft:blue_stained_glass_pane";
  MinecraftBlockTypes2["BlueTerracotta"] = "minecraft:blue_terracotta";
  MinecraftBlockTypes2["BlueWool"] = "minecraft:blue_wool";
  MinecraftBlockTypes2["BlueWoolDoubleSlab"] = "minecraft:blue_wool_double_slab";
  MinecraftBlockTypes2["BlueWoolSlab"] = "minecraft:blue_wool_slab";
  MinecraftBlockTypes2["BlueWoolStairs"] = "minecraft:blue_wool_stairs";
  MinecraftBlockTypes2["BoneBlock"] = "minecraft:bone_block";
  MinecraftBlockTypes2["Bookshelf"] = "minecraft:bookshelf";
  MinecraftBlockTypes2["BorderBlock"] = "minecraft:border_block";
  MinecraftBlockTypes2["BrainCoral"] = "minecraft:brain_coral";
  MinecraftBlockTypes2["BrainCoralBlock"] = "minecraft:brain_coral_block";
  MinecraftBlockTypes2["BrainCoralFan"] = "minecraft:brain_coral_fan";
  MinecraftBlockTypes2["BrainCoralWallFan"] = "minecraft:brain_coral_wall_fan";
  MinecraftBlockTypes2["BrewingStand"] = "minecraft:brewing_stand";
  MinecraftBlockTypes2["BrickBlock"] = "minecraft:brick_block";
  MinecraftBlockTypes2["BrickDoubleSlab"] = "minecraft:brick_double_slab";
  MinecraftBlockTypes2["BrickSlab"] = "minecraft:brick_slab";
  MinecraftBlockTypes2["BrickStairs"] = "minecraft:brick_stairs";
  MinecraftBlockTypes2["BrickWall"] = "minecraft:brick_wall";
  MinecraftBlockTypes2["BrittleIce"] = "minecraft:brittle_ice";
  MinecraftBlockTypes2["BrownCandle"] = "minecraft:brown_candle";
  MinecraftBlockTypes2["BrownCandleCake"] = "minecraft:brown_candle_cake";
  MinecraftBlockTypes2["BrownCarpet"] = "minecraft:brown_carpet";
  MinecraftBlockTypes2["BrownConcrete"] = "minecraft:brown_concrete";
  MinecraftBlockTypes2["BrownConcreteDoubleSlab"] = "minecraft:brown_concrete_double_slab";
  MinecraftBlockTypes2["BrownConcretePowder"] = "minecraft:brown_concrete_powder";
  MinecraftBlockTypes2["BrownConcreteSlab"] = "minecraft:brown_concrete_slab";
  MinecraftBlockTypes2["BrownConcreteStairs"] = "minecraft:brown_concrete_stairs";
  MinecraftBlockTypes2["BrownGlazedTerracotta"] = "minecraft:brown_glazed_terracotta";
  MinecraftBlockTypes2["BrownMushroom"] = "minecraft:brown_mushroom";
  MinecraftBlockTypes2["BrownMushroomBlock"] = "minecraft:brown_mushroom_block";
  MinecraftBlockTypes2["BrownShulkerBox"] = "minecraft:brown_shulker_box";
  MinecraftBlockTypes2["BrownStainedGlass"] = "minecraft:brown_stained_glass";
  MinecraftBlockTypes2["BrownStainedGlassPane"] = "minecraft:brown_stained_glass_pane";
  MinecraftBlockTypes2["BrownTerracotta"] = "minecraft:brown_terracotta";
  MinecraftBlockTypes2["BrownWool"] = "minecraft:brown_wool";
  MinecraftBlockTypes2["BrownWoolDoubleSlab"] = "minecraft:brown_wool_double_slab";
  MinecraftBlockTypes2["BrownWoolSlab"] = "minecraft:brown_wool_slab";
  MinecraftBlockTypes2["BrownWoolStairs"] = "minecraft:brown_wool_stairs";
  MinecraftBlockTypes2["BubbleColumn"] = "minecraft:bubble_column";
  MinecraftBlockTypes2["BubbleCoral"] = "minecraft:bubble_coral";
  MinecraftBlockTypes2["BubbleCoralBlock"] = "minecraft:bubble_coral_block";
  MinecraftBlockTypes2["BubbleCoralFan"] = "minecraft:bubble_coral_fan";
  MinecraftBlockTypes2["BubbleCoralWallFan"] = "minecraft:bubble_coral_wall_fan";
  MinecraftBlockTypes2["BuddingAmethyst"] = "minecraft:budding_amethyst";
  MinecraftBlockTypes2["Bush"] = "minecraft:bush";
  MinecraftBlockTypes2["Cactus"] = "minecraft:cactus";
  MinecraftBlockTypes2["CactusFlower"] = "minecraft:cactus_flower";
  MinecraftBlockTypes2["Cake"] = "minecraft:cake";
  MinecraftBlockTypes2["Calcite"] = "minecraft:calcite";
  MinecraftBlockTypes2["CalciteDoubleSlab"] = "minecraft:calcite_double_slab";
  MinecraftBlockTypes2["CalcitePillar"] = "minecraft:calcite_pillar";
  MinecraftBlockTypes2["CalciteSlab"] = "minecraft:calcite_slab";
  MinecraftBlockTypes2["CalciteStairs"] = "minecraft:calcite_stairs";
  MinecraftBlockTypes2["CalciteWall"] = "minecraft:calcite_wall";
  MinecraftBlockTypes2["CalibratedSculkSensor"] = "minecraft:calibrated_sculk_sensor";
  MinecraftBlockTypes2["Camera"] = "minecraft:camera";
  MinecraftBlockTypes2["Campfire"] = "minecraft:campfire";
  MinecraftBlockTypes2["Candle"] = "minecraft:candle";
  MinecraftBlockTypes2["CandleCake"] = "minecraft:candle_cake";
  MinecraftBlockTypes2["Carrots"] = "minecraft:carrots";
  MinecraftBlockTypes2["CartographyTable"] = "minecraft:cartography_table";
  MinecraftBlockTypes2["CarvedPumpkin"] = "minecraft:carved_pumpkin";
  MinecraftBlockTypes2["Cauldron"] = "minecraft:cauldron";
  MinecraftBlockTypes2["CaveVines"] = "minecraft:cave_vines";
  MinecraftBlockTypes2["CaveVinesBodyWithBerries"] = "minecraft:cave_vines_body_with_berries";
  MinecraftBlockTypes2["CaveVinesHeadWithBerries"] = "minecraft:cave_vines_head_with_berries";
  MinecraftBlockTypes2["ChainCommandBlock"] = "minecraft:chain_command_block";
  MinecraftBlockTypes2["ChemicalHeat"] = "minecraft:chemical_heat";
  MinecraftBlockTypes2["CherryButton"] = "minecraft:cherry_button";
  MinecraftBlockTypes2["CherryDoor"] = "minecraft:cherry_door";
  MinecraftBlockTypes2["CherryDoubleSlab"] = "minecraft:cherry_double_slab";
  MinecraftBlockTypes2["CherryFence"] = "minecraft:cherry_fence";
  MinecraftBlockTypes2["CherryFenceGate"] = "minecraft:cherry_fence_gate";
  MinecraftBlockTypes2["CherryHangingSign"] = "minecraft:cherry_hanging_sign";
  MinecraftBlockTypes2["CherryLeaves"] = "minecraft:cherry_leaves";
  MinecraftBlockTypes2["CherryLog"] = "minecraft:cherry_log";
  MinecraftBlockTypes2["CherryPlanks"] = "minecraft:cherry_planks";
  MinecraftBlockTypes2["CherryPressurePlate"] = "minecraft:cherry_pressure_plate";
  MinecraftBlockTypes2["CherrySapling"] = "minecraft:cherry_sapling";
  MinecraftBlockTypes2["CherryShelf"] = "minecraft:cherry_shelf";
  MinecraftBlockTypes2["CherrySlab"] = "minecraft:cherry_slab";
  MinecraftBlockTypes2["CherryStairs"] = "minecraft:cherry_stairs";
  MinecraftBlockTypes2["CherryStandingSign"] = "minecraft:cherry_standing_sign";
  MinecraftBlockTypes2["CherryTrapdoor"] = "minecraft:cherry_trapdoor";
  MinecraftBlockTypes2["CherryWallSign"] = "minecraft:cherry_wall_sign";
  MinecraftBlockTypes2["CherryWood"] = "minecraft:cherry_wood";
  MinecraftBlockTypes2["Chest"] = "minecraft:chest";
  MinecraftBlockTypes2["ChippedAnvil"] = "minecraft:chipped_anvil";
  MinecraftBlockTypes2["ChiseledBookshelf"] = "minecraft:chiseled_bookshelf";
  MinecraftBlockTypes2["ChiseledCinnabar"] = "minecraft:chiseled_cinnabar";
  MinecraftBlockTypes2["ChiseledCopper"] = "minecraft:chiseled_copper";
  MinecraftBlockTypes2["ChiseledDeepslate"] = "minecraft:chiseled_deepslate";
  MinecraftBlockTypes2["ChiseledNetherBricks"] = "minecraft:chiseled_nether_bricks";
  MinecraftBlockTypes2["ChiseledPackedIce"] = "minecraft:chiseled_packed_ice";
  MinecraftBlockTypes2["ChiseledPolishedBlackstone"] = "minecraft:chiseled_polished_blackstone";
  MinecraftBlockTypes2["ChiseledQuartzBlock"] = "minecraft:chiseled_quartz_block";
  MinecraftBlockTypes2["ChiseledRedSandstone"] = "minecraft:chiseled_red_sandstone";
  MinecraftBlockTypes2["ChiseledResinBricks"] = "minecraft:chiseled_resin_bricks";
  MinecraftBlockTypes2["ChiseledSandstone"] = "minecraft:chiseled_sandstone";
  MinecraftBlockTypes2["ChiseledSoulshale"] = "minecraft:chiseled_soulshale";
  MinecraftBlockTypes2["ChiseledStoneBricks"] = "minecraft:chiseled_stone_bricks";
  MinecraftBlockTypes2["ChiseledSulfur"] = "minecraft:chiseled_sulfur";
  MinecraftBlockTypes2["ChiseledTuff"] = "minecraft:chiseled_tuff";
  MinecraftBlockTypes2["ChiseledTuffBricks"] = "minecraft:chiseled_tuff_bricks";
  MinecraftBlockTypes2["ChorusFlower"] = "minecraft:chorus_flower";
  MinecraftBlockTypes2["ChorusPlant"] = "minecraft:chorus_plant";
  MinecraftBlockTypes2["Cinnabar"] = "minecraft:cinnabar";
  MinecraftBlockTypes2["CinnabarBrickDoubleSlab"] = "minecraft:cinnabar_brick_double_slab";
  MinecraftBlockTypes2["CinnabarBrickSlab"] = "minecraft:cinnabar_brick_slab";
  MinecraftBlockTypes2["CinnabarBrickStairs"] = "minecraft:cinnabar_brick_stairs";
  MinecraftBlockTypes2["CinnabarBrickWall"] = "minecraft:cinnabar_brick_wall";
  MinecraftBlockTypes2["CinnabarBricks"] = "minecraft:cinnabar_bricks";
  MinecraftBlockTypes2["CinnabarDoubleSlab"] = "minecraft:cinnabar_double_slab";
  MinecraftBlockTypes2["CinnabarSlab"] = "minecraft:cinnabar_slab";
  MinecraftBlockTypes2["CinnabarStairs"] = "minecraft:cinnabar_stairs";
  MinecraftBlockTypes2["CinnabarWall"] = "minecraft:cinnabar_wall";
  MinecraftBlockTypes2["Clay"] = "minecraft:clay";
  MinecraftBlockTypes2["ClosedEyeblossom"] = "minecraft:closed_eyeblossom";
  MinecraftBlockTypes2["CoalBlock"] = "minecraft:coal_block";
  MinecraftBlockTypes2["CoalOre"] = "minecraft:coal_ore";
  MinecraftBlockTypes2["CoarseDirt"] = "minecraft:coarse_dirt";
  MinecraftBlockTypes2["CobbledDeepslate"] = "minecraft:cobbled_deepslate";
  MinecraftBlockTypes2["CobbledDeepslateDoubleSlab"] = "minecraft:cobbled_deepslate_double_slab";
  MinecraftBlockTypes2["CobbledDeepslateSlab"] = "minecraft:cobbled_deepslate_slab";
  MinecraftBlockTypes2["CobbledDeepslateStairs"] = "minecraft:cobbled_deepslate_stairs";
  MinecraftBlockTypes2["CobbledDeepslateWall"] = "minecraft:cobbled_deepslate_wall";
  MinecraftBlockTypes2["Cobblestone"] = "minecraft:cobblestone";
  MinecraftBlockTypes2["CobblestoneDoubleSlab"] = "minecraft:cobblestone_double_slab";
  MinecraftBlockTypes2["CobblestoneSlab"] = "minecraft:cobblestone_slab";
  MinecraftBlockTypes2["CobblestoneWall"] = "minecraft:cobblestone_wall";
  MinecraftBlockTypes2["Cocoa"] = "minecraft:cocoa";
  MinecraftBlockTypes2["ColoredTorchBlue"] = "minecraft:colored_torch_blue";
  MinecraftBlockTypes2["ColoredTorchGreen"] = "minecraft:colored_torch_green";
  MinecraftBlockTypes2["ColoredTorchPurple"] = "minecraft:colored_torch_purple";
  MinecraftBlockTypes2["ColoredTorchRed"] = "minecraft:colored_torch_red";
  MinecraftBlockTypes2["CommandBlock"] = "minecraft:command_block";
  MinecraftBlockTypes2["Composter"] = "minecraft:composter";
  MinecraftBlockTypes2["CompoundCreator"] = "minecraft:compound_creator";
  MinecraftBlockTypes2["Conduit"] = "minecraft:conduit";
  MinecraftBlockTypes2["CopperBars"] = "minecraft:copper_bars";
  MinecraftBlockTypes2["CopperBlock"] = "minecraft:copper_block";
  MinecraftBlockTypes2["CopperBulb"] = "minecraft:copper_bulb";
  MinecraftBlockTypes2["CopperChain"] = "minecraft:copper_chain";
  MinecraftBlockTypes2["CopperChest"] = "minecraft:copper_chest";
  MinecraftBlockTypes2["CopperDoor"] = "minecraft:copper_door";
  MinecraftBlockTypes2["CopperGolemStatue"] = "minecraft:copper_golem_statue";
  MinecraftBlockTypes2["CopperGrate"] = "minecraft:copper_grate";
  MinecraftBlockTypes2["CopperLantern"] = "minecraft:copper_lantern";
  MinecraftBlockTypes2["CopperOre"] = "minecraft:copper_ore";
  MinecraftBlockTypes2["CopperTorch"] = "minecraft:copper_torch";
  MinecraftBlockTypes2["CopperTrapdoor"] = "minecraft:copper_trapdoor";
  MinecraftBlockTypes2["Cornflower"] = "minecraft:cornflower";
  MinecraftBlockTypes2["CrackedDeepslateBricks"] = "minecraft:cracked_deepslate_bricks";
  MinecraftBlockTypes2["CrackedDeepslateTiles"] = "minecraft:cracked_deepslate_tiles";
  MinecraftBlockTypes2["CrackedNetherBricks"] = "minecraft:cracked_nether_bricks";
  MinecraftBlockTypes2["CrackedPolishedBlackstoneBricks"] = "minecraft:cracked_polished_blackstone_bricks";
  MinecraftBlockTypes2["CrackedStoneBricks"] = "minecraft:cracked_stone_bricks";
  MinecraftBlockTypes2["Crafter"] = "minecraft:crafter";
  MinecraftBlockTypes2["CraftingTable"] = "minecraft:crafting_table";
  MinecraftBlockTypes2["CreakingHeart"] = "minecraft:creaking_heart";
  MinecraftBlockTypes2["CreeperHead"] = "minecraft:creeper_head";
  MinecraftBlockTypes2["CrimsonButton"] = "minecraft:crimson_button";
  MinecraftBlockTypes2["CrimsonDoor"] = "minecraft:crimson_door";
  MinecraftBlockTypes2["CrimsonDoubleSlab"] = "minecraft:crimson_double_slab";
  MinecraftBlockTypes2["CrimsonFence"] = "minecraft:crimson_fence";
  MinecraftBlockTypes2["CrimsonFenceGate"] = "minecraft:crimson_fence_gate";
  MinecraftBlockTypes2["CrimsonFungus"] = "minecraft:crimson_fungus";
  MinecraftBlockTypes2["CrimsonHangingSign"] = "minecraft:crimson_hanging_sign";
  MinecraftBlockTypes2["CrimsonHyphae"] = "minecraft:crimson_hyphae";
  MinecraftBlockTypes2["CrimsonNylium"] = "minecraft:crimson_nylium";
  MinecraftBlockTypes2["CrimsonPlanks"] = "minecraft:crimson_planks";
  MinecraftBlockTypes2["CrimsonPressurePlate"] = "minecraft:crimson_pressure_plate";
  MinecraftBlockTypes2["CrimsonRoots"] = "minecraft:crimson_roots";
  MinecraftBlockTypes2["CrimsonShelf"] = "minecraft:crimson_shelf";
  MinecraftBlockTypes2["CrimsonSlab"] = "minecraft:crimson_slab";
  MinecraftBlockTypes2["CrimsonStairs"] = "minecraft:crimson_stairs";
  MinecraftBlockTypes2["CrimsonStandingSign"] = "minecraft:crimson_standing_sign";
  MinecraftBlockTypes2["CrimsonStem"] = "minecraft:crimson_stem";
  MinecraftBlockTypes2["CrimsonTrapdoor"] = "minecraft:crimson_trapdoor";
  MinecraftBlockTypes2["CrimsonWallSign"] = "minecraft:crimson_wall_sign";
  MinecraftBlockTypes2["CryingObsidian"] = "minecraft:crying_obsidian";
  MinecraftBlockTypes2["CutCopper"] = "minecraft:cut_copper";
  MinecraftBlockTypes2["CutCopperSlab"] = "minecraft:cut_copper_slab";
  MinecraftBlockTypes2["CutCopperStairs"] = "minecraft:cut_copper_stairs";
  MinecraftBlockTypes2["CutRedSandstone"] = "minecraft:cut_red_sandstone";
  MinecraftBlockTypes2["CutRedSandstoneDoubleSlab"] = "minecraft:cut_red_sandstone_double_slab";
  MinecraftBlockTypes2["CutRedSandstoneSlab"] = "minecraft:cut_red_sandstone_slab";
  MinecraftBlockTypes2["CutSandstone"] = "minecraft:cut_sandstone";
  MinecraftBlockTypes2["CutSandstoneDoubleSlab"] = "minecraft:cut_sandstone_double_slab";
  MinecraftBlockTypes2["CutSandstoneSlab"] = "minecraft:cut_sandstone_slab";
  MinecraftBlockTypes2["CyanCandle"] = "minecraft:cyan_candle";
  MinecraftBlockTypes2["CyanCandleCake"] = "minecraft:cyan_candle_cake";
  MinecraftBlockTypes2["CyanCarpet"] = "minecraft:cyan_carpet";
  MinecraftBlockTypes2["CyanConcrete"] = "minecraft:cyan_concrete";
  MinecraftBlockTypes2["CyanConcreteDoubleSlab"] = "minecraft:cyan_concrete_double_slab";
  MinecraftBlockTypes2["CyanConcretePowder"] = "minecraft:cyan_concrete_powder";
  MinecraftBlockTypes2["CyanConcreteSlab"] = "minecraft:cyan_concrete_slab";
  MinecraftBlockTypes2["CyanConcreteStairs"] = "minecraft:cyan_concrete_stairs";
  MinecraftBlockTypes2["CyanGlazedTerracotta"] = "minecraft:cyan_glazed_terracotta";
  MinecraftBlockTypes2["CyanShulkerBox"] = "minecraft:cyan_shulker_box";
  MinecraftBlockTypes2["CyanStainedGlass"] = "minecraft:cyan_stained_glass";
  MinecraftBlockTypes2["CyanStainedGlassPane"] = "minecraft:cyan_stained_glass_pane";
  MinecraftBlockTypes2["CyanTerracotta"] = "minecraft:cyan_terracotta";
  MinecraftBlockTypes2["CyanWool"] = "minecraft:cyan_wool";
  MinecraftBlockTypes2["CyanWoolDoubleSlab"] = "minecraft:cyan_wool_double_slab";
  MinecraftBlockTypes2["CyanWoolSlab"] = "minecraft:cyan_wool_slab";
  MinecraftBlockTypes2["CyanWoolStairs"] = "minecraft:cyan_wool_stairs";
  MinecraftBlockTypes2["DamagedAnvil"] = "minecraft:damaged_anvil";
  MinecraftBlockTypes2["Dandelion"] = "minecraft:dandelion";
  MinecraftBlockTypes2["DarkOakButton"] = "minecraft:dark_oak_button";
  MinecraftBlockTypes2["DarkOakDoor"] = "minecraft:dark_oak_door";
  MinecraftBlockTypes2["DarkOakDoubleSlab"] = "minecraft:dark_oak_double_slab";
  MinecraftBlockTypes2["DarkOakFence"] = "minecraft:dark_oak_fence";
  MinecraftBlockTypes2["DarkOakFenceGate"] = "minecraft:dark_oak_fence_gate";
  MinecraftBlockTypes2["DarkOakHangingSign"] = "minecraft:dark_oak_hanging_sign";
  MinecraftBlockTypes2["DarkOakLeaves"] = "minecraft:dark_oak_leaves";
  MinecraftBlockTypes2["DarkOakLog"] = "minecraft:dark_oak_log";
  MinecraftBlockTypes2["DarkOakPlanks"] = "minecraft:dark_oak_planks";
  MinecraftBlockTypes2["DarkOakPressurePlate"] = "minecraft:dark_oak_pressure_plate";
  MinecraftBlockTypes2["DarkOakSapling"] = "minecraft:dark_oak_sapling";
  MinecraftBlockTypes2["DarkOakShelf"] = "minecraft:dark_oak_shelf";
  MinecraftBlockTypes2["DarkOakSlab"] = "minecraft:dark_oak_slab";
  MinecraftBlockTypes2["DarkOakStairs"] = "minecraft:dark_oak_stairs";
  MinecraftBlockTypes2["DarkOakTrapdoor"] = "minecraft:dark_oak_trapdoor";
  MinecraftBlockTypes2["DarkOakWood"] = "minecraft:dark_oak_wood";
  MinecraftBlockTypes2["DarkPrismarine"] = "minecraft:dark_prismarine";
  MinecraftBlockTypes2["DarkPrismarineDoubleSlab"] = "minecraft:dark_prismarine_double_slab";
  MinecraftBlockTypes2["DarkPrismarineSlab"] = "minecraft:dark_prismarine_slab";
  MinecraftBlockTypes2["DarkPrismarineStairs"] = "minecraft:dark_prismarine_stairs";
  MinecraftBlockTypes2["DarkoakStandingSign"] = "minecraft:darkoak_standing_sign";
  MinecraftBlockTypes2["DarkoakWallSign"] = "minecraft:darkoak_wall_sign";
  MinecraftBlockTypes2["DaylightDetector"] = "minecraft:daylight_detector";
  MinecraftBlockTypes2["DaylightDetectorInverted"] = "minecraft:daylight_detector_inverted";
  MinecraftBlockTypes2["DeadBrainCoral"] = "minecraft:dead_brain_coral";
  MinecraftBlockTypes2["DeadBrainCoralBlock"] = "minecraft:dead_brain_coral_block";
  MinecraftBlockTypes2["DeadBrainCoralFan"] = "minecraft:dead_brain_coral_fan";
  MinecraftBlockTypes2["DeadBrainCoralWallFan"] = "minecraft:dead_brain_coral_wall_fan";
  MinecraftBlockTypes2["DeadBubbleCoral"] = "minecraft:dead_bubble_coral";
  MinecraftBlockTypes2["DeadBubbleCoralBlock"] = "minecraft:dead_bubble_coral_block";
  MinecraftBlockTypes2["DeadBubbleCoralFan"] = "minecraft:dead_bubble_coral_fan";
  MinecraftBlockTypes2["DeadBubbleCoralWallFan"] = "minecraft:dead_bubble_coral_wall_fan";
  MinecraftBlockTypes2["DeadFireCoral"] = "minecraft:dead_fire_coral";
  MinecraftBlockTypes2["DeadFireCoralBlock"] = "minecraft:dead_fire_coral_block";
  MinecraftBlockTypes2["DeadFireCoralFan"] = "minecraft:dead_fire_coral_fan";
  MinecraftBlockTypes2["DeadFireCoralWallFan"] = "minecraft:dead_fire_coral_wall_fan";
  MinecraftBlockTypes2["DeadHornCoral"] = "minecraft:dead_horn_coral";
  MinecraftBlockTypes2["DeadHornCoralBlock"] = "minecraft:dead_horn_coral_block";
  MinecraftBlockTypes2["DeadHornCoralFan"] = "minecraft:dead_horn_coral_fan";
  MinecraftBlockTypes2["DeadHornCoralWallFan"] = "minecraft:dead_horn_coral_wall_fan";
  MinecraftBlockTypes2["DeadTubeCoral"] = "minecraft:dead_tube_coral";
  MinecraftBlockTypes2["DeadTubeCoralBlock"] = "minecraft:dead_tube_coral_block";
  MinecraftBlockTypes2["DeadTubeCoralFan"] = "minecraft:dead_tube_coral_fan";
  MinecraftBlockTypes2["DeadTubeCoralWallFan"] = "minecraft:dead_tube_coral_wall_fan";
  MinecraftBlockTypes2["Deadbush"] = "minecraft:deadbush";
  MinecraftBlockTypes2["DecoratedPot"] = "minecraft:decorated_pot";
  MinecraftBlockTypes2["Deepslate"] = "minecraft:deepslate";
  MinecraftBlockTypes2["DeepslateBrickDoubleSlab"] = "minecraft:deepslate_brick_double_slab";
  MinecraftBlockTypes2["DeepslateBrickSlab"] = "minecraft:deepslate_brick_slab";
  MinecraftBlockTypes2["DeepslateBrickStairs"] = "minecraft:deepslate_brick_stairs";
  MinecraftBlockTypes2["DeepslateBrickWall"] = "minecraft:deepslate_brick_wall";
  MinecraftBlockTypes2["DeepslateBricks"] = "minecraft:deepslate_bricks";
  MinecraftBlockTypes2["DeepslateCoalOre"] = "minecraft:deepslate_coal_ore";
  MinecraftBlockTypes2["DeepslateCopperOre"] = "minecraft:deepslate_copper_ore";
  MinecraftBlockTypes2["DeepslateDiamondOre"] = "minecraft:deepslate_diamond_ore";
  MinecraftBlockTypes2["DeepslateEmeraldOre"] = "minecraft:deepslate_emerald_ore";
  MinecraftBlockTypes2["DeepslateGoldOre"] = "minecraft:deepslate_gold_ore";
  MinecraftBlockTypes2["DeepslateIronOre"] = "minecraft:deepslate_iron_ore";
  MinecraftBlockTypes2["DeepslateLapisOre"] = "minecraft:deepslate_lapis_ore";
  MinecraftBlockTypes2["DeepslateRedstoneOre"] = "minecraft:deepslate_redstone_ore";
  MinecraftBlockTypes2["DeepslateTileDoubleSlab"] = "minecraft:deepslate_tile_double_slab";
  MinecraftBlockTypes2["DeepslateTileSlab"] = "minecraft:deepslate_tile_slab";
  MinecraftBlockTypes2["DeepslateTileStairs"] = "minecraft:deepslate_tile_stairs";
  MinecraftBlockTypes2["DeepslateTileWall"] = "minecraft:deepslate_tile_wall";
  MinecraftBlockTypes2["DeepslateTiles"] = "minecraft:deepslate_tiles";
  MinecraftBlockTypes2["Deny"] = "minecraft:deny";
  MinecraftBlockTypes2["DetectorRail"] = "minecraft:detector_rail";
  MinecraftBlockTypes2["DiamondBlock"] = "minecraft:diamond_block";
  MinecraftBlockTypes2["DiamondOre"] = "minecraft:diamond_ore";
  MinecraftBlockTypes2["Diorite"] = "minecraft:diorite";
  MinecraftBlockTypes2["DioriteDoubleSlab"] = "minecraft:diorite_double_slab";
  MinecraftBlockTypes2["DioriteSlab"] = "minecraft:diorite_slab";
  MinecraftBlockTypes2["DioriteStairs"] = "minecraft:diorite_stairs";
  MinecraftBlockTypes2["DioriteWall"] = "minecraft:diorite_wall";
  MinecraftBlockTypes2["Dirt"] = "minecraft:dirt";
  MinecraftBlockTypes2["DirtWithRoots"] = "minecraft:dirt_with_roots";
  MinecraftBlockTypes2["Dispenser"] = "minecraft:dispenser";
  MinecraftBlockTypes2["DoubleCutCopperSlab"] = "minecraft:double_cut_copper_slab";
  MinecraftBlockTypes2["DragonEgg"] = "minecraft:dragon_egg";
  MinecraftBlockTypes2["DragonHead"] = "minecraft:dragon_head";
  MinecraftBlockTypes2["DriedGhast"] = "minecraft:dried_ghast";
  MinecraftBlockTypes2["DriedKelpBlock"] = "minecraft:dried_kelp_block";
  MinecraftBlockTypes2["DripstoneBlock"] = "minecraft:dripstone_block";
  MinecraftBlockTypes2["Dropper"] = "minecraft:dropper";
  MinecraftBlockTypes2["Element0"] = "minecraft:element_0";
  MinecraftBlockTypes2["Element1"] = "minecraft:element_1";
  MinecraftBlockTypes2["Element10"] = "minecraft:element_10";
  MinecraftBlockTypes2["Element100"] = "minecraft:element_100";
  MinecraftBlockTypes2["Element101"] = "minecraft:element_101";
  MinecraftBlockTypes2["Element102"] = "minecraft:element_102";
  MinecraftBlockTypes2["Element103"] = "minecraft:element_103";
  MinecraftBlockTypes2["Element104"] = "minecraft:element_104";
  MinecraftBlockTypes2["Element105"] = "minecraft:element_105";
  MinecraftBlockTypes2["Element106"] = "minecraft:element_106";
  MinecraftBlockTypes2["Element107"] = "minecraft:element_107";
  MinecraftBlockTypes2["Element108"] = "minecraft:element_108";
  MinecraftBlockTypes2["Element109"] = "minecraft:element_109";
  MinecraftBlockTypes2["Element11"] = "minecraft:element_11";
  MinecraftBlockTypes2["Element110"] = "minecraft:element_110";
  MinecraftBlockTypes2["Element111"] = "minecraft:element_111";
  MinecraftBlockTypes2["Element112"] = "minecraft:element_112";
  MinecraftBlockTypes2["Element113"] = "minecraft:element_113";
  MinecraftBlockTypes2["Element114"] = "minecraft:element_114";
  MinecraftBlockTypes2["Element115"] = "minecraft:element_115";
  MinecraftBlockTypes2["Element116"] = "minecraft:element_116";
  MinecraftBlockTypes2["Element117"] = "minecraft:element_117";
  MinecraftBlockTypes2["Element118"] = "minecraft:element_118";
  MinecraftBlockTypes2["Element12"] = "minecraft:element_12";
  MinecraftBlockTypes2["Element13"] = "minecraft:element_13";
  MinecraftBlockTypes2["Element14"] = "minecraft:element_14";
  MinecraftBlockTypes2["Element15"] = "minecraft:element_15";
  MinecraftBlockTypes2["Element16"] = "minecraft:element_16";
  MinecraftBlockTypes2["Element17"] = "minecraft:element_17";
  MinecraftBlockTypes2["Element18"] = "minecraft:element_18";
  MinecraftBlockTypes2["Element19"] = "minecraft:element_19";
  MinecraftBlockTypes2["Element2"] = "minecraft:element_2";
  MinecraftBlockTypes2["Element20"] = "minecraft:element_20";
  MinecraftBlockTypes2["Element21"] = "minecraft:element_21";
  MinecraftBlockTypes2["Element22"] = "minecraft:element_22";
  MinecraftBlockTypes2["Element23"] = "minecraft:element_23";
  MinecraftBlockTypes2["Element24"] = "minecraft:element_24";
  MinecraftBlockTypes2["Element25"] = "minecraft:element_25";
  MinecraftBlockTypes2["Element26"] = "minecraft:element_26";
  MinecraftBlockTypes2["Element27"] = "minecraft:element_27";
  MinecraftBlockTypes2["Element28"] = "minecraft:element_28";
  MinecraftBlockTypes2["Element29"] = "minecraft:element_29";
  MinecraftBlockTypes2["Element3"] = "minecraft:element_3";
  MinecraftBlockTypes2["Element30"] = "minecraft:element_30";
  MinecraftBlockTypes2["Element31"] = "minecraft:element_31";
  MinecraftBlockTypes2["Element32"] = "minecraft:element_32";
  MinecraftBlockTypes2["Element33"] = "minecraft:element_33";
  MinecraftBlockTypes2["Element34"] = "minecraft:element_34";
  MinecraftBlockTypes2["Element35"] = "minecraft:element_35";
  MinecraftBlockTypes2["Element36"] = "minecraft:element_36";
  MinecraftBlockTypes2["Element37"] = "minecraft:element_37";
  MinecraftBlockTypes2["Element38"] = "minecraft:element_38";
  MinecraftBlockTypes2["Element39"] = "minecraft:element_39";
  MinecraftBlockTypes2["Element4"] = "minecraft:element_4";
  MinecraftBlockTypes2["Element40"] = "minecraft:element_40";
  MinecraftBlockTypes2["Element41"] = "minecraft:element_41";
  MinecraftBlockTypes2["Element42"] = "minecraft:element_42";
  MinecraftBlockTypes2["Element43"] = "minecraft:element_43";
  MinecraftBlockTypes2["Element44"] = "minecraft:element_44";
  MinecraftBlockTypes2["Element45"] = "minecraft:element_45";
  MinecraftBlockTypes2["Element46"] = "minecraft:element_46";
  MinecraftBlockTypes2["Element47"] = "minecraft:element_47";
  MinecraftBlockTypes2["Element48"] = "minecraft:element_48";
  MinecraftBlockTypes2["Element49"] = "minecraft:element_49";
  MinecraftBlockTypes2["Element5"] = "minecraft:element_5";
  MinecraftBlockTypes2["Element50"] = "minecraft:element_50";
  MinecraftBlockTypes2["Element51"] = "minecraft:element_51";
  MinecraftBlockTypes2["Element52"] = "minecraft:element_52";
  MinecraftBlockTypes2["Element53"] = "minecraft:element_53";
  MinecraftBlockTypes2["Element54"] = "minecraft:element_54";
  MinecraftBlockTypes2["Element55"] = "minecraft:element_55";
  MinecraftBlockTypes2["Element56"] = "minecraft:element_56";
  MinecraftBlockTypes2["Element57"] = "minecraft:element_57";
  MinecraftBlockTypes2["Element58"] = "minecraft:element_58";
  MinecraftBlockTypes2["Element59"] = "minecraft:element_59";
  MinecraftBlockTypes2["Element6"] = "minecraft:element_6";
  MinecraftBlockTypes2["Element60"] = "minecraft:element_60";
  MinecraftBlockTypes2["Element61"] = "minecraft:element_61";
  MinecraftBlockTypes2["Element62"] = "minecraft:element_62";
  MinecraftBlockTypes2["Element63"] = "minecraft:element_63";
  MinecraftBlockTypes2["Element64"] = "minecraft:element_64";
  MinecraftBlockTypes2["Element65"] = "minecraft:element_65";
  MinecraftBlockTypes2["Element66"] = "minecraft:element_66";
  MinecraftBlockTypes2["Element67"] = "minecraft:element_67";
  MinecraftBlockTypes2["Element68"] = "minecraft:element_68";
  MinecraftBlockTypes2["Element69"] = "minecraft:element_69";
  MinecraftBlockTypes2["Element7"] = "minecraft:element_7";
  MinecraftBlockTypes2["Element70"] = "minecraft:element_70";
  MinecraftBlockTypes2["Element71"] = "minecraft:element_71";
  MinecraftBlockTypes2["Element72"] = "minecraft:element_72";
  MinecraftBlockTypes2["Element73"] = "minecraft:element_73";
  MinecraftBlockTypes2["Element74"] = "minecraft:element_74";
  MinecraftBlockTypes2["Element75"] = "minecraft:element_75";
  MinecraftBlockTypes2["Element76"] = "minecraft:element_76";
  MinecraftBlockTypes2["Element77"] = "minecraft:element_77";
  MinecraftBlockTypes2["Element78"] = "minecraft:element_78";
  MinecraftBlockTypes2["Element79"] = "minecraft:element_79";
  MinecraftBlockTypes2["Element8"] = "minecraft:element_8";
  MinecraftBlockTypes2["Element80"] = "minecraft:element_80";
  MinecraftBlockTypes2["Element81"] = "minecraft:element_81";
  MinecraftBlockTypes2["Element82"] = "minecraft:element_82";
  MinecraftBlockTypes2["Element83"] = "minecraft:element_83";
  MinecraftBlockTypes2["Element84"] = "minecraft:element_84";
  MinecraftBlockTypes2["Element85"] = "minecraft:element_85";
  MinecraftBlockTypes2["Element86"] = "minecraft:element_86";
  MinecraftBlockTypes2["Element87"] = "minecraft:element_87";
  MinecraftBlockTypes2["Element88"] = "minecraft:element_88";
  MinecraftBlockTypes2["Element89"] = "minecraft:element_89";
  MinecraftBlockTypes2["Element9"] = "minecraft:element_9";
  MinecraftBlockTypes2["Element90"] = "minecraft:element_90";
  MinecraftBlockTypes2["Element91"] = "minecraft:element_91";
  MinecraftBlockTypes2["Element92"] = "minecraft:element_92";
  MinecraftBlockTypes2["Element93"] = "minecraft:element_93";
  MinecraftBlockTypes2["Element94"] = "minecraft:element_94";
  MinecraftBlockTypes2["Element95"] = "minecraft:element_95";
  MinecraftBlockTypes2["Element96"] = "minecraft:element_96";
  MinecraftBlockTypes2["Element97"] = "minecraft:element_97";
  MinecraftBlockTypes2["Element98"] = "minecraft:element_98";
  MinecraftBlockTypes2["Element99"] = "minecraft:element_99";
  MinecraftBlockTypes2["ElementConstructor"] = "minecraft:element_constructor";
  MinecraftBlockTypes2["EmeraldBlock"] = "minecraft:emerald_block";
  MinecraftBlockTypes2["EmeraldOre"] = "minecraft:emerald_ore";
  MinecraftBlockTypes2["EnchantingTable"] = "minecraft:enchanting_table";
  MinecraftBlockTypes2["EndBrickStairs"] = "minecraft:end_brick_stairs";
  MinecraftBlockTypes2["EndBricks"] = "minecraft:end_bricks";
  MinecraftBlockTypes2["EndPortal"] = "minecraft:end_portal";
  MinecraftBlockTypes2["EndPortalFrame"] = "minecraft:end_portal_frame";
  MinecraftBlockTypes2["EndRod"] = "minecraft:end_rod";
  MinecraftBlockTypes2["EndStone"] = "minecraft:end_stone";
  MinecraftBlockTypes2["EndStoneBrickDoubleSlab"] = "minecraft:end_stone_brick_double_slab";
  MinecraftBlockTypes2["EndStoneBrickSlab"] = "minecraft:end_stone_brick_slab";
  MinecraftBlockTypes2["EndStoneBrickWall"] = "minecraft:end_stone_brick_wall";
  MinecraftBlockTypes2["EnderChest"] = "minecraft:ender_chest";
  MinecraftBlockTypes2["ExposedChiseledCopper"] = "minecraft:exposed_chiseled_copper";
  MinecraftBlockTypes2["ExposedCopper"] = "minecraft:exposed_copper";
  MinecraftBlockTypes2["ExposedCopperBars"] = "minecraft:exposed_copper_bars";
  MinecraftBlockTypes2["ExposedCopperBulb"] = "minecraft:exposed_copper_bulb";
  MinecraftBlockTypes2["ExposedCopperChain"] = "minecraft:exposed_copper_chain";
  MinecraftBlockTypes2["ExposedCopperChest"] = "minecraft:exposed_copper_chest";
  MinecraftBlockTypes2["ExposedCopperDoor"] = "minecraft:exposed_copper_door";
  MinecraftBlockTypes2["ExposedCopperGolemStatue"] = "minecraft:exposed_copper_golem_statue";
  MinecraftBlockTypes2["ExposedCopperGrate"] = "minecraft:exposed_copper_grate";
  MinecraftBlockTypes2["ExposedCopperLantern"] = "minecraft:exposed_copper_lantern";
  MinecraftBlockTypes2["ExposedCopperTrapdoor"] = "minecraft:exposed_copper_trapdoor";
  MinecraftBlockTypes2["ExposedCutCopper"] = "minecraft:exposed_cut_copper";
  MinecraftBlockTypes2["ExposedCutCopperSlab"] = "minecraft:exposed_cut_copper_slab";
  MinecraftBlockTypes2["ExposedCutCopperStairs"] = "minecraft:exposed_cut_copper_stairs";
  MinecraftBlockTypes2["ExposedDoubleCutCopperSlab"] = "minecraft:exposed_double_cut_copper_slab";
  MinecraftBlockTypes2["ExposedLightningRod"] = "minecraft:exposed_lightning_rod";
  MinecraftBlockTypes2["Farmland"] = "minecraft:farmland";
  MinecraftBlockTypes2["FenceGate"] = "minecraft:fence_gate";
  MinecraftBlockTypes2["Fern"] = "minecraft:fern";
  MinecraftBlockTypes2["Fire"] = "minecraft:fire";
  MinecraftBlockTypes2["FireCoral"] = "minecraft:fire_coral";
  MinecraftBlockTypes2["FireCoralBlock"] = "minecraft:fire_coral_block";
  MinecraftBlockTypes2["FireCoralFan"] = "minecraft:fire_coral_fan";
  MinecraftBlockTypes2["FireCoralWallFan"] = "minecraft:fire_coral_wall_fan";
  MinecraftBlockTypes2["FireflyBush"] = "minecraft:firefly_bush";
  MinecraftBlockTypes2["FletchingTable"] = "minecraft:fletching_table";
  MinecraftBlockTypes2["FlowerPot"] = "minecraft:flower_pot";
  MinecraftBlockTypes2["FloweringAzalea"] = "minecraft:flowering_azalea";
  MinecraftBlockTypes2["FlowingLava"] = "minecraft:flowing_lava";
  MinecraftBlockTypes2["FlowingWater"] = "minecraft:flowing_water";
  MinecraftBlockTypes2["Frame"] = "minecraft:frame";
  MinecraftBlockTypes2["FrogSpawn"] = "minecraft:frog_spawn";
  MinecraftBlockTypes2["FrostedIce"] = "minecraft:frosted_ice";
  MinecraftBlockTypes2["Furnace"] = "minecraft:furnace";
  MinecraftBlockTypes2["GildedBlackstone"] = "minecraft:gilded_blackstone";
  MinecraftBlockTypes2["Glass"] = "minecraft:glass";
  MinecraftBlockTypes2["GlassPane"] = "minecraft:glass_pane";
  MinecraftBlockTypes2["GlowFrame"] = "minecraft:glow_frame";
  MinecraftBlockTypes2["GlowLichen"] = "minecraft:glow_lichen";
  MinecraftBlockTypes2["Glowstone"] = "minecraft:glowstone";
  MinecraftBlockTypes2["GoldBlock"] = "minecraft:gold_block";
  MinecraftBlockTypes2["GoldOre"] = "minecraft:gold_ore";
  MinecraftBlockTypes2["GoldenDandelion"] = "minecraft:golden_dandelion";
  MinecraftBlockTypes2["GoldenRail"] = "minecraft:golden_rail";
  MinecraftBlockTypes2["Granite"] = "minecraft:granite";
  MinecraftBlockTypes2["GraniteDoubleSlab"] = "minecraft:granite_double_slab";
  MinecraftBlockTypes2["GraniteSlab"] = "minecraft:granite_slab";
  MinecraftBlockTypes2["GraniteStairs"] = "minecraft:granite_stairs";
  MinecraftBlockTypes2["GraniteWall"] = "minecraft:granite_wall";
  MinecraftBlockTypes2["GrassBlock"] = "minecraft:grass_block";
  MinecraftBlockTypes2["GrassPath"] = "minecraft:grass_path";
  MinecraftBlockTypes2["Gravel"] = "minecraft:gravel";
  MinecraftBlockTypes2["GrayCandle"] = "minecraft:gray_candle";
  MinecraftBlockTypes2["GrayCandleCake"] = "minecraft:gray_candle_cake";
  MinecraftBlockTypes2["GrayCarpet"] = "minecraft:gray_carpet";
  MinecraftBlockTypes2["GrayConcrete"] = "minecraft:gray_concrete";
  MinecraftBlockTypes2["GrayConcreteDoubleSlab"] = "minecraft:gray_concrete_double_slab";
  MinecraftBlockTypes2["GrayConcretePowder"] = "minecraft:gray_concrete_powder";
  MinecraftBlockTypes2["GrayConcreteSlab"] = "minecraft:gray_concrete_slab";
  MinecraftBlockTypes2["GrayConcreteStairs"] = "minecraft:gray_concrete_stairs";
  MinecraftBlockTypes2["GrayGlazedTerracotta"] = "minecraft:gray_glazed_terracotta";
  MinecraftBlockTypes2["GrayShulkerBox"] = "minecraft:gray_shulker_box";
  MinecraftBlockTypes2["GrayStainedGlass"] = "minecraft:gray_stained_glass";
  MinecraftBlockTypes2["GrayStainedGlassPane"] = "minecraft:gray_stained_glass_pane";
  MinecraftBlockTypes2["GrayTerracotta"] = "minecraft:gray_terracotta";
  MinecraftBlockTypes2["GrayWool"] = "minecraft:gray_wool";
  MinecraftBlockTypes2["GrayWoolDoubleSlab"] = "minecraft:gray_wool_double_slab";
  MinecraftBlockTypes2["GrayWoolSlab"] = "minecraft:gray_wool_slab";
  MinecraftBlockTypes2["GrayWoolStairs"] = "minecraft:gray_wool_stairs";
  MinecraftBlockTypes2["GreenCandle"] = "minecraft:green_candle";
  MinecraftBlockTypes2["GreenCandleCake"] = "minecraft:green_candle_cake";
  MinecraftBlockTypes2["GreenCarpet"] = "minecraft:green_carpet";
  MinecraftBlockTypes2["GreenConcrete"] = "minecraft:green_concrete";
  MinecraftBlockTypes2["GreenConcreteDoubleSlab"] = "minecraft:green_concrete_double_slab";
  MinecraftBlockTypes2["GreenConcretePowder"] = "minecraft:green_concrete_powder";
  MinecraftBlockTypes2["GreenConcreteSlab"] = "minecraft:green_concrete_slab";
  MinecraftBlockTypes2["GreenConcreteStairs"] = "minecraft:green_concrete_stairs";
  MinecraftBlockTypes2["GreenGlazedTerracotta"] = "minecraft:green_glazed_terracotta";
  MinecraftBlockTypes2["GreenShulkerBox"] = "minecraft:green_shulker_box";
  MinecraftBlockTypes2["GreenStainedGlass"] = "minecraft:green_stained_glass";
  MinecraftBlockTypes2["GreenStainedGlassPane"] = "minecraft:green_stained_glass_pane";
  MinecraftBlockTypes2["GreenTerracotta"] = "minecraft:green_terracotta";
  MinecraftBlockTypes2["GreenWool"] = "minecraft:green_wool";
  MinecraftBlockTypes2["GreenWoolDoubleSlab"] = "minecraft:green_wool_double_slab";
  MinecraftBlockTypes2["GreenWoolSlab"] = "minecraft:green_wool_slab";
  MinecraftBlockTypes2["GreenWoolStairs"] = "minecraft:green_wool_stairs";
  MinecraftBlockTypes2["Grindstone"] = "minecraft:grindstone";
  MinecraftBlockTypes2["HangingRoots"] = "minecraft:hanging_roots";
  MinecraftBlockTypes2["HardBlackStainedGlass"] = "minecraft:hard_black_stained_glass";
  MinecraftBlockTypes2["HardBlackStainedGlassPane"] = "minecraft:hard_black_stained_glass_pane";
  MinecraftBlockTypes2["HardBlueStainedGlass"] = "minecraft:hard_blue_stained_glass";
  MinecraftBlockTypes2["HardBlueStainedGlassPane"] = "minecraft:hard_blue_stained_glass_pane";
  MinecraftBlockTypes2["HardBrownStainedGlass"] = "minecraft:hard_brown_stained_glass";
  MinecraftBlockTypes2["HardBrownStainedGlassPane"] = "minecraft:hard_brown_stained_glass_pane";
  MinecraftBlockTypes2["HardCyanStainedGlass"] = "minecraft:hard_cyan_stained_glass";
  MinecraftBlockTypes2["HardCyanStainedGlassPane"] = "minecraft:hard_cyan_stained_glass_pane";
  MinecraftBlockTypes2["HardGlass"] = "minecraft:hard_glass";
  MinecraftBlockTypes2["HardGlassPane"] = "minecraft:hard_glass_pane";
  MinecraftBlockTypes2["HardGrayStainedGlass"] = "minecraft:hard_gray_stained_glass";
  MinecraftBlockTypes2["HardGrayStainedGlassPane"] = "minecraft:hard_gray_stained_glass_pane";
  MinecraftBlockTypes2["HardGreenStainedGlass"] = "minecraft:hard_green_stained_glass";
  MinecraftBlockTypes2["HardGreenStainedGlassPane"] = "minecraft:hard_green_stained_glass_pane";
  MinecraftBlockTypes2["HardLightBlueStainedGlass"] = "minecraft:hard_light_blue_stained_glass";
  MinecraftBlockTypes2["HardLightBlueStainedGlassPane"] = "minecraft:hard_light_blue_stained_glass_pane";
  MinecraftBlockTypes2["HardLightGrayStainedGlass"] = "minecraft:hard_light_gray_stained_glass";
  MinecraftBlockTypes2["HardLightGrayStainedGlassPane"] = "minecraft:hard_light_gray_stained_glass_pane";
  MinecraftBlockTypes2["HardLimeStainedGlass"] = "minecraft:hard_lime_stained_glass";
  MinecraftBlockTypes2["HardLimeStainedGlassPane"] = "minecraft:hard_lime_stained_glass_pane";
  MinecraftBlockTypes2["HardMagentaStainedGlass"] = "minecraft:hard_magenta_stained_glass";
  MinecraftBlockTypes2["HardMagentaStainedGlassPane"] = "minecraft:hard_magenta_stained_glass_pane";
  MinecraftBlockTypes2["HardOrangeStainedGlass"] = "minecraft:hard_orange_stained_glass";
  MinecraftBlockTypes2["HardOrangeStainedGlassPane"] = "minecraft:hard_orange_stained_glass_pane";
  MinecraftBlockTypes2["HardPinkStainedGlass"] = "minecraft:hard_pink_stained_glass";
  MinecraftBlockTypes2["HardPinkStainedGlassPane"] = "minecraft:hard_pink_stained_glass_pane";
  MinecraftBlockTypes2["HardPurpleStainedGlass"] = "minecraft:hard_purple_stained_glass";
  MinecraftBlockTypes2["HardPurpleStainedGlassPane"] = "minecraft:hard_purple_stained_glass_pane";
  MinecraftBlockTypes2["HardRedStainedGlass"] = "minecraft:hard_red_stained_glass";
  MinecraftBlockTypes2["HardRedStainedGlassPane"] = "minecraft:hard_red_stained_glass_pane";
  MinecraftBlockTypes2["HardWhiteStainedGlass"] = "minecraft:hard_white_stained_glass";
  MinecraftBlockTypes2["HardWhiteStainedGlassPane"] = "minecraft:hard_white_stained_glass_pane";
  MinecraftBlockTypes2["HardYellowStainedGlass"] = "minecraft:hard_yellow_stained_glass";
  MinecraftBlockTypes2["HardYellowStainedGlassPane"] = "minecraft:hard_yellow_stained_glass_pane";
  MinecraftBlockTypes2["HardenedClay"] = "minecraft:hardened_clay";
  MinecraftBlockTypes2["HayBlock"] = "minecraft:hay_block";
  MinecraftBlockTypes2["HeavyCore"] = "minecraft:heavy_core";
  MinecraftBlockTypes2["HeavyWeightedPressurePlate"] = "minecraft:heavy_weighted_pressure_plate";
  MinecraftBlockTypes2["HoneyBlock"] = "minecraft:honey_block";
  MinecraftBlockTypes2["HoneycombBlock"] = "minecraft:honeycomb_block";
  MinecraftBlockTypes2["Hopper"] = "minecraft:hopper";
  MinecraftBlockTypes2["HornCoral"] = "minecraft:horn_coral";
  MinecraftBlockTypes2["HornCoralBlock"] = "minecraft:horn_coral_block";
  MinecraftBlockTypes2["HornCoralFan"] = "minecraft:horn_coral_fan";
  MinecraftBlockTypes2["HornCoralWallFan"] = "minecraft:horn_coral_wall_fan";
  MinecraftBlockTypes2["Ice"] = "minecraft:ice";
  MinecraftBlockTypes2["IceCrystal"] = "minecraft:ice_crystal";
  MinecraftBlockTypes2["Icicle"] = "minecraft:icicle";
  MinecraftBlockTypes2["InfestedChiseledStoneBricks"] = "minecraft:infested_chiseled_stone_bricks";
  MinecraftBlockTypes2["InfestedCobblestone"] = "minecraft:infested_cobblestone";
  MinecraftBlockTypes2["InfestedCrackedStoneBricks"] = "minecraft:infested_cracked_stone_bricks";
  MinecraftBlockTypes2["InfestedDeepslate"] = "minecraft:infested_deepslate";
  MinecraftBlockTypes2["InfestedMossyStoneBricks"] = "minecraft:infested_mossy_stone_bricks";
  MinecraftBlockTypes2["InfestedStone"] = "minecraft:infested_stone";
  MinecraftBlockTypes2["InfestedStoneBricks"] = "minecraft:infested_stone_bricks";
  MinecraftBlockTypes2["IronBars"] = "minecraft:iron_bars";
  MinecraftBlockTypes2["IronBlock"] = "minecraft:iron_block";
  MinecraftBlockTypes2["IronChain"] = "minecraft:iron_chain";
  MinecraftBlockTypes2["IronDoor"] = "minecraft:iron_door";
  MinecraftBlockTypes2["IronOre"] = "minecraft:iron_ore";
  MinecraftBlockTypes2["IronTrapdoor"] = "minecraft:iron_trapdoor";
  MinecraftBlockTypes2["Jigsaw"] = "minecraft:jigsaw";
  MinecraftBlockTypes2["Jukebox"] = "minecraft:jukebox";
  MinecraftBlockTypes2["JungleButton"] = "minecraft:jungle_button";
  MinecraftBlockTypes2["JungleDoor"] = "minecraft:jungle_door";
  MinecraftBlockTypes2["JungleDoubleSlab"] = "minecraft:jungle_double_slab";
  MinecraftBlockTypes2["JungleFence"] = "minecraft:jungle_fence";
  MinecraftBlockTypes2["JungleFenceGate"] = "minecraft:jungle_fence_gate";
  MinecraftBlockTypes2["JungleHangingSign"] = "minecraft:jungle_hanging_sign";
  MinecraftBlockTypes2["JungleLeaves"] = "minecraft:jungle_leaves";
  MinecraftBlockTypes2["JungleLog"] = "minecraft:jungle_log";
  MinecraftBlockTypes2["JunglePlanks"] = "minecraft:jungle_planks";
  MinecraftBlockTypes2["JunglePressurePlate"] = "minecraft:jungle_pressure_plate";
  MinecraftBlockTypes2["JungleSapling"] = "minecraft:jungle_sapling";
  MinecraftBlockTypes2["JungleShelf"] = "minecraft:jungle_shelf";
  MinecraftBlockTypes2["JungleSlab"] = "minecraft:jungle_slab";
  MinecraftBlockTypes2["JungleStairs"] = "minecraft:jungle_stairs";
  MinecraftBlockTypes2["JungleStandingSign"] = "minecraft:jungle_standing_sign";
  MinecraftBlockTypes2["JungleTrapdoor"] = "minecraft:jungle_trapdoor";
  MinecraftBlockTypes2["JungleWallSign"] = "minecraft:jungle_wall_sign";
  MinecraftBlockTypes2["JungleWood"] = "minecraft:jungle_wood";
  MinecraftBlockTypes2["Kelp"] = "minecraft:kelp";
  MinecraftBlockTypes2["LabTable"] = "minecraft:lab_table";
  MinecraftBlockTypes2["Ladder"] = "minecraft:ladder";
  MinecraftBlockTypes2["Lantern"] = "minecraft:lantern";
  MinecraftBlockTypes2["LapisBlock"] = "minecraft:lapis_block";
  MinecraftBlockTypes2["LapisOre"] = "minecraft:lapis_ore";
  MinecraftBlockTypes2["LargeAmethystBud"] = "minecraft:large_amethyst_bud";
  MinecraftBlockTypes2["LargeFern"] = "minecraft:large_fern";
  MinecraftBlockTypes2["Lava"] = "minecraft:lava";
  MinecraftBlockTypes2["LeafLitter"] = "minecraft:leaf_litter";
  MinecraftBlockTypes2["Lectern"] = "minecraft:lectern";
  MinecraftBlockTypes2["Lever"] = "minecraft:lever";
  MinecraftBlockTypes2["LightBlock0"] = "minecraft:light_block_0";
  MinecraftBlockTypes2["LightBlock1"] = "minecraft:light_block_1";
  MinecraftBlockTypes2["LightBlock10"] = "minecraft:light_block_10";
  MinecraftBlockTypes2["LightBlock11"] = "minecraft:light_block_11";
  MinecraftBlockTypes2["LightBlock12"] = "minecraft:light_block_12";
  MinecraftBlockTypes2["LightBlock13"] = "minecraft:light_block_13";
  MinecraftBlockTypes2["LightBlock14"] = "minecraft:light_block_14";
  MinecraftBlockTypes2["LightBlock15"] = "minecraft:light_block_15";
  MinecraftBlockTypes2["LightBlock2"] = "minecraft:light_block_2";
  MinecraftBlockTypes2["LightBlock3"] = "minecraft:light_block_3";
  MinecraftBlockTypes2["LightBlock4"] = "minecraft:light_block_4";
  MinecraftBlockTypes2["LightBlock5"] = "minecraft:light_block_5";
  MinecraftBlockTypes2["LightBlock6"] = "minecraft:light_block_6";
  MinecraftBlockTypes2["LightBlock7"] = "minecraft:light_block_7";
  MinecraftBlockTypes2["LightBlock8"] = "minecraft:light_block_8";
  MinecraftBlockTypes2["LightBlock9"] = "minecraft:light_block_9";
  MinecraftBlockTypes2["LightBlueCandle"] = "minecraft:light_blue_candle";
  MinecraftBlockTypes2["LightBlueCandleCake"] = "minecraft:light_blue_candle_cake";
  MinecraftBlockTypes2["LightBlueCarpet"] = "minecraft:light_blue_carpet";
  MinecraftBlockTypes2["LightBlueConcrete"] = "minecraft:light_blue_concrete";
  MinecraftBlockTypes2["LightBlueConcreteDoubleSlab"] = "minecraft:light_blue_concrete_double_slab";
  MinecraftBlockTypes2["LightBlueConcretePowder"] = "minecraft:light_blue_concrete_powder";
  MinecraftBlockTypes2["LightBlueConcreteSlab"] = "minecraft:light_blue_concrete_slab";
  MinecraftBlockTypes2["LightBlueConcreteStairs"] = "minecraft:light_blue_concrete_stairs";
  MinecraftBlockTypes2["LightBlueGlazedTerracotta"] = "minecraft:light_blue_glazed_terracotta";
  MinecraftBlockTypes2["LightBlueShulkerBox"] = "minecraft:light_blue_shulker_box";
  MinecraftBlockTypes2["LightBlueStainedGlass"] = "minecraft:light_blue_stained_glass";
  MinecraftBlockTypes2["LightBlueStainedGlassPane"] = "minecraft:light_blue_stained_glass_pane";
  MinecraftBlockTypes2["LightBlueTerracotta"] = "minecraft:light_blue_terracotta";
  MinecraftBlockTypes2["LightBlueWool"] = "minecraft:light_blue_wool";
  MinecraftBlockTypes2["LightBlueWoolDoubleSlab"] = "minecraft:light_blue_wool_double_slab";
  MinecraftBlockTypes2["LightBlueWoolSlab"] = "minecraft:light_blue_wool_slab";
  MinecraftBlockTypes2["LightBlueWoolStairs"] = "minecraft:light_blue_wool_stairs";
  MinecraftBlockTypes2["LightGrayCandle"] = "minecraft:light_gray_candle";
  MinecraftBlockTypes2["LightGrayCandleCake"] = "minecraft:light_gray_candle_cake";
  MinecraftBlockTypes2["LightGrayCarpet"] = "minecraft:light_gray_carpet";
  MinecraftBlockTypes2["LightGrayConcrete"] = "minecraft:light_gray_concrete";
  MinecraftBlockTypes2["LightGrayConcreteDoubleSlab"] = "minecraft:light_gray_concrete_double_slab";
  MinecraftBlockTypes2["LightGrayConcretePowder"] = "minecraft:light_gray_concrete_powder";
  MinecraftBlockTypes2["LightGrayConcreteSlab"] = "minecraft:light_gray_concrete_slab";
  MinecraftBlockTypes2["LightGrayConcreteStairs"] = "minecraft:light_gray_concrete_stairs";
  MinecraftBlockTypes2["LightGrayShulkerBox"] = "minecraft:light_gray_shulker_box";
  MinecraftBlockTypes2["LightGrayStainedGlass"] = "minecraft:light_gray_stained_glass";
  MinecraftBlockTypes2["LightGrayStainedGlassPane"] = "minecraft:light_gray_stained_glass_pane";
  MinecraftBlockTypes2["LightGrayTerracotta"] = "minecraft:light_gray_terracotta";
  MinecraftBlockTypes2["LightGrayWool"] = "minecraft:light_gray_wool";
  MinecraftBlockTypes2["LightGrayWoolDoubleSlab"] = "minecraft:light_gray_wool_double_slab";
  MinecraftBlockTypes2["LightGrayWoolSlab"] = "minecraft:light_gray_wool_slab";
  MinecraftBlockTypes2["LightGrayWoolStairs"] = "minecraft:light_gray_wool_stairs";
  MinecraftBlockTypes2["LightWeightedPressurePlate"] = "minecraft:light_weighted_pressure_plate";
  MinecraftBlockTypes2["LightningRod"] = "minecraft:lightning_rod";
  MinecraftBlockTypes2["Lilac"] = "minecraft:lilac";
  MinecraftBlockTypes2["LilyOfTheValley"] = "minecraft:lily_of_the_valley";
  MinecraftBlockTypes2["LimeCandle"] = "minecraft:lime_candle";
  MinecraftBlockTypes2["LimeCandleCake"] = "minecraft:lime_candle_cake";
  MinecraftBlockTypes2["LimeCarpet"] = "minecraft:lime_carpet";
  MinecraftBlockTypes2["LimeConcrete"] = "minecraft:lime_concrete";
  MinecraftBlockTypes2["LimeConcreteDoubleSlab"] = "minecraft:lime_concrete_double_slab";
  MinecraftBlockTypes2["LimeConcretePowder"] = "minecraft:lime_concrete_powder";
  MinecraftBlockTypes2["LimeConcreteSlab"] = "minecraft:lime_concrete_slab";
  MinecraftBlockTypes2["LimeConcreteStairs"] = "minecraft:lime_concrete_stairs";
  MinecraftBlockTypes2["LimeGlazedTerracotta"] = "minecraft:lime_glazed_terracotta";
  MinecraftBlockTypes2["LimeShulkerBox"] = "minecraft:lime_shulker_box";
  MinecraftBlockTypes2["LimeStainedGlass"] = "minecraft:lime_stained_glass";
  MinecraftBlockTypes2["LimeStainedGlassPane"] = "minecraft:lime_stained_glass_pane";
  MinecraftBlockTypes2["LimeTerracotta"] = "minecraft:lime_terracotta";
  MinecraftBlockTypes2["LimeWool"] = "minecraft:lime_wool";
  MinecraftBlockTypes2["LimeWoolDoubleSlab"] = "minecraft:lime_wool_double_slab";
  MinecraftBlockTypes2["LimeWoolSlab"] = "minecraft:lime_wool_slab";
  MinecraftBlockTypes2["LimeWoolStairs"] = "minecraft:lime_wool_stairs";
  MinecraftBlockTypes2["LitBlastFurnace"] = "minecraft:lit_blast_furnace";
  MinecraftBlockTypes2["LitDeepslateRedstoneOre"] = "minecraft:lit_deepslate_redstone_ore";
  MinecraftBlockTypes2["LitFurnace"] = "minecraft:lit_furnace";
  MinecraftBlockTypes2["LitPumpkin"] = "minecraft:lit_pumpkin";
  MinecraftBlockTypes2["LitRedstoneLamp"] = "minecraft:lit_redstone_lamp";
  MinecraftBlockTypes2["LitRedstoneOre"] = "minecraft:lit_redstone_ore";
  MinecraftBlockTypes2["LitSmoker"] = "minecraft:lit_smoker";
  MinecraftBlockTypes2["Lodestone"] = "minecraft:lodestone";
  MinecraftBlockTypes2["Loom"] = "minecraft:loom";
  MinecraftBlockTypes2["MagentaCandle"] = "minecraft:magenta_candle";
  MinecraftBlockTypes2["MagentaCandleCake"] = "minecraft:magenta_candle_cake";
  MinecraftBlockTypes2["MagentaCarpet"] = "minecraft:magenta_carpet";
  MinecraftBlockTypes2["MagentaConcrete"] = "minecraft:magenta_concrete";
  MinecraftBlockTypes2["MagentaConcreteDoubleSlab"] = "minecraft:magenta_concrete_double_slab";
  MinecraftBlockTypes2["MagentaConcretePowder"] = "minecraft:magenta_concrete_powder";
  MinecraftBlockTypes2["MagentaConcreteSlab"] = "minecraft:magenta_concrete_slab";
  MinecraftBlockTypes2["MagentaConcreteStairs"] = "minecraft:magenta_concrete_stairs";
  MinecraftBlockTypes2["MagentaGlazedTerracotta"] = "minecraft:magenta_glazed_terracotta";
  MinecraftBlockTypes2["MagentaShulkerBox"] = "minecraft:magenta_shulker_box";
  MinecraftBlockTypes2["MagentaStainedGlass"] = "minecraft:magenta_stained_glass";
  MinecraftBlockTypes2["MagentaStainedGlassPane"] = "minecraft:magenta_stained_glass_pane";
  MinecraftBlockTypes2["MagentaTerracotta"] = "minecraft:magenta_terracotta";
  MinecraftBlockTypes2["MagentaWool"] = "minecraft:magenta_wool";
  MinecraftBlockTypes2["MagentaWoolDoubleSlab"] = "minecraft:magenta_wool_double_slab";
  MinecraftBlockTypes2["MagentaWoolSlab"] = "minecraft:magenta_wool_slab";
  MinecraftBlockTypes2["MagentaWoolStairs"] = "minecraft:magenta_wool_stairs";
  MinecraftBlockTypes2["Magma"] = "minecraft:magma";
  MinecraftBlockTypes2["MangroveButton"] = "minecraft:mangrove_button";
  MinecraftBlockTypes2["MangroveDoor"] = "minecraft:mangrove_door";
  MinecraftBlockTypes2["MangroveDoubleSlab"] = "minecraft:mangrove_double_slab";
  MinecraftBlockTypes2["MangroveFence"] = "minecraft:mangrove_fence";
  MinecraftBlockTypes2["MangroveFenceGate"] = "minecraft:mangrove_fence_gate";
  MinecraftBlockTypes2["MangroveHangingSign"] = "minecraft:mangrove_hanging_sign";
  MinecraftBlockTypes2["MangroveLeaves"] = "minecraft:mangrove_leaves";
  MinecraftBlockTypes2["MangroveLog"] = "minecraft:mangrove_log";
  MinecraftBlockTypes2["MangrovePlanks"] = "minecraft:mangrove_planks";
  MinecraftBlockTypes2["MangrovePressurePlate"] = "minecraft:mangrove_pressure_plate";
  MinecraftBlockTypes2["MangrovePropagule"] = "minecraft:mangrove_propagule";
  MinecraftBlockTypes2["MangroveRoots"] = "minecraft:mangrove_roots";
  MinecraftBlockTypes2["MangroveShelf"] = "minecraft:mangrove_shelf";
  MinecraftBlockTypes2["MangroveSlab"] = "minecraft:mangrove_slab";
  MinecraftBlockTypes2["MangroveStairs"] = "minecraft:mangrove_stairs";
  MinecraftBlockTypes2["MangroveStandingSign"] = "minecraft:mangrove_standing_sign";
  MinecraftBlockTypes2["MangroveTrapdoor"] = "minecraft:mangrove_trapdoor";
  MinecraftBlockTypes2["MangroveWallSign"] = "minecraft:mangrove_wall_sign";
  MinecraftBlockTypes2["MangroveWood"] = "minecraft:mangrove_wood";
  MinecraftBlockTypes2["MaterialReducer"] = "minecraft:material_reducer";
  MinecraftBlockTypes2["MediumAmethystBud"] = "minecraft:medium_amethyst_bud";
  MinecraftBlockTypes2["MelonBlock"] = "minecraft:melon_block";
  MinecraftBlockTypes2["MelonStem"] = "minecraft:melon_stem";
  MinecraftBlockTypes2["MobSpawner"] = "minecraft:mob_spawner";
  MinecraftBlockTypes2["MossBlock"] = "minecraft:moss_block";
  MinecraftBlockTypes2["MossCarpet"] = "minecraft:moss_carpet";
  MinecraftBlockTypes2["MossyCobblestone"] = "minecraft:mossy_cobblestone";
  MinecraftBlockTypes2["MossyCobblestoneDoubleSlab"] = "minecraft:mossy_cobblestone_double_slab";
  MinecraftBlockTypes2["MossyCobblestoneSlab"] = "minecraft:mossy_cobblestone_slab";
  MinecraftBlockTypes2["MossyCobblestoneStairs"] = "minecraft:mossy_cobblestone_stairs";
  MinecraftBlockTypes2["MossyCobblestoneWall"] = "minecraft:mossy_cobblestone_wall";
  MinecraftBlockTypes2["MossyStoneBrickDoubleSlab"] = "minecraft:mossy_stone_brick_double_slab";
  MinecraftBlockTypes2["MossyStoneBrickSlab"] = "minecraft:mossy_stone_brick_slab";
  MinecraftBlockTypes2["MossyStoneBrickStairs"] = "minecraft:mossy_stone_brick_stairs";
  MinecraftBlockTypes2["MossyStoneBrickWall"] = "minecraft:mossy_stone_brick_wall";
  MinecraftBlockTypes2["MossyStoneBricks"] = "minecraft:mossy_stone_bricks";
  MinecraftBlockTypes2["Mud"] = "minecraft:mud";
  MinecraftBlockTypes2["MudBrickDoubleSlab"] = "minecraft:mud_brick_double_slab";
  MinecraftBlockTypes2["MudBrickSlab"] = "minecraft:mud_brick_slab";
  MinecraftBlockTypes2["MudBrickStairs"] = "minecraft:mud_brick_stairs";
  MinecraftBlockTypes2["MudBrickWall"] = "minecraft:mud_brick_wall";
  MinecraftBlockTypes2["MudBricks"] = "minecraft:mud_bricks";
  MinecraftBlockTypes2["MuddyMangroveRoots"] = "minecraft:muddy_mangrove_roots";
  MinecraftBlockTypes2["MushroomStem"] = "minecraft:mushroom_stem";
  MinecraftBlockTypes2["Mycelium"] = "minecraft:mycelium";
  MinecraftBlockTypes2["NetherBrick"] = "minecraft:nether_brick";
  MinecraftBlockTypes2["NetherBrickDoubleSlab"] = "minecraft:nether_brick_double_slab";
  MinecraftBlockTypes2["NetherBrickFence"] = "minecraft:nether_brick_fence";
  MinecraftBlockTypes2["NetherBrickSlab"] = "minecraft:nether_brick_slab";
  MinecraftBlockTypes2["NetherBrickStairs"] = "minecraft:nether_brick_stairs";
  MinecraftBlockTypes2["NetherBrickWall"] = "minecraft:nether_brick_wall";
  MinecraftBlockTypes2["NetherGoldOre"] = "minecraft:nether_gold_ore";
  MinecraftBlockTypes2["NetherSprouts"] = "minecraft:nether_sprouts";
  MinecraftBlockTypes2["NetherWart"] = "minecraft:nether_wart";
  MinecraftBlockTypes2["NetherWartBlock"] = "minecraft:nether_wart_block";
  MinecraftBlockTypes2["NetheriteBlock"] = "minecraft:netherite_block";
  MinecraftBlockTypes2["Netherrack"] = "minecraft:netherrack";
  MinecraftBlockTypes2["NormalStoneDoubleSlab"] = "minecraft:normal_stone_double_slab";
  MinecraftBlockTypes2["NormalStoneSlab"] = "minecraft:normal_stone_slab";
  MinecraftBlockTypes2["NormalStoneStairs"] = "minecraft:normal_stone_stairs";
  MinecraftBlockTypes2["Noteblock"] = "minecraft:noteblock";
  MinecraftBlockTypes2["OakDoubleSlab"] = "minecraft:oak_double_slab";
  MinecraftBlockTypes2["OakFence"] = "minecraft:oak_fence";
  MinecraftBlockTypes2["OakHangingSign"] = "minecraft:oak_hanging_sign";
  MinecraftBlockTypes2["OakLeaves"] = "minecraft:oak_leaves";
  MinecraftBlockTypes2["OakLog"] = "minecraft:oak_log";
  MinecraftBlockTypes2["OakPlanks"] = "minecraft:oak_planks";
  MinecraftBlockTypes2["OakSapling"] = "minecraft:oak_sapling";
  MinecraftBlockTypes2["OakShelf"] = "minecraft:oak_shelf";
  MinecraftBlockTypes2["OakSlab"] = "minecraft:oak_slab";
  MinecraftBlockTypes2["OakStairs"] = "minecraft:oak_stairs";
  MinecraftBlockTypes2["OakWood"] = "minecraft:oak_wood";
  MinecraftBlockTypes2["Observer"] = "minecraft:observer";
  MinecraftBlockTypes2["Obsidian"] = "minecraft:obsidian";
  MinecraftBlockTypes2["OchreFroglight"] = "minecraft:ochre_froglight";
  MinecraftBlockTypes2["OpenEyeblossom"] = "minecraft:open_eyeblossom";
  MinecraftBlockTypes2["OrangeCandle"] = "minecraft:orange_candle";
  MinecraftBlockTypes2["OrangeCandleCake"] = "minecraft:orange_candle_cake";
  MinecraftBlockTypes2["OrangeCarpet"] = "minecraft:orange_carpet";
  MinecraftBlockTypes2["OrangeConcrete"] = "minecraft:orange_concrete";
  MinecraftBlockTypes2["OrangeConcreteDoubleSlab"] = "minecraft:orange_concrete_double_slab";
  MinecraftBlockTypes2["OrangeConcretePowder"] = "minecraft:orange_concrete_powder";
  MinecraftBlockTypes2["OrangeConcreteSlab"] = "minecraft:orange_concrete_slab";
  MinecraftBlockTypes2["OrangeConcreteStairs"] = "minecraft:orange_concrete_stairs";
  MinecraftBlockTypes2["OrangeGlazedTerracotta"] = "minecraft:orange_glazed_terracotta";
  MinecraftBlockTypes2["OrangePoplarLeaves"] = "minecraft:orange_poplar_leaves";
  MinecraftBlockTypes2["OrangeShulkerBox"] = "minecraft:orange_shulker_box";
  MinecraftBlockTypes2["OrangeStainedGlass"] = "minecraft:orange_stained_glass";
  MinecraftBlockTypes2["OrangeStainedGlassPane"] = "minecraft:orange_stained_glass_pane";
  MinecraftBlockTypes2["OrangeTerracotta"] = "minecraft:orange_terracotta";
  MinecraftBlockTypes2["OrangeTulip"] = "minecraft:orange_tulip";
  MinecraftBlockTypes2["OrangeWool"] = "minecraft:orange_wool";
  MinecraftBlockTypes2["OrangeWoolDoubleSlab"] = "minecraft:orange_wool_double_slab";
  MinecraftBlockTypes2["OrangeWoolSlab"] = "minecraft:orange_wool_slab";
  MinecraftBlockTypes2["OrangeWoolStairs"] = "minecraft:orange_wool_stairs";
  MinecraftBlockTypes2["OxeyeDaisy"] = "minecraft:oxeye_daisy";
  MinecraftBlockTypes2["OxidizedChiseledCopper"] = "minecraft:oxidized_chiseled_copper";
  MinecraftBlockTypes2["OxidizedCopper"] = "minecraft:oxidized_copper";
  MinecraftBlockTypes2["OxidizedCopperBars"] = "minecraft:oxidized_copper_bars";
  MinecraftBlockTypes2["OxidizedCopperBulb"] = "minecraft:oxidized_copper_bulb";
  MinecraftBlockTypes2["OxidizedCopperChain"] = "minecraft:oxidized_copper_chain";
  MinecraftBlockTypes2["OxidizedCopperChest"] = "minecraft:oxidized_copper_chest";
  MinecraftBlockTypes2["OxidizedCopperDoor"] = "minecraft:oxidized_copper_door";
  MinecraftBlockTypes2["OxidizedCopperGolemStatue"] = "minecraft:oxidized_copper_golem_statue";
  MinecraftBlockTypes2["OxidizedCopperGrate"] = "minecraft:oxidized_copper_grate";
  MinecraftBlockTypes2["OxidizedCopperLantern"] = "minecraft:oxidized_copper_lantern";
  MinecraftBlockTypes2["OxidizedCopperTrapdoor"] = "minecraft:oxidized_copper_trapdoor";
  MinecraftBlockTypes2["OxidizedCutCopper"] = "minecraft:oxidized_cut_copper";
  MinecraftBlockTypes2["OxidizedCutCopperSlab"] = "minecraft:oxidized_cut_copper_slab";
  MinecraftBlockTypes2["OxidizedCutCopperStairs"] = "minecraft:oxidized_cut_copper_stairs";
  MinecraftBlockTypes2["OxidizedDoubleCutCopperSlab"] = "minecraft:oxidized_double_cut_copper_slab";
  MinecraftBlockTypes2["OxidizedLightningRod"] = "minecraft:oxidized_lightning_rod";
  MinecraftBlockTypes2["PackedIce"] = "minecraft:packed_ice";
  MinecraftBlockTypes2["PackedIceBrickDoubleSlab"] = "minecraft:packed_ice_brick_double_slab";
  MinecraftBlockTypes2["PackedIceBrickSlab"] = "minecraft:packed_ice_brick_slab";
  MinecraftBlockTypes2["PackedIceBrickStairs"] = "minecraft:packed_ice_brick_stairs";
  MinecraftBlockTypes2["PackedIceBrickWall"] = "minecraft:packed_ice_brick_wall";
  MinecraftBlockTypes2["PackedIceBricks"] = "minecraft:packed_ice_bricks";
  MinecraftBlockTypes2["PackedMud"] = "minecraft:packed_mud";
  MinecraftBlockTypes2["PaleHangingMoss"] = "minecraft:pale_hanging_moss";
  MinecraftBlockTypes2["PaleMossBlock"] = "minecraft:pale_moss_block";
  MinecraftBlockTypes2["PaleMossCarpet"] = "minecraft:pale_moss_carpet";
  MinecraftBlockTypes2["PaleOakButton"] = "minecraft:pale_oak_button";
  MinecraftBlockTypes2["PaleOakDoor"] = "minecraft:pale_oak_door";
  MinecraftBlockTypes2["PaleOakDoubleSlab"] = "minecraft:pale_oak_double_slab";
  MinecraftBlockTypes2["PaleOakFence"] = "minecraft:pale_oak_fence";
  MinecraftBlockTypes2["PaleOakFenceGate"] = "minecraft:pale_oak_fence_gate";
  MinecraftBlockTypes2["PaleOakHangingSign"] = "minecraft:pale_oak_hanging_sign";
  MinecraftBlockTypes2["PaleOakLeaves"] = "minecraft:pale_oak_leaves";
  MinecraftBlockTypes2["PaleOakLog"] = "minecraft:pale_oak_log";
  MinecraftBlockTypes2["PaleOakPlanks"] = "minecraft:pale_oak_planks";
  MinecraftBlockTypes2["PaleOakPressurePlate"] = "minecraft:pale_oak_pressure_plate";
  MinecraftBlockTypes2["PaleOakSapling"] = "minecraft:pale_oak_sapling";
  MinecraftBlockTypes2["PaleOakShelf"] = "minecraft:pale_oak_shelf";
  MinecraftBlockTypes2["PaleOakSlab"] = "minecraft:pale_oak_slab";
  MinecraftBlockTypes2["PaleOakStairs"] = "minecraft:pale_oak_stairs";
  MinecraftBlockTypes2["PaleOakStandingSign"] = "minecraft:pale_oak_standing_sign";
  MinecraftBlockTypes2["PaleOakTrapdoor"] = "minecraft:pale_oak_trapdoor";
  MinecraftBlockTypes2["PaleOakWallSign"] = "minecraft:pale_oak_wall_sign";
  MinecraftBlockTypes2["PaleOakWood"] = "minecraft:pale_oak_wood";
  MinecraftBlockTypes2["PearlescentFroglight"] = "minecraft:pearlescent_froglight";
  MinecraftBlockTypes2["Peony"] = "minecraft:peony";
  MinecraftBlockTypes2["PetrifiedOakDoubleSlab"] = "minecraft:petrified_oak_double_slab";
  MinecraftBlockTypes2["PetrifiedOakSlab"] = "minecraft:petrified_oak_slab";
  MinecraftBlockTypes2["PiglinHead"] = "minecraft:piglin_head";
  MinecraftBlockTypes2["PinkCandle"] = "minecraft:pink_candle";
  MinecraftBlockTypes2["PinkCandleCake"] = "minecraft:pink_candle_cake";
  MinecraftBlockTypes2["PinkCarpet"] = "minecraft:pink_carpet";
  MinecraftBlockTypes2["PinkConcrete"] = "minecraft:pink_concrete";
  MinecraftBlockTypes2["PinkConcreteDoubleSlab"] = "minecraft:pink_concrete_double_slab";
  MinecraftBlockTypes2["PinkConcretePowder"] = "minecraft:pink_concrete_powder";
  MinecraftBlockTypes2["PinkConcreteSlab"] = "minecraft:pink_concrete_slab";
  MinecraftBlockTypes2["PinkConcreteStairs"] = "minecraft:pink_concrete_stairs";
  MinecraftBlockTypes2["PinkGlazedTerracotta"] = "minecraft:pink_glazed_terracotta";
  MinecraftBlockTypes2["PinkPetals"] = "minecraft:pink_petals";
  MinecraftBlockTypes2["PinkShulkerBox"] = "minecraft:pink_shulker_box";
  MinecraftBlockTypes2["PinkStainedGlass"] = "minecraft:pink_stained_glass";
  MinecraftBlockTypes2["PinkStainedGlassPane"] = "minecraft:pink_stained_glass_pane";
  MinecraftBlockTypes2["PinkTerracotta"] = "minecraft:pink_terracotta";
  MinecraftBlockTypes2["PinkTulip"] = "minecraft:pink_tulip";
  MinecraftBlockTypes2["PinkWool"] = "minecraft:pink_wool";
  MinecraftBlockTypes2["PinkWoolDoubleSlab"] = "minecraft:pink_wool_double_slab";
  MinecraftBlockTypes2["PinkWoolSlab"] = "minecraft:pink_wool_slab";
  MinecraftBlockTypes2["PinkWoolStairs"] = "minecraft:pink_wool_stairs";
  MinecraftBlockTypes2["Piston"] = "minecraft:piston";
  MinecraftBlockTypes2["PistonArmCollision"] = "minecraft:piston_arm_collision";
  MinecraftBlockTypes2["PitcherCrop"] = "minecraft:pitcher_crop";
  MinecraftBlockTypes2["PitcherPlant"] = "minecraft:pitcher_plant";
  MinecraftBlockTypes2["PlayerHead"] = "minecraft:player_head";
  MinecraftBlockTypes2["Podzol"] = "minecraft:podzol";
  MinecraftBlockTypes2["PointedDripstone"] = "minecraft:pointed_dripstone";
  MinecraftBlockTypes2["PolishedAndesite"] = "minecraft:polished_andesite";
  MinecraftBlockTypes2["PolishedAndesiteDoubleSlab"] = "minecraft:polished_andesite_double_slab";
  MinecraftBlockTypes2["PolishedAndesiteSlab"] = "minecraft:polished_andesite_slab";
  MinecraftBlockTypes2["PolishedAndesiteStairs"] = "minecraft:polished_andesite_stairs";
  MinecraftBlockTypes2["PolishedBasalt"] = "minecraft:polished_basalt";
  MinecraftBlockTypes2["PolishedBlackstone"] = "minecraft:polished_blackstone";
  MinecraftBlockTypes2["PolishedBlackstoneBrickDoubleSlab"] = "minecraft:polished_blackstone_brick_double_slab";
  MinecraftBlockTypes2["PolishedBlackstoneBrickSlab"] = "minecraft:polished_blackstone_brick_slab";
  MinecraftBlockTypes2["PolishedBlackstoneBrickStairs"] = "minecraft:polished_blackstone_brick_stairs";
  MinecraftBlockTypes2["PolishedBlackstoneBrickWall"] = "minecraft:polished_blackstone_brick_wall";
  MinecraftBlockTypes2["PolishedBlackstoneBricks"] = "minecraft:polished_blackstone_bricks";
  MinecraftBlockTypes2["PolishedBlackstoneButton"] = "minecraft:polished_blackstone_button";
  MinecraftBlockTypes2["PolishedBlackstoneDoubleSlab"] = "minecraft:polished_blackstone_double_slab";
  MinecraftBlockTypes2["PolishedBlackstonePressurePlate"] = "minecraft:polished_blackstone_pressure_plate";
  MinecraftBlockTypes2["PolishedBlackstoneSlab"] = "minecraft:polished_blackstone_slab";
  MinecraftBlockTypes2["PolishedBlackstoneStairs"] = "minecraft:polished_blackstone_stairs";
  MinecraftBlockTypes2["PolishedBlackstoneWall"] = "minecraft:polished_blackstone_wall";
  MinecraftBlockTypes2["PolishedCalcite"] = "minecraft:polished_calcite";
  MinecraftBlockTypes2["PolishedCalciteBrickDoubleSlab"] = "minecraft:polished_calcite_brick_double_slab";
  MinecraftBlockTypes2["PolishedCalciteBrickSlab"] = "minecraft:polished_calcite_brick_slab";
  MinecraftBlockTypes2["PolishedCalciteBrickStairs"] = "minecraft:polished_calcite_brick_stairs";
  MinecraftBlockTypes2["PolishedCalciteBrickWall"] = "minecraft:polished_calcite_brick_wall";
  MinecraftBlockTypes2["PolishedCalciteBricks"] = "minecraft:polished_calcite_bricks";
  MinecraftBlockTypes2["PolishedCalciteDoubleSlab"] = "minecraft:polished_calcite_double_slab";
  MinecraftBlockTypes2["PolishedCalciteSlab"] = "minecraft:polished_calcite_slab";
  MinecraftBlockTypes2["PolishedCalciteStairs"] = "minecraft:polished_calcite_stairs";
  MinecraftBlockTypes2["PolishedCalciteWall"] = "minecraft:polished_calcite_wall";
  MinecraftBlockTypes2["PolishedCinnabar"] = "minecraft:polished_cinnabar";
  MinecraftBlockTypes2["PolishedCinnabarDoubleSlab"] = "minecraft:polished_cinnabar_double_slab";
  MinecraftBlockTypes2["PolishedCinnabarSlab"] = "minecraft:polished_cinnabar_slab";
  MinecraftBlockTypes2["PolishedCinnabarStairs"] = "minecraft:polished_cinnabar_stairs";
  MinecraftBlockTypes2["PolishedCinnabarWall"] = "minecraft:polished_cinnabar_wall";
  MinecraftBlockTypes2["PolishedDeepslate"] = "minecraft:polished_deepslate";
  MinecraftBlockTypes2["PolishedDeepslateDoubleSlab"] = "minecraft:polished_deepslate_double_slab";
  MinecraftBlockTypes2["PolishedDeepslateSlab"] = "minecraft:polished_deepslate_slab";
  MinecraftBlockTypes2["PolishedDeepslateStairs"] = "minecraft:polished_deepslate_stairs";
  MinecraftBlockTypes2["PolishedDeepslateWall"] = "minecraft:polished_deepslate_wall";
  MinecraftBlockTypes2["PolishedDiorite"] = "minecraft:polished_diorite";
  MinecraftBlockTypes2["PolishedDioriteDoubleSlab"] = "minecraft:polished_diorite_double_slab";
  MinecraftBlockTypes2["PolishedDioriteSlab"] = "minecraft:polished_diorite_slab";
  MinecraftBlockTypes2["PolishedDioriteStairs"] = "minecraft:polished_diorite_stairs";
  MinecraftBlockTypes2["PolishedGranite"] = "minecraft:polished_granite";
  MinecraftBlockTypes2["PolishedGraniteDoubleSlab"] = "minecraft:polished_granite_double_slab";
  MinecraftBlockTypes2["PolishedGraniteSlab"] = "minecraft:polished_granite_slab";
  MinecraftBlockTypes2["PolishedGraniteStairs"] = "minecraft:polished_granite_stairs";
  MinecraftBlockTypes2["PolishedSulfur"] = "minecraft:polished_sulfur";
  MinecraftBlockTypes2["PolishedSulfurDoubleSlab"] = "minecraft:polished_sulfur_double_slab";
  MinecraftBlockTypes2["PolishedSulfurSlab"] = "minecraft:polished_sulfur_slab";
  MinecraftBlockTypes2["PolishedSulfurStairs"] = "minecraft:polished_sulfur_stairs";
  MinecraftBlockTypes2["PolishedSulfurWall"] = "minecraft:polished_sulfur_wall";
  MinecraftBlockTypes2["PolishedTuff"] = "minecraft:polished_tuff";
  MinecraftBlockTypes2["PolishedTuffDoubleSlab"] = "minecraft:polished_tuff_double_slab";
  MinecraftBlockTypes2["PolishedTuffSlab"] = "minecraft:polished_tuff_slab";
  MinecraftBlockTypes2["PolishedTuffStairs"] = "minecraft:polished_tuff_stairs";
  MinecraftBlockTypes2["PolishedTuffWall"] = "minecraft:polished_tuff_wall";
  MinecraftBlockTypes2["PoplarButton"] = "minecraft:poplar_button";
  MinecraftBlockTypes2["PoplarDoor"] = "minecraft:poplar_door";
  MinecraftBlockTypes2["PoplarDoubleSlab"] = "minecraft:poplar_double_slab";
  MinecraftBlockTypes2["PoplarFence"] = "minecraft:poplar_fence";
  MinecraftBlockTypes2["PoplarFenceGate"] = "minecraft:poplar_fence_gate";
  MinecraftBlockTypes2["PoplarHangingSign"] = "minecraft:poplar_hanging_sign";
  MinecraftBlockTypes2["PoplarLog"] = "minecraft:poplar_log";
  MinecraftBlockTypes2["PoplarPlanks"] = "minecraft:poplar_planks";
  MinecraftBlockTypes2["PoplarPressurePlate"] = "minecraft:poplar_pressure_plate";
  MinecraftBlockTypes2["PoplarSapling"] = "minecraft:poplar_sapling";
  MinecraftBlockTypes2["PoplarShelf"] = "minecraft:poplar_shelf";
  MinecraftBlockTypes2["PoplarSlab"] = "minecraft:poplar_slab";
  MinecraftBlockTypes2["PoplarStairs"] = "minecraft:poplar_stairs";
  MinecraftBlockTypes2["PoplarStandingSign"] = "minecraft:poplar_standing_sign";
  MinecraftBlockTypes2["PoplarTrapdoor"] = "minecraft:poplar_trapdoor";
  MinecraftBlockTypes2["PoplarWallSign"] = "minecraft:poplar_wall_sign";
  MinecraftBlockTypes2["PoplarWood"] = "minecraft:poplar_wood";
  MinecraftBlockTypes2["Poppy"] = "minecraft:poppy";
  MinecraftBlockTypes2["Portal"] = "minecraft:portal";
  MinecraftBlockTypes2["Potatoes"] = "minecraft:potatoes";
  MinecraftBlockTypes2["PotentSulfur"] = "minecraft:potent_sulfur";
  MinecraftBlockTypes2["PowderSnow"] = "minecraft:powder_snow";
  MinecraftBlockTypes2["PoweredComparator"] = "minecraft:powered_comparator";
  MinecraftBlockTypes2["PoweredRepeater"] = "minecraft:powered_repeater";
  MinecraftBlockTypes2["Prismarine"] = "minecraft:prismarine";
  MinecraftBlockTypes2["PrismarineBrickDoubleSlab"] = "minecraft:prismarine_brick_double_slab";
  MinecraftBlockTypes2["PrismarineBrickSlab"] = "minecraft:prismarine_brick_slab";
  MinecraftBlockTypes2["PrismarineBricks"] = "minecraft:prismarine_bricks";
  MinecraftBlockTypes2["PrismarineBricksStairs"] = "minecraft:prismarine_bricks_stairs";
  MinecraftBlockTypes2["PrismarineDoubleSlab"] = "minecraft:prismarine_double_slab";
  MinecraftBlockTypes2["PrismarineSlab"] = "minecraft:prismarine_slab";
  MinecraftBlockTypes2["PrismarineStairs"] = "minecraft:prismarine_stairs";
  MinecraftBlockTypes2["PrismarineWall"] = "minecraft:prismarine_wall";
  MinecraftBlockTypes2["Pumpkin"] = "minecraft:pumpkin";
  MinecraftBlockTypes2["PumpkinStem"] = "minecraft:pumpkin_stem";
  MinecraftBlockTypes2["PurpleCandle"] = "minecraft:purple_candle";
  MinecraftBlockTypes2["PurpleCandleCake"] = "minecraft:purple_candle_cake";
  MinecraftBlockTypes2["PurpleCarpet"] = "minecraft:purple_carpet";
  MinecraftBlockTypes2["PurpleConcrete"] = "minecraft:purple_concrete";
  MinecraftBlockTypes2["PurpleConcreteDoubleSlab"] = "minecraft:purple_concrete_double_slab";
  MinecraftBlockTypes2["PurpleConcretePowder"] = "minecraft:purple_concrete_powder";
  MinecraftBlockTypes2["PurpleConcreteSlab"] = "minecraft:purple_concrete_slab";
  MinecraftBlockTypes2["PurpleConcreteStairs"] = "minecraft:purple_concrete_stairs";
  MinecraftBlockTypes2["PurpleGlazedTerracotta"] = "minecraft:purple_glazed_terracotta";
  MinecraftBlockTypes2["PurpleShulkerBox"] = "minecraft:purple_shulker_box";
  MinecraftBlockTypes2["PurpleStainedGlass"] = "minecraft:purple_stained_glass";
  MinecraftBlockTypes2["PurpleStainedGlassPane"] = "minecraft:purple_stained_glass_pane";
  MinecraftBlockTypes2["PurpleTerracotta"] = "minecraft:purple_terracotta";
  MinecraftBlockTypes2["PurpleWool"] = "minecraft:purple_wool";
  MinecraftBlockTypes2["PurpleWoolDoubleSlab"] = "minecraft:purple_wool_double_slab";
  MinecraftBlockTypes2["PurpleWoolSlab"] = "minecraft:purple_wool_slab";
  MinecraftBlockTypes2["PurpleWoolStairs"] = "minecraft:purple_wool_stairs";
  MinecraftBlockTypes2["PurpurBlock"] = "minecraft:purpur_block";
  MinecraftBlockTypes2["PurpurDoubleSlab"] = "minecraft:purpur_double_slab";
  MinecraftBlockTypes2["PurpurPillar"] = "minecraft:purpur_pillar";
  MinecraftBlockTypes2["PurpurSlab"] = "minecraft:purpur_slab";
  MinecraftBlockTypes2["PurpurStairs"] = "minecraft:purpur_stairs";
  MinecraftBlockTypes2["QuartzBlock"] = "minecraft:quartz_block";
  MinecraftBlockTypes2["QuartzBricks"] = "minecraft:quartz_bricks";
  MinecraftBlockTypes2["QuartzDoubleSlab"] = "minecraft:quartz_double_slab";
  MinecraftBlockTypes2["QuartzOre"] = "minecraft:quartz_ore";
  MinecraftBlockTypes2["QuartzPillar"] = "minecraft:quartz_pillar";
  MinecraftBlockTypes2["QuartzSlab"] = "minecraft:quartz_slab";
  MinecraftBlockTypes2["QuartzStairs"] = "minecraft:quartz_stairs";
  MinecraftBlockTypes2["Rail"] = "minecraft:rail";
  MinecraftBlockTypes2["RawCopperBlock"] = "minecraft:raw_copper_block";
  MinecraftBlockTypes2["RawGoldBlock"] = "minecraft:raw_gold_block";
  MinecraftBlockTypes2["RawIronBlock"] = "minecraft:raw_iron_block";
  MinecraftBlockTypes2["RedCandle"] = "minecraft:red_candle";
  MinecraftBlockTypes2["RedCandleCake"] = "minecraft:red_candle_cake";
  MinecraftBlockTypes2["RedCarpet"] = "minecraft:red_carpet";
  MinecraftBlockTypes2["RedConcrete"] = "minecraft:red_concrete";
  MinecraftBlockTypes2["RedConcreteDoubleSlab"] = "minecraft:red_concrete_double_slab";
  MinecraftBlockTypes2["RedConcretePowder"] = "minecraft:red_concrete_powder";
  MinecraftBlockTypes2["RedConcreteSlab"] = "minecraft:red_concrete_slab";
  MinecraftBlockTypes2["RedConcreteStairs"] = "minecraft:red_concrete_stairs";
  MinecraftBlockTypes2["RedGlazedTerracotta"] = "minecraft:red_glazed_terracotta";
  MinecraftBlockTypes2["RedMushroom"] = "minecraft:red_mushroom";
  MinecraftBlockTypes2["RedMushroomBlock"] = "minecraft:red_mushroom_block";
  MinecraftBlockTypes2["RedNetherBrick"] = "minecraft:red_nether_brick";
  MinecraftBlockTypes2["RedNetherBrickDoubleSlab"] = "minecraft:red_nether_brick_double_slab";
  MinecraftBlockTypes2["RedNetherBrickSlab"] = "minecraft:red_nether_brick_slab";
  MinecraftBlockTypes2["RedNetherBrickStairs"] = "minecraft:red_nether_brick_stairs";
  MinecraftBlockTypes2["RedNetherBrickWall"] = "minecraft:red_nether_brick_wall";
  MinecraftBlockTypes2["RedPoplarLeaves"] = "minecraft:red_poplar_leaves";
  MinecraftBlockTypes2["RedSand"] = "minecraft:red_sand";
  MinecraftBlockTypes2["RedSandstone"] = "minecraft:red_sandstone";
  MinecraftBlockTypes2["RedSandstoneDoubleSlab"] = "minecraft:red_sandstone_double_slab";
  MinecraftBlockTypes2["RedSandstoneSlab"] = "minecraft:red_sandstone_slab";
  MinecraftBlockTypes2["RedSandstoneStairs"] = "minecraft:red_sandstone_stairs";
  MinecraftBlockTypes2["RedSandstoneWall"] = "minecraft:red_sandstone_wall";
  MinecraftBlockTypes2["RedShrub"] = "minecraft:red_shrub";
  MinecraftBlockTypes2["RedShulkerBox"] = "minecraft:red_shulker_box";
  MinecraftBlockTypes2["RedStainedGlass"] = "minecraft:red_stained_glass";
  MinecraftBlockTypes2["RedStainedGlassPane"] = "minecraft:red_stained_glass_pane";
  MinecraftBlockTypes2["RedTerracotta"] = "minecraft:red_terracotta";
  MinecraftBlockTypes2["RedTulip"] = "minecraft:red_tulip";
  MinecraftBlockTypes2["RedWool"] = "minecraft:red_wool";
  MinecraftBlockTypes2["RedWoolDoubleSlab"] = "minecraft:red_wool_double_slab";
  MinecraftBlockTypes2["RedWoolSlab"] = "minecraft:red_wool_slab";
  MinecraftBlockTypes2["RedWoolStairs"] = "minecraft:red_wool_stairs";
  MinecraftBlockTypes2["RedstoneBlock"] = "minecraft:redstone_block";
  MinecraftBlockTypes2["RedstoneLamp"] = "minecraft:redstone_lamp";
  MinecraftBlockTypes2["RedstoneOre"] = "minecraft:redstone_ore";
  MinecraftBlockTypes2["RedstoneTorch"] = "minecraft:redstone_torch";
  MinecraftBlockTypes2["RedstoneWire"] = "minecraft:redstone_wire";
  MinecraftBlockTypes2["Reeds"] = "minecraft:reeds";
  MinecraftBlockTypes2["ReinforcedDeepslate"] = "minecraft:reinforced_deepslate";
  MinecraftBlockTypes2["RepeatingCommandBlock"] = "minecraft:repeating_command_block";
  MinecraftBlockTypes2["ResinBlock"] = "minecraft:resin_block";
  MinecraftBlockTypes2["ResinBrickDoubleSlab"] = "minecraft:resin_brick_double_slab";
  MinecraftBlockTypes2["ResinBrickSlab"] = "minecraft:resin_brick_slab";
  MinecraftBlockTypes2["ResinBrickStairs"] = "minecraft:resin_brick_stairs";
  MinecraftBlockTypes2["ResinBrickWall"] = "minecraft:resin_brick_wall";
  MinecraftBlockTypes2["ResinBricks"] = "minecraft:resin_bricks";
  MinecraftBlockTypes2["ResinClump"] = "minecraft:resin_clump";
  MinecraftBlockTypes2["RespawnAnchor"] = "minecraft:respawn_anchor";
  MinecraftBlockTypes2["RoseBush"] = "minecraft:rose_bush";
  MinecraftBlockTypes2["Sand"] = "minecraft:sand";
  MinecraftBlockTypes2["Sandstone"] = "minecraft:sandstone";
  MinecraftBlockTypes2["SandstoneDoubleSlab"] = "minecraft:sandstone_double_slab";
  MinecraftBlockTypes2["SandstoneSlab"] = "minecraft:sandstone_slab";
  MinecraftBlockTypes2["SandstoneStairs"] = "minecraft:sandstone_stairs";
  MinecraftBlockTypes2["SandstoneWall"] = "minecraft:sandstone_wall";
  MinecraftBlockTypes2["Scaffolding"] = "minecraft:scaffolding";
  MinecraftBlockTypes2["Sculk"] = "minecraft:sculk";
  MinecraftBlockTypes2["SculkCatalyst"] = "minecraft:sculk_catalyst";
  MinecraftBlockTypes2["SculkSensor"] = "minecraft:sculk_sensor";
  MinecraftBlockTypes2["SculkShrieker"] = "minecraft:sculk_shrieker";
  MinecraftBlockTypes2["SculkVein"] = "minecraft:sculk_vein";
  MinecraftBlockTypes2["SeaLantern"] = "minecraft:sea_lantern";
  MinecraftBlockTypes2["SeaPickle"] = "minecraft:sea_pickle";
  MinecraftBlockTypes2["Seagrass"] = "minecraft:seagrass";
  MinecraftBlockTypes2["ShelfMushroom"] = "minecraft:shelf_mushroom";
  MinecraftBlockTypes2["ShortDryGrass"] = "minecraft:short_dry_grass";
  MinecraftBlockTypes2["ShortGrass"] = "minecraft:short_grass";
  MinecraftBlockTypes2["Shroomlight"] = "minecraft:shroomlight";
  MinecraftBlockTypes2["SilverGlazedTerracotta"] = "minecraft:silver_glazed_terracotta";
  MinecraftBlockTypes2["SkeletonSkull"] = "minecraft:skeleton_skull";
  MinecraftBlockTypes2["Slime"] = "minecraft:slime";
  MinecraftBlockTypes2["SmallAmethystBud"] = "minecraft:small_amethyst_bud";
  MinecraftBlockTypes2["SmallDripleafBlock"] = "minecraft:small_dripleaf_block";
  MinecraftBlockTypes2["SmithingTable"] = "minecraft:smithing_table";
  MinecraftBlockTypes2["Smoker"] = "minecraft:smoker";
  MinecraftBlockTypes2["SmoothBasalt"] = "minecraft:smooth_basalt";
  MinecraftBlockTypes2["SmoothQuartz"] = "minecraft:smooth_quartz";
  MinecraftBlockTypes2["SmoothQuartzDoubleSlab"] = "minecraft:smooth_quartz_double_slab";
  MinecraftBlockTypes2["SmoothQuartzSlab"] = "minecraft:smooth_quartz_slab";
  MinecraftBlockTypes2["SmoothQuartzStairs"] = "minecraft:smooth_quartz_stairs";
  MinecraftBlockTypes2["SmoothRedSandstone"] = "minecraft:smooth_red_sandstone";
  MinecraftBlockTypes2["SmoothRedSandstoneDoubleSlab"] = "minecraft:smooth_red_sandstone_double_slab";
  MinecraftBlockTypes2["SmoothRedSandstoneSlab"] = "minecraft:smooth_red_sandstone_slab";
  MinecraftBlockTypes2["SmoothRedSandstoneStairs"] = "minecraft:smooth_red_sandstone_stairs";
  MinecraftBlockTypes2["SmoothSandstone"] = "minecraft:smooth_sandstone";
  MinecraftBlockTypes2["SmoothSandstoneDoubleSlab"] = "minecraft:smooth_sandstone_double_slab";
  MinecraftBlockTypes2["SmoothSandstoneSlab"] = "minecraft:smooth_sandstone_slab";
  MinecraftBlockTypes2["SmoothSandstoneStairs"] = "minecraft:smooth_sandstone_stairs";
  MinecraftBlockTypes2["SmoothStone"] = "minecraft:smooth_stone";
  MinecraftBlockTypes2["SmoothStoneDoubleSlab"] = "minecraft:smooth_stone_double_slab";
  MinecraftBlockTypes2["SmoothStoneSlab"] = "minecraft:smooth_stone_slab";
  MinecraftBlockTypes2["SnifferEgg"] = "minecraft:sniffer_egg";
  MinecraftBlockTypes2["Snow"] = "minecraft:snow";
  MinecraftBlockTypes2["SnowBrickDoubleSlab"] = "minecraft:snow_brick_double_slab";
  MinecraftBlockTypes2["SnowBrickSlab"] = "minecraft:snow_brick_slab";
  MinecraftBlockTypes2["SnowBrickStairs"] = "minecraft:snow_brick_stairs";
  MinecraftBlockTypes2["SnowBrickWall"] = "minecraft:snow_brick_wall";
  MinecraftBlockTypes2["SnowBricks"] = "minecraft:snow_bricks";
  MinecraftBlockTypes2["SnowLayer"] = "minecraft:snow_layer";
  MinecraftBlockTypes2["SoulCampfire"] = "minecraft:soul_campfire";
  MinecraftBlockTypes2["SoulFire"] = "minecraft:soul_fire";
  MinecraftBlockTypes2["SoulLantern"] = "minecraft:soul_lantern";
  MinecraftBlockTypes2["SoulSand"] = "minecraft:soul_sand";
  MinecraftBlockTypes2["SoulSoil"] = "minecraft:soul_soil";
  MinecraftBlockTypes2["SoulTorch"] = "minecraft:soul_torch";
  MinecraftBlockTypes2["Sponge"] = "minecraft:sponge";
  MinecraftBlockTypes2["SporeBlossom"] = "minecraft:spore_blossom";
  MinecraftBlockTypes2["SpruceButton"] = "minecraft:spruce_button";
  MinecraftBlockTypes2["SpruceDoor"] = "minecraft:spruce_door";
  MinecraftBlockTypes2["SpruceDoubleSlab"] = "minecraft:spruce_double_slab";
  MinecraftBlockTypes2["SpruceFence"] = "minecraft:spruce_fence";
  MinecraftBlockTypes2["SpruceFenceGate"] = "minecraft:spruce_fence_gate";
  MinecraftBlockTypes2["SpruceHangingSign"] = "minecraft:spruce_hanging_sign";
  MinecraftBlockTypes2["SpruceLeaves"] = "minecraft:spruce_leaves";
  MinecraftBlockTypes2["SpruceLog"] = "minecraft:spruce_log";
  MinecraftBlockTypes2["SprucePlanks"] = "minecraft:spruce_planks";
  MinecraftBlockTypes2["SprucePressurePlate"] = "minecraft:spruce_pressure_plate";
  MinecraftBlockTypes2["SpruceSapling"] = "minecraft:spruce_sapling";
  MinecraftBlockTypes2["SpruceShelf"] = "minecraft:spruce_shelf";
  MinecraftBlockTypes2["SpruceSlab"] = "minecraft:spruce_slab";
  MinecraftBlockTypes2["SpruceStairs"] = "minecraft:spruce_stairs";
  MinecraftBlockTypes2["SpruceStandingSign"] = "minecraft:spruce_standing_sign";
  MinecraftBlockTypes2["SpruceTrapdoor"] = "minecraft:spruce_trapdoor";
  MinecraftBlockTypes2["SpruceWallSign"] = "minecraft:spruce_wall_sign";
  MinecraftBlockTypes2["SpruceWood"] = "minecraft:spruce_wood";
  MinecraftBlockTypes2["StandingBanner"] = "minecraft:standing_banner";
  MinecraftBlockTypes2["StandingSign"] = "minecraft:standing_sign";
  MinecraftBlockTypes2["StickyPiston"] = "minecraft:sticky_piston";
  MinecraftBlockTypes2["StickyPistonArmCollision"] = "minecraft:sticky_piston_arm_collision";
  MinecraftBlockTypes2["Stone"] = "minecraft:stone";
  MinecraftBlockTypes2["StoneBrickDoubleSlab"] = "minecraft:stone_brick_double_slab";
  MinecraftBlockTypes2["StoneBrickSlab"] = "minecraft:stone_brick_slab";
  MinecraftBlockTypes2["StoneBrickStairs"] = "minecraft:stone_brick_stairs";
  MinecraftBlockTypes2["StoneBrickWall"] = "minecraft:stone_brick_wall";
  MinecraftBlockTypes2["StoneBricks"] = "minecraft:stone_bricks";
  MinecraftBlockTypes2["StoneButton"] = "minecraft:stone_button";
  MinecraftBlockTypes2["StonePressurePlate"] = "minecraft:stone_pressure_plate";
  MinecraftBlockTypes2["StoneStairs"] = "minecraft:stone_stairs";
  MinecraftBlockTypes2["StonecutterBlock"] = "minecraft:stonecutter_block";
  MinecraftBlockTypes2["StrawBed"] = "minecraft:straw_bed";
  MinecraftBlockTypes2["StrippedAcaciaLog"] = "minecraft:stripped_acacia_log";
  MinecraftBlockTypes2["StrippedAcaciaWood"] = "minecraft:stripped_acacia_wood";
  MinecraftBlockTypes2["StrippedBambooBlock"] = "minecraft:stripped_bamboo_block";
  MinecraftBlockTypes2["StrippedBirchLog"] = "minecraft:stripped_birch_log";
  MinecraftBlockTypes2["StrippedBirchWood"] = "minecraft:stripped_birch_wood";
  MinecraftBlockTypes2["StrippedCherryLog"] = "minecraft:stripped_cherry_log";
  MinecraftBlockTypes2["StrippedCherryWood"] = "minecraft:stripped_cherry_wood";
  MinecraftBlockTypes2["StrippedCrimsonHyphae"] = "minecraft:stripped_crimson_hyphae";
  MinecraftBlockTypes2["StrippedCrimsonStem"] = "minecraft:stripped_crimson_stem";
  MinecraftBlockTypes2["StrippedDarkOakLog"] = "minecraft:stripped_dark_oak_log";
  MinecraftBlockTypes2["StrippedDarkOakWood"] = "minecraft:stripped_dark_oak_wood";
  MinecraftBlockTypes2["StrippedJungleLog"] = "minecraft:stripped_jungle_log";
  MinecraftBlockTypes2["StrippedJungleWood"] = "minecraft:stripped_jungle_wood";
  MinecraftBlockTypes2["StrippedMangroveLog"] = "minecraft:stripped_mangrove_log";
  MinecraftBlockTypes2["StrippedMangroveWood"] = "minecraft:stripped_mangrove_wood";
  MinecraftBlockTypes2["StrippedOakLog"] = "minecraft:stripped_oak_log";
  MinecraftBlockTypes2["StrippedOakWood"] = "minecraft:stripped_oak_wood";
  MinecraftBlockTypes2["StrippedPaleOakLog"] = "minecraft:stripped_pale_oak_log";
  MinecraftBlockTypes2["StrippedPaleOakWood"] = "minecraft:stripped_pale_oak_wood";
  MinecraftBlockTypes2["StrippedPoplarLog"] = "minecraft:stripped_poplar_log";
  MinecraftBlockTypes2["StrippedPoplarWood"] = "minecraft:stripped_poplar_wood";
  MinecraftBlockTypes2["StrippedSpruceLog"] = "minecraft:stripped_spruce_log";
  MinecraftBlockTypes2["StrippedSpruceWood"] = "minecraft:stripped_spruce_wood";
  MinecraftBlockTypes2["StrippedWarpedHyphae"] = "minecraft:stripped_warped_hyphae";
  MinecraftBlockTypes2["StrippedWarpedStem"] = "minecraft:stripped_warped_stem";
  MinecraftBlockTypes2["StructureBlock"] = "minecraft:structure_block";
  MinecraftBlockTypes2["StructureVoid"] = "minecraft:structure_void";
  MinecraftBlockTypes2["Sulfur"] = "minecraft:sulfur";
  MinecraftBlockTypes2["SulfurBrickDoubleSlab"] = "minecraft:sulfur_brick_double_slab";
  MinecraftBlockTypes2["SulfurBrickSlab"] = "minecraft:sulfur_brick_slab";
  MinecraftBlockTypes2["SulfurBrickStairs"] = "minecraft:sulfur_brick_stairs";
  MinecraftBlockTypes2["SulfurBrickWall"] = "minecraft:sulfur_brick_wall";
  MinecraftBlockTypes2["SulfurBricks"] = "minecraft:sulfur_bricks";
  MinecraftBlockTypes2["SulfurDoubleSlab"] = "minecraft:sulfur_double_slab";
  MinecraftBlockTypes2["SulfurSlab"] = "minecraft:sulfur_slab";
  MinecraftBlockTypes2["SulfurSpike"] = "minecraft:sulfur_spike";
  MinecraftBlockTypes2["SulfurStairs"] = "minecraft:sulfur_stairs";
  MinecraftBlockTypes2["SulfurWall"] = "minecraft:sulfur_wall";
  MinecraftBlockTypes2["Sunflower"] = "minecraft:sunflower";
  MinecraftBlockTypes2["SuspiciousGravel"] = "minecraft:suspicious_gravel";
  MinecraftBlockTypes2["SuspiciousSand"] = "minecraft:suspicious_sand";
  MinecraftBlockTypes2["SweetBerryBush"] = "minecraft:sweet_berry_bush";
  MinecraftBlockTypes2["TallDryGrass"] = "minecraft:tall_dry_grass";
  MinecraftBlockTypes2["TallGrass"] = "minecraft:tall_grass";
  MinecraftBlockTypes2["Target"] = "minecraft:target";
  MinecraftBlockTypes2["TintedGlass"] = "minecraft:tinted_glass";
  MinecraftBlockTypes2["Tnt"] = "minecraft:tnt";
  MinecraftBlockTypes2["Torch"] = "minecraft:torch";
  MinecraftBlockTypes2["Torchflower"] = "minecraft:torchflower";
  MinecraftBlockTypes2["TorchflowerCrop"] = "minecraft:torchflower_crop";
  MinecraftBlockTypes2["Trapdoor"] = "minecraft:trapdoor";
  MinecraftBlockTypes2["TrappedChest"] = "minecraft:trapped_chest";
  MinecraftBlockTypes2["TrialSpawner"] = "minecraft:trial_spawner";
  MinecraftBlockTypes2["TripWire"] = "minecraft:trip_wire";
  MinecraftBlockTypes2["TripwireHook"] = "minecraft:tripwire_hook";
  MinecraftBlockTypes2["TubeCoral"] = "minecraft:tube_coral";
  MinecraftBlockTypes2["TubeCoralBlock"] = "minecraft:tube_coral_block";
  MinecraftBlockTypes2["TubeCoralFan"] = "minecraft:tube_coral_fan";
  MinecraftBlockTypes2["TubeCoralWallFan"] = "minecraft:tube_coral_wall_fan";
  MinecraftBlockTypes2["Tuff"] = "minecraft:tuff";
  MinecraftBlockTypes2["TuffBrickDoubleSlab"] = "minecraft:tuff_brick_double_slab";
  MinecraftBlockTypes2["TuffBrickSlab"] = "minecraft:tuff_brick_slab";
  MinecraftBlockTypes2["TuffBrickStairs"] = "minecraft:tuff_brick_stairs";
  MinecraftBlockTypes2["TuffBrickWall"] = "minecraft:tuff_brick_wall";
  MinecraftBlockTypes2["TuffBricks"] = "minecraft:tuff_bricks";
  MinecraftBlockTypes2["TuffDoubleSlab"] = "minecraft:tuff_double_slab";
  MinecraftBlockTypes2["TuffSlab"] = "minecraft:tuff_slab";
  MinecraftBlockTypes2["TuffStairs"] = "minecraft:tuff_stairs";
  MinecraftBlockTypes2["TuffWall"] = "minecraft:tuff_wall";
  MinecraftBlockTypes2["TurtleEgg"] = "minecraft:turtle_egg";
  MinecraftBlockTypes2["TwistingVines"] = "minecraft:twisting_vines";
  MinecraftBlockTypes2["UnderwaterTnt"] = "minecraft:underwater_tnt";
  MinecraftBlockTypes2["UnderwaterTorch"] = "minecraft:underwater_torch";
  MinecraftBlockTypes2["UndyedShulkerBox"] = "minecraft:undyed_shulker_box";
  MinecraftBlockTypes2["Unknown"] = "minecraft:unknown";
  MinecraftBlockTypes2["UnlitRedstoneTorch"] = "minecraft:unlit_redstone_torch";
  MinecraftBlockTypes2["UnpoweredComparator"] = "minecraft:unpowered_comparator";
  MinecraftBlockTypes2["UnpoweredRepeater"] = "minecraft:unpowered_repeater";
  MinecraftBlockTypes2["Vault"] = "minecraft:vault";
  MinecraftBlockTypes2["VerdantFroglight"] = "minecraft:verdant_froglight";
  MinecraftBlockTypes2["Vine"] = "minecraft:vine";
  MinecraftBlockTypes2["WallBanner"] = "minecraft:wall_banner";
  MinecraftBlockTypes2["WallSign"] = "minecraft:wall_sign";
  MinecraftBlockTypes2["WarpedButton"] = "minecraft:warped_button";
  MinecraftBlockTypes2["WarpedDoor"] = "minecraft:warped_door";
  MinecraftBlockTypes2["WarpedDoubleSlab"] = "minecraft:warped_double_slab";
  MinecraftBlockTypes2["WarpedFence"] = "minecraft:warped_fence";
  MinecraftBlockTypes2["WarpedFenceGate"] = "minecraft:warped_fence_gate";
  MinecraftBlockTypes2["WarpedFungus"] = "minecraft:warped_fungus";
  MinecraftBlockTypes2["WarpedHangingSign"] = "minecraft:warped_hanging_sign";
  MinecraftBlockTypes2["WarpedHyphae"] = "minecraft:warped_hyphae";
  MinecraftBlockTypes2["WarpedNylium"] = "minecraft:warped_nylium";
  MinecraftBlockTypes2["WarpedPlanks"] = "minecraft:warped_planks";
  MinecraftBlockTypes2["WarpedPressurePlate"] = "minecraft:warped_pressure_plate";
  MinecraftBlockTypes2["WarpedRoots"] = "minecraft:warped_roots";
  MinecraftBlockTypes2["WarpedShelf"] = "minecraft:warped_shelf";
  MinecraftBlockTypes2["WarpedSlab"] = "minecraft:warped_slab";
  MinecraftBlockTypes2["WarpedStairs"] = "minecraft:warped_stairs";
  MinecraftBlockTypes2["WarpedStandingSign"] = "minecraft:warped_standing_sign";
  MinecraftBlockTypes2["WarpedStem"] = "minecraft:warped_stem";
  MinecraftBlockTypes2["WarpedTrapdoor"] = "minecraft:warped_trapdoor";
  MinecraftBlockTypes2["WarpedWallSign"] = "minecraft:warped_wall_sign";
  MinecraftBlockTypes2["WarpedWartBlock"] = "minecraft:warped_wart_block";
  MinecraftBlockTypes2["Water"] = "minecraft:water";
  MinecraftBlockTypes2["Waterlily"] = "minecraft:waterlily";
  MinecraftBlockTypes2["WaxedChiseledCopper"] = "minecraft:waxed_chiseled_copper";
  MinecraftBlockTypes2["WaxedCopper"] = "minecraft:waxed_copper";
  MinecraftBlockTypes2["WaxedCopperBars"] = "minecraft:waxed_copper_bars";
  MinecraftBlockTypes2["WaxedCopperBulb"] = "minecraft:waxed_copper_bulb";
  MinecraftBlockTypes2["WaxedCopperChain"] = "minecraft:waxed_copper_chain";
  MinecraftBlockTypes2["WaxedCopperChest"] = "minecraft:waxed_copper_chest";
  MinecraftBlockTypes2["WaxedCopperDoor"] = "minecraft:waxed_copper_door";
  MinecraftBlockTypes2["WaxedCopperGolemStatue"] = "minecraft:waxed_copper_golem_statue";
  MinecraftBlockTypes2["WaxedCopperGrate"] = "minecraft:waxed_copper_grate";
  MinecraftBlockTypes2["WaxedCopperLantern"] = "minecraft:waxed_copper_lantern";
  MinecraftBlockTypes2["WaxedCopperTrapdoor"] = "minecraft:waxed_copper_trapdoor";
  MinecraftBlockTypes2["WaxedCutCopper"] = "minecraft:waxed_cut_copper";
  MinecraftBlockTypes2["WaxedCutCopperSlab"] = "minecraft:waxed_cut_copper_slab";
  MinecraftBlockTypes2["WaxedCutCopperStairs"] = "minecraft:waxed_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedDoubleCutCopperSlab"] = "minecraft:waxed_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedExposedChiseledCopper"] = "minecraft:waxed_exposed_chiseled_copper";
  MinecraftBlockTypes2["WaxedExposedCopper"] = "minecraft:waxed_exposed_copper";
  MinecraftBlockTypes2["WaxedExposedCopperBars"] = "minecraft:waxed_exposed_copper_bars";
  MinecraftBlockTypes2["WaxedExposedCopperBulb"] = "minecraft:waxed_exposed_copper_bulb";
  MinecraftBlockTypes2["WaxedExposedCopperChain"] = "minecraft:waxed_exposed_copper_chain";
  MinecraftBlockTypes2["WaxedExposedCopperChest"] = "minecraft:waxed_exposed_copper_chest";
  MinecraftBlockTypes2["WaxedExposedCopperDoor"] = "minecraft:waxed_exposed_copper_door";
  MinecraftBlockTypes2["WaxedExposedCopperGolemStatue"] = "minecraft:waxed_exposed_copper_golem_statue";
  MinecraftBlockTypes2["WaxedExposedCopperGrate"] = "minecraft:waxed_exposed_copper_grate";
  MinecraftBlockTypes2["WaxedExposedCopperLantern"] = "minecraft:waxed_exposed_copper_lantern";
  MinecraftBlockTypes2["WaxedExposedCopperTrapdoor"] = "minecraft:waxed_exposed_copper_trapdoor";
  MinecraftBlockTypes2["WaxedExposedCutCopper"] = "minecraft:waxed_exposed_cut_copper";
  MinecraftBlockTypes2["WaxedExposedCutCopperSlab"] = "minecraft:waxed_exposed_cut_copper_slab";
  MinecraftBlockTypes2["WaxedExposedCutCopperStairs"] = "minecraft:waxed_exposed_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedExposedDoubleCutCopperSlab"] = "minecraft:waxed_exposed_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedExposedLightningRod"] = "minecraft:waxed_exposed_lightning_rod";
  MinecraftBlockTypes2["WaxedLightningRod"] = "minecraft:waxed_lightning_rod";
  MinecraftBlockTypes2["WaxedOxidizedChiseledCopper"] = "minecraft:waxed_oxidized_chiseled_copper";
  MinecraftBlockTypes2["WaxedOxidizedCopper"] = "minecraft:waxed_oxidized_copper";
  MinecraftBlockTypes2["WaxedOxidizedCopperBars"] = "minecraft:waxed_oxidized_copper_bars";
  MinecraftBlockTypes2["WaxedOxidizedCopperBulb"] = "minecraft:waxed_oxidized_copper_bulb";
  MinecraftBlockTypes2["WaxedOxidizedCopperChain"] = "minecraft:waxed_oxidized_copper_chain";
  MinecraftBlockTypes2["WaxedOxidizedCopperChest"] = "minecraft:waxed_oxidized_copper_chest";
  MinecraftBlockTypes2["WaxedOxidizedCopperDoor"] = "minecraft:waxed_oxidized_copper_door";
  MinecraftBlockTypes2["WaxedOxidizedCopperGolemStatue"] = "minecraft:waxed_oxidized_copper_golem_statue";
  MinecraftBlockTypes2["WaxedOxidizedCopperGrate"] = "minecraft:waxed_oxidized_copper_grate";
  MinecraftBlockTypes2["WaxedOxidizedCopperLantern"] = "minecraft:waxed_oxidized_copper_lantern";
  MinecraftBlockTypes2["WaxedOxidizedCopperTrapdoor"] = "minecraft:waxed_oxidized_copper_trapdoor";
  MinecraftBlockTypes2["WaxedOxidizedCutCopper"] = "minecraft:waxed_oxidized_cut_copper";
  MinecraftBlockTypes2["WaxedOxidizedCutCopperSlab"] = "minecraft:waxed_oxidized_cut_copper_slab";
  MinecraftBlockTypes2["WaxedOxidizedCutCopperStairs"] = "minecraft:waxed_oxidized_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedOxidizedDoubleCutCopperSlab"] = "minecraft:waxed_oxidized_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedOxidizedLightningRod"] = "minecraft:waxed_oxidized_lightning_rod";
  MinecraftBlockTypes2["WaxedWeatheredChiseledCopper"] = "minecraft:waxed_weathered_chiseled_copper";
  MinecraftBlockTypes2["WaxedWeatheredCopper"] = "minecraft:waxed_weathered_copper";
  MinecraftBlockTypes2["WaxedWeatheredCopperBars"] = "minecraft:waxed_weathered_copper_bars";
  MinecraftBlockTypes2["WaxedWeatheredCopperBulb"] = "minecraft:waxed_weathered_copper_bulb";
  MinecraftBlockTypes2["WaxedWeatheredCopperChain"] = "minecraft:waxed_weathered_copper_chain";
  MinecraftBlockTypes2["WaxedWeatheredCopperChest"] = "minecraft:waxed_weathered_copper_chest";
  MinecraftBlockTypes2["WaxedWeatheredCopperDoor"] = "minecraft:waxed_weathered_copper_door";
  MinecraftBlockTypes2["WaxedWeatheredCopperGolemStatue"] = "minecraft:waxed_weathered_copper_golem_statue";
  MinecraftBlockTypes2["WaxedWeatheredCopperGrate"] = "minecraft:waxed_weathered_copper_grate";
  MinecraftBlockTypes2["WaxedWeatheredCopperLantern"] = "minecraft:waxed_weathered_copper_lantern";
  MinecraftBlockTypes2["WaxedWeatheredCopperTrapdoor"] = "minecraft:waxed_weathered_copper_trapdoor";
  MinecraftBlockTypes2["WaxedWeatheredCutCopper"] = "minecraft:waxed_weathered_cut_copper";
  MinecraftBlockTypes2["WaxedWeatheredCutCopperSlab"] = "minecraft:waxed_weathered_cut_copper_slab";
  MinecraftBlockTypes2["WaxedWeatheredCutCopperStairs"] = "minecraft:waxed_weathered_cut_copper_stairs";
  MinecraftBlockTypes2["WaxedWeatheredDoubleCutCopperSlab"] = "minecraft:waxed_weathered_double_cut_copper_slab";
  MinecraftBlockTypes2["WaxedWeatheredLightningRod"] = "minecraft:waxed_weathered_lightning_rod";
  MinecraftBlockTypes2["WeatheredChiseledCopper"] = "minecraft:weathered_chiseled_copper";
  MinecraftBlockTypes2["WeatheredCopper"] = "minecraft:weathered_copper";
  MinecraftBlockTypes2["WeatheredCopperBars"] = "minecraft:weathered_copper_bars";
  MinecraftBlockTypes2["WeatheredCopperBulb"] = "minecraft:weathered_copper_bulb";
  MinecraftBlockTypes2["WeatheredCopperChain"] = "minecraft:weathered_copper_chain";
  MinecraftBlockTypes2["WeatheredCopperChest"] = "minecraft:weathered_copper_chest";
  MinecraftBlockTypes2["WeatheredCopperDoor"] = "minecraft:weathered_copper_door";
  MinecraftBlockTypes2["WeatheredCopperGolemStatue"] = "minecraft:weathered_copper_golem_statue";
  MinecraftBlockTypes2["WeatheredCopperGrate"] = "minecraft:weathered_copper_grate";
  MinecraftBlockTypes2["WeatheredCopperLantern"] = "minecraft:weathered_copper_lantern";
  MinecraftBlockTypes2["WeatheredCopperTrapdoor"] = "minecraft:weathered_copper_trapdoor";
  MinecraftBlockTypes2["WeatheredCutCopper"] = "minecraft:weathered_cut_copper";
  MinecraftBlockTypes2["WeatheredCutCopperSlab"] = "minecraft:weathered_cut_copper_slab";
  MinecraftBlockTypes2["WeatheredCutCopperStairs"] = "minecraft:weathered_cut_copper_stairs";
  MinecraftBlockTypes2["WeatheredDoubleCutCopperSlab"] = "minecraft:weathered_double_cut_copper_slab";
  MinecraftBlockTypes2["WeatheredLightningRod"] = "minecraft:weathered_lightning_rod";
  MinecraftBlockTypes2["Web"] = "minecraft:web";
  MinecraftBlockTypes2["WeepingVines"] = "minecraft:weeping_vines";
  MinecraftBlockTypes2["WetSponge"] = "minecraft:wet_sponge";
  MinecraftBlockTypes2["Wheat"] = "minecraft:wheat";
  MinecraftBlockTypes2["WhiteCandle"] = "minecraft:white_candle";
  MinecraftBlockTypes2["WhiteCandleCake"] = "minecraft:white_candle_cake";
  MinecraftBlockTypes2["WhiteCarpet"] = "minecraft:white_carpet";
  MinecraftBlockTypes2["WhiteConcrete"] = "minecraft:white_concrete";
  MinecraftBlockTypes2["WhiteConcreteDoubleSlab"] = "minecraft:white_concrete_double_slab";
  MinecraftBlockTypes2["WhiteConcretePowder"] = "minecraft:white_concrete_powder";
  MinecraftBlockTypes2["WhiteConcreteSlab"] = "minecraft:white_concrete_slab";
  MinecraftBlockTypes2["WhiteConcreteStairs"] = "minecraft:white_concrete_stairs";
  MinecraftBlockTypes2["WhiteGlazedTerracotta"] = "minecraft:white_glazed_terracotta";
  MinecraftBlockTypes2["WhiteShulkerBox"] = "minecraft:white_shulker_box";
  MinecraftBlockTypes2["WhiteStainedGlass"] = "minecraft:white_stained_glass";
  MinecraftBlockTypes2["WhiteStainedGlassPane"] = "minecraft:white_stained_glass_pane";
  MinecraftBlockTypes2["WhiteTerracotta"] = "minecraft:white_terracotta";
  MinecraftBlockTypes2["WhiteTulip"] = "minecraft:white_tulip";
  MinecraftBlockTypes2["WhiteWool"] = "minecraft:white_wool";
  MinecraftBlockTypes2["WhiteWoolDoubleSlab"] = "minecraft:white_wool_double_slab";
  MinecraftBlockTypes2["WhiteWoolSlab"] = "minecraft:white_wool_slab";
  MinecraftBlockTypes2["WhiteWoolStairs"] = "minecraft:white_wool_stairs";
  MinecraftBlockTypes2["Wildflowers"] = "minecraft:wildflowers";
  MinecraftBlockTypes2["WitherRose"] = "minecraft:wither_rose";
  MinecraftBlockTypes2["WitherSkeletonSkull"] = "minecraft:wither_skeleton_skull";
  MinecraftBlockTypes2["WoodenButton"] = "minecraft:wooden_button";
  MinecraftBlockTypes2["WoodenDoor"] = "minecraft:wooden_door";
  MinecraftBlockTypes2["WoodenPressurePlate"] = "minecraft:wooden_pressure_plate";
  MinecraftBlockTypes2["YellowCandle"] = "minecraft:yellow_candle";
  MinecraftBlockTypes2["YellowCandleCake"] = "minecraft:yellow_candle_cake";
  MinecraftBlockTypes2["YellowCarpet"] = "minecraft:yellow_carpet";
  MinecraftBlockTypes2["YellowConcrete"] = "minecraft:yellow_concrete";
  MinecraftBlockTypes2["YellowConcreteDoubleSlab"] = "minecraft:yellow_concrete_double_slab";
  MinecraftBlockTypes2["YellowConcretePowder"] = "minecraft:yellow_concrete_powder";
  MinecraftBlockTypes2["YellowConcreteSlab"] = "minecraft:yellow_concrete_slab";
  MinecraftBlockTypes2["YellowConcreteStairs"] = "minecraft:yellow_concrete_stairs";
  MinecraftBlockTypes2["YellowGlazedTerracotta"] = "minecraft:yellow_glazed_terracotta";
  MinecraftBlockTypes2["YellowPoplarLeaves"] = "minecraft:yellow_poplar_leaves";
  MinecraftBlockTypes2["YellowShulkerBox"] = "minecraft:yellow_shulker_box";
  MinecraftBlockTypes2["YellowStainedGlass"] = "minecraft:yellow_stained_glass";
  MinecraftBlockTypes2["YellowStainedGlassPane"] = "minecraft:yellow_stained_glass_pane";
  MinecraftBlockTypes2["YellowTerracotta"] = "minecraft:yellow_terracotta";
  MinecraftBlockTypes2["YellowWool"] = "minecraft:yellow_wool";
  MinecraftBlockTypes2["YellowWoolDoubleSlab"] = "minecraft:yellow_wool_double_slab";
  MinecraftBlockTypes2["YellowWoolSlab"] = "minecraft:yellow_wool_slab";
  MinecraftBlockTypes2["YellowWoolStairs"] = "minecraft:yellow_wool_stairs";
  MinecraftBlockTypes2["ZombieHead"] = "minecraft:zombie_head";
  return MinecraftBlockTypes2;
})(MinecraftBlockTypes || {});
var MinecraftCameraPresetsTypes = ((MinecraftCameraPresetsTypes2) => {
  MinecraftCameraPresetsTypes2["ControlSchemeCamera"] = "minecraft:control_scheme_camera";
  MinecraftCameraPresetsTypes2["FirstPerson"] = "minecraft:first_person";
  MinecraftCameraPresetsTypes2["FixedBoom"] = "minecraft:fixed_boom";
  MinecraftCameraPresetsTypes2["FollowOrbit"] = "minecraft:follow_orbit";
  MinecraftCameraPresetsTypes2["Free"] = "minecraft:free";
  MinecraftCameraPresetsTypes2["ThirdPerson"] = "minecraft:third_person";
  MinecraftCameraPresetsTypes2["ThirdPersonFront"] = "minecraft:third_person_front";
  return MinecraftCameraPresetsTypes2;
})(MinecraftCameraPresetsTypes || {});
var MinecraftCooldownCategoryTypes = ((MinecraftCooldownCategoryTypes2) => {
  MinecraftCooldownCategoryTypes2["Chorusfruit"] = "minecraft:chorusfruit";
  MinecraftCooldownCategoryTypes2["EditorComment"] = "minecraft:editor_comment";
  MinecraftCooldownCategoryTypes2["EnderPearl"] = "minecraft:ender_pearl";
  MinecraftCooldownCategoryTypes2["GoatHorn"] = "minecraft:goat_horn";
  MinecraftCooldownCategoryTypes2["Shield"] = "minecraft:shield";
  MinecraftCooldownCategoryTypes2["Spear"] = "minecraft:spear";
  MinecraftCooldownCategoryTypes2["WindCharge"] = "minecraft:wind_charge";
  return MinecraftCooldownCategoryTypes2;
})(MinecraftCooldownCategoryTypes || {});
var MinecraftDimensionTypes = ((MinecraftDimensionTypes2) => {
  MinecraftDimensionTypes2["Nether"] = "minecraft:nether";
  MinecraftDimensionTypes2["Overworld"] = "minecraft:overworld";
  MinecraftDimensionTypes2["TheEnd"] = "minecraft:the_end";
  return MinecraftDimensionTypes2;
})(MinecraftDimensionTypes || {});
var MinecraftEffectTypes = ((MinecraftEffectTypes2) => {
  MinecraftEffectTypes2["Absorption"] = "minecraft:absorption";
  MinecraftEffectTypes2["BadOmen"] = "minecraft:bad_omen";
  MinecraftEffectTypes2["Blindness"] = "minecraft:blindness";
  MinecraftEffectTypes2["BreathOfTheNautilus"] = "minecraft:breath_of_the_nautilus";
  MinecraftEffectTypes2["ConduitPower"] = "minecraft:conduit_power";
  MinecraftEffectTypes2["Darkness"] = "minecraft:darkness";
  MinecraftEffectTypes2["FatalPoison"] = "minecraft:fatal_poison";
  MinecraftEffectTypes2["FireResistance"] = "minecraft:fire_resistance";
  MinecraftEffectTypes2["Freezing"] = "minecraft:freezing";
  MinecraftEffectTypes2["Haste"] = "minecraft:haste";
  MinecraftEffectTypes2["HealthBoost"] = "minecraft:health_boost";
  MinecraftEffectTypes2["Hunger"] = "minecraft:hunger";
  MinecraftEffectTypes2["Infested"] = "minecraft:infested";
  MinecraftEffectTypes2["InstantDamage"] = "minecraft:instant_damage";
  MinecraftEffectTypes2["InstantHealth"] = "minecraft:instant_health";
  MinecraftEffectTypes2["Invisibility"] = "minecraft:invisibility";
  MinecraftEffectTypes2["JumpBoost"] = "minecraft:jump_boost";
  MinecraftEffectTypes2["Levitation"] = "minecraft:levitation";
  MinecraftEffectTypes2["MiningFatigue"] = "minecraft:mining_fatigue";
  MinecraftEffectTypes2["Nausea"] = "minecraft:nausea";
  MinecraftEffectTypes2["NightVision"] = "minecraft:night_vision";
  MinecraftEffectTypes2["Oozing"] = "minecraft:oozing";
  MinecraftEffectTypes2["Poison"] = "minecraft:poison";
  MinecraftEffectTypes2["RaidOmen"] = "minecraft:raid_omen";
  MinecraftEffectTypes2["Regeneration"] = "minecraft:regeneration";
  MinecraftEffectTypes2["Resistance"] = "minecraft:resistance";
  MinecraftEffectTypes2["Saturation"] = "minecraft:saturation";
  MinecraftEffectTypes2["SlowFalling"] = "minecraft:slow_falling";
  MinecraftEffectTypes2["Slowness"] = "minecraft:slowness";
  MinecraftEffectTypes2["Speed"] = "minecraft:speed";
  MinecraftEffectTypes2["Strength"] = "minecraft:strength";
  MinecraftEffectTypes2["TrialOmen"] = "minecraft:trial_omen";
  MinecraftEffectTypes2["VillageHero"] = "minecraft:village_hero";
  MinecraftEffectTypes2["WaterBreathing"] = "minecraft:water_breathing";
  MinecraftEffectTypes2["Weakness"] = "minecraft:weakness";
  MinecraftEffectTypes2["Weaving"] = "minecraft:weaving";
  MinecraftEffectTypes2["WindCharged"] = "minecraft:wind_charged";
  MinecraftEffectTypes2["Wither"] = "minecraft:wither";
  return MinecraftEffectTypes2;
})(MinecraftEffectTypes || {});
var MinecraftEnchantmentTypes = ((MinecraftEnchantmentTypes2) => {
  MinecraftEnchantmentTypes2["AquaAffinity"] = "minecraft:aqua_affinity";
  MinecraftEnchantmentTypes2["BaneOfArthropods"] = "minecraft:bane_of_arthropods";
  MinecraftEnchantmentTypes2["Binding"] = "minecraft:binding";
  MinecraftEnchantmentTypes2["BlastProtection"] = "minecraft:blast_protection";
  MinecraftEnchantmentTypes2["BowInfinity"] = "minecraft:infinity";
  MinecraftEnchantmentTypes2["Breach"] = "minecraft:breach";
  MinecraftEnchantmentTypes2["Channeling"] = "minecraft:channeling";
  MinecraftEnchantmentTypes2["Density"] = "minecraft:density";
  MinecraftEnchantmentTypes2["DepthStrider"] = "minecraft:depth_strider";
  MinecraftEnchantmentTypes2["Efficiency"] = "minecraft:efficiency";
  MinecraftEnchantmentTypes2["FeatherFalling"] = "minecraft:feather_falling";
  MinecraftEnchantmentTypes2["FireAspect"] = "minecraft:fire_aspect";
  MinecraftEnchantmentTypes2["FireProtection"] = "minecraft:fire_protection";
  MinecraftEnchantmentTypes2["Flame"] = "minecraft:flame";
  MinecraftEnchantmentTypes2["Fortune"] = "minecraft:fortune";
  MinecraftEnchantmentTypes2["FrostWalker"] = "minecraft:frost_walker";
  MinecraftEnchantmentTypes2["Impaling"] = "minecraft:impaling";
  MinecraftEnchantmentTypes2["Knockback"] = "minecraft:knockback";
  MinecraftEnchantmentTypes2["Looting"] = "minecraft:looting";
  MinecraftEnchantmentTypes2["Loyalty"] = "minecraft:loyalty";
  MinecraftEnchantmentTypes2["LuckOfTheSea"] = "minecraft:luck_of_the_sea";
  MinecraftEnchantmentTypes2["Lunge"] = "minecraft:lunge";
  MinecraftEnchantmentTypes2["Lure"] = "minecraft:lure";
  MinecraftEnchantmentTypes2["Mending"] = "minecraft:mending";
  MinecraftEnchantmentTypes2["Multishot"] = "minecraft:multishot";
  MinecraftEnchantmentTypes2["Piercing"] = "minecraft:piercing";
  MinecraftEnchantmentTypes2["Power"] = "minecraft:power";
  MinecraftEnchantmentTypes2["ProjectileProtection"] = "minecraft:projectile_protection";
  MinecraftEnchantmentTypes2["Protection"] = "minecraft:protection";
  MinecraftEnchantmentTypes2["Punch"] = "minecraft:punch";
  MinecraftEnchantmentTypes2["QuickCharge"] = "minecraft:quick_charge";
  MinecraftEnchantmentTypes2["Respiration"] = "minecraft:respiration";
  MinecraftEnchantmentTypes2["Riptide"] = "minecraft:riptide";
  MinecraftEnchantmentTypes2["Sharpness"] = "minecraft:sharpness";
  MinecraftEnchantmentTypes2["SilkTouch"] = "minecraft:silk_touch";
  MinecraftEnchantmentTypes2["Smite"] = "minecraft:smite";
  MinecraftEnchantmentTypes2["SoulSpeed"] = "minecraft:soul_speed";
  MinecraftEnchantmentTypes2["SwiftSneak"] = "minecraft:swift_sneak";
  MinecraftEnchantmentTypes2["Thorns"] = "minecraft:thorns";
  MinecraftEnchantmentTypes2["Unbreaking"] = "minecraft:unbreaking";
  MinecraftEnchantmentTypes2["Vanishing"] = "minecraft:vanishing";
  MinecraftEnchantmentTypes2["WindBurst"] = "minecraft:wind_burst";
  return MinecraftEnchantmentTypes2;
})(MinecraftEnchantmentTypes || {});
var MinecraftEntityTypes = ((MinecraftEntityTypes2) => {
  MinecraftEntityTypes2["Agent"] = "minecraft:agent";
  MinecraftEntityTypes2["Allay"] = "minecraft:allay";
  MinecraftEntityTypes2["AreaEffectCloud"] = "minecraft:area_effect_cloud";
  MinecraftEntityTypes2["Armadillo"] = "minecraft:armadillo";
  MinecraftEntityTypes2["ArmorStand"] = "minecraft:armor_stand";
  MinecraftEntityTypes2["Arrow"] = "minecraft:arrow";
  MinecraftEntityTypes2["Axolotl"] = "minecraft:axolotl";
  MinecraftEntityTypes2["Bat"] = "minecraft:bat";
  MinecraftEntityTypes2["Bee"] = "minecraft:bee";
  MinecraftEntityTypes2["Blaze"] = "minecraft:blaze";
  MinecraftEntityTypes2["Boat"] = "minecraft:boat";
  MinecraftEntityTypes2["Bogged"] = "minecraft:bogged";
  MinecraftEntityTypes2["Breeze"] = "minecraft:breeze";
  MinecraftEntityTypes2["BreezeWindChargeProjectile"] = "minecraft:breeze_wind_charge_projectile";
  MinecraftEntityTypes2["Camel"] = "minecraft:camel";
  MinecraftEntityTypes2["CamelHusk"] = "minecraft:camel_husk";
  MinecraftEntityTypes2["Cat"] = "minecraft:cat";
  MinecraftEntityTypes2["CaveSpider"] = "minecraft:cave_spider";
  MinecraftEntityTypes2["ChestBoat"] = "minecraft:chest_boat";
  MinecraftEntityTypes2["ChestMinecart"] = "minecraft:chest_minecart";
  MinecraftEntityTypes2["Chicken"] = "minecraft:chicken";
  MinecraftEntityTypes2["Cod"] = "minecraft:cod";
  MinecraftEntityTypes2["CommandBlockMinecart"] = "minecraft:command_block_minecart";
  MinecraftEntityTypes2["CopperGolem"] = "minecraft:copper_golem";
  MinecraftEntityTypes2["Cow"] = "minecraft:cow";
  MinecraftEntityTypes2["Creaking"] = "minecraft:creaking";
  MinecraftEntityTypes2["Creeper"] = "minecraft:creeper";
  MinecraftEntityTypes2["Cushion"] = "minecraft:cushion";
  MinecraftEntityTypes2["Dolphin"] = "minecraft:dolphin";
  MinecraftEntityTypes2["Donkey"] = "minecraft:donkey";
  MinecraftEntityTypes2["DragonFireball"] = "minecraft:dragon_fireball";
  MinecraftEntityTypes2["Drowned"] = "minecraft:drowned";
  MinecraftEntityTypes2["Egg"] = "minecraft:egg";
  MinecraftEntityTypes2["ElderGuardian"] = "minecraft:elder_guardian";
  MinecraftEntityTypes2["EnderCrystal"] = "minecraft:ender_crystal";
  MinecraftEntityTypes2["EnderDragon"] = "minecraft:ender_dragon";
  MinecraftEntityTypes2["EnderPearl"] = "minecraft:ender_pearl";
  MinecraftEntityTypes2["Enderman"] = "minecraft:enderman";
  MinecraftEntityTypes2["Endermite"] = "minecraft:endermite";
  MinecraftEntityTypes2["EvocationIllager"] = "minecraft:evocation_illager";
  MinecraftEntityTypes2["EyeOfEnderSignal"] = "minecraft:eye_of_ender_signal";
  MinecraftEntityTypes2["Fireball"] = "minecraft:fireball";
  MinecraftEntityTypes2["FireworksRocket"] = "minecraft:fireworks_rocket";
  MinecraftEntityTypes2["FishingHook"] = "minecraft:fishing_hook";
  MinecraftEntityTypes2["Fox"] = "minecraft:fox";
  MinecraftEntityTypes2["Frog"] = "minecraft:frog";
  MinecraftEntityTypes2["Frostbite"] = "minecraft:frostbite";
  MinecraftEntityTypes2["Ghast"] = "minecraft:ghast";
  MinecraftEntityTypes2["GlowSquid"] = "minecraft:glow_squid";
  MinecraftEntityTypes2["Goat"] = "minecraft:goat";
  MinecraftEntityTypes2["Guardian"] = "minecraft:guardian";
  MinecraftEntityTypes2["HappyGhast"] = "minecraft:happy_ghast";
  MinecraftEntityTypes2["Hoglin"] = "minecraft:hoglin";
  MinecraftEntityTypes2["HopperMinecart"] = "minecraft:hopper_minecart";
  MinecraftEntityTypes2["Horse"] = "minecraft:horse";
  MinecraftEntityTypes2["Husk"] = "minecraft:husk";
  MinecraftEntityTypes2["IceBall"] = "minecraft:ice_ball";
  MinecraftEntityTypes2["IronGolem"] = "minecraft:iron_golem";
  MinecraftEntityTypes2["LightningBolt"] = "minecraft:lightning_bolt";
  MinecraftEntityTypes2["LingeringPotion"] = "minecraft:lingering_potion";
  MinecraftEntityTypes2["Llama"] = "minecraft:llama";
  MinecraftEntityTypes2["LlamaSpit"] = "minecraft:llama_spit";
  MinecraftEntityTypes2["MagmaCube"] = "minecraft:magma_cube";
  MinecraftEntityTypes2["Minecart"] = "minecraft:minecart";
  MinecraftEntityTypes2["Mooshroom"] = "minecraft:mooshroom";
  MinecraftEntityTypes2["Mule"] = "minecraft:mule";
  MinecraftEntityTypes2["Nautilus"] = "minecraft:nautilus";
  MinecraftEntityTypes2["Npc"] = "minecraft:npc";
  MinecraftEntityTypes2["Ocelot"] = "minecraft:ocelot";
  MinecraftEntityTypes2["OminousItemSpawner"] = "minecraft:ominous_item_spawner";
  MinecraftEntityTypes2["Panda"] = "minecraft:panda";
  MinecraftEntityTypes2["Parched"] = "minecraft:parched";
  MinecraftEntityTypes2["Parrot"] = "minecraft:parrot";
  MinecraftEntityTypes2["Phantom"] = "minecraft:phantom";
  MinecraftEntityTypes2["Pig"] = "minecraft:pig";
  MinecraftEntityTypes2["Piglin"] = "minecraft:piglin";
  MinecraftEntityTypes2["PiglinBrute"] = "minecraft:piglin_brute";
  MinecraftEntityTypes2["Pillager"] = "minecraft:pillager";
  MinecraftEntityTypes2["Player"] = "minecraft:player";
  MinecraftEntityTypes2["PolarBear"] = "minecraft:polar_bear";
  MinecraftEntityTypes2["Pufferfish"] = "minecraft:pufferfish";
  MinecraftEntityTypes2["Rabbit"] = "minecraft:rabbit";
  MinecraftEntityTypes2["Ravager"] = "minecraft:ravager";
  MinecraftEntityTypes2["Salmon"] = "minecraft:salmon";
  MinecraftEntityTypes2["Sheep"] = "minecraft:sheep";
  MinecraftEntityTypes2["Shulker"] = "minecraft:shulker";
  MinecraftEntityTypes2["ShulkerBullet"] = "minecraft:shulker_bullet";
  MinecraftEntityTypes2["Silverfish"] = "minecraft:silverfish";
  MinecraftEntityTypes2["Skeleton"] = "minecraft:skeleton";
  MinecraftEntityTypes2["SkeletonHorse"] = "minecraft:skeleton_horse";
  MinecraftEntityTypes2["Slime"] = "minecraft:slime";
  MinecraftEntityTypes2["SmallFireball"] = "minecraft:small_fireball";
  MinecraftEntityTypes2["Sniffer"] = "minecraft:sniffer";
  MinecraftEntityTypes2["SnowGolem"] = "minecraft:snow_golem";
  MinecraftEntityTypes2["Snowball"] = "minecraft:snowball";
  MinecraftEntityTypes2["Spider"] = "minecraft:spider";
  MinecraftEntityTypes2["SplashPotion"] = "minecraft:splash_potion";
  MinecraftEntityTypes2["Squid"] = "minecraft:squid";
  MinecraftEntityTypes2["Stray"] = "minecraft:stray";
  MinecraftEntityTypes2["Strider"] = "minecraft:strider";
  MinecraftEntityTypes2["SulfurCube"] = "minecraft:sulfur_cube";
  MinecraftEntityTypes2["Tadpole"] = "minecraft:tadpole";
  MinecraftEntityTypes2["ThrownTrident"] = "minecraft:thrown_trident";
  MinecraftEntityTypes2["Tnt"] = "minecraft:tnt";
  MinecraftEntityTypes2["TntMinecart"] = "minecraft:tnt_minecart";
  MinecraftEntityTypes2["TraderLlama"] = "minecraft:trader_llama";
  MinecraftEntityTypes2["TripodCamera"] = "minecraft:tripod_camera";
  MinecraftEntityTypes2["Tropicalfish"] = "minecraft:tropicalfish";
  MinecraftEntityTypes2["Turtle"] = "minecraft:turtle";
  MinecraftEntityTypes2["Vex"] = "minecraft:vex";
  MinecraftEntityTypes2["Villager"] = "minecraft:villager";
  MinecraftEntityTypes2["VillagerV2"] = "minecraft:villager_v2";
  MinecraftEntityTypes2["Vindicator"] = "minecraft:vindicator";
  MinecraftEntityTypes2["WanderingTrader"] = "minecraft:wandering_trader";
  MinecraftEntityTypes2["Warden"] = "minecraft:warden";
  MinecraftEntityTypes2["WindChargeProjectile"] = "minecraft:wind_charge_projectile";
  MinecraftEntityTypes2["Witch"] = "minecraft:witch";
  MinecraftEntityTypes2["Wither"] = "minecraft:wither";
  MinecraftEntityTypes2["WitherSkeleton"] = "minecraft:wither_skeleton";
  MinecraftEntityTypes2["WitherSkull"] = "minecraft:wither_skull";
  MinecraftEntityTypes2["WitherSkullDangerous"] = "minecraft:wither_skull_dangerous";
  MinecraftEntityTypes2["Wolf"] = "minecraft:wolf";
  MinecraftEntityTypes2["XpBottle"] = "minecraft:xp_bottle";
  MinecraftEntityTypes2["XpOrb"] = "minecraft:xp_orb";
  MinecraftEntityTypes2["Zoglin"] = "minecraft:zoglin";
  MinecraftEntityTypes2["Zombie"] = "minecraft:zombie";
  MinecraftEntityTypes2["ZombieHorse"] = "minecraft:zombie_horse";
  MinecraftEntityTypes2["ZombieNautilus"] = "minecraft:zombie_nautilus";
  MinecraftEntityTypes2["ZombiePigman"] = "minecraft:zombie_pigman";
  MinecraftEntityTypes2["ZombieVillager"] = "minecraft:zombie_villager";
  MinecraftEntityTypes2["ZombieVillagerV2"] = "minecraft:zombie_villager_v2";
  return MinecraftEntityTypes2;
})(MinecraftEntityTypes || {});
var MinecraftFeatureTypes = ((MinecraftFeatureTypes2) => {
  MinecraftFeatureTypes2["AbandonedCampBambooJungle"] = "minecraft:abandoned_camp_bamboo_jungle";
  MinecraftFeatureTypes2["AbandonedCampBirchForest"] = "minecraft:abandoned_camp_birch_forest";
  MinecraftFeatureTypes2["AbandonedCampCherryGrove"] = "minecraft:abandoned_camp_cherry_grove";
  MinecraftFeatureTypes2["AbandonedCampDappledForest"] = "minecraft:abandoned_camp_dappled_forest";
  MinecraftFeatureTypes2["AbandonedCampExtremeHillsPlusTrees"] = "minecraft:abandoned_camp_extreme_hills_plus_trees";
  MinecraftFeatureTypes2["AbandonedCampFlowerForest"] = "minecraft:abandoned_camp_flower_forest";
  MinecraftFeatureTypes2["AbandonedCampPaleGarden"] = "minecraft:abandoned_camp_pale_garden";
  MinecraftFeatureTypes2["AbandonedCampSwampland"] = "minecraft:abandoned_camp_swampland";
  MinecraftFeatureTypes2["AncientCity"] = "minecraft:ancient_city";
  MinecraftFeatureTypes2["BastionRemnant"] = "minecraft:bastion_remnant";
  MinecraftFeatureTypes2["BuriedTreasure"] = "minecraft:buried_treasure";
  MinecraftFeatureTypes2["EndCity"] = "minecraft:end_city";
  MinecraftFeatureTypes2["Fortress"] = "minecraft:fortress";
  MinecraftFeatureTypes2["Mansion"] = "minecraft:mansion";
  MinecraftFeatureTypes2["Mineshaft"] = "minecraft:mineshaft";
  MinecraftFeatureTypes2["Monument"] = "minecraft:monument";
  MinecraftFeatureTypes2["PillagerOutpost"] = "minecraft:pillager_outpost";
  MinecraftFeatureTypes2["RuinedPortal"] = "minecraft:ruined_portal";
  MinecraftFeatureTypes2["Ruins"] = "minecraft:ruins";
  MinecraftFeatureTypes2["Shipwreck"] = "minecraft:shipwreck";
  MinecraftFeatureTypes2["Stronghold"] = "minecraft:stronghold";
  MinecraftFeatureTypes2["Temple"] = "minecraft:temple";
  MinecraftFeatureTypes2["TrailRuins"] = "minecraft:trail_ruins";
  MinecraftFeatureTypes2["TrialChambers"] = "minecraft:trial_chambers";
  MinecraftFeatureTypes2["Village"] = "minecraft:village";
  return MinecraftFeatureTypes2;
})(MinecraftFeatureTypes || {});
var MinecraftItemTypes = ((MinecraftItemTypes2) => {
  MinecraftItemTypes2["AcaciaBoat"] = "minecraft:acacia_boat";
  MinecraftItemTypes2["AcaciaButton"] = "minecraft:acacia_button";
  MinecraftItemTypes2["AcaciaChestBoat"] = "minecraft:acacia_chest_boat";
  MinecraftItemTypes2["AcaciaDoor"] = "minecraft:acacia_door";
  MinecraftItemTypes2["AcaciaFence"] = "minecraft:acacia_fence";
  MinecraftItemTypes2["AcaciaFenceGate"] = "minecraft:acacia_fence_gate";
  MinecraftItemTypes2["AcaciaHangingSign"] = "minecraft:acacia_hanging_sign";
  MinecraftItemTypes2["AcaciaLeaves"] = "minecraft:acacia_leaves";
  MinecraftItemTypes2["AcaciaLog"] = "minecraft:acacia_log";
  MinecraftItemTypes2["AcaciaPlanks"] = "minecraft:acacia_planks";
  MinecraftItemTypes2["AcaciaPressurePlate"] = "minecraft:acacia_pressure_plate";
  MinecraftItemTypes2["AcaciaSapling"] = "minecraft:acacia_sapling";
  MinecraftItemTypes2["AcaciaShelf"] = "minecraft:acacia_shelf";
  MinecraftItemTypes2["AcaciaSign"] = "minecraft:acacia_sign";
  MinecraftItemTypes2["AcaciaSlab"] = "minecraft:acacia_slab";
  MinecraftItemTypes2["AcaciaStairs"] = "minecraft:acacia_stairs";
  MinecraftItemTypes2["AcaciaTrapdoor"] = "minecraft:acacia_trapdoor";
  MinecraftItemTypes2["AcaciaWood"] = "minecraft:acacia_wood";
  MinecraftItemTypes2["ActivatorRail"] = "minecraft:activator_rail";
  MinecraftItemTypes2["AllaySpawnEgg"] = "minecraft:allay_spawn_egg";
  MinecraftItemTypes2["Allium"] = "minecraft:allium";
  MinecraftItemTypes2["Allow"] = "minecraft:allow";
  MinecraftItemTypes2["AmethystBlock"] = "minecraft:amethyst_block";
  MinecraftItemTypes2["AmethystCluster"] = "minecraft:amethyst_cluster";
  MinecraftItemTypes2["AmethystShard"] = "minecraft:amethyst_shard";
  MinecraftItemTypes2["AncientDebris"] = "minecraft:ancient_debris";
  MinecraftItemTypes2["Andesite"] = "minecraft:andesite";
  MinecraftItemTypes2["AndesiteSlab"] = "minecraft:andesite_slab";
  MinecraftItemTypes2["AndesiteStairs"] = "minecraft:andesite_stairs";
  MinecraftItemTypes2["AndesiteWall"] = "minecraft:andesite_wall";
  MinecraftItemTypes2["AnglerPotterySherd"] = "minecraft:angler_pottery_sherd";
  MinecraftItemTypes2["Anvil"] = "minecraft:anvil";
  MinecraftItemTypes2["Apple"] = "minecraft:apple";
  MinecraftItemTypes2["ArcherPotterySherd"] = "minecraft:archer_pottery_sherd";
  MinecraftItemTypes2["ArmadilloScute"] = "minecraft:armadillo_scute";
  MinecraftItemTypes2["ArmadilloSpawnEgg"] = "minecraft:armadillo_spawn_egg";
  MinecraftItemTypes2["ArmorStand"] = "minecraft:armor_stand";
  MinecraftItemTypes2["ArmsUpPotterySherd"] = "minecraft:arms_up_pottery_sherd";
  MinecraftItemTypes2["Arrow"] = "minecraft:arrow";
  MinecraftItemTypes2["AxolotlBucket"] = "minecraft:axolotl_bucket";
  MinecraftItemTypes2["AxolotlSpawnEgg"] = "minecraft:axolotl_spawn_egg";
  MinecraftItemTypes2["Azalea"] = "minecraft:azalea";
  MinecraftItemTypes2["AzaleaLeaves"] = "minecraft:azalea_leaves";
  MinecraftItemTypes2["AzaleaLeavesFlowered"] = "minecraft:azalea_leaves_flowered";
  MinecraftItemTypes2["AzureBluet"] = "minecraft:azure_bluet";
  MinecraftItemTypes2["BakedPotato"] = "minecraft:baked_potato";
  MinecraftItemTypes2["Bamboo"] = "minecraft:bamboo";
  MinecraftItemTypes2["BambooBlock"] = "minecraft:bamboo_block";
  MinecraftItemTypes2["BambooButton"] = "minecraft:bamboo_button";
  MinecraftItemTypes2["BambooChestRaft"] = "minecraft:bamboo_chest_raft";
  MinecraftItemTypes2["BambooDoor"] = "minecraft:bamboo_door";
  MinecraftItemTypes2["BambooFence"] = "minecraft:bamboo_fence";
  MinecraftItemTypes2["BambooFenceGate"] = "minecraft:bamboo_fence_gate";
  MinecraftItemTypes2["BambooHangingSign"] = "minecraft:bamboo_hanging_sign";
  MinecraftItemTypes2["BambooMosaic"] = "minecraft:bamboo_mosaic";
  MinecraftItemTypes2["BambooMosaicSlab"] = "minecraft:bamboo_mosaic_slab";
  MinecraftItemTypes2["BambooMosaicStairs"] = "minecraft:bamboo_mosaic_stairs";
  MinecraftItemTypes2["BambooPlanks"] = "minecraft:bamboo_planks";
  MinecraftItemTypes2["BambooPressurePlate"] = "minecraft:bamboo_pressure_plate";
  MinecraftItemTypes2["BambooRaft"] = "minecraft:bamboo_raft";
  MinecraftItemTypes2["BambooShelf"] = "minecraft:bamboo_shelf";
  MinecraftItemTypes2["BambooSign"] = "minecraft:bamboo_sign";
  MinecraftItemTypes2["BambooSlab"] = "minecraft:bamboo_slab";
  MinecraftItemTypes2["BambooStairs"] = "minecraft:bamboo_stairs";
  MinecraftItemTypes2["BambooTrapdoor"] = "minecraft:bamboo_trapdoor";
  MinecraftItemTypes2["Banner"] = "minecraft:banner";
  MinecraftItemTypes2["Barrel"] = "minecraft:barrel";
  MinecraftItemTypes2["Barrier"] = "minecraft:barrier";
  MinecraftItemTypes2["Basalt"] = "minecraft:basalt";
  MinecraftItemTypes2["BatSpawnEgg"] = "minecraft:bat_spawn_egg";
  MinecraftItemTypes2["Beacon"] = "minecraft:beacon";
  MinecraftItemTypes2["Bed"] = "minecraft:bed";
  MinecraftItemTypes2["Bedrock"] = "minecraft:bedrock";
  MinecraftItemTypes2["BeeNest"] = "minecraft:bee_nest";
  MinecraftItemTypes2["BeeSpawnEgg"] = "minecraft:bee_spawn_egg";
  MinecraftItemTypes2["Beef"] = "minecraft:beef";
  MinecraftItemTypes2["Beehive"] = "minecraft:beehive";
  MinecraftItemTypes2["Beetroot"] = "minecraft:beetroot";
  MinecraftItemTypes2["BeetrootSeeds"] = "minecraft:beetroot_seeds";
  MinecraftItemTypes2["BeetrootSoup"] = "minecraft:beetroot_soup";
  MinecraftItemTypes2["Bell"] = "minecraft:bell";
  MinecraftItemTypes2["BigDripleaf"] = "minecraft:big_dripleaf";
  MinecraftItemTypes2["BirchBoat"] = "minecraft:birch_boat";
  MinecraftItemTypes2["BirchButton"] = "minecraft:birch_button";
  MinecraftItemTypes2["BirchChestBoat"] = "minecraft:birch_chest_boat";
  MinecraftItemTypes2["BirchDoor"] = "minecraft:birch_door";
  MinecraftItemTypes2["BirchFence"] = "minecraft:birch_fence";
  MinecraftItemTypes2["BirchFenceGate"] = "minecraft:birch_fence_gate";
  MinecraftItemTypes2["BirchHangingSign"] = "minecraft:birch_hanging_sign";
  MinecraftItemTypes2["BirchLeaves"] = "minecraft:birch_leaves";
  MinecraftItemTypes2["BirchLog"] = "minecraft:birch_log";
  MinecraftItemTypes2["BirchPlanks"] = "minecraft:birch_planks";
  MinecraftItemTypes2["BirchPressurePlate"] = "minecraft:birch_pressure_plate";
  MinecraftItemTypes2["BirchSapling"] = "minecraft:birch_sapling";
  MinecraftItemTypes2["BirchShelf"] = "minecraft:birch_shelf";
  MinecraftItemTypes2["BirchSign"] = "minecraft:birch_sign";
  MinecraftItemTypes2["BirchSlab"] = "minecraft:birch_slab";
  MinecraftItemTypes2["BirchStairs"] = "minecraft:birch_stairs";
  MinecraftItemTypes2["BirchTrapdoor"] = "minecraft:birch_trapdoor";
  MinecraftItemTypes2["BirchWood"] = "minecraft:birch_wood";
  MinecraftItemTypes2["BlackBundle"] = "minecraft:black_bundle";
  MinecraftItemTypes2["BlackCandle"] = "minecraft:black_candle";
  MinecraftItemTypes2["BlackCarpet"] = "minecraft:black_carpet";
  MinecraftItemTypes2["BlackConcrete"] = "minecraft:black_concrete";
  MinecraftItemTypes2["BlackConcretePowder"] = "minecraft:black_concrete_powder";
  MinecraftItemTypes2["BlackConcreteSlab"] = "minecraft:black_concrete_slab";
  MinecraftItemTypes2["BlackConcreteStairs"] = "minecraft:black_concrete_stairs";
  MinecraftItemTypes2["BlackCushion"] = "minecraft:black_cushion";
  MinecraftItemTypes2["BlackDye"] = "minecraft:black_dye";
  MinecraftItemTypes2["BlackGlazedTerracotta"] = "minecraft:black_glazed_terracotta";
  MinecraftItemTypes2["BlackHarness"] = "minecraft:black_harness";
  MinecraftItemTypes2["BlackShulkerBox"] = "minecraft:black_shulker_box";
  MinecraftItemTypes2["BlackStainedGlass"] = "minecraft:black_stained_glass";
  MinecraftItemTypes2["BlackStainedGlassPane"] = "minecraft:black_stained_glass_pane";
  MinecraftItemTypes2["BlackTerracotta"] = "minecraft:black_terracotta";
  MinecraftItemTypes2["BlackWool"] = "minecraft:black_wool";
  MinecraftItemTypes2["BlackWoolSlab"] = "minecraft:black_wool_slab";
  MinecraftItemTypes2["BlackWoolStairs"] = "minecraft:black_wool_stairs";
  MinecraftItemTypes2["Blackstone"] = "minecraft:blackstone";
  MinecraftItemTypes2["BlackstoneSlab"] = "minecraft:blackstone_slab";
  MinecraftItemTypes2["BlackstoneStairs"] = "minecraft:blackstone_stairs";
  MinecraftItemTypes2["BlackstoneWall"] = "minecraft:blackstone_wall";
  MinecraftItemTypes2["BladePotterySherd"] = "minecraft:blade_pottery_sherd";
  MinecraftItemTypes2["BlastFurnace"] = "minecraft:blast_furnace";
  MinecraftItemTypes2["BlazePowder"] = "minecraft:blaze_powder";
  MinecraftItemTypes2["BlazeRod"] = "minecraft:blaze_rod";
  MinecraftItemTypes2["BlazeSpawnEgg"] = "minecraft:blaze_spawn_egg";
  MinecraftItemTypes2["BlueBundle"] = "minecraft:blue_bundle";
  MinecraftItemTypes2["BlueCandle"] = "minecraft:blue_candle";
  MinecraftItemTypes2["BlueCarpet"] = "minecraft:blue_carpet";
  MinecraftItemTypes2["BlueConcrete"] = "minecraft:blue_concrete";
  MinecraftItemTypes2["BlueConcretePowder"] = "minecraft:blue_concrete_powder";
  MinecraftItemTypes2["BlueConcreteSlab"] = "minecraft:blue_concrete_slab";
  MinecraftItemTypes2["BlueConcreteStairs"] = "minecraft:blue_concrete_stairs";
  MinecraftItemTypes2["BlueCushion"] = "minecraft:blue_cushion";
  MinecraftItemTypes2["BlueDye"] = "minecraft:blue_dye";
  MinecraftItemTypes2["BlueEgg"] = "minecraft:blue_egg";
  MinecraftItemTypes2["BlueGlazedTerracotta"] = "minecraft:blue_glazed_terracotta";
  MinecraftItemTypes2["BlueHarness"] = "minecraft:blue_harness";
  MinecraftItemTypes2["BlueIce"] = "minecraft:blue_ice";
  MinecraftItemTypes2["BlueOrchid"] = "minecraft:blue_orchid";
  MinecraftItemTypes2["BlueShulkerBox"] = "minecraft:blue_shulker_box";
  MinecraftItemTypes2["BlueStainedGlass"] = "minecraft:blue_stained_glass";
  MinecraftItemTypes2["BlueStainedGlassPane"] = "minecraft:blue_stained_glass_pane";
  MinecraftItemTypes2["BlueTerracotta"] = "minecraft:blue_terracotta";
  MinecraftItemTypes2["BlueWool"] = "minecraft:blue_wool";
  MinecraftItemTypes2["BlueWoolSlab"] = "minecraft:blue_wool_slab";
  MinecraftItemTypes2["BlueWoolStairs"] = "minecraft:blue_wool_stairs";
  MinecraftItemTypes2["BoggedSpawnEgg"] = "minecraft:bogged_spawn_egg";
  MinecraftItemTypes2["BoltArmorTrimSmithingTemplate"] = "minecraft:bolt_armor_trim_smithing_template";
  MinecraftItemTypes2["Bone"] = "minecraft:bone";
  MinecraftItemTypes2["BoneBlock"] = "minecraft:bone_block";
  MinecraftItemTypes2["BoneMeal"] = "minecraft:bone_meal";
  MinecraftItemTypes2["Book"] = "minecraft:book";
  MinecraftItemTypes2["Bookshelf"] = "minecraft:bookshelf";
  MinecraftItemTypes2["BorderBlock"] = "minecraft:border_block";
  MinecraftItemTypes2["BordureIndentedBannerPattern"] = "minecraft:bordure_indented_banner_pattern";
  MinecraftItemTypes2["Bow"] = "minecraft:bow";
  MinecraftItemTypes2["Bowl"] = "minecraft:bowl";
  MinecraftItemTypes2["BrainCoral"] = "minecraft:brain_coral";
  MinecraftItemTypes2["BrainCoralBlock"] = "minecraft:brain_coral_block";
  MinecraftItemTypes2["BrainCoralFan"] = "minecraft:brain_coral_fan";
  MinecraftItemTypes2["Bread"] = "minecraft:bread";
  MinecraftItemTypes2["BreezeRod"] = "minecraft:breeze_rod";
  MinecraftItemTypes2["BreezeSpawnEgg"] = "minecraft:breeze_spawn_egg";
  MinecraftItemTypes2["BrewerPotterySherd"] = "minecraft:brewer_pottery_sherd";
  MinecraftItemTypes2["BrewingStand"] = "minecraft:brewing_stand";
  MinecraftItemTypes2["Brick"] = "minecraft:brick";
  MinecraftItemTypes2["BrickBlock"] = "minecraft:brick_block";
  MinecraftItemTypes2["BrickSlab"] = "minecraft:brick_slab";
  MinecraftItemTypes2["BrickStairs"] = "minecraft:brick_stairs";
  MinecraftItemTypes2["BrickWall"] = "minecraft:brick_wall";
  MinecraftItemTypes2["BrittleIce"] = "minecraft:brittle_ice";
  MinecraftItemTypes2["BrownBundle"] = "minecraft:brown_bundle";
  MinecraftItemTypes2["BrownCandle"] = "minecraft:brown_candle";
  MinecraftItemTypes2["BrownCarpet"] = "minecraft:brown_carpet";
  MinecraftItemTypes2["BrownConcrete"] = "minecraft:brown_concrete";
  MinecraftItemTypes2["BrownConcretePowder"] = "minecraft:brown_concrete_powder";
  MinecraftItemTypes2["BrownConcreteSlab"] = "minecraft:brown_concrete_slab";
  MinecraftItemTypes2["BrownConcreteStairs"] = "minecraft:brown_concrete_stairs";
  MinecraftItemTypes2["BrownCushion"] = "minecraft:brown_cushion";
  MinecraftItemTypes2["BrownDye"] = "minecraft:brown_dye";
  MinecraftItemTypes2["BrownEgg"] = "minecraft:brown_egg";
  MinecraftItemTypes2["BrownGlazedTerracotta"] = "minecraft:brown_glazed_terracotta";
  MinecraftItemTypes2["BrownHarness"] = "minecraft:brown_harness";
  MinecraftItemTypes2["BrownMushroom"] = "minecraft:brown_mushroom";
  MinecraftItemTypes2["BrownMushroomBlock"] = "minecraft:brown_mushroom_block";
  MinecraftItemTypes2["BrownShulkerBox"] = "minecraft:brown_shulker_box";
  MinecraftItemTypes2["BrownStainedGlass"] = "minecraft:brown_stained_glass";
  MinecraftItemTypes2["BrownStainedGlassPane"] = "minecraft:brown_stained_glass_pane";
  MinecraftItemTypes2["BrownTerracotta"] = "minecraft:brown_terracotta";
  MinecraftItemTypes2["BrownWool"] = "minecraft:brown_wool";
  MinecraftItemTypes2["BrownWoolSlab"] = "minecraft:brown_wool_slab";
  MinecraftItemTypes2["BrownWoolStairs"] = "minecraft:brown_wool_stairs";
  MinecraftItemTypes2["Brush"] = "minecraft:brush";
  MinecraftItemTypes2["BubbleCoral"] = "minecraft:bubble_coral";
  MinecraftItemTypes2["BubbleCoralBlock"] = "minecraft:bubble_coral_block";
  MinecraftItemTypes2["BubbleCoralFan"] = "minecraft:bubble_coral_fan";
  MinecraftItemTypes2["Bucket"] = "minecraft:bucket";
  MinecraftItemTypes2["BuddingAmethyst"] = "minecraft:budding_amethyst";
  MinecraftItemTypes2["Bundle"] = "minecraft:bundle";
  MinecraftItemTypes2["BurnPotterySherd"] = "minecraft:burn_pottery_sherd";
  MinecraftItemTypes2["Bush"] = "minecraft:bush";
  MinecraftItemTypes2["Cactus"] = "minecraft:cactus";
  MinecraftItemTypes2["CactusFlower"] = "minecraft:cactus_flower";
  MinecraftItemTypes2["Cake"] = "minecraft:cake";
  MinecraftItemTypes2["Calcite"] = "minecraft:calcite";
  MinecraftItemTypes2["CalcitePillar"] = "minecraft:calcite_pillar";
  MinecraftItemTypes2["CalciteSlab"] = "minecraft:calcite_slab";
  MinecraftItemTypes2["CalciteStairs"] = "minecraft:calcite_stairs";
  MinecraftItemTypes2["CalciteWall"] = "minecraft:calcite_wall";
  MinecraftItemTypes2["CalibratedSculkSensor"] = "minecraft:calibrated_sculk_sensor";
  MinecraftItemTypes2["CamelHuskSpawnEgg"] = "minecraft:camel_husk_spawn_egg";
  MinecraftItemTypes2["CamelSpawnEgg"] = "minecraft:camel_spawn_egg";
  MinecraftItemTypes2["Campfire"] = "minecraft:campfire";
  MinecraftItemTypes2["Candle"] = "minecraft:candle";
  MinecraftItemTypes2["Carrot"] = "minecraft:carrot";
  MinecraftItemTypes2["CarrotOnAStick"] = "minecraft:carrot_on_a_stick";
  MinecraftItemTypes2["CartographyTable"] = "minecraft:cartography_table";
  MinecraftItemTypes2["CarvedPumpkin"] = "minecraft:carved_pumpkin";
  MinecraftItemTypes2["CatSpawnEgg"] = "minecraft:cat_spawn_egg";
  MinecraftItemTypes2["Cauldron"] = "minecraft:cauldron";
  MinecraftItemTypes2["CaveSpiderSpawnEgg"] = "minecraft:cave_spider_spawn_egg";
  MinecraftItemTypes2["ChainCommandBlock"] = "minecraft:chain_command_block";
  MinecraftItemTypes2["ChainmailBoots"] = "minecraft:chainmail_boots";
  MinecraftItemTypes2["ChainmailChestplate"] = "minecraft:chainmail_chestplate";
  MinecraftItemTypes2["ChainmailHelmet"] = "minecraft:chainmail_helmet";
  MinecraftItemTypes2["ChainmailLeggings"] = "minecraft:chainmail_leggings";
  MinecraftItemTypes2["Charcoal"] = "minecraft:charcoal";
  MinecraftItemTypes2["CherryBoat"] = "minecraft:cherry_boat";
  MinecraftItemTypes2["CherryButton"] = "minecraft:cherry_button";
  MinecraftItemTypes2["CherryChestBoat"] = "minecraft:cherry_chest_boat";
  MinecraftItemTypes2["CherryDoor"] = "minecraft:cherry_door";
  MinecraftItemTypes2["CherryFence"] = "minecraft:cherry_fence";
  MinecraftItemTypes2["CherryFenceGate"] = "minecraft:cherry_fence_gate";
  MinecraftItemTypes2["CherryHangingSign"] = "minecraft:cherry_hanging_sign";
  MinecraftItemTypes2["CherryLeaves"] = "minecraft:cherry_leaves";
  MinecraftItemTypes2["CherryLog"] = "minecraft:cherry_log";
  MinecraftItemTypes2["CherryPlanks"] = "minecraft:cherry_planks";
  MinecraftItemTypes2["CherryPressurePlate"] = "minecraft:cherry_pressure_plate";
  MinecraftItemTypes2["CherrySapling"] = "minecraft:cherry_sapling";
  MinecraftItemTypes2["CherryShelf"] = "minecraft:cherry_shelf";
  MinecraftItemTypes2["CherrySign"] = "minecraft:cherry_sign";
  MinecraftItemTypes2["CherrySlab"] = "minecraft:cherry_slab";
  MinecraftItemTypes2["CherryStairs"] = "minecraft:cherry_stairs";
  MinecraftItemTypes2["CherryTrapdoor"] = "minecraft:cherry_trapdoor";
  MinecraftItemTypes2["CherryWood"] = "minecraft:cherry_wood";
  MinecraftItemTypes2["Chest"] = "minecraft:chest";
  MinecraftItemTypes2["ChestMinecart"] = "minecraft:chest_minecart";
  MinecraftItemTypes2["Chicken"] = "minecraft:chicken";
  MinecraftItemTypes2["ChickenSpawnEgg"] = "minecraft:chicken_spawn_egg";
  MinecraftItemTypes2["ChippedAnvil"] = "minecraft:chipped_anvil";
  MinecraftItemTypes2["ChiseledBookshelf"] = "minecraft:chiseled_bookshelf";
  MinecraftItemTypes2["ChiseledCinnabar"] = "minecraft:chiseled_cinnabar";
  MinecraftItemTypes2["ChiseledCopper"] = "minecraft:chiseled_copper";
  MinecraftItemTypes2["ChiseledDeepslate"] = "minecraft:chiseled_deepslate";
  MinecraftItemTypes2["ChiseledNetherBricks"] = "minecraft:chiseled_nether_bricks";
  MinecraftItemTypes2["ChiseledPackedIce"] = "minecraft:chiseled_packed_ice";
  MinecraftItemTypes2["ChiseledPolishedBlackstone"] = "minecraft:chiseled_polished_blackstone";
  MinecraftItemTypes2["ChiseledQuartzBlock"] = "minecraft:chiseled_quartz_block";
  MinecraftItemTypes2["ChiseledRedSandstone"] = "minecraft:chiseled_red_sandstone";
  MinecraftItemTypes2["ChiseledResinBricks"] = "minecraft:chiseled_resin_bricks";
  MinecraftItemTypes2["ChiseledSandstone"] = "minecraft:chiseled_sandstone";
  MinecraftItemTypes2["ChiseledSoulshale"] = "minecraft:chiseled_soulshale";
  MinecraftItemTypes2["ChiseledStoneBricks"] = "minecraft:chiseled_stone_bricks";
  MinecraftItemTypes2["ChiseledSulfur"] = "minecraft:chiseled_sulfur";
  MinecraftItemTypes2["ChiseledTuff"] = "minecraft:chiseled_tuff";
  MinecraftItemTypes2["ChiseledTuffBricks"] = "minecraft:chiseled_tuff_bricks";
  MinecraftItemTypes2["ChorusFlower"] = "minecraft:chorus_flower";
  MinecraftItemTypes2["ChorusFruit"] = "minecraft:chorus_fruit";
  MinecraftItemTypes2["ChorusPlant"] = "minecraft:chorus_plant";
  MinecraftItemTypes2["Cinnabar"] = "minecraft:cinnabar";
  MinecraftItemTypes2["CinnabarBrickSlab"] = "minecraft:cinnabar_brick_slab";
  MinecraftItemTypes2["CinnabarBrickStairs"] = "minecraft:cinnabar_brick_stairs";
  MinecraftItemTypes2["CinnabarBrickWall"] = "minecraft:cinnabar_brick_wall";
  MinecraftItemTypes2["CinnabarBricks"] = "minecraft:cinnabar_bricks";
  MinecraftItemTypes2["CinnabarSlab"] = "minecraft:cinnabar_slab";
  MinecraftItemTypes2["CinnabarStairs"] = "minecraft:cinnabar_stairs";
  MinecraftItemTypes2["CinnabarWall"] = "minecraft:cinnabar_wall";
  MinecraftItemTypes2["Clay"] = "minecraft:clay";
  MinecraftItemTypes2["ClayBall"] = "minecraft:clay_ball";
  MinecraftItemTypes2["Clock"] = "minecraft:clock";
  MinecraftItemTypes2["ClosedEyeblossom"] = "minecraft:closed_eyeblossom";
  MinecraftItemTypes2["Coal"] = "minecraft:coal";
  MinecraftItemTypes2["CoalBlock"] = "minecraft:coal_block";
  MinecraftItemTypes2["CoalOre"] = "minecraft:coal_ore";
  MinecraftItemTypes2["CoarseDirt"] = "minecraft:coarse_dirt";
  MinecraftItemTypes2["CoastArmorTrimSmithingTemplate"] = "minecraft:coast_armor_trim_smithing_template";
  MinecraftItemTypes2["CobbledDeepslate"] = "minecraft:cobbled_deepslate";
  MinecraftItemTypes2["CobbledDeepslateSlab"] = "minecraft:cobbled_deepslate_slab";
  MinecraftItemTypes2["CobbledDeepslateStairs"] = "minecraft:cobbled_deepslate_stairs";
  MinecraftItemTypes2["CobbledDeepslateWall"] = "minecraft:cobbled_deepslate_wall";
  MinecraftItemTypes2["Cobblestone"] = "minecraft:cobblestone";
  MinecraftItemTypes2["CobblestoneSlab"] = "minecraft:cobblestone_slab";
  MinecraftItemTypes2["CobblestoneWall"] = "minecraft:cobblestone_wall";
  MinecraftItemTypes2["CocoaBeans"] = "minecraft:cocoa_beans";
  MinecraftItemTypes2["Cod"] = "minecraft:cod";
  MinecraftItemTypes2["CodBucket"] = "minecraft:cod_bucket";
  MinecraftItemTypes2["CodSpawnEgg"] = "minecraft:cod_spawn_egg";
  MinecraftItemTypes2["CommandBlock"] = "minecraft:command_block";
  MinecraftItemTypes2["CommandBlockMinecart"] = "minecraft:command_block_minecart";
  MinecraftItemTypes2["Comparator"] = "minecraft:comparator";
  MinecraftItemTypes2["Compass"] = "minecraft:compass";
  MinecraftItemTypes2["Composter"] = "minecraft:composter";
  MinecraftItemTypes2["Conduit"] = "minecraft:conduit";
  MinecraftItemTypes2["CookedBeef"] = "minecraft:cooked_beef";
  MinecraftItemTypes2["CookedChicken"] = "minecraft:cooked_chicken";
  MinecraftItemTypes2["CookedCod"] = "minecraft:cooked_cod";
  MinecraftItemTypes2["CookedMutton"] = "minecraft:cooked_mutton";
  MinecraftItemTypes2["CookedPorkchop"] = "minecraft:cooked_porkchop";
  MinecraftItemTypes2["CookedRabbit"] = "minecraft:cooked_rabbit";
  MinecraftItemTypes2["CookedSalmon"] = "minecraft:cooked_salmon";
  MinecraftItemTypes2["Cookie"] = "minecraft:cookie";
  MinecraftItemTypes2["CopperAxe"] = "minecraft:copper_axe";
  MinecraftItemTypes2["CopperBars"] = "minecraft:copper_bars";
  MinecraftItemTypes2["CopperBlock"] = "minecraft:copper_block";
  MinecraftItemTypes2["CopperBoots"] = "minecraft:copper_boots";
  MinecraftItemTypes2["CopperBulb"] = "minecraft:copper_bulb";
  MinecraftItemTypes2["CopperChain"] = "minecraft:copper_chain";
  MinecraftItemTypes2["CopperChest"] = "minecraft:copper_chest";
  MinecraftItemTypes2["CopperChestplate"] = "minecraft:copper_chestplate";
  MinecraftItemTypes2["CopperDoor"] = "minecraft:copper_door";
  MinecraftItemTypes2["CopperGolemSpawnEgg"] = "minecraft:copper_golem_spawn_egg";
  MinecraftItemTypes2["CopperGolemStatue"] = "minecraft:copper_golem_statue";
  MinecraftItemTypes2["CopperGrate"] = "minecraft:copper_grate";
  MinecraftItemTypes2["CopperHelmet"] = "minecraft:copper_helmet";
  MinecraftItemTypes2["CopperHoe"] = "minecraft:copper_hoe";
  MinecraftItemTypes2["CopperHorseArmor"] = "minecraft:copper_horse_armor";
  MinecraftItemTypes2["CopperIngot"] = "minecraft:copper_ingot";
  MinecraftItemTypes2["CopperLantern"] = "minecraft:copper_lantern";
  MinecraftItemTypes2["CopperLeggings"] = "minecraft:copper_leggings";
  MinecraftItemTypes2["CopperNautilusArmor"] = "minecraft:copper_nautilus_armor";
  MinecraftItemTypes2["CopperNugget"] = "minecraft:copper_nugget";
  MinecraftItemTypes2["CopperOre"] = "minecraft:copper_ore";
  MinecraftItemTypes2["CopperPickaxe"] = "minecraft:copper_pickaxe";
  MinecraftItemTypes2["CopperShovel"] = "minecraft:copper_shovel";
  MinecraftItemTypes2["CopperSpear"] = "minecraft:copper_spear";
  MinecraftItemTypes2["CopperSword"] = "minecraft:copper_sword";
  MinecraftItemTypes2["CopperTorch"] = "minecraft:copper_torch";
  MinecraftItemTypes2["CopperTrapdoor"] = "minecraft:copper_trapdoor";
  MinecraftItemTypes2["Cornflower"] = "minecraft:cornflower";
  MinecraftItemTypes2["CowSpawnEgg"] = "minecraft:cow_spawn_egg";
  MinecraftItemTypes2["CrackedDeepslateBricks"] = "minecraft:cracked_deepslate_bricks";
  MinecraftItemTypes2["CrackedDeepslateTiles"] = "minecraft:cracked_deepslate_tiles";
  MinecraftItemTypes2["CrackedNetherBricks"] = "minecraft:cracked_nether_bricks";
  MinecraftItemTypes2["CrackedPolishedBlackstoneBricks"] = "minecraft:cracked_polished_blackstone_bricks";
  MinecraftItemTypes2["CrackedStoneBricks"] = "minecraft:cracked_stone_bricks";
  MinecraftItemTypes2["Crafter"] = "minecraft:crafter";
  MinecraftItemTypes2["CraftingTable"] = "minecraft:crafting_table";
  MinecraftItemTypes2["CreakingHeart"] = "minecraft:creaking_heart";
  MinecraftItemTypes2["CreakingSpawnEgg"] = "minecraft:creaking_spawn_egg";
  MinecraftItemTypes2["CreeperBannerPattern"] = "minecraft:creeper_banner_pattern";
  MinecraftItemTypes2["CreeperHead"] = "minecraft:creeper_head";
  MinecraftItemTypes2["CreeperSpawnEgg"] = "minecraft:creeper_spawn_egg";
  MinecraftItemTypes2["CrimsonButton"] = "minecraft:crimson_button";
  MinecraftItemTypes2["CrimsonDoor"] = "minecraft:crimson_door";
  MinecraftItemTypes2["CrimsonFence"] = "minecraft:crimson_fence";
  MinecraftItemTypes2["CrimsonFenceGate"] = "minecraft:crimson_fence_gate";
  MinecraftItemTypes2["CrimsonFungus"] = "minecraft:crimson_fungus";
  MinecraftItemTypes2["CrimsonHangingSign"] = "minecraft:crimson_hanging_sign";
  MinecraftItemTypes2["CrimsonHyphae"] = "minecraft:crimson_hyphae";
  MinecraftItemTypes2["CrimsonNylium"] = "minecraft:crimson_nylium";
  MinecraftItemTypes2["CrimsonPlanks"] = "minecraft:crimson_planks";
  MinecraftItemTypes2["CrimsonPressurePlate"] = "minecraft:crimson_pressure_plate";
  MinecraftItemTypes2["CrimsonRoots"] = "minecraft:crimson_roots";
  MinecraftItemTypes2["CrimsonShelf"] = "minecraft:crimson_shelf";
  MinecraftItemTypes2["CrimsonSign"] = "minecraft:crimson_sign";
  MinecraftItemTypes2["CrimsonSlab"] = "minecraft:crimson_slab";
  MinecraftItemTypes2["CrimsonStairs"] = "minecraft:crimson_stairs";
  MinecraftItemTypes2["CrimsonStem"] = "minecraft:crimson_stem";
  MinecraftItemTypes2["CrimsonTrapdoor"] = "minecraft:crimson_trapdoor";
  MinecraftItemTypes2["Crossbow"] = "minecraft:crossbow";
  MinecraftItemTypes2["CryingObsidian"] = "minecraft:crying_obsidian";
  MinecraftItemTypes2["CutCopper"] = "minecraft:cut_copper";
  MinecraftItemTypes2["CutCopperSlab"] = "minecraft:cut_copper_slab";
  MinecraftItemTypes2["CutCopperStairs"] = "minecraft:cut_copper_stairs";
  MinecraftItemTypes2["CutRedSandstone"] = "minecraft:cut_red_sandstone";
  MinecraftItemTypes2["CutRedSandstoneSlab"] = "minecraft:cut_red_sandstone_slab";
  MinecraftItemTypes2["CutSandstone"] = "minecraft:cut_sandstone";
  MinecraftItemTypes2["CutSandstoneSlab"] = "minecraft:cut_sandstone_slab";
  MinecraftItemTypes2["CyanBundle"] = "minecraft:cyan_bundle";
  MinecraftItemTypes2["CyanCandle"] = "minecraft:cyan_candle";
  MinecraftItemTypes2["CyanCarpet"] = "minecraft:cyan_carpet";
  MinecraftItemTypes2["CyanConcrete"] = "minecraft:cyan_concrete";
  MinecraftItemTypes2["CyanConcretePowder"] = "minecraft:cyan_concrete_powder";
  MinecraftItemTypes2["CyanConcreteSlab"] = "minecraft:cyan_concrete_slab";
  MinecraftItemTypes2["CyanConcreteStairs"] = "minecraft:cyan_concrete_stairs";
  MinecraftItemTypes2["CyanCushion"] = "minecraft:cyan_cushion";
  MinecraftItemTypes2["CyanDye"] = "minecraft:cyan_dye";
  MinecraftItemTypes2["CyanGlazedTerracotta"] = "minecraft:cyan_glazed_terracotta";
  MinecraftItemTypes2["CyanHarness"] = "minecraft:cyan_harness";
  MinecraftItemTypes2["CyanShulkerBox"] = "minecraft:cyan_shulker_box";
  MinecraftItemTypes2["CyanStainedGlass"] = "minecraft:cyan_stained_glass";
  MinecraftItemTypes2["CyanStainedGlassPane"] = "minecraft:cyan_stained_glass_pane";
  MinecraftItemTypes2["CyanTerracotta"] = "minecraft:cyan_terracotta";
  MinecraftItemTypes2["CyanWool"] = "minecraft:cyan_wool";
  MinecraftItemTypes2["CyanWoolSlab"] = "minecraft:cyan_wool_slab";
  MinecraftItemTypes2["CyanWoolStairs"] = "minecraft:cyan_wool_stairs";
  MinecraftItemTypes2["DamagedAnvil"] = "minecraft:damaged_anvil";
  MinecraftItemTypes2["Dandelion"] = "minecraft:dandelion";
  MinecraftItemTypes2["DangerPotterySherd"] = "minecraft:danger_pottery_sherd";
  MinecraftItemTypes2["DarkOakBoat"] = "minecraft:dark_oak_boat";
  MinecraftItemTypes2["DarkOakButton"] = "minecraft:dark_oak_button";
  MinecraftItemTypes2["DarkOakChestBoat"] = "minecraft:dark_oak_chest_boat";
  MinecraftItemTypes2["DarkOakDoor"] = "minecraft:dark_oak_door";
  MinecraftItemTypes2["DarkOakFence"] = "minecraft:dark_oak_fence";
  MinecraftItemTypes2["DarkOakFenceGate"] = "minecraft:dark_oak_fence_gate";
  MinecraftItemTypes2["DarkOakHangingSign"] = "minecraft:dark_oak_hanging_sign";
  MinecraftItemTypes2["DarkOakLeaves"] = "minecraft:dark_oak_leaves";
  MinecraftItemTypes2["DarkOakLog"] = "minecraft:dark_oak_log";
  MinecraftItemTypes2["DarkOakPlanks"] = "minecraft:dark_oak_planks";
  MinecraftItemTypes2["DarkOakPressurePlate"] = "minecraft:dark_oak_pressure_plate";
  MinecraftItemTypes2["DarkOakSapling"] = "minecraft:dark_oak_sapling";
  MinecraftItemTypes2["DarkOakShelf"] = "minecraft:dark_oak_shelf";
  MinecraftItemTypes2["DarkOakSign"] = "minecraft:dark_oak_sign";
  MinecraftItemTypes2["DarkOakSlab"] = "minecraft:dark_oak_slab";
  MinecraftItemTypes2["DarkOakStairs"] = "minecraft:dark_oak_stairs";
  MinecraftItemTypes2["DarkOakTrapdoor"] = "minecraft:dark_oak_trapdoor";
  MinecraftItemTypes2["DarkOakWood"] = "minecraft:dark_oak_wood";
  MinecraftItemTypes2["DarkPrismarine"] = "minecraft:dark_prismarine";
  MinecraftItemTypes2["DarkPrismarineSlab"] = "minecraft:dark_prismarine_slab";
  MinecraftItemTypes2["DarkPrismarineStairs"] = "minecraft:dark_prismarine_stairs";
  MinecraftItemTypes2["DaylightDetector"] = "minecraft:daylight_detector";
  MinecraftItemTypes2["DeadBrainCoral"] = "minecraft:dead_brain_coral";
  MinecraftItemTypes2["DeadBrainCoralBlock"] = "minecraft:dead_brain_coral_block";
  MinecraftItemTypes2["DeadBrainCoralFan"] = "minecraft:dead_brain_coral_fan";
  MinecraftItemTypes2["DeadBubbleCoral"] = "minecraft:dead_bubble_coral";
  MinecraftItemTypes2["DeadBubbleCoralBlock"] = "minecraft:dead_bubble_coral_block";
  MinecraftItemTypes2["DeadBubbleCoralFan"] = "minecraft:dead_bubble_coral_fan";
  MinecraftItemTypes2["DeadFireCoral"] = "minecraft:dead_fire_coral";
  MinecraftItemTypes2["DeadFireCoralBlock"] = "minecraft:dead_fire_coral_block";
  MinecraftItemTypes2["DeadFireCoralFan"] = "minecraft:dead_fire_coral_fan";
  MinecraftItemTypes2["DeadHornCoral"] = "minecraft:dead_horn_coral";
  MinecraftItemTypes2["DeadHornCoralBlock"] = "minecraft:dead_horn_coral_block";
  MinecraftItemTypes2["DeadHornCoralFan"] = "minecraft:dead_horn_coral_fan";
  MinecraftItemTypes2["DeadTubeCoral"] = "minecraft:dead_tube_coral";
  MinecraftItemTypes2["DeadTubeCoralBlock"] = "minecraft:dead_tube_coral_block";
  MinecraftItemTypes2["DeadTubeCoralFan"] = "minecraft:dead_tube_coral_fan";
  MinecraftItemTypes2["Deadbush"] = "minecraft:deadbush";
  MinecraftItemTypes2["DecoratedPot"] = "minecraft:decorated_pot";
  MinecraftItemTypes2["Deepslate"] = "minecraft:deepslate";
  MinecraftItemTypes2["DeepslateBrickSlab"] = "minecraft:deepslate_brick_slab";
  MinecraftItemTypes2["DeepslateBrickStairs"] = "minecraft:deepslate_brick_stairs";
  MinecraftItemTypes2["DeepslateBrickWall"] = "minecraft:deepslate_brick_wall";
  MinecraftItemTypes2["DeepslateBricks"] = "minecraft:deepslate_bricks";
  MinecraftItemTypes2["DeepslateCoalOre"] = "minecraft:deepslate_coal_ore";
  MinecraftItemTypes2["DeepslateCopperOre"] = "minecraft:deepslate_copper_ore";
  MinecraftItemTypes2["DeepslateDiamondOre"] = "minecraft:deepslate_diamond_ore";
  MinecraftItemTypes2["DeepslateEmeraldOre"] = "minecraft:deepslate_emerald_ore";
  MinecraftItemTypes2["DeepslateGoldOre"] = "minecraft:deepslate_gold_ore";
  MinecraftItemTypes2["DeepslateIronOre"] = "minecraft:deepslate_iron_ore";
  MinecraftItemTypes2["DeepslateLapisOre"] = "minecraft:deepslate_lapis_ore";
  MinecraftItemTypes2["DeepslateRedstoneOre"] = "minecraft:deepslate_redstone_ore";
  MinecraftItemTypes2["DeepslateTileSlab"] = "minecraft:deepslate_tile_slab";
  MinecraftItemTypes2["DeepslateTileStairs"] = "minecraft:deepslate_tile_stairs";
  MinecraftItemTypes2["DeepslateTileWall"] = "minecraft:deepslate_tile_wall";
  MinecraftItemTypes2["DeepslateTiles"] = "minecraft:deepslate_tiles";
  MinecraftItemTypes2["Deny"] = "minecraft:deny";
  MinecraftItemTypes2["DetectorRail"] = "minecraft:detector_rail";
  MinecraftItemTypes2["Diamond"] = "minecraft:diamond";
  MinecraftItemTypes2["DiamondAxe"] = "minecraft:diamond_axe";
  MinecraftItemTypes2["DiamondBlock"] = "minecraft:diamond_block";
  MinecraftItemTypes2["DiamondBoots"] = "minecraft:diamond_boots";
  MinecraftItemTypes2["DiamondChestplate"] = "minecraft:diamond_chestplate";
  MinecraftItemTypes2["DiamondHelmet"] = "minecraft:diamond_helmet";
  MinecraftItemTypes2["DiamondHoe"] = "minecraft:diamond_hoe";
  MinecraftItemTypes2["DiamondHorseArmor"] = "minecraft:diamond_horse_armor";
  MinecraftItemTypes2["DiamondLeggings"] = "minecraft:diamond_leggings";
  MinecraftItemTypes2["DiamondNautilusArmor"] = "minecraft:diamond_nautilus_armor";
  MinecraftItemTypes2["DiamondOre"] = "minecraft:diamond_ore";
  MinecraftItemTypes2["DiamondPickaxe"] = "minecraft:diamond_pickaxe";
  MinecraftItemTypes2["DiamondShovel"] = "minecraft:diamond_shovel";
  MinecraftItemTypes2["DiamondSpear"] = "minecraft:diamond_spear";
  MinecraftItemTypes2["DiamondSword"] = "minecraft:diamond_sword";
  MinecraftItemTypes2["Diorite"] = "minecraft:diorite";
  MinecraftItemTypes2["DioriteSlab"] = "minecraft:diorite_slab";
  MinecraftItemTypes2["DioriteStairs"] = "minecraft:diorite_stairs";
  MinecraftItemTypes2["DioriteWall"] = "minecraft:diorite_wall";
  MinecraftItemTypes2["Dirt"] = "minecraft:dirt";
  MinecraftItemTypes2["DirtWithRoots"] = "minecraft:dirt_with_roots";
  MinecraftItemTypes2["DiscFragment5"] = "minecraft:disc_fragment_5";
  MinecraftItemTypes2["Dispenser"] = "minecraft:dispenser";
  MinecraftItemTypes2["DolphinSpawnEgg"] = "minecraft:dolphin_spawn_egg";
  MinecraftItemTypes2["DonkeySpawnEgg"] = "minecraft:donkey_spawn_egg";
  MinecraftItemTypes2["DragonBreath"] = "minecraft:dragon_breath";
  MinecraftItemTypes2["DragonEgg"] = "minecraft:dragon_egg";
  MinecraftItemTypes2["DragonHead"] = "minecraft:dragon_head";
  MinecraftItemTypes2["DriedGhast"] = "minecraft:dried_ghast";
  MinecraftItemTypes2["DriedKelp"] = "minecraft:dried_kelp";
  MinecraftItemTypes2["DriedKelpBlock"] = "minecraft:dried_kelp_block";
  MinecraftItemTypes2["DripstoneBlock"] = "minecraft:dripstone_block";
  MinecraftItemTypes2["Dropper"] = "minecraft:dropper";
  MinecraftItemTypes2["DrownedSpawnEgg"] = "minecraft:drowned_spawn_egg";
  MinecraftItemTypes2["DuneArmorTrimSmithingTemplate"] = "minecraft:dune_armor_trim_smithing_template";
  MinecraftItemTypes2["EchoShard"] = "minecraft:echo_shard";
  MinecraftItemTypes2["Egg"] = "minecraft:egg";
  MinecraftItemTypes2["ElderGuardianSpawnEgg"] = "minecraft:elder_guardian_spawn_egg";
  MinecraftItemTypes2["Elytra"] = "minecraft:elytra";
  MinecraftItemTypes2["Emerald"] = "minecraft:emerald";
  MinecraftItemTypes2["EmeraldBlock"] = "minecraft:emerald_block";
  MinecraftItemTypes2["EmeraldOre"] = "minecraft:emerald_ore";
  MinecraftItemTypes2["EmptyMap"] = "minecraft:empty_map";
  MinecraftItemTypes2["EnchantedBook"] = "minecraft:enchanted_book";
  MinecraftItemTypes2["EnchantedGoldenApple"] = "minecraft:enchanted_golden_apple";
  MinecraftItemTypes2["EnchantingTable"] = "minecraft:enchanting_table";
  MinecraftItemTypes2["EndBrickStairs"] = "minecraft:end_brick_stairs";
  MinecraftItemTypes2["EndBricks"] = "minecraft:end_bricks";
  MinecraftItemTypes2["EndCrystal"] = "minecraft:end_crystal";
  MinecraftItemTypes2["EndPortalFrame"] = "minecraft:end_portal_frame";
  MinecraftItemTypes2["EndRod"] = "minecraft:end_rod";
  MinecraftItemTypes2["EndStone"] = "minecraft:end_stone";
  MinecraftItemTypes2["EndStoneBrickSlab"] = "minecraft:end_stone_brick_slab";
  MinecraftItemTypes2["EndStoneBrickWall"] = "minecraft:end_stone_brick_wall";
  MinecraftItemTypes2["EnderChest"] = "minecraft:ender_chest";
  MinecraftItemTypes2["EnderDragonSpawnEgg"] = "minecraft:ender_dragon_spawn_egg";
  MinecraftItemTypes2["EnderEye"] = "minecraft:ender_eye";
  MinecraftItemTypes2["EnderPearl"] = "minecraft:ender_pearl";
  MinecraftItemTypes2["EndermanSpawnEgg"] = "minecraft:enderman_spawn_egg";
  MinecraftItemTypes2["EndermiteSpawnEgg"] = "minecraft:endermite_spawn_egg";
  MinecraftItemTypes2["EvokerSpawnEgg"] = "minecraft:evoker_spawn_egg";
  MinecraftItemTypes2["ExperienceBottle"] = "minecraft:experience_bottle";
  MinecraftItemTypes2["ExplorerPotterySherd"] = "minecraft:explorer_pottery_sherd";
  MinecraftItemTypes2["ExposedChiseledCopper"] = "minecraft:exposed_chiseled_copper";
  MinecraftItemTypes2["ExposedCopper"] = "minecraft:exposed_copper";
  MinecraftItemTypes2["ExposedCopperBars"] = "minecraft:exposed_copper_bars";
  MinecraftItemTypes2["ExposedCopperBulb"] = "minecraft:exposed_copper_bulb";
  MinecraftItemTypes2["ExposedCopperChain"] = "minecraft:exposed_copper_chain";
  MinecraftItemTypes2["ExposedCopperChest"] = "minecraft:exposed_copper_chest";
  MinecraftItemTypes2["ExposedCopperDoor"] = "minecraft:exposed_copper_door";
  MinecraftItemTypes2["ExposedCopperGolemStatue"] = "minecraft:exposed_copper_golem_statue";
  MinecraftItemTypes2["ExposedCopperGrate"] = "minecraft:exposed_copper_grate";
  MinecraftItemTypes2["ExposedCopperLantern"] = "minecraft:exposed_copper_lantern";
  MinecraftItemTypes2["ExposedCopperTrapdoor"] = "minecraft:exposed_copper_trapdoor";
  MinecraftItemTypes2["ExposedCutCopper"] = "minecraft:exposed_cut_copper";
  MinecraftItemTypes2["ExposedCutCopperSlab"] = "minecraft:exposed_cut_copper_slab";
  MinecraftItemTypes2["ExposedCutCopperStairs"] = "minecraft:exposed_cut_copper_stairs";
  MinecraftItemTypes2["ExposedLightningRod"] = "minecraft:exposed_lightning_rod";
  MinecraftItemTypes2["EyeArmorTrimSmithingTemplate"] = "minecraft:eye_armor_trim_smithing_template";
  MinecraftItemTypes2["Farmland"] = "minecraft:farmland";
  MinecraftItemTypes2["Feather"] = "minecraft:feather";
  MinecraftItemTypes2["FenceGate"] = "minecraft:fence_gate";
  MinecraftItemTypes2["FermentedSpiderEye"] = "minecraft:fermented_spider_eye";
  MinecraftItemTypes2["Fern"] = "minecraft:fern";
  MinecraftItemTypes2["FieldMasonedBannerPattern"] = "minecraft:field_masoned_banner_pattern";
  MinecraftItemTypes2["FilledMap"] = "minecraft:filled_map";
  MinecraftItemTypes2["FireCharge"] = "minecraft:fire_charge";
  MinecraftItemTypes2["FireCoral"] = "minecraft:fire_coral";
  MinecraftItemTypes2["FireCoralBlock"] = "minecraft:fire_coral_block";
  MinecraftItemTypes2["FireCoralFan"] = "minecraft:fire_coral_fan";
  MinecraftItemTypes2["FireflyBush"] = "minecraft:firefly_bush";
  MinecraftItemTypes2["FireworkRocket"] = "minecraft:firework_rocket";
  MinecraftItemTypes2["FireworkStar"] = "minecraft:firework_star";
  MinecraftItemTypes2["FishingRod"] = "minecraft:fishing_rod";
  MinecraftItemTypes2["FletchingTable"] = "minecraft:fletching_table";
  MinecraftItemTypes2["Flint"] = "minecraft:flint";
  MinecraftItemTypes2["FlintAndSteel"] = "minecraft:flint_and_steel";
  MinecraftItemTypes2["FlowArmorTrimSmithingTemplate"] = "minecraft:flow_armor_trim_smithing_template";
  MinecraftItemTypes2["FlowBannerPattern"] = "minecraft:flow_banner_pattern";
  MinecraftItemTypes2["FlowPotterySherd"] = "minecraft:flow_pottery_sherd";
  MinecraftItemTypes2["FlowerBannerPattern"] = "minecraft:flower_banner_pattern";
  MinecraftItemTypes2["FlowerPot"] = "minecraft:flower_pot";
  MinecraftItemTypes2["FloweringAzalea"] = "minecraft:flowering_azalea";
  MinecraftItemTypes2["FoxSpawnEgg"] = "minecraft:fox_spawn_egg";
  MinecraftItemTypes2["Frame"] = "minecraft:frame";
  MinecraftItemTypes2["FriendPotterySherd"] = "minecraft:friend_pottery_sherd";
  MinecraftItemTypes2["FrogSpawn"] = "minecraft:frog_spawn";
  MinecraftItemTypes2["FrogSpawnEgg"] = "minecraft:frog_spawn_egg";
  MinecraftItemTypes2["FrostbiteSpawnEgg"] = "minecraft:frostbite_spawn_egg";
  MinecraftItemTypes2["FrostedIce"] = "minecraft:frosted_ice";
  MinecraftItemTypes2["Furnace"] = "minecraft:furnace";
  MinecraftItemTypes2["GhastSpawnEgg"] = "minecraft:ghast_spawn_egg";
  MinecraftItemTypes2["GhastTear"] = "minecraft:ghast_tear";
  MinecraftItemTypes2["GildedBlackstone"] = "minecraft:gilded_blackstone";
  MinecraftItemTypes2["Glass"] = "minecraft:glass";
  MinecraftItemTypes2["GlassBottle"] = "minecraft:glass_bottle";
  MinecraftItemTypes2["GlassPane"] = "minecraft:glass_pane";
  MinecraftItemTypes2["GlisteringMelonSlice"] = "minecraft:glistering_melon_slice";
  MinecraftItemTypes2["GlobeBannerPattern"] = "minecraft:globe_banner_pattern";
  MinecraftItemTypes2["GlowBerries"] = "minecraft:glow_berries";
  MinecraftItemTypes2["GlowFrame"] = "minecraft:glow_frame";
  MinecraftItemTypes2["GlowInkSac"] = "minecraft:glow_ink_sac";
  MinecraftItemTypes2["GlowLichen"] = "minecraft:glow_lichen";
  MinecraftItemTypes2["GlowSquidSpawnEgg"] = "minecraft:glow_squid_spawn_egg";
  MinecraftItemTypes2["Glowstone"] = "minecraft:glowstone";
  MinecraftItemTypes2["GlowstoneDust"] = "minecraft:glowstone_dust";
  MinecraftItemTypes2["GoatHorn"] = "minecraft:goat_horn";
  MinecraftItemTypes2["GoatSpawnEgg"] = "minecraft:goat_spawn_egg";
  MinecraftItemTypes2["GoldBlock"] = "minecraft:gold_block";
  MinecraftItemTypes2["GoldIngot"] = "minecraft:gold_ingot";
  MinecraftItemTypes2["GoldNugget"] = "minecraft:gold_nugget";
  MinecraftItemTypes2["GoldOre"] = "minecraft:gold_ore";
  MinecraftItemTypes2["GoldenApple"] = "minecraft:golden_apple";
  MinecraftItemTypes2["GoldenAxe"] = "minecraft:golden_axe";
  MinecraftItemTypes2["GoldenBoots"] = "minecraft:golden_boots";
  MinecraftItemTypes2["GoldenCarrot"] = "minecraft:golden_carrot";
  MinecraftItemTypes2["GoldenChestplate"] = "minecraft:golden_chestplate";
  MinecraftItemTypes2["GoldenDandelion"] = "minecraft:golden_dandelion";
  MinecraftItemTypes2["GoldenHelmet"] = "minecraft:golden_helmet";
  MinecraftItemTypes2["GoldenHoe"] = "minecraft:golden_hoe";
  MinecraftItemTypes2["GoldenHorseArmor"] = "minecraft:golden_horse_armor";
  MinecraftItemTypes2["GoldenLeggings"] = "minecraft:golden_leggings";
  MinecraftItemTypes2["GoldenNautilusArmor"] = "minecraft:golden_nautilus_armor";
  MinecraftItemTypes2["GoldenPickaxe"] = "minecraft:golden_pickaxe";
  MinecraftItemTypes2["GoldenRail"] = "minecraft:golden_rail";
  MinecraftItemTypes2["GoldenShovel"] = "minecraft:golden_shovel";
  MinecraftItemTypes2["GoldenSpear"] = "minecraft:golden_spear";
  MinecraftItemTypes2["GoldenSword"] = "minecraft:golden_sword";
  MinecraftItemTypes2["Granite"] = "minecraft:granite";
  MinecraftItemTypes2["GraniteSlab"] = "minecraft:granite_slab";
  MinecraftItemTypes2["GraniteStairs"] = "minecraft:granite_stairs";
  MinecraftItemTypes2["GraniteWall"] = "minecraft:granite_wall";
  MinecraftItemTypes2["GrassBlock"] = "minecraft:grass_block";
  MinecraftItemTypes2["GrassPath"] = "minecraft:grass_path";
  MinecraftItemTypes2["Gravel"] = "minecraft:gravel";
  MinecraftItemTypes2["GrayBundle"] = "minecraft:gray_bundle";
  MinecraftItemTypes2["GrayCandle"] = "minecraft:gray_candle";
  MinecraftItemTypes2["GrayCarpet"] = "minecraft:gray_carpet";
  MinecraftItemTypes2["GrayConcrete"] = "minecraft:gray_concrete";
  MinecraftItemTypes2["GrayConcretePowder"] = "minecraft:gray_concrete_powder";
  MinecraftItemTypes2["GrayConcreteSlab"] = "minecraft:gray_concrete_slab";
  MinecraftItemTypes2["GrayConcreteStairs"] = "minecraft:gray_concrete_stairs";
  MinecraftItemTypes2["GrayCushion"] = "minecraft:gray_cushion";
  MinecraftItemTypes2["GrayDye"] = "minecraft:gray_dye";
  MinecraftItemTypes2["GrayGlazedTerracotta"] = "minecraft:gray_glazed_terracotta";
  MinecraftItemTypes2["GrayHarness"] = "minecraft:gray_harness";
  MinecraftItemTypes2["GrayShulkerBox"] = "minecraft:gray_shulker_box";
  MinecraftItemTypes2["GrayStainedGlass"] = "minecraft:gray_stained_glass";
  MinecraftItemTypes2["GrayStainedGlassPane"] = "minecraft:gray_stained_glass_pane";
  MinecraftItemTypes2["GrayTerracotta"] = "minecraft:gray_terracotta";
  MinecraftItemTypes2["GrayWool"] = "minecraft:gray_wool";
  MinecraftItemTypes2["GrayWoolSlab"] = "minecraft:gray_wool_slab";
  MinecraftItemTypes2["GrayWoolStairs"] = "minecraft:gray_wool_stairs";
  MinecraftItemTypes2["GreenBundle"] = "minecraft:green_bundle";
  MinecraftItemTypes2["GreenCandle"] = "minecraft:green_candle";
  MinecraftItemTypes2["GreenCarpet"] = "minecraft:green_carpet";
  MinecraftItemTypes2["GreenConcrete"] = "minecraft:green_concrete";
  MinecraftItemTypes2["GreenConcretePowder"] = "minecraft:green_concrete_powder";
  MinecraftItemTypes2["GreenConcreteSlab"] = "minecraft:green_concrete_slab";
  MinecraftItemTypes2["GreenConcreteStairs"] = "minecraft:green_concrete_stairs";
  MinecraftItemTypes2["GreenCushion"] = "minecraft:green_cushion";
  MinecraftItemTypes2["GreenDye"] = "minecraft:green_dye";
  MinecraftItemTypes2["GreenGlazedTerracotta"] = "minecraft:green_glazed_terracotta";
  MinecraftItemTypes2["GreenHarness"] = "minecraft:green_harness";
  MinecraftItemTypes2["GreenShulkerBox"] = "minecraft:green_shulker_box";
  MinecraftItemTypes2["GreenStainedGlass"] = "minecraft:green_stained_glass";
  MinecraftItemTypes2["GreenStainedGlassPane"] = "minecraft:green_stained_glass_pane";
  MinecraftItemTypes2["GreenTerracotta"] = "minecraft:green_terracotta";
  MinecraftItemTypes2["GreenWool"] = "minecraft:green_wool";
  MinecraftItemTypes2["GreenWoolSlab"] = "minecraft:green_wool_slab";
  MinecraftItemTypes2["GreenWoolStairs"] = "minecraft:green_wool_stairs";
  MinecraftItemTypes2["Grindstone"] = "minecraft:grindstone";
  MinecraftItemTypes2["GuardianSpawnEgg"] = "minecraft:guardian_spawn_egg";
  MinecraftItemTypes2["Gunpowder"] = "minecraft:gunpowder";
  MinecraftItemTypes2["GusterBannerPattern"] = "minecraft:guster_banner_pattern";
  MinecraftItemTypes2["GusterPotterySherd"] = "minecraft:guster_pottery_sherd";
  MinecraftItemTypes2["HangingRoots"] = "minecraft:hanging_roots";
  MinecraftItemTypes2["HappyGhastSpawnEgg"] = "minecraft:happy_ghast_spawn_egg";
  MinecraftItemTypes2["HardenedClay"] = "minecraft:hardened_clay";
  MinecraftItemTypes2["HayBlock"] = "minecraft:hay_block";
  MinecraftItemTypes2["HeartOfTheSea"] = "minecraft:heart_of_the_sea";
  MinecraftItemTypes2["HeartPotterySherd"] = "minecraft:heart_pottery_sherd";
  MinecraftItemTypes2["HeartbreakPotterySherd"] = "minecraft:heartbreak_pottery_sherd";
  MinecraftItemTypes2["HeavyCore"] = "minecraft:heavy_core";
  MinecraftItemTypes2["HeavyWeightedPressurePlate"] = "minecraft:heavy_weighted_pressure_plate";
  MinecraftItemTypes2["HoglinSpawnEgg"] = "minecraft:hoglin_spawn_egg";
  MinecraftItemTypes2["HoneyBlock"] = "minecraft:honey_block";
  MinecraftItemTypes2["HoneyBottle"] = "minecraft:honey_bottle";
  MinecraftItemTypes2["Honeycomb"] = "minecraft:honeycomb";
  MinecraftItemTypes2["HoneycombBlock"] = "minecraft:honeycomb_block";
  MinecraftItemTypes2["Hopper"] = "minecraft:hopper";
  MinecraftItemTypes2["HopperMinecart"] = "minecraft:hopper_minecart";
  MinecraftItemTypes2["HornCoral"] = "minecraft:horn_coral";
  MinecraftItemTypes2["HornCoralBlock"] = "minecraft:horn_coral_block";
  MinecraftItemTypes2["HornCoralFan"] = "minecraft:horn_coral_fan";
  MinecraftItemTypes2["HorseSpawnEgg"] = "minecraft:horse_spawn_egg";
  MinecraftItemTypes2["HostArmorTrimSmithingTemplate"] = "minecraft:host_armor_trim_smithing_template";
  MinecraftItemTypes2["HowlPotterySherd"] = "minecraft:howl_pottery_sherd";
  MinecraftItemTypes2["HuskSpawnEgg"] = "minecraft:husk_spawn_egg";
  MinecraftItemTypes2["Ice"] = "minecraft:ice";
  MinecraftItemTypes2["IceBall"] = "minecraft:ice_ball";
  MinecraftItemTypes2["IceCrystal"] = "minecraft:ice_crystal";
  MinecraftItemTypes2["Icicle"] = "minecraft:icicle";
  MinecraftItemTypes2["InfestedChiseledStoneBricks"] = "minecraft:infested_chiseled_stone_bricks";
  MinecraftItemTypes2["InfestedCobblestone"] = "minecraft:infested_cobblestone";
  MinecraftItemTypes2["InfestedCrackedStoneBricks"] = "minecraft:infested_cracked_stone_bricks";
  MinecraftItemTypes2["InfestedDeepslate"] = "minecraft:infested_deepslate";
  MinecraftItemTypes2["InfestedMossyStoneBricks"] = "minecraft:infested_mossy_stone_bricks";
  MinecraftItemTypes2["InfestedStone"] = "minecraft:infested_stone";
  MinecraftItemTypes2["InfestedStoneBricks"] = "minecraft:infested_stone_bricks";
  MinecraftItemTypes2["InkSac"] = "minecraft:ink_sac";
  MinecraftItemTypes2["IronAxe"] = "minecraft:iron_axe";
  MinecraftItemTypes2["IronBars"] = "minecraft:iron_bars";
  MinecraftItemTypes2["IronBlock"] = "minecraft:iron_block";
  MinecraftItemTypes2["IronBoots"] = "minecraft:iron_boots";
  MinecraftItemTypes2["IronChain"] = "minecraft:iron_chain";
  MinecraftItemTypes2["IronChestplate"] = "minecraft:iron_chestplate";
  MinecraftItemTypes2["IronDoor"] = "minecraft:iron_door";
  MinecraftItemTypes2["IronGolemSpawnEgg"] = "minecraft:iron_golem_spawn_egg";
  MinecraftItemTypes2["IronHelmet"] = "minecraft:iron_helmet";
  MinecraftItemTypes2["IronHoe"] = "minecraft:iron_hoe";
  MinecraftItemTypes2["IronHorseArmor"] = "minecraft:iron_horse_armor";
  MinecraftItemTypes2["IronIngot"] = "minecraft:iron_ingot";
  MinecraftItemTypes2["IronLeggings"] = "minecraft:iron_leggings";
  MinecraftItemTypes2["IronNautilusArmor"] = "minecraft:iron_nautilus_armor";
  MinecraftItemTypes2["IronNugget"] = "minecraft:iron_nugget";
  MinecraftItemTypes2["IronOre"] = "minecraft:iron_ore";
  MinecraftItemTypes2["IronPickaxe"] = "minecraft:iron_pickaxe";
  MinecraftItemTypes2["IronShovel"] = "minecraft:iron_shovel";
  MinecraftItemTypes2["IronSpear"] = "minecraft:iron_spear";
  MinecraftItemTypes2["IronSword"] = "minecraft:iron_sword";
  MinecraftItemTypes2["IronTrapdoor"] = "minecraft:iron_trapdoor";
  MinecraftItemTypes2["Jigsaw"] = "minecraft:jigsaw";
  MinecraftItemTypes2["Jukebox"] = "minecraft:jukebox";
  MinecraftItemTypes2["JungleBoat"] = "minecraft:jungle_boat";
  MinecraftItemTypes2["JungleButton"] = "minecraft:jungle_button";
  MinecraftItemTypes2["JungleChestBoat"] = "minecraft:jungle_chest_boat";
  MinecraftItemTypes2["JungleDoor"] = "minecraft:jungle_door";
  MinecraftItemTypes2["JungleFence"] = "minecraft:jungle_fence";
  MinecraftItemTypes2["JungleFenceGate"] = "minecraft:jungle_fence_gate";
  MinecraftItemTypes2["JungleHangingSign"] = "minecraft:jungle_hanging_sign";
  MinecraftItemTypes2["JungleLeaves"] = "minecraft:jungle_leaves";
  MinecraftItemTypes2["JungleLog"] = "minecraft:jungle_log";
  MinecraftItemTypes2["JunglePlanks"] = "minecraft:jungle_planks";
  MinecraftItemTypes2["JunglePressurePlate"] = "minecraft:jungle_pressure_plate";
  MinecraftItemTypes2["JungleSapling"] = "minecraft:jungle_sapling";
  MinecraftItemTypes2["JungleShelf"] = "minecraft:jungle_shelf";
  MinecraftItemTypes2["JungleSign"] = "minecraft:jungle_sign";
  MinecraftItemTypes2["JungleSlab"] = "minecraft:jungle_slab";
  MinecraftItemTypes2["JungleStairs"] = "minecraft:jungle_stairs";
  MinecraftItemTypes2["JungleTrapdoor"] = "minecraft:jungle_trapdoor";
  MinecraftItemTypes2["JungleWood"] = "minecraft:jungle_wood";
  MinecraftItemTypes2["Kelp"] = "minecraft:kelp";
  MinecraftItemTypes2["Ladder"] = "minecraft:ladder";
  MinecraftItemTypes2["Lantern"] = "minecraft:lantern";
  MinecraftItemTypes2["LapisBlock"] = "minecraft:lapis_block";
  MinecraftItemTypes2["LapisLazuli"] = "minecraft:lapis_lazuli";
  MinecraftItemTypes2["LapisOre"] = "minecraft:lapis_ore";
  MinecraftItemTypes2["LargeAmethystBud"] = "minecraft:large_amethyst_bud";
  MinecraftItemTypes2["LargeFern"] = "minecraft:large_fern";
  MinecraftItemTypes2["LavaBucket"] = "minecraft:lava_bucket";
  MinecraftItemTypes2["Lead"] = "minecraft:lead";
  MinecraftItemTypes2["LeafLitter"] = "minecraft:leaf_litter";
  MinecraftItemTypes2["Leather"] = "minecraft:leather";
  MinecraftItemTypes2["LeatherBoots"] = "minecraft:leather_boots";
  MinecraftItemTypes2["LeatherChestplate"] = "minecraft:leather_chestplate";
  MinecraftItemTypes2["LeatherHelmet"] = "minecraft:leather_helmet";
  MinecraftItemTypes2["LeatherHorseArmor"] = "minecraft:leather_horse_armor";
  MinecraftItemTypes2["LeatherLeggings"] = "minecraft:leather_leggings";
  MinecraftItemTypes2["Lectern"] = "minecraft:lectern";
  MinecraftItemTypes2["Lever"] = "minecraft:lever";
  MinecraftItemTypes2["LightBlock0"] = "minecraft:light_block_0";
  MinecraftItemTypes2["LightBlock1"] = "minecraft:light_block_1";
  MinecraftItemTypes2["LightBlock10"] = "minecraft:light_block_10";
  MinecraftItemTypes2["LightBlock11"] = "minecraft:light_block_11";
  MinecraftItemTypes2["LightBlock12"] = "minecraft:light_block_12";
  MinecraftItemTypes2["LightBlock13"] = "minecraft:light_block_13";
  MinecraftItemTypes2["LightBlock14"] = "minecraft:light_block_14";
  MinecraftItemTypes2["LightBlock15"] = "minecraft:light_block_15";
  MinecraftItemTypes2["LightBlock2"] = "minecraft:light_block_2";
  MinecraftItemTypes2["LightBlock3"] = "minecraft:light_block_3";
  MinecraftItemTypes2["LightBlock4"] = "minecraft:light_block_4";
  MinecraftItemTypes2["LightBlock5"] = "minecraft:light_block_5";
  MinecraftItemTypes2["LightBlock6"] = "minecraft:light_block_6";
  MinecraftItemTypes2["LightBlock7"] = "minecraft:light_block_7";
  MinecraftItemTypes2["LightBlock8"] = "minecraft:light_block_8";
  MinecraftItemTypes2["LightBlock9"] = "minecraft:light_block_9";
  MinecraftItemTypes2["LightBlueBundle"] = "minecraft:light_blue_bundle";
  MinecraftItemTypes2["LightBlueCandle"] = "minecraft:light_blue_candle";
  MinecraftItemTypes2["LightBlueCarpet"] = "minecraft:light_blue_carpet";
  MinecraftItemTypes2["LightBlueConcrete"] = "minecraft:light_blue_concrete";
  MinecraftItemTypes2["LightBlueConcretePowder"] = "minecraft:light_blue_concrete_powder";
  MinecraftItemTypes2["LightBlueConcreteSlab"] = "minecraft:light_blue_concrete_slab";
  MinecraftItemTypes2["LightBlueConcreteStairs"] = "minecraft:light_blue_concrete_stairs";
  MinecraftItemTypes2["LightBlueCushion"] = "minecraft:light_blue_cushion";
  MinecraftItemTypes2["LightBlueDye"] = "minecraft:light_blue_dye";
  MinecraftItemTypes2["LightBlueGlazedTerracotta"] = "minecraft:light_blue_glazed_terracotta";
  MinecraftItemTypes2["LightBlueHarness"] = "minecraft:light_blue_harness";
  MinecraftItemTypes2["LightBlueShulkerBox"] = "minecraft:light_blue_shulker_box";
  MinecraftItemTypes2["LightBlueStainedGlass"] = "minecraft:light_blue_stained_glass";
  MinecraftItemTypes2["LightBlueStainedGlassPane"] = "minecraft:light_blue_stained_glass_pane";
  MinecraftItemTypes2["LightBlueTerracotta"] = "minecraft:light_blue_terracotta";
  MinecraftItemTypes2["LightBlueWool"] = "minecraft:light_blue_wool";
  MinecraftItemTypes2["LightBlueWoolSlab"] = "minecraft:light_blue_wool_slab";
  MinecraftItemTypes2["LightBlueWoolStairs"] = "minecraft:light_blue_wool_stairs";
  MinecraftItemTypes2["LightGrayBundle"] = "minecraft:light_gray_bundle";
  MinecraftItemTypes2["LightGrayCandle"] = "minecraft:light_gray_candle";
  MinecraftItemTypes2["LightGrayCarpet"] = "minecraft:light_gray_carpet";
  MinecraftItemTypes2["LightGrayConcrete"] = "minecraft:light_gray_concrete";
  MinecraftItemTypes2["LightGrayConcretePowder"] = "minecraft:light_gray_concrete_powder";
  MinecraftItemTypes2["LightGrayConcreteSlab"] = "minecraft:light_gray_concrete_slab";
  MinecraftItemTypes2["LightGrayConcreteStairs"] = "minecraft:light_gray_concrete_stairs";
  MinecraftItemTypes2["LightGrayCushion"] = "minecraft:light_gray_cushion";
  MinecraftItemTypes2["LightGrayDye"] = "minecraft:light_gray_dye";
  MinecraftItemTypes2["LightGrayHarness"] = "minecraft:light_gray_harness";
  MinecraftItemTypes2["LightGrayShulkerBox"] = "minecraft:light_gray_shulker_box";
  MinecraftItemTypes2["LightGrayStainedGlass"] = "minecraft:light_gray_stained_glass";
  MinecraftItemTypes2["LightGrayStainedGlassPane"] = "minecraft:light_gray_stained_glass_pane";
  MinecraftItemTypes2["LightGrayTerracotta"] = "minecraft:light_gray_terracotta";
  MinecraftItemTypes2["LightGrayWool"] = "minecraft:light_gray_wool";
  MinecraftItemTypes2["LightGrayWoolSlab"] = "minecraft:light_gray_wool_slab";
  MinecraftItemTypes2["LightGrayWoolStairs"] = "minecraft:light_gray_wool_stairs";
  MinecraftItemTypes2["LightWeightedPressurePlate"] = "minecraft:light_weighted_pressure_plate";
  MinecraftItemTypes2["LightningRod"] = "minecraft:lightning_rod";
  MinecraftItemTypes2["Lilac"] = "minecraft:lilac";
  MinecraftItemTypes2["LilyOfTheValley"] = "minecraft:lily_of_the_valley";
  MinecraftItemTypes2["LimeBundle"] = "minecraft:lime_bundle";
  MinecraftItemTypes2["LimeCandle"] = "minecraft:lime_candle";
  MinecraftItemTypes2["LimeCarpet"] = "minecraft:lime_carpet";
  MinecraftItemTypes2["LimeConcrete"] = "minecraft:lime_concrete";
  MinecraftItemTypes2["LimeConcretePowder"] = "minecraft:lime_concrete_powder";
  MinecraftItemTypes2["LimeConcreteSlab"] = "minecraft:lime_concrete_slab";
  MinecraftItemTypes2["LimeConcreteStairs"] = "minecraft:lime_concrete_stairs";
  MinecraftItemTypes2["LimeCushion"] = "minecraft:lime_cushion";
  MinecraftItemTypes2["LimeDye"] = "minecraft:lime_dye";
  MinecraftItemTypes2["LimeGlazedTerracotta"] = "minecraft:lime_glazed_terracotta";
  MinecraftItemTypes2["LimeHarness"] = "minecraft:lime_harness";
  MinecraftItemTypes2["LimeShulkerBox"] = "minecraft:lime_shulker_box";
  MinecraftItemTypes2["LimeStainedGlass"] = "minecraft:lime_stained_glass";
  MinecraftItemTypes2["LimeStainedGlassPane"] = "minecraft:lime_stained_glass_pane";
  MinecraftItemTypes2["LimeTerracotta"] = "minecraft:lime_terracotta";
  MinecraftItemTypes2["LimeWool"] = "minecraft:lime_wool";
  MinecraftItemTypes2["LimeWoolSlab"] = "minecraft:lime_wool_slab";
  MinecraftItemTypes2["LimeWoolStairs"] = "minecraft:lime_wool_stairs";
  MinecraftItemTypes2["LingeringPotion"] = "minecraft:lingering_potion";
  MinecraftItemTypes2["LitPumpkin"] = "minecraft:lit_pumpkin";
  MinecraftItemTypes2["LlamaSpawnEgg"] = "minecraft:llama_spawn_egg";
  MinecraftItemTypes2["Lodestone"] = "minecraft:lodestone";
  MinecraftItemTypes2["LodestoneCompass"] = "minecraft:lodestone_compass";
  MinecraftItemTypes2["Loom"] = "minecraft:loom";
  MinecraftItemTypes2["Mace"] = "minecraft:mace";
  MinecraftItemTypes2["MagentaBundle"] = "minecraft:magenta_bundle";
  MinecraftItemTypes2["MagentaCandle"] = "minecraft:magenta_candle";
  MinecraftItemTypes2["MagentaCarpet"] = "minecraft:magenta_carpet";
  MinecraftItemTypes2["MagentaConcrete"] = "minecraft:magenta_concrete";
  MinecraftItemTypes2["MagentaConcretePowder"] = "minecraft:magenta_concrete_powder";
  MinecraftItemTypes2["MagentaConcreteSlab"] = "minecraft:magenta_concrete_slab";
  MinecraftItemTypes2["MagentaConcreteStairs"] = "minecraft:magenta_concrete_stairs";
  MinecraftItemTypes2["MagentaCushion"] = "minecraft:magenta_cushion";
  MinecraftItemTypes2["MagentaDye"] = "minecraft:magenta_dye";
  MinecraftItemTypes2["MagentaGlazedTerracotta"] = "minecraft:magenta_glazed_terracotta";
  MinecraftItemTypes2["MagentaHarness"] = "minecraft:magenta_harness";
  MinecraftItemTypes2["MagentaShulkerBox"] = "minecraft:magenta_shulker_box";
  MinecraftItemTypes2["MagentaStainedGlass"] = "minecraft:magenta_stained_glass";
  MinecraftItemTypes2["MagentaStainedGlassPane"] = "minecraft:magenta_stained_glass_pane";
  MinecraftItemTypes2["MagentaTerracotta"] = "minecraft:magenta_terracotta";
  MinecraftItemTypes2["MagentaWool"] = "minecraft:magenta_wool";
  MinecraftItemTypes2["MagentaWoolSlab"] = "minecraft:magenta_wool_slab";
  MinecraftItemTypes2["MagentaWoolStairs"] = "minecraft:magenta_wool_stairs";
  MinecraftItemTypes2["Magma"] = "minecraft:magma";
  MinecraftItemTypes2["MagmaCream"] = "minecraft:magma_cream";
  MinecraftItemTypes2["MagmaCubeSpawnEgg"] = "minecraft:magma_cube_spawn_egg";
  MinecraftItemTypes2["MangroveBoat"] = "minecraft:mangrove_boat";
  MinecraftItemTypes2["MangroveButton"] = "minecraft:mangrove_button";
  MinecraftItemTypes2["MangroveChestBoat"] = "minecraft:mangrove_chest_boat";
  MinecraftItemTypes2["MangroveDoor"] = "minecraft:mangrove_door";
  MinecraftItemTypes2["MangroveFence"] = "minecraft:mangrove_fence";
  MinecraftItemTypes2["MangroveFenceGate"] = "minecraft:mangrove_fence_gate";
  MinecraftItemTypes2["MangroveHangingSign"] = "minecraft:mangrove_hanging_sign";
  MinecraftItemTypes2["MangroveLeaves"] = "minecraft:mangrove_leaves";
  MinecraftItemTypes2["MangroveLog"] = "minecraft:mangrove_log";
  MinecraftItemTypes2["MangrovePlanks"] = "minecraft:mangrove_planks";
  MinecraftItemTypes2["MangrovePressurePlate"] = "minecraft:mangrove_pressure_plate";
  MinecraftItemTypes2["MangrovePropagule"] = "minecraft:mangrove_propagule";
  MinecraftItemTypes2["MangroveRoots"] = "minecraft:mangrove_roots";
  MinecraftItemTypes2["MangroveShelf"] = "minecraft:mangrove_shelf";
  MinecraftItemTypes2["MangroveSign"] = "minecraft:mangrove_sign";
  MinecraftItemTypes2["MangroveSlab"] = "minecraft:mangrove_slab";
  MinecraftItemTypes2["MangroveStairs"] = "minecraft:mangrove_stairs";
  MinecraftItemTypes2["MangroveTrapdoor"] = "minecraft:mangrove_trapdoor";
  MinecraftItemTypes2["MangroveWood"] = "minecraft:mangrove_wood";
  MinecraftItemTypes2["MediumAmethystBud"] = "minecraft:medium_amethyst_bud";
  MinecraftItemTypes2["MelonBlock"] = "minecraft:melon_block";
  MinecraftItemTypes2["MelonSeeds"] = "minecraft:melon_seeds";
  MinecraftItemTypes2["MelonSlice"] = "minecraft:melon_slice";
  MinecraftItemTypes2["MilkBucket"] = "minecraft:milk_bucket";
  MinecraftItemTypes2["Minecart"] = "minecraft:minecart";
  MinecraftItemTypes2["MinerPotterySherd"] = "minecraft:miner_pottery_sherd";
  MinecraftItemTypes2["MobSpawner"] = "minecraft:mob_spawner";
  MinecraftItemTypes2["MojangBannerPattern"] = "minecraft:mojang_banner_pattern";
  MinecraftItemTypes2["MooshroomSpawnEgg"] = "minecraft:mooshroom_spawn_egg";
  MinecraftItemTypes2["MossBlock"] = "minecraft:moss_block";
  MinecraftItemTypes2["MossCarpet"] = "minecraft:moss_carpet";
  MinecraftItemTypes2["MossyCobblestone"] = "minecraft:mossy_cobblestone";
  MinecraftItemTypes2["MossyCobblestoneSlab"] = "minecraft:mossy_cobblestone_slab";
  MinecraftItemTypes2["MossyCobblestoneStairs"] = "minecraft:mossy_cobblestone_stairs";
  MinecraftItemTypes2["MossyCobblestoneWall"] = "minecraft:mossy_cobblestone_wall";
  MinecraftItemTypes2["MossyStoneBrickSlab"] = "minecraft:mossy_stone_brick_slab";
  MinecraftItemTypes2["MossyStoneBrickStairs"] = "minecraft:mossy_stone_brick_stairs";
  MinecraftItemTypes2["MossyStoneBrickWall"] = "minecraft:mossy_stone_brick_wall";
  MinecraftItemTypes2["MossyStoneBricks"] = "minecraft:mossy_stone_bricks";
  MinecraftItemTypes2["MournerPotterySherd"] = "minecraft:mourner_pottery_sherd";
  MinecraftItemTypes2["Mud"] = "minecraft:mud";
  MinecraftItemTypes2["MudBrickSlab"] = "minecraft:mud_brick_slab";
  MinecraftItemTypes2["MudBrickStairs"] = "minecraft:mud_brick_stairs";
  MinecraftItemTypes2["MudBrickWall"] = "minecraft:mud_brick_wall";
  MinecraftItemTypes2["MudBricks"] = "minecraft:mud_bricks";
  MinecraftItemTypes2["MuddyMangroveRoots"] = "minecraft:muddy_mangrove_roots";
  MinecraftItemTypes2["MuleSpawnEgg"] = "minecraft:mule_spawn_egg";
  MinecraftItemTypes2["MushroomStem"] = "minecraft:mushroom_stem";
  MinecraftItemTypes2["MushroomStew"] = "minecraft:mushroom_stew";
  MinecraftItemTypes2["MusicDisc11"] = "minecraft:music_disc_11";
  MinecraftItemTypes2["MusicDisc13"] = "minecraft:music_disc_13";
  MinecraftItemTypes2["MusicDisc5"] = "minecraft:music_disc_5";
  MinecraftItemTypes2["MusicDiscBlocks"] = "minecraft:music_disc_blocks";
  MinecraftItemTypes2["MusicDiscBounce"] = "minecraft:music_disc_bounce";
  MinecraftItemTypes2["MusicDiscCat"] = "minecraft:music_disc_cat";
  MinecraftItemTypes2["MusicDiscChirp"] = "minecraft:music_disc_chirp";
  MinecraftItemTypes2["MusicDiscCreator"] = "minecraft:music_disc_creator";
  MinecraftItemTypes2["MusicDiscCreatorMusicBox"] = "minecraft:music_disc_creator_music_box";
  MinecraftItemTypes2["MusicDiscFar"] = "minecraft:music_disc_far";
  MinecraftItemTypes2["MusicDiscFlurry"] = "minecraft:music_disc_flurry";
  MinecraftItemTypes2["MusicDiscLavaChicken"] = "minecraft:music_disc_lava_chicken";
  MinecraftItemTypes2["MusicDiscMall"] = "minecraft:music_disc_mall";
  MinecraftItemTypes2["MusicDiscMellohi"] = "minecraft:music_disc_mellohi";
  MinecraftItemTypes2["MusicDiscOtherside"] = "minecraft:music_disc_otherside";
  MinecraftItemTypes2["MusicDiscPigstep"] = "minecraft:music_disc_pigstep";
  MinecraftItemTypes2["MusicDiscPrecipice"] = "minecraft:music_disc_precipice";
  MinecraftItemTypes2["MusicDiscRelic"] = "minecraft:music_disc_relic";
  MinecraftItemTypes2["MusicDiscStal"] = "minecraft:music_disc_stal";
  MinecraftItemTypes2["MusicDiscStrad"] = "minecraft:music_disc_strad";
  MinecraftItemTypes2["MusicDiscTears"] = "minecraft:music_disc_tears";
  MinecraftItemTypes2["MusicDiscWait"] = "minecraft:music_disc_wait";
  MinecraftItemTypes2["MusicDiscWard"] = "minecraft:music_disc_ward";
  MinecraftItemTypes2["Mutton"] = "minecraft:mutton";
  MinecraftItemTypes2["Mycelium"] = "minecraft:mycelium";
  MinecraftItemTypes2["NameTag"] = "minecraft:name_tag";
  MinecraftItemTypes2["NautilusShell"] = "minecraft:nautilus_shell";
  MinecraftItemTypes2["NautilusSpawnEgg"] = "minecraft:nautilus_spawn_egg";
  MinecraftItemTypes2["NetherBrick"] = "minecraft:nether_brick";
  MinecraftItemTypes2["NetherBrickFence"] = "minecraft:nether_brick_fence";
  MinecraftItemTypes2["NetherBrickSlab"] = "minecraft:nether_brick_slab";
  MinecraftItemTypes2["NetherBrickStairs"] = "minecraft:nether_brick_stairs";
  MinecraftItemTypes2["NetherBrickWall"] = "minecraft:nether_brick_wall";
  MinecraftItemTypes2["NetherGoldOre"] = "minecraft:nether_gold_ore";
  MinecraftItemTypes2["NetherSprouts"] = "minecraft:nether_sprouts";
  MinecraftItemTypes2["NetherStar"] = "minecraft:nether_star";
  MinecraftItemTypes2["NetherWart"] = "minecraft:nether_wart";
  MinecraftItemTypes2["NetherWartBlock"] = "minecraft:nether_wart_block";
  MinecraftItemTypes2["Netherbrick"] = "minecraft:netherbrick";
  MinecraftItemTypes2["NetheriteAxe"] = "minecraft:netherite_axe";
  MinecraftItemTypes2["NetheriteBlock"] = "minecraft:netherite_block";
  MinecraftItemTypes2["NetheriteBoots"] = "minecraft:netherite_boots";
  MinecraftItemTypes2["NetheriteChestplate"] = "minecraft:netherite_chestplate";
  MinecraftItemTypes2["NetheriteHelmet"] = "minecraft:netherite_helmet";
  MinecraftItemTypes2["NetheriteHoe"] = "minecraft:netherite_hoe";
  MinecraftItemTypes2["NetheriteHorseArmor"] = "minecraft:netherite_horse_armor";
  MinecraftItemTypes2["NetheriteIngot"] = "minecraft:netherite_ingot";
  MinecraftItemTypes2["NetheriteLeggings"] = "minecraft:netherite_leggings";
  MinecraftItemTypes2["NetheriteNautilusArmor"] = "minecraft:netherite_nautilus_armor";
  MinecraftItemTypes2["NetheritePickaxe"] = "minecraft:netherite_pickaxe";
  MinecraftItemTypes2["NetheriteScrap"] = "minecraft:netherite_scrap";
  MinecraftItemTypes2["NetheriteShovel"] = "minecraft:netherite_shovel";
  MinecraftItemTypes2["NetheriteSpear"] = "minecraft:netherite_spear";
  MinecraftItemTypes2["NetheriteSword"] = "minecraft:netherite_sword";
  MinecraftItemTypes2["NetheriteUpgradeSmithingTemplate"] = "minecraft:netherite_upgrade_smithing_template";
  MinecraftItemTypes2["Netherrack"] = "minecraft:netherrack";
  MinecraftItemTypes2["NormalStoneSlab"] = "minecraft:normal_stone_slab";
  MinecraftItemTypes2["NormalStoneStairs"] = "minecraft:normal_stone_stairs";
  MinecraftItemTypes2["Noteblock"] = "minecraft:noteblock";
  MinecraftItemTypes2["OakBoat"] = "minecraft:oak_boat";
  MinecraftItemTypes2["OakChestBoat"] = "minecraft:oak_chest_boat";
  MinecraftItemTypes2["OakFence"] = "minecraft:oak_fence";
  MinecraftItemTypes2["OakHangingSign"] = "minecraft:oak_hanging_sign";
  MinecraftItemTypes2["OakLeaves"] = "minecraft:oak_leaves";
  MinecraftItemTypes2["OakLog"] = "minecraft:oak_log";
  MinecraftItemTypes2["OakPlanks"] = "minecraft:oak_planks";
  MinecraftItemTypes2["OakSapling"] = "minecraft:oak_sapling";
  MinecraftItemTypes2["OakShelf"] = "minecraft:oak_shelf";
  MinecraftItemTypes2["OakSign"] = "minecraft:oak_sign";
  MinecraftItemTypes2["OakSlab"] = "minecraft:oak_slab";
  MinecraftItemTypes2["OakStairs"] = "minecraft:oak_stairs";
  MinecraftItemTypes2["OakWood"] = "minecraft:oak_wood";
  MinecraftItemTypes2["Observer"] = "minecraft:observer";
  MinecraftItemTypes2["Obsidian"] = "minecraft:obsidian";
  MinecraftItemTypes2["OcelotSpawnEgg"] = "minecraft:ocelot_spawn_egg";
  MinecraftItemTypes2["OchreFroglight"] = "minecraft:ochre_froglight";
  MinecraftItemTypes2["OminousBottle"] = "minecraft:ominous_bottle";
  MinecraftItemTypes2["OminousTrialKey"] = "minecraft:ominous_trial_key";
  MinecraftItemTypes2["OpenEyeblossom"] = "minecraft:open_eyeblossom";
  MinecraftItemTypes2["OrangeBundle"] = "minecraft:orange_bundle";
  MinecraftItemTypes2["OrangeCandle"] = "minecraft:orange_candle";
  MinecraftItemTypes2["OrangeCarpet"] = "minecraft:orange_carpet";
  MinecraftItemTypes2["OrangeConcrete"] = "minecraft:orange_concrete";
  MinecraftItemTypes2["OrangeConcretePowder"] = "minecraft:orange_concrete_powder";
  MinecraftItemTypes2["OrangeConcreteSlab"] = "minecraft:orange_concrete_slab";
  MinecraftItemTypes2["OrangeConcreteStairs"] = "minecraft:orange_concrete_stairs";
  MinecraftItemTypes2["OrangeCushion"] = "minecraft:orange_cushion";
  MinecraftItemTypes2["OrangeDye"] = "minecraft:orange_dye";
  MinecraftItemTypes2["OrangeGlazedTerracotta"] = "minecraft:orange_glazed_terracotta";
  MinecraftItemTypes2["OrangeHarness"] = "minecraft:orange_harness";
  MinecraftItemTypes2["OrangePoplarLeaves"] = "minecraft:orange_poplar_leaves";
  MinecraftItemTypes2["OrangeShulkerBox"] = "minecraft:orange_shulker_box";
  MinecraftItemTypes2["OrangeStainedGlass"] = "minecraft:orange_stained_glass";
  MinecraftItemTypes2["OrangeStainedGlassPane"] = "minecraft:orange_stained_glass_pane";
  MinecraftItemTypes2["OrangeTerracotta"] = "minecraft:orange_terracotta";
  MinecraftItemTypes2["OrangeTulip"] = "minecraft:orange_tulip";
  MinecraftItemTypes2["OrangeWool"] = "minecraft:orange_wool";
  MinecraftItemTypes2["OrangeWoolSlab"] = "minecraft:orange_wool_slab";
  MinecraftItemTypes2["OrangeWoolStairs"] = "minecraft:orange_wool_stairs";
  MinecraftItemTypes2["OxeyeDaisy"] = "minecraft:oxeye_daisy";
  MinecraftItemTypes2["OxidizedChiseledCopper"] = "minecraft:oxidized_chiseled_copper";
  MinecraftItemTypes2["OxidizedCopper"] = "minecraft:oxidized_copper";
  MinecraftItemTypes2["OxidizedCopperBars"] = "minecraft:oxidized_copper_bars";
  MinecraftItemTypes2["OxidizedCopperBulb"] = "minecraft:oxidized_copper_bulb";
  MinecraftItemTypes2["OxidizedCopperChain"] = "minecraft:oxidized_copper_chain";
  MinecraftItemTypes2["OxidizedCopperChest"] = "minecraft:oxidized_copper_chest";
  MinecraftItemTypes2["OxidizedCopperDoor"] = "minecraft:oxidized_copper_door";
  MinecraftItemTypes2["OxidizedCopperGolemStatue"] = "minecraft:oxidized_copper_golem_statue";
  MinecraftItemTypes2["OxidizedCopperGrate"] = "minecraft:oxidized_copper_grate";
  MinecraftItemTypes2["OxidizedCopperLantern"] = "minecraft:oxidized_copper_lantern";
  MinecraftItemTypes2["OxidizedCopperTrapdoor"] = "minecraft:oxidized_copper_trapdoor";
  MinecraftItemTypes2["OxidizedCutCopper"] = "minecraft:oxidized_cut_copper";
  MinecraftItemTypes2["OxidizedCutCopperSlab"] = "minecraft:oxidized_cut_copper_slab";
  MinecraftItemTypes2["OxidizedCutCopperStairs"] = "minecraft:oxidized_cut_copper_stairs";
  MinecraftItemTypes2["OxidizedLightningRod"] = "minecraft:oxidized_lightning_rod";
  MinecraftItemTypes2["PackedIce"] = "minecraft:packed_ice";
  MinecraftItemTypes2["PackedIceBrickSlab"] = "minecraft:packed_ice_brick_slab";
  MinecraftItemTypes2["PackedIceBrickStairs"] = "minecraft:packed_ice_brick_stairs";
  MinecraftItemTypes2["PackedIceBrickWall"] = "minecraft:packed_ice_brick_wall";
  MinecraftItemTypes2["PackedIceBricks"] = "minecraft:packed_ice_bricks";
  MinecraftItemTypes2["PackedMud"] = "minecraft:packed_mud";
  MinecraftItemTypes2["Painting"] = "minecraft:painting";
  MinecraftItemTypes2["PaleHangingMoss"] = "minecraft:pale_hanging_moss";
  MinecraftItemTypes2["PaleMossBlock"] = "minecraft:pale_moss_block";
  MinecraftItemTypes2["PaleMossCarpet"] = "minecraft:pale_moss_carpet";
  MinecraftItemTypes2["PaleOakBoat"] = "minecraft:pale_oak_boat";
  MinecraftItemTypes2["PaleOakButton"] = "minecraft:pale_oak_button";
  MinecraftItemTypes2["PaleOakChestBoat"] = "minecraft:pale_oak_chest_boat";
  MinecraftItemTypes2["PaleOakDoor"] = "minecraft:pale_oak_door";
  MinecraftItemTypes2["PaleOakFence"] = "minecraft:pale_oak_fence";
  MinecraftItemTypes2["PaleOakFenceGate"] = "minecraft:pale_oak_fence_gate";
  MinecraftItemTypes2["PaleOakHangingSign"] = "minecraft:pale_oak_hanging_sign";
  MinecraftItemTypes2["PaleOakLeaves"] = "minecraft:pale_oak_leaves";
  MinecraftItemTypes2["PaleOakLog"] = "minecraft:pale_oak_log";
  MinecraftItemTypes2["PaleOakPlanks"] = "minecraft:pale_oak_planks";
  MinecraftItemTypes2["PaleOakPressurePlate"] = "minecraft:pale_oak_pressure_plate";
  MinecraftItemTypes2["PaleOakSapling"] = "minecraft:pale_oak_sapling";
  MinecraftItemTypes2["PaleOakShelf"] = "minecraft:pale_oak_shelf";
  MinecraftItemTypes2["PaleOakSign"] = "minecraft:pale_oak_sign";
  MinecraftItemTypes2["PaleOakSlab"] = "minecraft:pale_oak_slab";
  MinecraftItemTypes2["PaleOakStairs"] = "minecraft:pale_oak_stairs";
  MinecraftItemTypes2["PaleOakTrapdoor"] = "minecraft:pale_oak_trapdoor";
  MinecraftItemTypes2["PaleOakWood"] = "minecraft:pale_oak_wood";
  MinecraftItemTypes2["PandaSpawnEgg"] = "minecraft:panda_spawn_egg";
  MinecraftItemTypes2["Paper"] = "minecraft:paper";
  MinecraftItemTypes2["ParchedSpawnEgg"] = "minecraft:parched_spawn_egg";
  MinecraftItemTypes2["ParrotSpawnEgg"] = "minecraft:parrot_spawn_egg";
  MinecraftItemTypes2["PearlescentFroglight"] = "minecraft:pearlescent_froglight";
  MinecraftItemTypes2["Peony"] = "minecraft:peony";
  MinecraftItemTypes2["PetrifiedOakSlab"] = "minecraft:petrified_oak_slab";
  MinecraftItemTypes2["PhantomMembrane"] = "minecraft:phantom_membrane";
  MinecraftItemTypes2["PhantomSpawnEgg"] = "minecraft:phantom_spawn_egg";
  MinecraftItemTypes2["PigSpawnEgg"] = "minecraft:pig_spawn_egg";
  MinecraftItemTypes2["PiglinBannerPattern"] = "minecraft:piglin_banner_pattern";
  MinecraftItemTypes2["PiglinBruteSpawnEgg"] = "minecraft:piglin_brute_spawn_egg";
  MinecraftItemTypes2["PiglinHead"] = "minecraft:piglin_head";
  MinecraftItemTypes2["PiglinSpawnEgg"] = "minecraft:piglin_spawn_egg";
  MinecraftItemTypes2["PillagerSpawnEgg"] = "minecraft:pillager_spawn_egg";
  MinecraftItemTypes2["PinkBundle"] = "minecraft:pink_bundle";
  MinecraftItemTypes2["PinkCandle"] = "minecraft:pink_candle";
  MinecraftItemTypes2["PinkCarpet"] = "minecraft:pink_carpet";
  MinecraftItemTypes2["PinkConcrete"] = "minecraft:pink_concrete";
  MinecraftItemTypes2["PinkConcretePowder"] = "minecraft:pink_concrete_powder";
  MinecraftItemTypes2["PinkConcreteSlab"] = "minecraft:pink_concrete_slab";
  MinecraftItemTypes2["PinkConcreteStairs"] = "minecraft:pink_concrete_stairs";
  MinecraftItemTypes2["PinkCushion"] = "minecraft:pink_cushion";
  MinecraftItemTypes2["PinkDye"] = "minecraft:pink_dye";
  MinecraftItemTypes2["PinkGlazedTerracotta"] = "minecraft:pink_glazed_terracotta";
  MinecraftItemTypes2["PinkHarness"] = "minecraft:pink_harness";
  MinecraftItemTypes2["PinkPetals"] = "minecraft:pink_petals";
  MinecraftItemTypes2["PinkShulkerBox"] = "minecraft:pink_shulker_box";
  MinecraftItemTypes2["PinkStainedGlass"] = "minecraft:pink_stained_glass";
  MinecraftItemTypes2["PinkStainedGlassPane"] = "minecraft:pink_stained_glass_pane";
  MinecraftItemTypes2["PinkTerracotta"] = "minecraft:pink_terracotta";
  MinecraftItemTypes2["PinkTulip"] = "minecraft:pink_tulip";
  MinecraftItemTypes2["PinkWool"] = "minecraft:pink_wool";
  MinecraftItemTypes2["PinkWoolSlab"] = "minecraft:pink_wool_slab";
  MinecraftItemTypes2["PinkWoolStairs"] = "minecraft:pink_wool_stairs";
  MinecraftItemTypes2["Piston"] = "minecraft:piston";
  MinecraftItemTypes2["PitcherPlant"] = "minecraft:pitcher_plant";
  MinecraftItemTypes2["PitcherPod"] = "minecraft:pitcher_pod";
  MinecraftItemTypes2["PlayerHead"] = "minecraft:player_head";
  MinecraftItemTypes2["PlentyPotterySherd"] = "minecraft:plenty_pottery_sherd";
  MinecraftItemTypes2["Podzol"] = "minecraft:podzol";
  MinecraftItemTypes2["PointedDripstone"] = "minecraft:pointed_dripstone";
  MinecraftItemTypes2["PoisonousPotato"] = "minecraft:poisonous_potato";
  MinecraftItemTypes2["PolarBearSpawnEgg"] = "minecraft:polar_bear_spawn_egg";
  MinecraftItemTypes2["PolishedAndesite"] = "minecraft:polished_andesite";
  MinecraftItemTypes2["PolishedAndesiteSlab"] = "minecraft:polished_andesite_slab";
  MinecraftItemTypes2["PolishedAndesiteStairs"] = "minecraft:polished_andesite_stairs";
  MinecraftItemTypes2["PolishedBasalt"] = "minecraft:polished_basalt";
  MinecraftItemTypes2["PolishedBlackstone"] = "minecraft:polished_blackstone";
  MinecraftItemTypes2["PolishedBlackstoneBrickSlab"] = "minecraft:polished_blackstone_brick_slab";
  MinecraftItemTypes2["PolishedBlackstoneBrickStairs"] = "minecraft:polished_blackstone_brick_stairs";
  MinecraftItemTypes2["PolishedBlackstoneBrickWall"] = "minecraft:polished_blackstone_brick_wall";
  MinecraftItemTypes2["PolishedBlackstoneBricks"] = "minecraft:polished_blackstone_bricks";
  MinecraftItemTypes2["PolishedBlackstoneButton"] = "minecraft:polished_blackstone_button";
  MinecraftItemTypes2["PolishedBlackstonePressurePlate"] = "minecraft:polished_blackstone_pressure_plate";
  MinecraftItemTypes2["PolishedBlackstoneSlab"] = "minecraft:polished_blackstone_slab";
  MinecraftItemTypes2["PolishedBlackstoneStairs"] = "minecraft:polished_blackstone_stairs";
  MinecraftItemTypes2["PolishedBlackstoneWall"] = "minecraft:polished_blackstone_wall";
  MinecraftItemTypes2["PolishedCalcite"] = "minecraft:polished_calcite";
  MinecraftItemTypes2["PolishedCalciteBrickSlab"] = "minecraft:polished_calcite_brick_slab";
  MinecraftItemTypes2["PolishedCalciteBrickStairs"] = "minecraft:polished_calcite_brick_stairs";
  MinecraftItemTypes2["PolishedCalciteBrickWall"] = "minecraft:polished_calcite_brick_wall";
  MinecraftItemTypes2["PolishedCalciteBricks"] = "minecraft:polished_calcite_bricks";
  MinecraftItemTypes2["PolishedCalciteSlab"] = "minecraft:polished_calcite_slab";
  MinecraftItemTypes2["PolishedCalciteStairs"] = "minecraft:polished_calcite_stairs";
  MinecraftItemTypes2["PolishedCalciteWall"] = "minecraft:polished_calcite_wall";
  MinecraftItemTypes2["PolishedCinnabar"] = "minecraft:polished_cinnabar";
  MinecraftItemTypes2["PolishedCinnabarSlab"] = "minecraft:polished_cinnabar_slab";
  MinecraftItemTypes2["PolishedCinnabarStairs"] = "minecraft:polished_cinnabar_stairs";
  MinecraftItemTypes2["PolishedCinnabarWall"] = "minecraft:polished_cinnabar_wall";
  MinecraftItemTypes2["PolishedDeepslate"] = "minecraft:polished_deepslate";
  MinecraftItemTypes2["PolishedDeepslateSlab"] = "minecraft:polished_deepslate_slab";
  MinecraftItemTypes2["PolishedDeepslateStairs"] = "minecraft:polished_deepslate_stairs";
  MinecraftItemTypes2["PolishedDeepslateWall"] = "minecraft:polished_deepslate_wall";
  MinecraftItemTypes2["PolishedDiorite"] = "minecraft:polished_diorite";
  MinecraftItemTypes2["PolishedDioriteSlab"] = "minecraft:polished_diorite_slab";
  MinecraftItemTypes2["PolishedDioriteStairs"] = "minecraft:polished_diorite_stairs";
  MinecraftItemTypes2["PolishedGranite"] = "minecraft:polished_granite";
  MinecraftItemTypes2["PolishedGraniteSlab"] = "minecraft:polished_granite_slab";
  MinecraftItemTypes2["PolishedGraniteStairs"] = "minecraft:polished_granite_stairs";
  MinecraftItemTypes2["PolishedSulfur"] = "minecraft:polished_sulfur";
  MinecraftItemTypes2["PolishedSulfurSlab"] = "minecraft:polished_sulfur_slab";
  MinecraftItemTypes2["PolishedSulfurStairs"] = "minecraft:polished_sulfur_stairs";
  MinecraftItemTypes2["PolishedSulfurWall"] = "minecraft:polished_sulfur_wall";
  MinecraftItemTypes2["PolishedTuff"] = "minecraft:polished_tuff";
  MinecraftItemTypes2["PolishedTuffSlab"] = "minecraft:polished_tuff_slab";
  MinecraftItemTypes2["PolishedTuffStairs"] = "minecraft:polished_tuff_stairs";
  MinecraftItemTypes2["PolishedTuffWall"] = "minecraft:polished_tuff_wall";
  MinecraftItemTypes2["PoplarBoat"] = "minecraft:poplar_boat";
  MinecraftItemTypes2["PoplarButton"] = "minecraft:poplar_button";
  MinecraftItemTypes2["PoplarChestBoat"] = "minecraft:poplar_chest_boat";
  MinecraftItemTypes2["PoplarDoor"] = "minecraft:poplar_door";
  MinecraftItemTypes2["PoplarFence"] = "minecraft:poplar_fence";
  MinecraftItemTypes2["PoplarFenceGate"] = "minecraft:poplar_fence_gate";
  MinecraftItemTypes2["PoplarHangingSign"] = "minecraft:poplar_hanging_sign";
  MinecraftItemTypes2["PoplarLog"] = "minecraft:poplar_log";
  MinecraftItemTypes2["PoplarPlanks"] = "minecraft:poplar_planks";
  MinecraftItemTypes2["PoplarPressurePlate"] = "minecraft:poplar_pressure_plate";
  MinecraftItemTypes2["PoplarSapling"] = "minecraft:poplar_sapling";
  MinecraftItemTypes2["PoplarShelf"] = "minecraft:poplar_shelf";
  MinecraftItemTypes2["PoplarSign"] = "minecraft:poplar_sign";
  MinecraftItemTypes2["PoplarSlab"] = "minecraft:poplar_slab";
  MinecraftItemTypes2["PoplarStairs"] = "minecraft:poplar_stairs";
  MinecraftItemTypes2["PoplarTrapdoor"] = "minecraft:poplar_trapdoor";
  MinecraftItemTypes2["PoplarWood"] = "minecraft:poplar_wood";
  MinecraftItemTypes2["PoppedChorusFruit"] = "minecraft:popped_chorus_fruit";
  MinecraftItemTypes2["Poppy"] = "minecraft:poppy";
  MinecraftItemTypes2["Porkchop"] = "minecraft:porkchop";
  MinecraftItemTypes2["Potato"] = "minecraft:potato";
  MinecraftItemTypes2["PotentSulfur"] = "minecraft:potent_sulfur";
  MinecraftItemTypes2["Potion"] = "minecraft:potion";
  MinecraftItemTypes2["PowderSnowBucket"] = "minecraft:powder_snow_bucket";
  MinecraftItemTypes2["Prismarine"] = "minecraft:prismarine";
  MinecraftItemTypes2["PrismarineBrickSlab"] = "minecraft:prismarine_brick_slab";
  MinecraftItemTypes2["PrismarineBricks"] = "minecraft:prismarine_bricks";
  MinecraftItemTypes2["PrismarineBricksStairs"] = "minecraft:prismarine_bricks_stairs";
  MinecraftItemTypes2["PrismarineCrystals"] = "minecraft:prismarine_crystals";
  MinecraftItemTypes2["PrismarineShard"] = "minecraft:prismarine_shard";
  MinecraftItemTypes2["PrismarineSlab"] = "minecraft:prismarine_slab";
  MinecraftItemTypes2["PrismarineStairs"] = "minecraft:prismarine_stairs";
  MinecraftItemTypes2["PrismarineWall"] = "minecraft:prismarine_wall";
  MinecraftItemTypes2["PrizePotterySherd"] = "minecraft:prize_pottery_sherd";
  MinecraftItemTypes2["Pufferfish"] = "minecraft:pufferfish";
  MinecraftItemTypes2["PufferfishBucket"] = "minecraft:pufferfish_bucket";
  MinecraftItemTypes2["PufferfishSpawnEgg"] = "minecraft:pufferfish_spawn_egg";
  MinecraftItemTypes2["Pumpkin"] = "minecraft:pumpkin";
  MinecraftItemTypes2["PumpkinPie"] = "minecraft:pumpkin_pie";
  MinecraftItemTypes2["PumpkinSeeds"] = "minecraft:pumpkin_seeds";
  MinecraftItemTypes2["PurpleBundle"] = "minecraft:purple_bundle";
  MinecraftItemTypes2["PurpleCandle"] = "minecraft:purple_candle";
  MinecraftItemTypes2["PurpleCarpet"] = "minecraft:purple_carpet";
  MinecraftItemTypes2["PurpleConcrete"] = "minecraft:purple_concrete";
  MinecraftItemTypes2["PurpleConcretePowder"] = "minecraft:purple_concrete_powder";
  MinecraftItemTypes2["PurpleConcreteSlab"] = "minecraft:purple_concrete_slab";
  MinecraftItemTypes2["PurpleConcreteStairs"] = "minecraft:purple_concrete_stairs";
  MinecraftItemTypes2["PurpleCushion"] = "minecraft:purple_cushion";
  MinecraftItemTypes2["PurpleDye"] = "minecraft:purple_dye";
  MinecraftItemTypes2["PurpleGlazedTerracotta"] = "minecraft:purple_glazed_terracotta";
  MinecraftItemTypes2["PurpleHarness"] = "minecraft:purple_harness";
  MinecraftItemTypes2["PurpleShulkerBox"] = "minecraft:purple_shulker_box";
  MinecraftItemTypes2["PurpleStainedGlass"] = "minecraft:purple_stained_glass";
  MinecraftItemTypes2["PurpleStainedGlassPane"] = "minecraft:purple_stained_glass_pane";
  MinecraftItemTypes2["PurpleTerracotta"] = "minecraft:purple_terracotta";
  MinecraftItemTypes2["PurpleWool"] = "minecraft:purple_wool";
  MinecraftItemTypes2["PurpleWoolSlab"] = "minecraft:purple_wool_slab";
  MinecraftItemTypes2["PurpleWoolStairs"] = "minecraft:purple_wool_stairs";
  MinecraftItemTypes2["PurpurBlock"] = "minecraft:purpur_block";
  MinecraftItemTypes2["PurpurPillar"] = "minecraft:purpur_pillar";
  MinecraftItemTypes2["PurpurSlab"] = "minecraft:purpur_slab";
  MinecraftItemTypes2["PurpurStairs"] = "minecraft:purpur_stairs";
  MinecraftItemTypes2["Quartz"] = "minecraft:quartz";
  MinecraftItemTypes2["QuartzBlock"] = "minecraft:quartz_block";
  MinecraftItemTypes2["QuartzBricks"] = "minecraft:quartz_bricks";
  MinecraftItemTypes2["QuartzOre"] = "minecraft:quartz_ore";
  MinecraftItemTypes2["QuartzPillar"] = "minecraft:quartz_pillar";
  MinecraftItemTypes2["QuartzSlab"] = "minecraft:quartz_slab";
  MinecraftItemTypes2["QuartzStairs"] = "minecraft:quartz_stairs";
  MinecraftItemTypes2["Rabbit"] = "minecraft:rabbit";
  MinecraftItemTypes2["RabbitFoot"] = "minecraft:rabbit_foot";
  MinecraftItemTypes2["RabbitHide"] = "minecraft:rabbit_hide";
  MinecraftItemTypes2["RabbitSpawnEgg"] = "minecraft:rabbit_spawn_egg";
  MinecraftItemTypes2["RabbitStew"] = "minecraft:rabbit_stew";
  MinecraftItemTypes2["Rail"] = "minecraft:rail";
  MinecraftItemTypes2["RaiserArmorTrimSmithingTemplate"] = "minecraft:raiser_armor_trim_smithing_template";
  MinecraftItemTypes2["RavagerSpawnEgg"] = "minecraft:ravager_spawn_egg";
  MinecraftItemTypes2["RawCopper"] = "minecraft:raw_copper";
  MinecraftItemTypes2["RawCopperBlock"] = "minecraft:raw_copper_block";
  MinecraftItemTypes2["RawGold"] = "minecraft:raw_gold";
  MinecraftItemTypes2["RawGoldBlock"] = "minecraft:raw_gold_block";
  MinecraftItemTypes2["RawIron"] = "minecraft:raw_iron";
  MinecraftItemTypes2["RawIronBlock"] = "minecraft:raw_iron_block";
  MinecraftItemTypes2["RecoveryCompass"] = "minecraft:recovery_compass";
  MinecraftItemTypes2["RedBundle"] = "minecraft:red_bundle";
  MinecraftItemTypes2["RedCandle"] = "minecraft:red_candle";
  MinecraftItemTypes2["RedCarpet"] = "minecraft:red_carpet";
  MinecraftItemTypes2["RedConcrete"] = "minecraft:red_concrete";
  MinecraftItemTypes2["RedConcretePowder"] = "minecraft:red_concrete_powder";
  MinecraftItemTypes2["RedConcreteSlab"] = "minecraft:red_concrete_slab";
  MinecraftItemTypes2["RedConcreteStairs"] = "minecraft:red_concrete_stairs";
  MinecraftItemTypes2["RedCushion"] = "minecraft:red_cushion";
  MinecraftItemTypes2["RedDye"] = "minecraft:red_dye";
  MinecraftItemTypes2["RedGlazedTerracotta"] = "minecraft:red_glazed_terracotta";
  MinecraftItemTypes2["RedHarness"] = "minecraft:red_harness";
  MinecraftItemTypes2["RedMushroom"] = "minecraft:red_mushroom";
  MinecraftItemTypes2["RedMushroomBlock"] = "minecraft:red_mushroom_block";
  MinecraftItemTypes2["RedNetherBrick"] = "minecraft:red_nether_brick";
  MinecraftItemTypes2["RedNetherBrickSlab"] = "minecraft:red_nether_brick_slab";
  MinecraftItemTypes2["RedNetherBrickStairs"] = "minecraft:red_nether_brick_stairs";
  MinecraftItemTypes2["RedNetherBrickWall"] = "minecraft:red_nether_brick_wall";
  MinecraftItemTypes2["RedPoplarLeaves"] = "minecraft:red_poplar_leaves";
  MinecraftItemTypes2["RedSand"] = "minecraft:red_sand";
  MinecraftItemTypes2["RedSandstone"] = "minecraft:red_sandstone";
  MinecraftItemTypes2["RedSandstoneSlab"] = "minecraft:red_sandstone_slab";
  MinecraftItemTypes2["RedSandstoneStairs"] = "minecraft:red_sandstone_stairs";
  MinecraftItemTypes2["RedSandstoneWall"] = "minecraft:red_sandstone_wall";
  MinecraftItemTypes2["RedShrub"] = "minecraft:red_shrub";
  MinecraftItemTypes2["RedShulkerBox"] = "minecraft:red_shulker_box";
  MinecraftItemTypes2["RedStainedGlass"] = "minecraft:red_stained_glass";
  MinecraftItemTypes2["RedStainedGlassPane"] = "minecraft:red_stained_glass_pane";
  MinecraftItemTypes2["RedTerracotta"] = "minecraft:red_terracotta";
  MinecraftItemTypes2["RedTulip"] = "minecraft:red_tulip";
  MinecraftItemTypes2["RedWool"] = "minecraft:red_wool";
  MinecraftItemTypes2["RedWoolSlab"] = "minecraft:red_wool_slab";
  MinecraftItemTypes2["RedWoolStairs"] = "minecraft:red_wool_stairs";
  MinecraftItemTypes2["Redstone"] = "minecraft:redstone";
  MinecraftItemTypes2["RedstoneBlock"] = "minecraft:redstone_block";
  MinecraftItemTypes2["RedstoneLamp"] = "minecraft:redstone_lamp";
  MinecraftItemTypes2["RedstoneOre"] = "minecraft:redstone_ore";
  MinecraftItemTypes2["RedstoneTorch"] = "minecraft:redstone_torch";
  MinecraftItemTypes2["ReinforcedDeepslate"] = "minecraft:reinforced_deepslate";
  MinecraftItemTypes2["Repeater"] = "minecraft:repeater";
  MinecraftItemTypes2["RepeatingCommandBlock"] = "minecraft:repeating_command_block";
  MinecraftItemTypes2["ResinBlock"] = "minecraft:resin_block";
  MinecraftItemTypes2["ResinBrick"] = "minecraft:resin_brick";
  MinecraftItemTypes2["ResinBrickSlab"] = "minecraft:resin_brick_slab";
  MinecraftItemTypes2["ResinBrickStairs"] = "minecraft:resin_brick_stairs";
  MinecraftItemTypes2["ResinBrickWall"] = "minecraft:resin_brick_wall";
  MinecraftItemTypes2["ResinBricks"] = "minecraft:resin_bricks";
  MinecraftItemTypes2["ResinClump"] = "minecraft:resin_clump";
  MinecraftItemTypes2["RespawnAnchor"] = "minecraft:respawn_anchor";
  MinecraftItemTypes2["RibArmorTrimSmithingTemplate"] = "minecraft:rib_armor_trim_smithing_template";
  MinecraftItemTypes2["RoseBush"] = "minecraft:rose_bush";
  MinecraftItemTypes2["RottenFlesh"] = "minecraft:rotten_flesh";
  MinecraftItemTypes2["Saddle"] = "minecraft:saddle";
  MinecraftItemTypes2["Salmon"] = "minecraft:salmon";
  MinecraftItemTypes2["SalmonBucket"] = "minecraft:salmon_bucket";
  MinecraftItemTypes2["SalmonSpawnEgg"] = "minecraft:salmon_spawn_egg";
  MinecraftItemTypes2["Sand"] = "minecraft:sand";
  MinecraftItemTypes2["Sandstone"] = "minecraft:sandstone";
  MinecraftItemTypes2["SandstoneSlab"] = "minecraft:sandstone_slab";
  MinecraftItemTypes2["SandstoneStairs"] = "minecraft:sandstone_stairs";
  MinecraftItemTypes2["SandstoneWall"] = "minecraft:sandstone_wall";
  MinecraftItemTypes2["Scaffolding"] = "minecraft:scaffolding";
  MinecraftItemTypes2["ScrapePotterySherd"] = "minecraft:scrape_pottery_sherd";
  MinecraftItemTypes2["Sculk"] = "minecraft:sculk";
  MinecraftItemTypes2["SculkCatalyst"] = "minecraft:sculk_catalyst";
  MinecraftItemTypes2["SculkSensor"] = "minecraft:sculk_sensor";
  MinecraftItemTypes2["SculkShrieker"] = "minecraft:sculk_shrieker";
  MinecraftItemTypes2["SculkVein"] = "minecraft:sculk_vein";
  MinecraftItemTypes2["SeaLantern"] = "minecraft:sea_lantern";
  MinecraftItemTypes2["SeaPickle"] = "minecraft:sea_pickle";
  MinecraftItemTypes2["Seagrass"] = "minecraft:seagrass";
  MinecraftItemTypes2["SentryArmorTrimSmithingTemplate"] = "minecraft:sentry_armor_trim_smithing_template";
  MinecraftItemTypes2["ShaperArmorTrimSmithingTemplate"] = "minecraft:shaper_armor_trim_smithing_template";
  MinecraftItemTypes2["SheafPotterySherd"] = "minecraft:sheaf_pottery_sherd";
  MinecraftItemTypes2["Shears"] = "minecraft:shears";
  MinecraftItemTypes2["SheepSpawnEgg"] = "minecraft:sheep_spawn_egg";
  MinecraftItemTypes2["ShelfMushroom"] = "minecraft:shelf_mushroom";
  MinecraftItemTypes2["ShelterPotterySherd"] = "minecraft:shelter_pottery_sherd";
  MinecraftItemTypes2["Shield"] = "minecraft:shield";
  MinecraftItemTypes2["ShortDryGrass"] = "minecraft:short_dry_grass";
  MinecraftItemTypes2["ShortGrass"] = "minecraft:short_grass";
  MinecraftItemTypes2["Shroomlight"] = "minecraft:shroomlight";
  MinecraftItemTypes2["ShulkerShell"] = "minecraft:shulker_shell";
  MinecraftItemTypes2["ShulkerSpawnEgg"] = "minecraft:shulker_spawn_egg";
  MinecraftItemTypes2["SilenceArmorTrimSmithingTemplate"] = "minecraft:silence_armor_trim_smithing_template";
  MinecraftItemTypes2["SilverGlazedTerracotta"] = "minecraft:silver_glazed_terracotta";
  MinecraftItemTypes2["SilverfishSpawnEgg"] = "minecraft:silverfish_spawn_egg";
  MinecraftItemTypes2["SkeletonHorseSpawnEgg"] = "minecraft:skeleton_horse_spawn_egg";
  MinecraftItemTypes2["SkeletonSkull"] = "minecraft:skeleton_skull";
  MinecraftItemTypes2["SkeletonSpawnEgg"] = "minecraft:skeleton_spawn_egg";
  MinecraftItemTypes2["SkullBannerPattern"] = "minecraft:skull_banner_pattern";
  MinecraftItemTypes2["SkullPotterySherd"] = "minecraft:skull_pottery_sherd";
  MinecraftItemTypes2["Slime"] = "minecraft:slime";
  MinecraftItemTypes2["SlimeBall"] = "minecraft:slime_ball";
  MinecraftItemTypes2["SlimeSpawnEgg"] = "minecraft:slime_spawn_egg";
  MinecraftItemTypes2["SmallAmethystBud"] = "minecraft:small_amethyst_bud";
  MinecraftItemTypes2["SmallDripleafBlock"] = "minecraft:small_dripleaf_block";
  MinecraftItemTypes2["SmithingTable"] = "minecraft:smithing_table";
  MinecraftItemTypes2["Smoker"] = "minecraft:smoker";
  MinecraftItemTypes2["SmoothBasalt"] = "minecraft:smooth_basalt";
  MinecraftItemTypes2["SmoothQuartz"] = "minecraft:smooth_quartz";
  MinecraftItemTypes2["SmoothQuartzSlab"] = "minecraft:smooth_quartz_slab";
  MinecraftItemTypes2["SmoothQuartzStairs"] = "minecraft:smooth_quartz_stairs";
  MinecraftItemTypes2["SmoothRedSandstone"] = "minecraft:smooth_red_sandstone";
  MinecraftItemTypes2["SmoothRedSandstoneSlab"] = "minecraft:smooth_red_sandstone_slab";
  MinecraftItemTypes2["SmoothRedSandstoneStairs"] = "minecraft:smooth_red_sandstone_stairs";
  MinecraftItemTypes2["SmoothSandstone"] = "minecraft:smooth_sandstone";
  MinecraftItemTypes2["SmoothSandstoneSlab"] = "minecraft:smooth_sandstone_slab";
  MinecraftItemTypes2["SmoothSandstoneStairs"] = "minecraft:smooth_sandstone_stairs";
  MinecraftItemTypes2["SmoothStone"] = "minecraft:smooth_stone";
  MinecraftItemTypes2["SmoothStoneSlab"] = "minecraft:smooth_stone_slab";
  MinecraftItemTypes2["SnifferEgg"] = "minecraft:sniffer_egg";
  MinecraftItemTypes2["SnifferSpawnEgg"] = "minecraft:sniffer_spawn_egg";
  MinecraftItemTypes2["SnortPotterySherd"] = "minecraft:snort_pottery_sherd";
  MinecraftItemTypes2["SnoutArmorTrimSmithingTemplate"] = "minecraft:snout_armor_trim_smithing_template";
  MinecraftItemTypes2["Snow"] = "minecraft:snow";
  MinecraftItemTypes2["SnowBrickSlab"] = "minecraft:snow_brick_slab";
  MinecraftItemTypes2["SnowBrickStairs"] = "minecraft:snow_brick_stairs";
  MinecraftItemTypes2["SnowBrickWall"] = "minecraft:snow_brick_wall";
  MinecraftItemTypes2["SnowBricks"] = "minecraft:snow_bricks";
  MinecraftItemTypes2["SnowGolemSpawnEgg"] = "minecraft:snow_golem_spawn_egg";
  MinecraftItemTypes2["SnowLayer"] = "minecraft:snow_layer";
  MinecraftItemTypes2["Snowball"] = "minecraft:snowball";
  MinecraftItemTypes2["SoulCampfire"] = "minecraft:soul_campfire";
  MinecraftItemTypes2["SoulLantern"] = "minecraft:soul_lantern";
  MinecraftItemTypes2["SoulSand"] = "minecraft:soul_sand";
  MinecraftItemTypes2["SoulSoil"] = "minecraft:soul_soil";
  MinecraftItemTypes2["SoulTorch"] = "minecraft:soul_torch";
  MinecraftItemTypes2["SpiderEye"] = "minecraft:spider_eye";
  MinecraftItemTypes2["SpiderSpawnEgg"] = "minecraft:spider_spawn_egg";
  MinecraftItemTypes2["SpireArmorTrimSmithingTemplate"] = "minecraft:spire_armor_trim_smithing_template";
  MinecraftItemTypes2["SplashPotion"] = "minecraft:splash_potion";
  MinecraftItemTypes2["Sponge"] = "minecraft:sponge";
  MinecraftItemTypes2["SporeBlossom"] = "minecraft:spore_blossom";
  MinecraftItemTypes2["SpruceBoat"] = "minecraft:spruce_boat";
  MinecraftItemTypes2["SpruceButton"] = "minecraft:spruce_button";
  MinecraftItemTypes2["SpruceChestBoat"] = "minecraft:spruce_chest_boat";
  MinecraftItemTypes2["SpruceDoor"] = "minecraft:spruce_door";
  MinecraftItemTypes2["SpruceFence"] = "minecraft:spruce_fence";
  MinecraftItemTypes2["SpruceFenceGate"] = "minecraft:spruce_fence_gate";
  MinecraftItemTypes2["SpruceHangingSign"] = "minecraft:spruce_hanging_sign";
  MinecraftItemTypes2["SpruceLeaves"] = "minecraft:spruce_leaves";
  MinecraftItemTypes2["SpruceLog"] = "minecraft:spruce_log";
  MinecraftItemTypes2["SprucePlanks"] = "minecraft:spruce_planks";
  MinecraftItemTypes2["SprucePressurePlate"] = "minecraft:spruce_pressure_plate";
  MinecraftItemTypes2["SpruceSapling"] = "minecraft:spruce_sapling";
  MinecraftItemTypes2["SpruceShelf"] = "minecraft:spruce_shelf";
  MinecraftItemTypes2["SpruceSign"] = "minecraft:spruce_sign";
  MinecraftItemTypes2["SpruceSlab"] = "minecraft:spruce_slab";
  MinecraftItemTypes2["SpruceStairs"] = "minecraft:spruce_stairs";
  MinecraftItemTypes2["SpruceTrapdoor"] = "minecraft:spruce_trapdoor";
  MinecraftItemTypes2["SpruceWood"] = "minecraft:spruce_wood";
  MinecraftItemTypes2["Spyglass"] = "minecraft:spyglass";
  MinecraftItemTypes2["SquidSpawnEgg"] = "minecraft:squid_spawn_egg";
  MinecraftItemTypes2["Stick"] = "minecraft:stick";
  MinecraftItemTypes2["StickyPiston"] = "minecraft:sticky_piston";
  MinecraftItemTypes2["Stone"] = "minecraft:stone";
  MinecraftItemTypes2["StoneAxe"] = "minecraft:stone_axe";
  MinecraftItemTypes2["StoneBrickSlab"] = "minecraft:stone_brick_slab";
  MinecraftItemTypes2["StoneBrickStairs"] = "minecraft:stone_brick_stairs";
  MinecraftItemTypes2["StoneBrickWall"] = "minecraft:stone_brick_wall";
  MinecraftItemTypes2["StoneBricks"] = "minecraft:stone_bricks";
  MinecraftItemTypes2["StoneButton"] = "minecraft:stone_button";
  MinecraftItemTypes2["StoneHoe"] = "minecraft:stone_hoe";
  MinecraftItemTypes2["StonePickaxe"] = "minecraft:stone_pickaxe";
  MinecraftItemTypes2["StonePressurePlate"] = "minecraft:stone_pressure_plate";
  MinecraftItemTypes2["StoneShovel"] = "minecraft:stone_shovel";
  MinecraftItemTypes2["StoneSpear"] = "minecraft:stone_spear";
  MinecraftItemTypes2["StoneStairs"] = "minecraft:stone_stairs";
  MinecraftItemTypes2["StoneSword"] = "minecraft:stone_sword";
  MinecraftItemTypes2["StonecutterBlock"] = "minecraft:stonecutter_block";
  MinecraftItemTypes2["StrawBed"] = "minecraft:straw_bed";
  MinecraftItemTypes2["StraySpawnEgg"] = "minecraft:stray_spawn_egg";
  MinecraftItemTypes2["StriderSpawnEgg"] = "minecraft:strider_spawn_egg";
  MinecraftItemTypes2["String"] = "minecraft:string";
  MinecraftItemTypes2["StrippedAcaciaLog"] = "minecraft:stripped_acacia_log";
  MinecraftItemTypes2["StrippedAcaciaWood"] = "minecraft:stripped_acacia_wood";
  MinecraftItemTypes2["StrippedBambooBlock"] = "minecraft:stripped_bamboo_block";
  MinecraftItemTypes2["StrippedBirchLog"] = "minecraft:stripped_birch_log";
  MinecraftItemTypes2["StrippedBirchWood"] = "minecraft:stripped_birch_wood";
  MinecraftItemTypes2["StrippedCherryLog"] = "minecraft:stripped_cherry_log";
  MinecraftItemTypes2["StrippedCherryWood"] = "minecraft:stripped_cherry_wood";
  MinecraftItemTypes2["StrippedCrimsonHyphae"] = "minecraft:stripped_crimson_hyphae";
  MinecraftItemTypes2["StrippedCrimsonStem"] = "minecraft:stripped_crimson_stem";
  MinecraftItemTypes2["StrippedDarkOakLog"] = "minecraft:stripped_dark_oak_log";
  MinecraftItemTypes2["StrippedDarkOakWood"] = "minecraft:stripped_dark_oak_wood";
  MinecraftItemTypes2["StrippedJungleLog"] = "minecraft:stripped_jungle_log";
  MinecraftItemTypes2["StrippedJungleWood"] = "minecraft:stripped_jungle_wood";
  MinecraftItemTypes2["StrippedMangroveLog"] = "minecraft:stripped_mangrove_log";
  MinecraftItemTypes2["StrippedMangroveWood"] = "minecraft:stripped_mangrove_wood";
  MinecraftItemTypes2["StrippedOakLog"] = "minecraft:stripped_oak_log";
  MinecraftItemTypes2["StrippedOakWood"] = "minecraft:stripped_oak_wood";
  MinecraftItemTypes2["StrippedPaleOakLog"] = "minecraft:stripped_pale_oak_log";
  MinecraftItemTypes2["StrippedPaleOakWood"] = "minecraft:stripped_pale_oak_wood";
  MinecraftItemTypes2["StrippedPoplarLog"] = "minecraft:stripped_poplar_log";
  MinecraftItemTypes2["StrippedPoplarWood"] = "minecraft:stripped_poplar_wood";
  MinecraftItemTypes2["StrippedSpruceLog"] = "minecraft:stripped_spruce_log";
  MinecraftItemTypes2["StrippedSpruceWood"] = "minecraft:stripped_spruce_wood";
  MinecraftItemTypes2["StrippedWarpedHyphae"] = "minecraft:stripped_warped_hyphae";
  MinecraftItemTypes2["StrippedWarpedStem"] = "minecraft:stripped_warped_stem";
  MinecraftItemTypes2["StructureBlock"] = "minecraft:structure_block";
  MinecraftItemTypes2["StructureVoid"] = "minecraft:structure_void";
  MinecraftItemTypes2["Sugar"] = "minecraft:sugar";
  MinecraftItemTypes2["SugarCane"] = "minecraft:sugar_cane";
  MinecraftItemTypes2["Sulfur"] = "minecraft:sulfur";
  MinecraftItemTypes2["SulfurBrickSlab"] = "minecraft:sulfur_brick_slab";
  MinecraftItemTypes2["SulfurBrickStairs"] = "minecraft:sulfur_brick_stairs";
  MinecraftItemTypes2["SulfurBrickWall"] = "minecraft:sulfur_brick_wall";
  MinecraftItemTypes2["SulfurBricks"] = "minecraft:sulfur_bricks";
  MinecraftItemTypes2["SulfurCubeBucket"] = "minecraft:sulfur_cube_bucket";
  MinecraftItemTypes2["SulfurCubeSpawnEgg"] = "minecraft:sulfur_cube_spawn_egg";
  MinecraftItemTypes2["SulfurSlab"] = "minecraft:sulfur_slab";
  MinecraftItemTypes2["SulfurSpike"] = "minecraft:sulfur_spike";
  MinecraftItemTypes2["SulfurStairs"] = "minecraft:sulfur_stairs";
  MinecraftItemTypes2["SulfurWall"] = "minecraft:sulfur_wall";
  MinecraftItemTypes2["Sunflower"] = "minecraft:sunflower";
  MinecraftItemTypes2["SuspiciousGravel"] = "minecraft:suspicious_gravel";
  MinecraftItemTypes2["SuspiciousSand"] = "minecraft:suspicious_sand";
  MinecraftItemTypes2["SuspiciousStew"] = "minecraft:suspicious_stew";
  MinecraftItemTypes2["SweetBerries"] = "minecraft:sweet_berries";
  MinecraftItemTypes2["TadpoleBucket"] = "minecraft:tadpole_bucket";
  MinecraftItemTypes2["TadpoleSpawnEgg"] = "minecraft:tadpole_spawn_egg";
  MinecraftItemTypes2["TallDryGrass"] = "minecraft:tall_dry_grass";
  MinecraftItemTypes2["TallGrass"] = "minecraft:tall_grass";
  MinecraftItemTypes2["Target"] = "minecraft:target";
  MinecraftItemTypes2["TideArmorTrimSmithingTemplate"] = "minecraft:tide_armor_trim_smithing_template";
  MinecraftItemTypes2["TintedGlass"] = "minecraft:tinted_glass";
  MinecraftItemTypes2["Tnt"] = "minecraft:tnt";
  MinecraftItemTypes2["TntMinecart"] = "minecraft:tnt_minecart";
  MinecraftItemTypes2["Torch"] = "minecraft:torch";
  MinecraftItemTypes2["Torchflower"] = "minecraft:torchflower";
  MinecraftItemTypes2["TorchflowerSeeds"] = "minecraft:torchflower_seeds";
  MinecraftItemTypes2["TotemOfUndying"] = "minecraft:totem_of_undying";
  MinecraftItemTypes2["TraderLlamaSpawnEgg"] = "minecraft:trader_llama_spawn_egg";
  MinecraftItemTypes2["Trapdoor"] = "minecraft:trapdoor";
  MinecraftItemTypes2["TrappedChest"] = "minecraft:trapped_chest";
  MinecraftItemTypes2["TrialKey"] = "minecraft:trial_key";
  MinecraftItemTypes2["TrialSpawner"] = "minecraft:trial_spawner";
  MinecraftItemTypes2["Trident"] = "minecraft:trident";
  MinecraftItemTypes2["TripwireHook"] = "minecraft:tripwire_hook";
  MinecraftItemTypes2["TropicalFish"] = "minecraft:tropical_fish";
  MinecraftItemTypes2["TropicalFishBucket"] = "minecraft:tropical_fish_bucket";
  MinecraftItemTypes2["TropicalFishSpawnEgg"] = "minecraft:tropical_fish_spawn_egg";
  MinecraftItemTypes2["TubeCoral"] = "minecraft:tube_coral";
  MinecraftItemTypes2["TubeCoralBlock"] = "minecraft:tube_coral_block";
  MinecraftItemTypes2["TubeCoralFan"] = "minecraft:tube_coral_fan";
  MinecraftItemTypes2["Tuff"] = "minecraft:tuff";
  MinecraftItemTypes2["TuffBrickSlab"] = "minecraft:tuff_brick_slab";
  MinecraftItemTypes2["TuffBrickStairs"] = "minecraft:tuff_brick_stairs";
  MinecraftItemTypes2["TuffBrickWall"] = "minecraft:tuff_brick_wall";
  MinecraftItemTypes2["TuffBricks"] = "minecraft:tuff_bricks";
  MinecraftItemTypes2["TuffSlab"] = "minecraft:tuff_slab";
  MinecraftItemTypes2["TuffStairs"] = "minecraft:tuff_stairs";
  MinecraftItemTypes2["TuffWall"] = "minecraft:tuff_wall";
  MinecraftItemTypes2["TurtleEgg"] = "minecraft:turtle_egg";
  MinecraftItemTypes2["TurtleHelmet"] = "minecraft:turtle_helmet";
  MinecraftItemTypes2["TurtleScute"] = "minecraft:turtle_scute";
  MinecraftItemTypes2["TurtleSpawnEgg"] = "minecraft:turtle_spawn_egg";
  MinecraftItemTypes2["TwistingVines"] = "minecraft:twisting_vines";
  MinecraftItemTypes2["UndyedShulkerBox"] = "minecraft:undyed_shulker_box";
  MinecraftItemTypes2["Vault"] = "minecraft:vault";
  MinecraftItemTypes2["VerdantFroglight"] = "minecraft:verdant_froglight";
  MinecraftItemTypes2["VexArmorTrimSmithingTemplate"] = "minecraft:vex_armor_trim_smithing_template";
  MinecraftItemTypes2["VexSpawnEgg"] = "minecraft:vex_spawn_egg";
  MinecraftItemTypes2["VillagerSpawnEgg"] = "minecraft:villager_spawn_egg";
  MinecraftItemTypes2["VindicatorSpawnEgg"] = "minecraft:vindicator_spawn_egg";
  MinecraftItemTypes2["Vine"] = "minecraft:vine";
  MinecraftItemTypes2["WanderingTraderSpawnEgg"] = "minecraft:wandering_trader_spawn_egg";
  MinecraftItemTypes2["WardArmorTrimSmithingTemplate"] = "minecraft:ward_armor_trim_smithing_template";
  MinecraftItemTypes2["WardenSpawnEgg"] = "minecraft:warden_spawn_egg";
  MinecraftItemTypes2["WarpedButton"] = "minecraft:warped_button";
  MinecraftItemTypes2["WarpedDoor"] = "minecraft:warped_door";
  MinecraftItemTypes2["WarpedFence"] = "minecraft:warped_fence";
  MinecraftItemTypes2["WarpedFenceGate"] = "minecraft:warped_fence_gate";
  MinecraftItemTypes2["WarpedFungus"] = "minecraft:warped_fungus";
  MinecraftItemTypes2["WarpedFungusOnAStick"] = "minecraft:warped_fungus_on_a_stick";
  MinecraftItemTypes2["WarpedHangingSign"] = "minecraft:warped_hanging_sign";
  MinecraftItemTypes2["WarpedHyphae"] = "minecraft:warped_hyphae";
  MinecraftItemTypes2["WarpedNylium"] = "minecraft:warped_nylium";
  MinecraftItemTypes2["WarpedPlanks"] = "minecraft:warped_planks";
  MinecraftItemTypes2["WarpedPressurePlate"] = "minecraft:warped_pressure_plate";
  MinecraftItemTypes2["WarpedRoots"] = "minecraft:warped_roots";
  MinecraftItemTypes2["WarpedShelf"] = "minecraft:warped_shelf";
  MinecraftItemTypes2["WarpedSign"] = "minecraft:warped_sign";
  MinecraftItemTypes2["WarpedSlab"] = "minecraft:warped_slab";
  MinecraftItemTypes2["WarpedStairs"] = "minecraft:warped_stairs";
  MinecraftItemTypes2["WarpedStem"] = "minecraft:warped_stem";
  MinecraftItemTypes2["WarpedTrapdoor"] = "minecraft:warped_trapdoor";
  MinecraftItemTypes2["WarpedWartBlock"] = "minecraft:warped_wart_block";
  MinecraftItemTypes2["WaterBucket"] = "minecraft:water_bucket";
  MinecraftItemTypes2["Waterlily"] = "minecraft:waterlily";
  MinecraftItemTypes2["WaxedChiseledCopper"] = "minecraft:waxed_chiseled_copper";
  MinecraftItemTypes2["WaxedCopper"] = "minecraft:waxed_copper";
  MinecraftItemTypes2["WaxedCopperBars"] = "minecraft:waxed_copper_bars";
  MinecraftItemTypes2["WaxedCopperBulb"] = "minecraft:waxed_copper_bulb";
  MinecraftItemTypes2["WaxedCopperChain"] = "minecraft:waxed_copper_chain";
  MinecraftItemTypes2["WaxedCopperChest"] = "minecraft:waxed_copper_chest";
  MinecraftItemTypes2["WaxedCopperDoor"] = "minecraft:waxed_copper_door";
  MinecraftItemTypes2["WaxedCopperGolemStatue"] = "minecraft:waxed_copper_golem_statue";
  MinecraftItemTypes2["WaxedCopperGrate"] = "minecraft:waxed_copper_grate";
  MinecraftItemTypes2["WaxedCopperLantern"] = "minecraft:waxed_copper_lantern";
  MinecraftItemTypes2["WaxedCopperTrapdoor"] = "minecraft:waxed_copper_trapdoor";
  MinecraftItemTypes2["WaxedCutCopper"] = "minecraft:waxed_cut_copper";
  MinecraftItemTypes2["WaxedCutCopperSlab"] = "minecraft:waxed_cut_copper_slab";
  MinecraftItemTypes2["WaxedCutCopperStairs"] = "minecraft:waxed_cut_copper_stairs";
  MinecraftItemTypes2["WaxedExposedChiseledCopper"] = "minecraft:waxed_exposed_chiseled_copper";
  MinecraftItemTypes2["WaxedExposedCopper"] = "minecraft:waxed_exposed_copper";
  MinecraftItemTypes2["WaxedExposedCopperBars"] = "minecraft:waxed_exposed_copper_bars";
  MinecraftItemTypes2["WaxedExposedCopperBulb"] = "minecraft:waxed_exposed_copper_bulb";
  MinecraftItemTypes2["WaxedExposedCopperChain"] = "minecraft:waxed_exposed_copper_chain";
  MinecraftItemTypes2["WaxedExposedCopperChest"] = "minecraft:waxed_exposed_copper_chest";
  MinecraftItemTypes2["WaxedExposedCopperDoor"] = "minecraft:waxed_exposed_copper_door";
  MinecraftItemTypes2["WaxedExposedCopperGolemStatue"] = "minecraft:waxed_exposed_copper_golem_statue";
  MinecraftItemTypes2["WaxedExposedCopperGrate"] = "minecraft:waxed_exposed_copper_grate";
  MinecraftItemTypes2["WaxedExposedCopperLantern"] = "minecraft:waxed_exposed_copper_lantern";
  MinecraftItemTypes2["WaxedExposedCopperTrapdoor"] = "minecraft:waxed_exposed_copper_trapdoor";
  MinecraftItemTypes2["WaxedExposedCutCopper"] = "minecraft:waxed_exposed_cut_copper";
  MinecraftItemTypes2["WaxedExposedCutCopperSlab"] = "minecraft:waxed_exposed_cut_copper_slab";
  MinecraftItemTypes2["WaxedExposedCutCopperStairs"] = "minecraft:waxed_exposed_cut_copper_stairs";
  MinecraftItemTypes2["WaxedExposedLightningRod"] = "minecraft:waxed_exposed_lightning_rod";
  MinecraftItemTypes2["WaxedLightningRod"] = "minecraft:waxed_lightning_rod";
  MinecraftItemTypes2["WaxedOxidizedChiseledCopper"] = "minecraft:waxed_oxidized_chiseled_copper";
  MinecraftItemTypes2["WaxedOxidizedCopper"] = "minecraft:waxed_oxidized_copper";
  MinecraftItemTypes2["WaxedOxidizedCopperBars"] = "minecraft:waxed_oxidized_copper_bars";
  MinecraftItemTypes2["WaxedOxidizedCopperBulb"] = "minecraft:waxed_oxidized_copper_bulb";
  MinecraftItemTypes2["WaxedOxidizedCopperChain"] = "minecraft:waxed_oxidized_copper_chain";
  MinecraftItemTypes2["WaxedOxidizedCopperChest"] = "minecraft:waxed_oxidized_copper_chest";
  MinecraftItemTypes2["WaxedOxidizedCopperDoor"] = "minecraft:waxed_oxidized_copper_door";
  MinecraftItemTypes2["WaxedOxidizedCopperGolemStatue"] = "minecraft:waxed_oxidized_copper_golem_statue";
  MinecraftItemTypes2["WaxedOxidizedCopperGrate"] = "minecraft:waxed_oxidized_copper_grate";
  MinecraftItemTypes2["WaxedOxidizedCopperLantern"] = "minecraft:waxed_oxidized_copper_lantern";
  MinecraftItemTypes2["WaxedOxidizedCopperTrapdoor"] = "minecraft:waxed_oxidized_copper_trapdoor";
  MinecraftItemTypes2["WaxedOxidizedCutCopper"] = "minecraft:waxed_oxidized_cut_copper";
  MinecraftItemTypes2["WaxedOxidizedCutCopperSlab"] = "minecraft:waxed_oxidized_cut_copper_slab";
  MinecraftItemTypes2["WaxedOxidizedCutCopperStairs"] = "minecraft:waxed_oxidized_cut_copper_stairs";
  MinecraftItemTypes2["WaxedOxidizedLightningRod"] = "minecraft:waxed_oxidized_lightning_rod";
  MinecraftItemTypes2["WaxedWeatheredChiseledCopper"] = "minecraft:waxed_weathered_chiseled_copper";
  MinecraftItemTypes2["WaxedWeatheredCopper"] = "minecraft:waxed_weathered_copper";
  MinecraftItemTypes2["WaxedWeatheredCopperBars"] = "minecraft:waxed_weathered_copper_bars";
  MinecraftItemTypes2["WaxedWeatheredCopperBulb"] = "minecraft:waxed_weathered_copper_bulb";
  MinecraftItemTypes2["WaxedWeatheredCopperChain"] = "minecraft:waxed_weathered_copper_chain";
  MinecraftItemTypes2["WaxedWeatheredCopperChest"] = "minecraft:waxed_weathered_copper_chest";
  MinecraftItemTypes2["WaxedWeatheredCopperDoor"] = "minecraft:waxed_weathered_copper_door";
  MinecraftItemTypes2["WaxedWeatheredCopperGolemStatue"] = "minecraft:waxed_weathered_copper_golem_statue";
  MinecraftItemTypes2["WaxedWeatheredCopperGrate"] = "minecraft:waxed_weathered_copper_grate";
  MinecraftItemTypes2["WaxedWeatheredCopperLantern"] = "minecraft:waxed_weathered_copper_lantern";
  MinecraftItemTypes2["WaxedWeatheredCopperTrapdoor"] = "minecraft:waxed_weathered_copper_trapdoor";
  MinecraftItemTypes2["WaxedWeatheredCutCopper"] = "minecraft:waxed_weathered_cut_copper";
  MinecraftItemTypes2["WaxedWeatheredCutCopperSlab"] = "minecraft:waxed_weathered_cut_copper_slab";
  MinecraftItemTypes2["WaxedWeatheredCutCopperStairs"] = "minecraft:waxed_weathered_cut_copper_stairs";
  MinecraftItemTypes2["WaxedWeatheredLightningRod"] = "minecraft:waxed_weathered_lightning_rod";
  MinecraftItemTypes2["WayfinderArmorTrimSmithingTemplate"] = "minecraft:wayfinder_armor_trim_smithing_template";
  MinecraftItemTypes2["WeatheredChiseledCopper"] = "minecraft:weathered_chiseled_copper";
  MinecraftItemTypes2["WeatheredCopper"] = "minecraft:weathered_copper";
  MinecraftItemTypes2["WeatheredCopperBars"] = "minecraft:weathered_copper_bars";
  MinecraftItemTypes2["WeatheredCopperBulb"] = "minecraft:weathered_copper_bulb";
  MinecraftItemTypes2["WeatheredCopperChain"] = "minecraft:weathered_copper_chain";
  MinecraftItemTypes2["WeatheredCopperChest"] = "minecraft:weathered_copper_chest";
  MinecraftItemTypes2["WeatheredCopperDoor"] = "minecraft:weathered_copper_door";
  MinecraftItemTypes2["WeatheredCopperGolemStatue"] = "minecraft:weathered_copper_golem_statue";
  MinecraftItemTypes2["WeatheredCopperGrate"] = "minecraft:weathered_copper_grate";
  MinecraftItemTypes2["WeatheredCopperLantern"] = "minecraft:weathered_copper_lantern";
  MinecraftItemTypes2["WeatheredCopperTrapdoor"] = "minecraft:weathered_copper_trapdoor";
  MinecraftItemTypes2["WeatheredCutCopper"] = "minecraft:weathered_cut_copper";
  MinecraftItemTypes2["WeatheredCutCopperSlab"] = "minecraft:weathered_cut_copper_slab";
  MinecraftItemTypes2["WeatheredCutCopperStairs"] = "minecraft:weathered_cut_copper_stairs";
  MinecraftItemTypes2["WeatheredLightningRod"] = "minecraft:weathered_lightning_rod";
  MinecraftItemTypes2["Web"] = "minecraft:web";
  MinecraftItemTypes2["WeepingVines"] = "minecraft:weeping_vines";
  MinecraftItemTypes2["WetSponge"] = "minecraft:wet_sponge";
  MinecraftItemTypes2["Wheat"] = "minecraft:wheat";
  MinecraftItemTypes2["WheatSeeds"] = "minecraft:wheat_seeds";
  MinecraftItemTypes2["WhiteBundle"] = "minecraft:white_bundle";
  MinecraftItemTypes2["WhiteCandle"] = "minecraft:white_candle";
  MinecraftItemTypes2["WhiteCarpet"] = "minecraft:white_carpet";
  MinecraftItemTypes2["WhiteConcrete"] = "minecraft:white_concrete";
  MinecraftItemTypes2["WhiteConcretePowder"] = "minecraft:white_concrete_powder";
  MinecraftItemTypes2["WhiteConcreteSlab"] = "minecraft:white_concrete_slab";
  MinecraftItemTypes2["WhiteConcreteStairs"] = "minecraft:white_concrete_stairs";
  MinecraftItemTypes2["WhiteCushion"] = "minecraft:white_cushion";
  MinecraftItemTypes2["WhiteDye"] = "minecraft:white_dye";
  MinecraftItemTypes2["WhiteGlazedTerracotta"] = "minecraft:white_glazed_terracotta";
  MinecraftItemTypes2["WhiteHarness"] = "minecraft:white_harness";
  MinecraftItemTypes2["WhiteShulkerBox"] = "minecraft:white_shulker_box";
  MinecraftItemTypes2["WhiteStainedGlass"] = "minecraft:white_stained_glass";
  MinecraftItemTypes2["WhiteStainedGlassPane"] = "minecraft:white_stained_glass_pane";
  MinecraftItemTypes2["WhiteTerracotta"] = "minecraft:white_terracotta";
  MinecraftItemTypes2["WhiteTulip"] = "minecraft:white_tulip";
  MinecraftItemTypes2["WhiteWool"] = "minecraft:white_wool";
  MinecraftItemTypes2["WhiteWoolSlab"] = "minecraft:white_wool_slab";
  MinecraftItemTypes2["WhiteWoolStairs"] = "minecraft:white_wool_stairs";
  MinecraftItemTypes2["WildArmorTrimSmithingTemplate"] = "minecraft:wild_armor_trim_smithing_template";
  MinecraftItemTypes2["Wildflowers"] = "minecraft:wildflowers";
  MinecraftItemTypes2["WindCharge"] = "minecraft:wind_charge";
  MinecraftItemTypes2["WitchSpawnEgg"] = "minecraft:witch_spawn_egg";
  MinecraftItemTypes2["WitherRose"] = "minecraft:wither_rose";
  MinecraftItemTypes2["WitherSkeletonSkull"] = "minecraft:wither_skeleton_skull";
  MinecraftItemTypes2["WitherSkeletonSpawnEgg"] = "minecraft:wither_skeleton_spawn_egg";
  MinecraftItemTypes2["WitherSpawnEgg"] = "minecraft:wither_spawn_egg";
  MinecraftItemTypes2["WolfArmor"] = "minecraft:wolf_armor";
  MinecraftItemTypes2["WolfSpawnEgg"] = "minecraft:wolf_spawn_egg";
  MinecraftItemTypes2["WoodenAxe"] = "minecraft:wooden_axe";
  MinecraftItemTypes2["WoodenButton"] = "minecraft:wooden_button";
  MinecraftItemTypes2["WoodenDoor"] = "minecraft:wooden_door";
  MinecraftItemTypes2["WoodenHoe"] = "minecraft:wooden_hoe";
  MinecraftItemTypes2["WoodenPickaxe"] = "minecraft:wooden_pickaxe";
  MinecraftItemTypes2["WoodenPressurePlate"] = "minecraft:wooden_pressure_plate";
  MinecraftItemTypes2["WoodenShovel"] = "minecraft:wooden_shovel";
  MinecraftItemTypes2["WoodenSpear"] = "minecraft:wooden_spear";
  MinecraftItemTypes2["WoodenSword"] = "minecraft:wooden_sword";
  MinecraftItemTypes2["WritableBook"] = "minecraft:writable_book";
  MinecraftItemTypes2["YellowBundle"] = "minecraft:yellow_bundle";
  MinecraftItemTypes2["YellowCandle"] = "minecraft:yellow_candle";
  MinecraftItemTypes2["YellowCarpet"] = "minecraft:yellow_carpet";
  MinecraftItemTypes2["YellowConcrete"] = "minecraft:yellow_concrete";
  MinecraftItemTypes2["YellowConcretePowder"] = "minecraft:yellow_concrete_powder";
  MinecraftItemTypes2["YellowConcreteSlab"] = "minecraft:yellow_concrete_slab";
  MinecraftItemTypes2["YellowConcreteStairs"] = "minecraft:yellow_concrete_stairs";
  MinecraftItemTypes2["YellowCushion"] = "minecraft:yellow_cushion";
  MinecraftItemTypes2["YellowDye"] = "minecraft:yellow_dye";
  MinecraftItemTypes2["YellowGlazedTerracotta"] = "minecraft:yellow_glazed_terracotta";
  MinecraftItemTypes2["YellowHarness"] = "minecraft:yellow_harness";
  MinecraftItemTypes2["YellowPoplarLeaves"] = "minecraft:yellow_poplar_leaves";
  MinecraftItemTypes2["YellowShulkerBox"] = "minecraft:yellow_shulker_box";
  MinecraftItemTypes2["YellowStainedGlass"] = "minecraft:yellow_stained_glass";
  MinecraftItemTypes2["YellowStainedGlassPane"] = "minecraft:yellow_stained_glass_pane";
  MinecraftItemTypes2["YellowTerracotta"] = "minecraft:yellow_terracotta";
  MinecraftItemTypes2["YellowWool"] = "minecraft:yellow_wool";
  MinecraftItemTypes2["YellowWoolSlab"] = "minecraft:yellow_wool_slab";
  MinecraftItemTypes2["YellowWoolStairs"] = "minecraft:yellow_wool_stairs";
  MinecraftItemTypes2["ZoglinSpawnEgg"] = "minecraft:zoglin_spawn_egg";
  MinecraftItemTypes2["ZombieHead"] = "minecraft:zombie_head";
  MinecraftItemTypes2["ZombieHorseSpawnEgg"] = "minecraft:zombie_horse_spawn_egg";
  MinecraftItemTypes2["ZombieNautilusSpawnEgg"] = "minecraft:zombie_nautilus_spawn_egg";
  MinecraftItemTypes2["ZombiePigmanSpawnEgg"] = "minecraft:zombie_pigman_spawn_egg";
  MinecraftItemTypes2["ZombieSpawnEgg"] = "minecraft:zombie_spawn_egg";
  MinecraftItemTypes2["ZombieVillagerSpawnEgg"] = "minecraft:zombie_villager_spawn_egg";
  return MinecraftItemTypes2;
})(MinecraftItemTypes || {});
var MinecraftPotionDeliveryTypes = ((MinecraftPotionDeliveryTypes2) => {
  MinecraftPotionDeliveryTypes2["Consume"] = "Consume";
  MinecraftPotionDeliveryTypes2["ThrownLingering"] = "ThrownLingering";
  MinecraftPotionDeliveryTypes2["ThrownSplash"] = "ThrownSplash";
  return MinecraftPotionDeliveryTypes2;
})(MinecraftPotionDeliveryTypes || {});
var MinecraftPotionEffectTypes = ((MinecraftPotionEffectTypes2) => {
  MinecraftPotionEffectTypes2["Awkward"] = "minecraft:awkward";
  MinecraftPotionEffectTypes2["FireResistance"] = "minecraft:fire_resistance";
  MinecraftPotionEffectTypes2["Freezing"] = "minecraft:freezing";
  MinecraftPotionEffectTypes2["Harming"] = "minecraft:harming";
  MinecraftPotionEffectTypes2["Healing"] = "minecraft:healing";
  MinecraftPotionEffectTypes2["Infested"] = "minecraft:infested";
  MinecraftPotionEffectTypes2["Invisibility"] = "minecraft:invisibility";
  MinecraftPotionEffectTypes2["Leaping"] = "minecraft:leaping";
  MinecraftPotionEffectTypes2["LongFireResistance"] = "minecraft:long_fire_resistance";
  MinecraftPotionEffectTypes2["LongFreezing"] = "minecraft:long_freezing";
  MinecraftPotionEffectTypes2["LongInvisibility"] = "minecraft:long_invisibility";
  MinecraftPotionEffectTypes2["LongLeaping"] = "minecraft:long_leaping";
  MinecraftPotionEffectTypes2["LongMundane"] = "minecraft:long_mundane";
  MinecraftPotionEffectTypes2["LongNightvision"] = "minecraft:long_nightvision";
  MinecraftPotionEffectTypes2["LongPoison"] = "minecraft:long_poison";
  MinecraftPotionEffectTypes2["LongRegeneration"] = "minecraft:long_regeneration";
  MinecraftPotionEffectTypes2["LongSlowFalling"] = "minecraft:long_slow_falling";
  MinecraftPotionEffectTypes2["LongSlowness"] = "minecraft:long_slowness";
  MinecraftPotionEffectTypes2["LongStrength"] = "minecraft:long_strength";
  MinecraftPotionEffectTypes2["LongSwiftness"] = "minecraft:long_swiftness";
  MinecraftPotionEffectTypes2["LongTurtleMaster"] = "minecraft:long_turtle_master";
  MinecraftPotionEffectTypes2["LongWaterBreathing"] = "minecraft:long_water_breathing";
  MinecraftPotionEffectTypes2["LongWeakness"] = "minecraft:long_weakness";
  MinecraftPotionEffectTypes2["Mundane"] = "minecraft:mundane";
  MinecraftPotionEffectTypes2["Nightvision"] = "minecraft:nightvision";
  MinecraftPotionEffectTypes2["Oozing"] = "minecraft:oozing";
  MinecraftPotionEffectTypes2["Poison"] = "minecraft:poison";
  MinecraftPotionEffectTypes2["Regeneration"] = "minecraft:regeneration";
  MinecraftPotionEffectTypes2["SlowFalling"] = "minecraft:slow_falling";
  MinecraftPotionEffectTypes2["Slowness"] = "minecraft:slowness";
  MinecraftPotionEffectTypes2["Strength"] = "minecraft:strength";
  MinecraftPotionEffectTypes2["StrongHarming"] = "minecraft:strong_harming";
  MinecraftPotionEffectTypes2["StrongHealing"] = "minecraft:strong_healing";
  MinecraftPotionEffectTypes2["StrongLeaping"] = "minecraft:strong_leaping";
  MinecraftPotionEffectTypes2["StrongPoison"] = "minecraft:strong_poison";
  MinecraftPotionEffectTypes2["StrongRegeneration"] = "minecraft:strong_regeneration";
  MinecraftPotionEffectTypes2["StrongSlowness"] = "minecraft:strong_slowness";
  MinecraftPotionEffectTypes2["StrongStrength"] = "minecraft:strong_strength";
  MinecraftPotionEffectTypes2["StrongSwiftness"] = "minecraft:strong_swiftness";
  MinecraftPotionEffectTypes2["StrongTurtleMaster"] = "minecraft:strong_turtle_master";
  MinecraftPotionEffectTypes2["Swiftness"] = "minecraft:swiftness";
  MinecraftPotionEffectTypes2["Thick"] = "minecraft:thick";
  MinecraftPotionEffectTypes2["TurtleMaster"] = "minecraft:turtle_master";
  MinecraftPotionEffectTypes2["Water"] = "minecraft:water";
  MinecraftPotionEffectTypes2["WaterBreathing"] = "minecraft:water_breathing";
  MinecraftPotionEffectTypes2["Weakness"] = "minecraft:weakness";
  MinecraftPotionEffectTypes2["Weaving"] = "minecraft:weaving";
  MinecraftPotionEffectTypes2["WindCharged"] = "minecraft:wind_charged";
  MinecraftPotionEffectTypes2["Wither"] = "minecraft:wither";
  return MinecraftPotionEffectTypes2;
})(MinecraftPotionEffectTypes || {});

// src/core/MainForm/registry.ts
var MAIN_FORM_CATEGORY_ORDER = [
  { key: "general", label: "General" },
  { key: "tools", label: "Tools" },
  { key: "admin", label: "Admin" }
];
var MainFormRegistry = class {
  forms = /* @__PURE__ */ new Set();
  register(mainFormFormData) {
    this.forms.add(mainFormFormData);
    return {
      unregister: () => {
        this.forms.delete(mainFormFormData);
      },
      disable: () => {
        mainFormFormData.active = false;
      },
      enable: () => {
        mainFormFormData.active = true;
      }
    };
  }
  getSectionsForPermission(permissionLevel) {
    const grouped = /* @__PURE__ */ new Map([
      ["general", []],
      ["tools", []],
      ["admin", []]
    ]);
    for (const formData of this.forms) {
      if (permissionLevel < formData.requiredPermissionLevel) continue;
      const category = formData.category ?? "general";
      grouped.get(category)?.push(formData);
    }
    const sections = [];
    for (const { key, label } of MAIN_FORM_CATEGORY_ORDER) {
      const items = grouped.get(key) ?? [];
      if (items.length === 0) continue;
      items.sort(
        (a, b) => (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title)
      );
      sections.push({ key, label, items });
    }
    return sections;
  }
};

// src/core/MainForm/renderer.ts
import { CustomForm as CustomForm2 } from "@minecraft/server-ui";

// src/utils/FormUI/main.ts
import { system as system8 } from "@minecraft/server";
import {
  CustomForm,
  DataDrivenScreenClosedReason
} from "@minecraft/server-ui";

// src/utils/FormUI/pure.ts
var LABEL_INDENT = "\xA0\xA0";
function indentLabel(text) {
  return text.split("\n").map((line) => `${LABEL_INDENT}${line}`).join("\n");
}
function parseFiniteNumber(raw) {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return void 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : void 0;
}
function paginate(items, requestedPage, pageSize) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safePageSize));
  const page = Math.min(Math.max(0, requestedPage), totalPages - 1);
  const pageItems = items.slice(page * safePageSize, (page + 1) * safePageSize);
  return {
    pageItems,
    page,
    totalPages,
    totalItems: items.length
  };
}

// src/utils/FormUI/main.ts
async function waitNextFormTick(player) {
  await system8.waitTicks(1);
  return player.isValid;
}
async function showCustomForm(player, form, logTag, onCleanup) {
  if (!player.isValid) {
    onCleanup?.();
    return void 0;
  }
  let closedReason;
  try {
    closedReason = await form.show();
  } catch (err) {
    Logger.warn(`[${logTag}] Failed to show form:`, err);
    return void 0;
  } finally {
    onCleanup?.();
  }
  if (closedReason === DataDrivenScreenClosedReason.UserBusy || !player.isValid) {
    return void 0;
  }
  return closedReason;
}
async function confirmDialog(player, options) {
  if (!player.isValid) return false;
  const form = new CustomForm(player, options.title);
  const state2 = { confirmed: false };
  form.label(indentLabel(options.body));
  form.divider();
  addTwoButtonRow(
    form,
    options.confirmLabel ?? "Confirm",
    () => {
      state2.confirmed = true;
    },
    options.cancelLabel ?? "Cancel",
    () => {
      state2.confirmed = false;
    }
  );
  const closedReason = await showCustomForm(
    player,
    form,
    options.logTag ?? "FormUI"
  );
  if (closedReason === void 0) return false;
  return state2.confirmed;
}
function addPaginationRow(form, currentPage, totalPages, onSelectPage) {
  if (totalPages <= 1) return;
  form.divider();
  form.multiButtonRow([
    {
      label: "Prev",
      onClick: () => {
        onSelectPage(currentPage - 1);
        form.close();
      },
      options: { disabled: currentPage <= 0 }
    },
    {
      label: "Next",
      onClick: () => {
        onSelectPage(currentPage + 1);
        form.close();
      },
      options: { disabled: currentPage >= totalPages - 1 }
    }
  ]);
}
function addTwoButtonRow(form, leftLabel, onLeft, rightLabel, onRight) {
  form.multiButtonRow([
    {
      label: leftLabel,
      onClick: () => {
        onLeft();
        form.close();
      }
    },
    {
      label: rightLabel,
      onClick: () => {
        onRight();
        form.close();
      }
    }
  ]);
}

// src/core/MainForm/renderer.ts
async function renderMainForm(player, registry3) {
  if (!player.isValid) return;
  const form = new CustomForm2(player, "HSKZ Utilities");
  const state2 = {};
  const sections = registry3.getSectionsForPermission(
    player.commandPermissionLevel
  );
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (i > 0) {
      form.divider();
    }
    form.header(section.label);
    for (const formData of section.items) {
      form.button(
        formData.title,
        () => {
          state2.callback = formData.callback;
          form.close();
        },
        { disabled: !formData.active }
      );
    }
  }
  if (sections.length === 0) {
    form.label(indentLabel("No menus available."));
  }
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "MainForm");
  if (closedReason === void 0 || !state2.callback) return;
  if (!await waitNextFormTick(player)) return;
  try {
    await state2.callback(player);
  } catch (err) {
    Logger.warn("[MainForm] Failed to execute form callback:", err);
  }
}

// src/core/MainForm/main.ts
var registry2 = new MainFormRegistry();
var mainFormManager = {
  forms: registry2.forms,
  register(mainFormFormData) {
    return registry2.register(mainFormFormData);
  },
  showMainForm(player) {
    return renderMainForm(player, registry2);
  }
};
registerPlayerFormCommand({
  name: "mainform",
  description: "show mainform",
  permissionLevel: CommandPermissionLevel3.Any,
  openForm: (player) => mainFormManager.showMainForm(player)
});
CustomItemManager.register(
  new CustomItemBuilder("mainMenu", () => new ItemStack(MinecraftItemTypes.Book)).setPermissionLevel(CommandPermissionLevel3.Any).addEventHandler("itemUseBefore", (ev) => {
    ev.cancel = true;
    const player = ev.source;
    system9.run(() => {
      if (!player.isValid) return;
      void mainFormManager.showMainForm(player);
    });
  })
);

// src/modules/manifest.ts
var MODULE_MANIFEST = [
  {
    id: "AdminUtils",
    summary: "\u8A3A\u65AD\u30D5\u30A9\u30FC\u30E0\u30FBDP \u7BA1\u7406\u30FB\u30C7\u30A3\u30E1\u30F3\u30B7\u30E7\u30F3 TP\u30FBID \u6307\u5B9A\u30A2\u30A4\u30C6\u30E0\u4ED8\u4E0E",
    mainForm: [
      {
        key: "AdminUtils.diagnostics",
        title: "Admin Diagnostics",
        category: "admin",
        order: 70,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:dimtp`, `/hkutilv2:giveid`",
    dpSummary: "\u53C2\u7167\u30FB\u524A\u9664\u306E\u307F"
  },
  {
    id: "CustomItemTools",
    summary: "\u5EFA\u7BC9\u30FB\u8ABF\u67FB\u30FB\u7DE8\u96C6\u30FB\u79FB\u52D5\u7528\u30AB\u30B9\u30BF\u30E0\u30A2\u30A4\u30C6\u30E0 11 \u7A2E\u3068\u53D6\u5F97\u30D5\u30A9\u30FC\u30E0",
    mainForm: [
      {
        key: "CustomItemTools.items",
        title: "Custom Items",
        category: "tools",
        order: 10,
        permission: "Any"
      }
    ],
    commandsSummary: "`/hkutilv2:customitem.<name>`",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "EffectManager",
    summary: "\u30D7\u30EC\u30A4\u30E4\u30FC\u5225\u306E\u6C38\u7D9A\u30A8\u30D5\u30A7\u30AF\u30C8\u7BA1\u7406\uFF08amplifier 0\u301C255\uFF09",
    mainForm: [
      {
        key: "EffectManager.main",
        title: "Effect Manager",
        category: "general",
        order: 20,
        permission: "Any"
      }
    ],
    commandsSummary: "`/hkutilv2:effectmanager`",
    dpSummary: "Player"
  },
  {
    id: "FlySpeedChanger",
    summary: "\u98DB\u884C\u79FB\u52D5\u901F\u5EA6\u306E\u30AB\u30B9\u30BF\u30DE\u30A4\u30BA\uFF080\u301C16 \u6BB5\u968E\uFF09",
    mainForm: [
      {
        key: "FlySpeedChanger.main",
        title: "Fly Speed",
        category: "general",
        order: 30,
        permission: "Any"
      }
    ],
    commandsSummary: "`/hkutilv2:flyspeed`",
    dpSummary: "Player"
  },
  {
    id: "FormTests",
    summary: "\u958B\u767A\u30FB\u691C\u8A3C\u7528\u306E\u65E7 UI / beta DDUI \u30C6\u30B9\u30C8\u30D5\u30A9\u30FC\u30E0\u96C6",
    mainForm: [],
    commandsSummary: "`/hkutilv2:test`",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "InfoBar",
    summary: "\u5EA7\u6A19\u30FB\u5411\u304D\u30FB\u30C1\u30E3\u30F3\u30AF\u30FBTPS\u30FB\u6642\u523B\u7B49\u306E\u30A2\u30AF\u30B7\u30E7\u30F3\u30D0\u30FC\u8868\u793A",
    mainForm: [
      {
        key: "InfoBar.main",
        title: "Info Bar",
        category: "general",
        order: 40,
        permission: "Any"
      }
    ],
    commandsSummary: "`/hkutilv2:infobar`",
    dpSummary: "Player"
  },
  {
    id: "ItemPalette",
    summary: "`VirtualContainer` \u30BF\u30D6\u5F0F\u30A2\u30A4\u30C6\u30E0\u30D1\u30EC\u30C3\u30C8\u3068\u7DE8\u96C6\u6A5F\u80FD",
    mainForm: [
      {
        key: "ItemPalette.browser",
        title: "Item Palette",
        category: "tools",
        order: 20,
        permission: "Any"
      }
    ],
    commandsSummary: "`/hkutilv2:palette`",
    dpSummary: "World / Player"
  },
  {
    id: "Moderation",
    summary: "ID / \u30AA\u30D5\u30E9\u30A4\u30F3\u540D\u524D\u6307\u5B9A BAN \u7BA1\u7406\u3068\u53C2\u52A0\u6642\u81EA\u52D5\u30AD\u30C3\u30AF",
    mainForm: [
      {
        key: "Moderation.main",
        title: "Moderation",
        category: "admin",
        order: 60,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:moderation`",
    dpSummary: "World"
  },
  {
    id: "Restriction",
    summary: "\u7206\u767A\u30FB\u5929\u5019\u30FB\u5371\u967A\u7269\u30FB\u900F\u660E\u5316\u30FB\u30B9\u30DA\u30AF\u30C6\u30A4\u30BF\u30FC\u53EF\u8996\u5316\u306E\u5236\u9650",
    mainForm: [
      {
        key: "Restriction.main",
        title: "Restriction",
        category: "admin",
        order: 40,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:restriction`",
    dpSummary: "World"
  },
  {
    id: "Spectating",
    summary: "\u5BFE\u8C61\u30D7\u30EC\u30A4\u30E4\u30FC\u3078\u306E\u30D5\u30EA\u30FC\u30AB\u30E1\u30E9\u8FFD\u5F93\u30FB\u30BA\u30FC\u30E0\u89B3\u6226",
    mainForm: [
      {
        key: "Spectating.main",
        title: "Spectating",
        category: "admin",
        order: 30,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:setspectating`, `/hkutilv2:spectating`",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "StructureList",
    summary: "\u30EF\u30FC\u30EB\u30C9\uFF0F\u30D1\u30C3\u30AF\u306E\u30B9\u30C8\u30E9\u30AF\u30C1\u30E3\u30FC\u4E00\u89A7\u30FB\u8A73\u7D30\u30FB\u914D\u7F6E\u30FB\u524A\u9664",
    mainForm: [
      {
        key: "StructureList.main",
        title: "Structure List",
        category: "admin",
        order: 20,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:structurelist`",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "SystemNotice",
    summary: "\u8D77\u52D5\u30FB\u53C2\u52A0/\u9000\u51FA\u30FB\u30B2\u30FC\u30E0\u30EB\u30FC\u30EB\u5909\u66F4\u30FB\u505C\u6B62\u7B49\u306E\u81EA\u52D5\u901A\u77E5",
    mainForm: [],
    commandsSummary: "\u306A\u3057",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "SystemUtils",
    summary: "Tick\u30FBTPS\u30FBJST \u6642\u523B\u306E\u78BA\u8A8D\u30B3\u30DE\u30F3\u30C9\u7FA4",
    mainForm: [],
    commandsSummary: "`/hkutilv2:currenttick`, `/hkutilv2:tps`, `/hkutilv2:now`",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "Timer",
    summary: "\u5168\u4F53\u5171\u6709\u30AB\u30A6\u30F3\u30C8\u30C0\u30A6\u30F3\u30BF\u30A4\u30DE\u30FC\uFF0F\u30B9\u30C8\u30C3\u30D7\u30A6\u30A9\u30C3\u30C1",
    mainForm: [
      {
        key: "Timer.main",
        title: "Timer",
        category: "admin",
        order: 80,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:timer`",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "TimeSignal",
    summary: "\u4E00\u5B9A\u9593\u9694\uFF08\u65E2\u5B9A 15 \u5206\uFF09\u306E JST \u6642\u5831\u901A\u77E5",
    mainForm: [],
    commandsSummary: "\u306A\u3057",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "TPSCaution",
    summary: "\u7D99\u7D9A\u7684\u306A TPS \u4F4E\u4E0B\u306E\u8B66\u544A\u30FB\u56DE\u5FA9\u901A\u77E5",
    mainForm: [],
    commandsSummary: "\u306A\u3057",
    dpSummary: "\u306A\u3057"
  },
  {
    id: "Waypoint",
    summary: "\u30D5\u30A9\u30EB\u30C0\u968E\u5C64\u30FB\u6A29\u9650\u4ED8\u304D\u30B0\u30ED\u30FC\u30D0\u30EB\u30A6\u30A7\u30A4\u30DD\u30A4\u30F3\u30C8",
    mainForm: [
      {
        key: "Waypoint.browse",
        title: "Waypoints",
        category: "general",
        order: 10,
        permission: "Any"
      },
      {
        key: "Waypoint.editor",
        title: "Waypoints Editor",
        category: "admin",
        order: 10,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:waypoint`",
    dpSummary: "World / Player"
  },
  {
    id: "WorldBorder",
    summary: "\u5186\u5F62\uFF0F\u6B63\u65B9\u5F62\u30EF\u30FC\u30EB\u30C9\u30DC\u30FC\u30C0\u30FC\uFF08\u9A0E\u4E57\u629C\u3051\u5BFE\u7B56\u4ED8\u304D\uFF09",
    mainForm: [
      {
        key: "WorldBorder.main",
        title: "World Border",
        category: "admin",
        order: 50,
        permission: "Admin"
      }
    ],
    commandsSummary: "`/hkutilv2:worldborder`",
    dpSummary: "World"
  }
];
var MAIN_FORM_META_MAP = new Map(
  MODULE_MANIFEST.flatMap(
    (entry) => entry.mainForm.map((meta) => [meta.key, meta])
  )
);
function getMainFormMeta(key) {
  const meta = MAIN_FORM_META_MAP.get(key);
  if (!meta) {
    throw new Error(`[manifest] Unknown MainForm entry key: ${key}`);
  }
  return meta;
}

// src/modules/registerMainForm.ts
function registerManifestMainForm(key, callback) {
  const meta = getMainFormMeta(key);
  return mainFormManager.register({
    title: meta.title,
    requiredPermissionLevel: CommandPermissionLevel4[meta.permission],
    callback,
    active: true,
    category: meta.category,
    order: meta.order
  });
}

// node_modules/@hosikuzu/shared/src/utils/DynamicPropertyBuilder/index.ts
import { Entity, Player as Player5, World as World2 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/utils/DynamicPropertyBuilder/DynamicPropertyBuilder.ts
var DynamicPropertyBuilder = class {
  targetType;
  identifier;
  valueType;
  constructor(targetType, identifier, valueType) {
    this.targetType = targetType;
    this.identifier = identifier;
    this.valueType = valueType;
  }
  get(target) {
    return target.getDynamicProperty(this.identifier);
  }
  set(target, value) {
    target.setDynamicProperty(this.identifier, value);
  }
  delete(target) {
    target.setDynamicProperty(this.identifier, void 0);
  }
};
var MAX_CHUNK_CHARS = 8e3;
function splitIntoChunks(value) {
  if (value.length === 0) return [];
  const chunks = [];
  let offset = 0;
  while (offset < value.length) {
    let end = Math.min(offset + MAX_CHUNK_CHARS, value.length);
    if (end < value.length) {
      const lastCode = value.charCodeAt(end - 1);
      if (lastCode >= 55296 && lastCode <= 56319) {
        end -= 1;
      }
    }
    chunks.push(value.slice(offset, end));
    offset = end;
  }
  return chunks;
}
var ChunkedStringDynamicProperty = class {
  targetType;
  identifier;
  constructor(targetType, identifier) {
    this.targetType = targetType;
    this.identifier = identifier;
  }
  #countKey() {
    return `${this.identifier}:__count`;
  }
  #chunkKey(index) {
    return `${this.identifier}:__chunk_${index}`;
  }
  #readCount(target) {
    const raw = target.getDynamicProperty(this.#countKey());
    if (typeof raw === "number" && Number.isInteger(raw) && raw >= 0) {
      return raw;
    }
    return void 0;
  }
  get(target) {
    const count = this.#readCount(target);
    if (count !== void 0) {
      if (count === 0) return "";
      const parts = [];
      for (let i = 0; i < count; i++) {
        const chunk = target.getDynamicProperty(this.#chunkKey(i));
        if (typeof chunk !== "string") return void 0;
        parts.push(chunk);
      }
      return parts.join("");
    }
    const legacy = target.getDynamicProperty(this.identifier);
    return typeof legacy === "string" ? legacy : void 0;
  }
  set(target, value) {
    if (value === void 0) {
      this.delete(target);
      return;
    }
    const prevCount = this.#readCount(target) ?? 0;
    const chunks = splitIntoChunks(value);
    for (let i = 0; i < chunks.length; i++) {
      target.setDynamicProperty(this.#chunkKey(i), chunks[i]);
    }
    target.setDynamicProperty(this.#countKey(), chunks.length);
    target.setDynamicProperty(this.identifier, void 0);
    for (let i = chunks.length; i < prevCount; i++) {
      target.setDynamicProperty(this.#chunkKey(i), void 0);
    }
  }
  delete(target) {
    const prevCount = this.#readCount(target) ?? 0;
    for (let i = 0; i < prevCount; i++) {
      target.setDynamicProperty(this.#chunkKey(i), void 0);
    }
    target.setDynamicProperty(this.#countKey(), void 0);
    target.setDynamicProperty(this.identifier, void 0);
  }
};
var ChunkedJsonDynamicProperty = class {
  #storage;
  constructor(targetType, identifier) {
    this.#storage = new ChunkedStringDynamicProperty(targetType, identifier);
  }
  getRaw(target) {
    const raw = this.#storage.get(target);
    if (!raw) return void 0;
    try {
      return JSON.parse(raw);
    } catch {
      return void 0;
    }
  }
  set(target, value) {
    this.#storage.set(target, JSON.stringify(value));
  }
  delete(target) {
    this.#storage.delete(target);
  }
};

// node_modules/@hosikuzu/shared/src/utils/DynamicPropertyBuilder/cachedStore.ts
import { Player as Player4, World, world as world5 } from "@minecraft/server";
var worldCacheInvalidators = /* @__PURE__ */ new Set();
var playerCacheInvalidators = /* @__PURE__ */ new Set();
function registerWorldCacheInvalidator(fn) {
  worldCacheInvalidators.add(fn);
}
function registerPlayerCacheInvalidator(fn) {
  playerCacheInvalidators.add(fn);
}
function invalidateWorldDpCaches() {
  for (const invalidate of worldCacheInvalidators) {
    invalidate();
  }
}
function invalidatePlayerDpCaches(player) {
  for (const invalidate of playerCacheInvalidators) {
    invalidate(player);
  }
}
var CachedWorldJsonStore = class {
  #chunkedProp;
  #plainProp;
  #sanitize;
  #cached = null;
  constructor(identifier, sanitize, options) {
    this.#sanitize = sanitize;
    if (options?.chunked) {
      this.#chunkedProp = new ChunkedJsonDynamicProperty(
        World,
        identifier
      );
    } else {
      this.#plainProp = new DynamicPropertyBuilder(World, identifier, "string");
    }
    registerWorldCacheInvalidator(() => {
      this.invalidate();
    });
  }
  get() {
    if (this.#cached !== null) return this.#cached;
    let parsed;
    if (this.#chunkedProp) {
      parsed = this.#chunkedProp.getRaw(world5);
    } else if (this.#plainProp) {
      const raw = this.#plainProp.get(world5);
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = void 0;
        }
      }
    }
    this.#cached = this.#sanitize(parsed);
    return this.#cached;
  }
  set(value) {
    const normalized = this.#sanitize(value);
    this.#cached = normalized;
    if (this.#chunkedProp) {
      this.#chunkedProp.set(world5, normalized);
    } else if (this.#plainProp) {
      this.#plainProp.set(world5, JSON.stringify(normalized));
    }
    return normalized;
  }
  reset() {
    if (this.#chunkedProp) {
      this.#chunkedProp.delete(world5);
    } else if (this.#plainProp) {
      this.#plainProp.delete(world5);
    }
    this.#cached = this.#sanitize(void 0);
    return this.#cached;
  }
  invalidate() {
    this.#cached = null;
  }
};
var CachedPlayerJsonStore = class {
  #chunkedProp;
  #plainProp;
  #sanitize;
  #cache = /* @__PURE__ */ new WeakMap();
  constructor(identifier, sanitize, options) {
    this.#sanitize = sanitize;
    if (options?.chunked) {
      this.#chunkedProp = new ChunkedJsonDynamicProperty(
        Player4,
        identifier
      );
    } else {
      this.#plainProp = new DynamicPropertyBuilder(Player4, identifier, "string");
    }
    registerPlayerCacheInvalidator((player) => {
      this.invalidate(player);
    });
  }
  get(player) {
    if (!player.isValid) return this.#sanitize(void 0);
    const cached = this.#cache.get(player);
    if (cached !== void 0) return cached;
    let parsed;
    if (this.#chunkedProp) {
      parsed = this.#chunkedProp.getRaw(player);
    } else if (this.#plainProp) {
      const raw = this.#plainProp.get(player);
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = void 0;
        }
      }
    }
    const value = this.#sanitize(parsed);
    this.#cache.set(player, value);
    return value;
  }
  set(player, value) {
    const normalized = this.#sanitize(value);
    if (!player.isValid) return normalized;
    this.#cache.set(player, normalized);
    if (this.#chunkedProp) {
      this.#chunkedProp.set(player, normalized);
    } else if (this.#plainProp) {
      this.#plainProp.set(player, JSON.stringify(normalized));
    }
    return normalized;
  }
  reset(player) {
    this.#cache.delete(player);
    if (player.isValid) {
      if (this.#chunkedProp) {
        this.#chunkedProp.delete(player);
      } else if (this.#plainProp) {
        this.#plainProp.delete(player);
      }
    }
    return this.#sanitize(void 0);
  }
  invalidate(player) {
    this.#cache.delete(player);
  }
};

// node_modules/@hosikuzu/shared/src/utils/DynamicPropertyBuilder/index.ts
var PlayerDynamicProperty = class extends DynamicPropertyBuilder {
  constructor(identifier, valueType) {
    super(Player5, identifier, valueType);
  }
};

// src/modules/Restriction/config.ts
var RESTRICTION_CONFIG_KEY = "RESTRICTION_CONFIG";
var RESTRICTION_LOOP_INTERVAL_TICKS = 5;
var INVISIBILITY_NOTIFY_COOLDOWN_MS = 3e3;
var REVEAL_PARTICLE_ID = "minecraft:small_flame_particle";
var DEFAULT_RESTRICTION_SETTINGS = {
  preventExplosionBlocks: true,
  cancelExplosion: false,
  notifyExplosion: true,
  preventWeatherChange: false,
  preventHazardUseForNonAdmin: false,
  invisibilityMode: "off",
  revealSpectator: false
};
var HAZARD_ITEM_IDS = /* @__PURE__ */ new Set([
  MinecraftItemTypes.Tnt,
  MinecraftItemTypes.FlintAndSteel,
  MinecraftItemTypes.FireCharge,
  MinecraftItemTypes.LavaBucket,
  MinecraftItemTypes.EndCrystal
]);
var HAZARD_BLOCK_IDS = /* @__PURE__ */ new Set([
  MinecraftBlockTypes.Tnt,
  MinecraftBlockTypes.Fire
]);

// src/modules/Restriction/storage.ts
function sanitizeSettings(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_RESTRICTION_SETTINGS };
  }
  const obj = raw;
  return {
    preventExplosionBlocks: typeof obj.preventExplosionBlocks === "boolean" ? obj.preventExplosionBlocks : DEFAULT_RESTRICTION_SETTINGS.preventExplosionBlocks,
    cancelExplosion: typeof obj.cancelExplosion === "boolean" ? obj.cancelExplosion : DEFAULT_RESTRICTION_SETTINGS.cancelExplosion,
    notifyExplosion: typeof obj.notifyExplosion === "boolean" ? obj.notifyExplosion : DEFAULT_RESTRICTION_SETTINGS.notifyExplosion,
    preventWeatherChange: typeof obj.preventWeatherChange === "boolean" ? obj.preventWeatherChange : DEFAULT_RESTRICTION_SETTINGS.preventWeatherChange,
    preventHazardUseForNonAdmin: typeof obj.preventHazardUseForNonAdmin === "boolean" ? obj.preventHazardUseForNonAdmin : DEFAULT_RESTRICTION_SETTINGS.preventHazardUseForNonAdmin,
    invisibilityMode: obj.invisibilityMode === "reveal" || obj.invisibilityMode === "block" ? obj.invisibilityMode : DEFAULT_RESTRICTION_SETTINGS.invisibilityMode,
    revealSpectator: typeof obj.revealSpectator === "boolean" ? obj.revealSpectator : DEFAULT_RESTRICTION_SETTINGS.revealSpectator
  };
}
var restrictionStore = new CachedWorldJsonStore(RESTRICTION_CONFIG_KEY, sanitizeSettings);
var RestrictionStorage = {
  get() {
    return restrictionStore.get();
  },
  set(settings) {
    restrictionStore.set(settings);
  },
  reset() {
    return restrictionStore.reset();
  }
};

// src/modules/Restriction/form.ts
var INVISIBILITY_MODES = [
  "off",
  "reveal",
  "block"
];
var INVISIBILITY_ITEMS = [
  { label: "Off", value: 0 },
  { label: "Reveal (Particles)", value: 1 },
  { label: "Block (Remove Effect)", value: 2 }
];
var restrictionForm = async (player) => {
  if (!player.isValid) return;
  const current = RestrictionStorage.get();
  const preventExplosionBlocksObs = new ObservableBoolean(current.preventExplosionBlocks, {
    clientWritable: true
  });
  const cancelExplosionObs = new ObservableBoolean(current.cancelExplosion, {
    clientWritable: true
  });
  const notifyExplosionObs = new ObservableBoolean(current.notifyExplosion, {
    clientWritable: true
  });
  const preventWeatherChangeObs = new ObservableBoolean(current.preventWeatherChange, {
    clientWritable: true
  });
  const preventHazardObs = new ObservableBoolean(current.preventHazardUseForNonAdmin, {
    clientWritable: true
  });
  const invisModeObs = new ObservableNumber(
    Math.max(0, INVISIBILITY_MODES.indexOf(current.invisibilityMode)),
    { clientWritable: true }
  );
  const revealSpectatorObs = new ObservableBoolean(current.revealSpectator, {
    clientWritable: true
  });
  const form = new CustomForm3(player, "Restriction");
  const state2 = { action: void 0 };
  form.header("Explosion");
  form.toggle("Prevent Block Damage", preventExplosionBlocksObs);
  form.toggle("Cancel Explosions", cancelExplosionObs);
  form.toggle("Notify on Explosion", notifyExplosionObs);
  form.divider();
  form.header("World & Items");
  form.toggle("Lock Weather Changes", preventWeatherChangeObs);
  form.toggle("Block Hazard Items (Non-Admin)", preventHazardObs);
  form.divider();
  form.header("Players");
  form.dropdown("Invisibility (Non-Admin)", invisModeObs, INVISIBILITY_ITEMS);
  form.toggle("Reveal Spectators (Non-Admin)", revealSpectatorObs);
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Reset",
    () => {
      state2.action = "reset";
    }
  );
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "Restriction");
  if (closedReason === void 0) return;
  if (state2.action === "save") {
    const modeIndex = Math.round(invisModeObs.getData());
    const next = {
      preventExplosionBlocks: preventExplosionBlocksObs.getData(),
      cancelExplosion: cancelExplosionObs.getData(),
      notifyExplosion: notifyExplosionObs.getData(),
      preventWeatherChange: preventWeatherChangeObs.getData(),
      preventHazardUseForNonAdmin: preventHazardObs.getData(),
      invisibilityMode: INVISIBILITY_MODES[modeIndex] ?? "off",
      revealSpectator: revealSpectatorObs.getData()
    };
    RestrictionStorage.set(next);
    player.sendMessage(messageBuilder("Restriction settings saved.", "Restriction"));
  } else if (state2.action === "reset") {
    RestrictionStorage.reset();
    player.sendMessage(
      messageBuilder("Restriction settings reset to defaults.", "Restriction")
    );
  }
};
registerManifestMainForm("Restriction.main", restrictionForm);

// src/modules/Restriction/commands.ts
registerPlayerFormCommand({
  name: "restriction",
  description: "Configure world restriction settings",
  permissionLevel: CommandPermissionLevel5.Admin,
  openForm: restrictionForm
});

// src/modules/Restriction/events.ts
import { world as world6 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/utils/Common/common.ts
import { CommandPermissionLevel as CommandPermissionLevel6 } from "@minecraft/server";
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isAdmin(player) {
  return player.commandPermissionLevel >= CommandPermissionLevel6.Admin;
}

// src/modules/Restriction/events.ts
eventManager.worldBeforeEvent.on("explosion", (ev) => {
  const settings = RestrictionStorage.get();
  if (settings.cancelExplosion) {
    ev.cancel = true;
    if (settings.notifyExplosion) {
      world6.sendMessage(messageBuilder("explosion prevented", "Restriction"));
    }
    return;
  }
  if (settings.preventExplosionBlocks) {
    ev.setImpactedBlocks([]);
    if (settings.notifyExplosion) {
      world6.sendMessage(messageBuilder("explosion prevented", "Restriction"));
    }
  }
});
eventManager.worldBeforeEvent.on("weatherChange", (ev) => {
  if (RestrictionStorage.get().preventWeatherChange) {
    ev.cancel = true;
  }
});
eventManager.worldBeforeEvent.on("playerPlaceBlock", (ev) => {
  if (!RestrictionStorage.get().preventHazardUseForNonAdmin) return;
  if (isAdmin(ev.player)) return;
  if (HAZARD_BLOCK_IDS.has(ev.permutationToPlace.type.id)) {
    ev.cancel = true;
    ev.player.sendMessage(
      messageBuilder("Placing this block is restricted.", "Restriction")
    );
  }
});
eventManager.worldBeforeEvent.on("playerInteractWithBlock", (ev) => {
  if (!RestrictionStorage.get().preventHazardUseForNonAdmin) return;
  if (isAdmin(ev.player)) return;
  if (ev.itemStack && HAZARD_ITEM_IDS.has(ev.itemStack.typeId)) {
    ev.cancel = true;
    if (ev.isFirstEvent) {
      ev.player.sendMessage(
        messageBuilder("Using this item is restricted.", "Restriction")
      );
    }
  }
});

// src/modules/Restriction/loop.ts
import { GameMode, world as world7 } from "@minecraft/server";
var invisNotifyCooldown = new PlayerCooldown();
var updatePlayerRestrictions = () => {
  const settings = RestrictionStorage.get();
  if (settings.invisibilityMode === "off" && !settings.revealSpectator) return;
  const now = Date.now();
  for (const player of world7.getPlayers()) {
    if (!player.isValid) continue;
    if (isAdmin(player)) continue;
    if (settings.invisibilityMode === "block") {
      try {
        if (player.removeEffect("invisibility") && invisNotifyCooldown.consume(
          player,
          INVISIBILITY_NOTIFY_COOLDOWN_MS,
          "invisibility",
          now
        )) {
          player.sendMessage(
            messageBuilder("Invisibility is disabled.", "Restriction")
          );
        }
      } catch {
      }
    }
    const revealInvis = settings.invisibilityMode === "reveal" && Boolean(player.getEffect("invisibility")?.isValid);
    const revealSpec = settings.revealSpectator && player.getGameMode() === GameMode.Spectator;
    if (revealInvis || revealSpec) {
      try {
        const loc = player.location;
        player.dimension.spawnParticle(REVEAL_PARTICLE_ID, {
          x: loc.x,
          y: loc.y + 1,
          z: loc.z
        });
      } catch {
      }
    }
  }
};
TaskScheduler.register(updatePlayerRestrictions, RESTRICTION_LOOP_INTERVAL_TICKS);

// src/modules/FormTests/main.ts
import { CommandPermissionLevel as CommandPermissionLevel7, Player as Player6, system as system10 } from "@minecraft/server";

// src/modules/FormTests/ddui/customForm.ts
import {
  CustomForm as CustomForm4,
  ObservableBoolean as ObservableBoolean2,
  ObservableNumber as ObservableNumber2,
  ObservableString
} from "@minecraft/server-ui";
var showTestCustomForm = async (player) => {
  const form = new CustomForm4(player, "title").button("button", () => {
    player.sendMessage("button clicked");
  }).closeButton().divider().dropdown("dropdown", new ObservableNumber2(1, { clientWritable: true }), [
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
  ]).slider("slider", new ObservableNumber2(1, { clientWritable: true }), 0, 100).spacer().textField("textField", new ObservableString("string", { clientWritable: true })).toggle("toggle", new ObservableBoolean2(true, { clientWritable: true }));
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
CustomCommandManager.register(
  new CustomCommandBuilder().setName("test").setDescription("none").setPermissionLevel(CommandPermissionLevel7.Admin).enum("formkind", Object.keys(testForms)).handler((origin, formkind) => {
    if (origin.sourceEntity instanceof Player6) {
      const player = origin.sourceEntity;
      system10.run(() => {
        testForms[formkind](player);
      });
    }
    return void 0;
  })
);

// src/modules/FlySpeedChanger/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel8, Player as Player7, system as system11 } from "@minecraft/server";

// src/modules/FlySpeedChanger/storage.ts
var FLY_SPEED_KEY = "FLY_SPEED";
var LEGACY_FLY_SPEED_KEY = "flyspeed";
var flySpeedProp = new PlayerDynamicProperty(FLY_SPEED_KEY, "number");
var legacyFlySpeedProp = new PlayerDynamicProperty(LEGACY_FLY_SPEED_KEY, "number");
var cache = /* @__PURE__ */ new WeakMap();
registerPlayerCacheInvalidator((player) => {
  cache.delete(player);
});
var clampFlySpeed = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(Math.max(value, 0), 16);
  }
  return void 0;
};
var getFlySpeed = (player) => {
  if (!player.isValid) return 0;
  const cached = cache.get(player);
  if (cached !== void 0) return cached;
  const raw = flySpeedProp.get(player) ?? legacyFlySpeedProp.get(player);
  const value = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
  cache.set(player, value);
  return value;
};
var setFlySpeed = (player, number = void 0) => {
  if (!player.isValid) return void 0;
  const fixed = clampFlySpeed(number);
  const next = fixed && fixed > 0 ? fixed : 0;
  cache.set(player, next);
  if (next > 0) {
    flySpeedProp.set(player, next);
  } else {
    flySpeedProp.delete(player);
  }
  legacyFlySpeedProp.delete(player);
  return fixed;
};

// src/modules/FlySpeedChanger/form.ts
import { CustomForm as CustomForm5, ObservableNumber as ObservableNumber3 } from "@minecraft/server-ui";
var flySpeedForm = async (player) => {
  if (!player.isValid) return;
  const current = getFlySpeed(player);
  const speedObs = new ObservableNumber3(current, { clientWritable: true });
  const form = new CustomForm5(player, "Fly Speed");
  const state2 = { action: void 0 };
  form.label(indentLabel(`Current: ${current || "Default"}`));
  form.slider("Speed (0 = Default)", speedObs, 0, 16, { step: 1 });
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Reset",
    () => {
      state2.action = "reset";
    }
  );
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "FlySpeedChanger");
  if (closedReason === void 0) return;
  if (state2.action === "save") {
    const fixed = setFlySpeed(player, speedObs.getData());
    player.sendMessage(
      messageBuilder(`Fly speed set to ${fixed || "default"}.`, "FlySpeedChanger")
    );
  } else if (state2.action === "reset") {
    setFlySpeed(player, 0);
    player.sendMessage(
      messageBuilder("Fly speed reset to default.", "FlySpeedChanger")
    );
  }
};
registerManifestMainForm("FlySpeedChanger.main", flySpeedForm);

// src/modules/FlySpeedChanger/commands.ts
var flySpeedCommand = new CustomCommandBuilder().setName("flyspeed").setDescription("Open fly speed menu or set speed directly").setPermissionLevel(CommandPermissionLevel8.Any).integer("speed", true).handler((origin, flyspeed) => {
  if (!(origin.sourceEntity instanceof Player7)) {
    return CustomCommandBuilder.failure(
      "This command can only be executed by a player."
    );
  }
  const player = origin.sourceEntity;
  if (flyspeed === void 0) {
    system11.run(() => {
      if (!player.isValid) return;
      void flySpeedForm(player);
    });
    return CustomCommandBuilder.success();
  }
  const clamped = clampFlySpeed(typeof flyspeed === "number" ? flyspeed : void 0);
  system11.run(() => {
    if (!player.isValid) return;
    setFlySpeed(player, clamped);
  });
  return CustomCommandBuilder.success(
    `Fly speed set to ${clamped || "default"}.`
  );
});
CustomCommandManager.register(flySpeedCommand);

// src/modules/FlySpeedChanger/loop.ts
import { ButtonState, InputButton, world as world8 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/utils/Math/_Utils.ts
var _Utils = class {
  static radToDeg(rad) {
    return rad * 180 / Math.PI;
  }
  static degToRad(deg) {
    return deg * Math.PI / 180;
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

// node_modules/@hosikuzu/shared/src/utils/Math/vec2utils.ts
var warnPrefix = "HKlibs.Math.Vector2.";
var _Vector2 = class {
  static NEGATIVE_ONE = Object.freeze({ x: -1, y: -1 });
  static ZERO = Object.freeze({ x: 0, y: 0 });
  static ONE = Object.freeze({ x: 1, y: 1 });
  static #_Infinity = Object.freeze({
    x: Infinity,
    y: Infinity
  });
  static create(x, y) {
    return { x, y };
  }
  static equals(v1, v2) {
    return v1.x === v2.x && v1.y === v2.y;
  }
  static toString(v, options) {
    const decimals = options?.decimals ?? 2;
    const str = [v.x.toFixed(decimals), v.y.toFixed(decimals)];
    return str.join(options?.delimiter ?? ", ");
  }
  // === calculation ===
  static add(v1, v2) {
    return { x: v1.x + v2.x, y: v1.y + v2.y };
  }
  static sub(v1, v2) {
    return { x: v1.x - v2.x, y: v1.y - v2.y };
  }
  static inverse(v) {
    return { x: -v.x, y: -v.y };
  }
  static normalize(v) {
    const length = this.length(v);
    if (length === 0) {
      console.warn(warnPrefix + "normalize: zero length vector - returning zero vector");
      return { ...this.ZERO };
    }
    const inv = 1 / length;
    return { x: v.x * inv, y: v.y * inv };
  }
  static lengthSquared(v) {
    return v.x ** 2 + v.y ** 2;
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
  static rotate(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
  }
  static dot(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y;
  }
  static lerp(v1, v2, t) {
    return {
      x: _Math_Utils.lerp(v1.x, v2.x, t),
      y: _Math_Utils.lerp(v1.y, v2.y, t)
    };
  }
  static clamp(v, min, max) {
    return {
      x: _Math_Utils.clamp(v.x, min.x, max.x),
      y: _Math_Utils.clamp(v.y, min.y, max.y)
    };
  }
  static abs(v) {
    return { x: Math.abs(v.x), y: Math.abs(v.y) };
  }
  static floor(v) {
    return { x: Math.floor(v.x), y: Math.floor(v.y) };
  }
  static ceil(v) {
    return { x: Math.ceil(v.x), y: Math.ceil(v.y) };
  }
  static round(v) {
    return { x: Math.round(v.x), y: Math.round(v.y) };
  }
  // === scalar ===
  static addScalar(v, s) {
    return { x: v.x + s, y: v.y + s };
  }
  static subScalar(v, s) {
    return { x: v.x - s, y: v.y - s };
  }
  static multiplyScalar(v, s) {
    return { x: v.x * s, y: v.y * s };
  }
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(
        warnPrefix + "divideScalar: division by zero - returning infinite components"
      );
      return { ...this.#_Infinity };
    }
    const inv = 1 / s;
    return { x: v.x * inv, y: v.y * inv };
  }
};
var vec2utils = _Vector2;

// node_modules/@hosikuzu/shared/src/utils/Math/vec3utils.ts
var warnPrefix2 = "HKlibs.Math.Vector3.";
var _Vector3 = class {
  static NEGATIVE_ONE = Object.freeze({ x: -1, y: -1, z: -1 });
  static ZERO = Object.freeze({ x: 0, y: 0, z: 0 });
  static ONE = Object.freeze({ x: 1, y: 1, z: 1 });
  static WEST = Object.freeze({ x: -1, y: 0, z: 0 });
  static EAST = Object.freeze({ x: 1, y: 0, z: 0 });
  static NORTH = Object.freeze({ x: 0, y: 0, z: -1 });
  static SOUTH = Object.freeze({ x: 0, y: 0, z: 1 });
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
      console.warn(warnPrefix2 + "normalize: zero length vector - returning zero vector");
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
      console.warn(warnPrefix2 + "angle: zero length vectors - returning infinity");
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
        warnPrefix2 + "divideScalar: division by zero - returning infinite components"
      );
      return { ...this.#_Infinity };
    }
    const inv = 1 / s;
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv };
  }
};
var vec3utils = _Vector3;

// node_modules/@hosikuzu/shared/src/utils/Math/vecXZutils.ts
var warnPrefix3 = "HKlibs.Math.VectorXZ.";
var _VectorXZ = class {
  static NEGATIVE_ONE = Object.freeze({ x: -1, z: -1 });
  static ZERO = Object.freeze({ x: 0, z: 0 });
  static ONE = Object.freeze({ x: 1, z: 1 });
  static #_Infinity = Object.freeze({
    x: Infinity,
    z: Infinity
  });
  static create(x, z) {
    return { x, z };
  }
  static equals(v1, v2) {
    return v1.x === v2.x && v1.z === v2.z;
  }
  static toString(v, options) {
    const decimals = options?.decimals ?? 2;
    const str = [v.x.toFixed(decimals), v.z.toFixed(decimals)];
    return str.join(options?.delimiter ?? ", ");
  }
  // === calculation ===
  static add(v1, v2) {
    return { x: v1.x + v2.x, z: v1.z + v2.z };
  }
  static sub(v1, v2) {
    return { x: v1.x - v2.x, z: v1.z - v2.z };
  }
  static inverse(v) {
    return { x: -v.x, z: -v.z };
  }
  static normalize(v) {
    const length = this.length(v);
    if (length === 0) {
      console.warn(warnPrefix3 + "normalize: zero length vector - returning zero vector");
      return { ...this.ZERO };
    }
    const inv = 1 / length;
    return { x: v.x * inv, z: v.z * inv };
  }
  static lengthSquared(v) {
    return v.x ** 2 + v.z ** 2;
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
      console.warn(warnPrefix3 + "angle: zero length vectors - returning infinity");
      return Infinity;
    }
    return Math.acos(_Math_Utils.clamp(this.dot(v1, v2) / denominator, -1, 1));
  }
  static rotate(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return { x: v.x * c + v.z * s, z: -v.x * s + v.z * c };
  }
  static dot(v1, v2) {
    return v1.x * v2.x + v1.z * v2.z;
  }
  static lerp(v1, v2, t) {
    return {
      x: _Math_Utils.lerp(v1.x, v2.x, t),
      z: _Math_Utils.lerp(v1.z, v2.z, t)
    };
  }
  static clamp(v, min, max) {
    return {
      x: _Math_Utils.clamp(v.x, min.x, max.x),
      z: _Math_Utils.clamp(v.z, min.z, max.z)
    };
  }
  static abs(v) {
    return { x: Math.abs(v.x), z: Math.abs(v.z) };
  }
  static floor(v) {
    return { x: Math.floor(v.x), z: Math.floor(v.z) };
  }
  static ceil(v) {
    return { x: Math.ceil(v.x), z: Math.ceil(v.z) };
  }
  static round(v) {
    return { x: Math.round(v.x), z: Math.round(v.z) };
  }
  // === scalar ===
  static addScalar(v, s) {
    return { x: v.x + s, z: v.z + s };
  }
  static subScalar(v, s) {
    return { x: v.x - s, z: v.z - s };
  }
  static multiplyScalar(v, s) {
    return { x: v.x * s, z: v.z * s };
  }
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(
        warnPrefix3 + "divideScalar: division by zero - returning infinite components"
      );
      return { ...this.#_Infinity };
    }
    const inv = 1 / s;
    return { x: v.x * inv, z: v.z * inv };
  }
};
var vecXZutils = _VectorXZ;

// node_modules/@hosikuzu/shared/src/utils/Math/index.ts
var HKlibs = Object.freeze({
  Math: Object.freeze({
    Utils: _Math_Utils,
    Vector2: vec2utils,
    Vector3: vec3utils,
    VectorXZ: vecXZutils
  })
});

// src/modules/FlySpeedChanger/loop.ts
var loop = () => {
  for (const player of world8.getPlayers()) {
    if (!player.isValid || !player.isFlying) continue;
    let speed = getFlySpeed(player) / 32;
    if (speed <= 0) continue;
    const inputVector = player.inputInfo.getMovementVector();
    const verticalInput = player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed ? 1 : player.inputInfo.getButtonState(InputButton.Sneak) === ButtonState.Pressed ? -1 : 0;
    if (inputVector.x === 0 && inputVector.y === 0 && verticalInput === 0) continue;
    if (player.isSprinting) speed *= 1.25;
    const viewDirection = player.getViewDirection();
    const horizontalView = { x: viewDirection.x, y: 0, z: viewDirection.z };
    let moveDirection = vec3utils.ZERO;
    if (vec3utils.lengthSquared(horizontalView) > 1e-6) {
      const forward = vec3utils.normalize(horizontalView);
      const rightDirection = vec3utils.normalize(
        vec3utils.cross(forward, vec3utils.UP)
      );
      const leftDirection = vec3utils.multiplyScalar(rightDirection, -1);
      const rawMove = vec3utils.add(
        vec3utils.multiplyScalar(forward, inputVector.y),
        vec3utils.multiplyScalar(leftDirection, inputVector.x)
      );
      if (vec3utils.lengthSquared(rawMove) > 1e-6) {
        moveDirection = vec3utils.normalize(rawMove);
      }
    }
    const impulse = vec3utils.multiplyScalar(moveDirection, speed);
    impulse.y = verticalInput * speed;
    player.applyImpulse(impulse);
  }
};
TaskScheduler.register(loop);

// src/modules/Spectating/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel9, Player as Player10, system as system13 } from "@minecraft/server";

// src/modules/Spectating/form.ts
import { GameMode as GameMode3, world as world9 } from "@minecraft/server";
import { CustomForm as CustomForm6 } from "@minecraft/server-ui";

// src/modules/Spectating/manager.ts
import { GameMode as GameMode2, InputPermissionCategory, system as system12 } from "@minecraft/server";
function restorePlayerOnLeave(player, state2) {
  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Movement,
      true
    );
    player.setGameMode(state2.previousGameMode);
  } catch {
  }
  system12.run(() => {
    if (!player.isValid) return;
    try {
      player.camera.clear();
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        true
      );
      player.setGameMode(state2.previousGameMode);
    } catch {
    }
  });
}
var spectatingStore = createPlayerStore({
  onLeave: restorePlayerOnLeave
});
var SpectatingManager = {
  hasActiveSpectators() {
    return spectatingStore.size > 0;
  },
  getActiveSpectators() {
    return spectatingStore.players();
  },
  setSpectatingState(player, target, options = {}) {
    if (!player.isValid) return;
    if (target) {
      if (!target.isValid) return;
      const prevState = spectatingStore.get(player);
      spectatingStore.set(player, {
        target,
        zoom: options.zoom ?? (prevState ? prevState.zoom : 5),
        previousGameMode: options.previousGameMode ?? (prevState ? prevState.previousGameMode : player.getGameMode())
      });
      player.setGameMode(GameMode2.Spectator);
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        false
      );
      player.sendMessage(
        messageBuilder(`Locked camera onto ${target.name}.`, "Spectating")
      );
    } else {
      const state2 = spectatingStore.get(player);
      spectatingStore.delete(player);
      system12.run(() => {
        if (!player.isValid) return;
        player.camera.clear();
      });
      player.inputPermissions.setPermissionCategory(
        InputPermissionCategory.Movement,
        true
      );
      if (state2) player.setGameMode(state2.previousGameMode);
      if (!state2) return;
      player.sendMessage(messageBuilder("Unlocked camera.", "Spectating"));
    }
  },
  clearOnLeave(player) {
    spectatingStore.handleLeave(player);
  },
  getSpectatingState(player) {
    return spectatingStore.get(player);
  }
};

// src/modules/Spectating/form.ts
var PAGE_SIZE = 10;
var spectatingForm = async (player) => {
  let page = 0;
  while (player.isValid) {
    const current = SpectatingManager.getSpectatingState(player);
    const players = world9.getPlayers({ excludeGameModes: [GameMode3.Spectator] }).filter((p) => p !== player && p.isValid).sort((a, b) => a.name.localeCompare(b.name));
    const paged = paginate(players, page, PAGE_SIZE);
    page = paged.page;
    const form = new CustomForm6(player, "Spectating");
    const state2 = { action: void 0 };
    form.label(
      indentLabel(
        current && current.target.isValid ? `Target: ${current.target.name}` : "Not spectating"
      )
    );
    form.button("Unbind", () => {
      state2.action = { type: "unbind" };
      form.close();
    });
    form.divider();
    form.header(`${paged.totalItems} players (Page ${paged.page + 1}/${paged.totalPages})`);
    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No available players."));
    } else {
      for (const target2 of paged.pageItems) {
        form.button(target2.name, () => {
          state2.action = { type: "bind", target: target2 };
          form.close();
        });
      }
    }
    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state2.action = { type: "page", page: nextPage };
    });
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "Spectating");
    if (closedReason === void 0 || !state2.action) return;
    if (state2.action.type === "page") {
      page = state2.action.page;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "unbind") {
      SpectatingManager.setSpectatingState(player);
      return;
    }
    const target = state2.action.target;
    if (!target.isValid) {
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    SpectatingManager.setSpectatingState(player, target);
    return;
  }
};
registerManifestMainForm("Spectating.main", spectatingForm);

// src/modules/Spectating/commands.ts
var setSpectatingCommand = new CustomCommandBuilder().setName("setspectating").setDescription("Lock or unlock spectator camera on a player").setPermissionLevel(CommandPermissionLevel9.Admin).playerSelector("player", true).handler((origin, selectedPlayers) => {
  if (!(origin.sourceEntity instanceof Player10)) {
    return CustomCommandBuilder.failure(
      "This command can only be executed by a player."
    );
  }
  const player = origin.sourceEntity;
  if (selectedPlayers === void 0) {
    system13.run(() => {
      if (!player.isValid) return;
      SpectatingManager.setSpectatingState(player);
    });
    return CustomCommandBuilder.success();
  }
  if (Array.isArray(selectedPlayers) && selectedPlayers[0] instanceof Player10) {
    const targetPlayer = selectedPlayers[0];
    if (player === targetPlayer) {
      return CustomCommandBuilder.failure("Target cannot be yourself.");
    }
    system13.run(() => {
      if (!player.isValid || !targetPlayer.isValid) return;
      SpectatingManager.setSpectatingState(player, targetPlayer);
    });
    return CustomCommandBuilder.success();
  }
  return CustomCommandBuilder.failure("Target player not found.");
});
CustomCommandManager.register(setSpectatingCommand);
registerPlayerFormCommand({
  name: "spectating",
  description: "Open spectating menu",
  permissionLevel: CommandPermissionLevel9.Admin,
  openForm: spectatingForm
});

// src/modules/Spectating/events.ts
eventManager.worldBeforeEvent.on("playerLeave", (ev) => {
  SpectatingManager.clearOnLeave(ev.player);
});

// src/modules/Spectating/loop.ts
import {
  ButtonState as ButtonState2,
  EasingType,
  GameMode as GameMode4,
  InputButton as InputButton2
} from "@minecraft/server";
var MIN_ZOOM = 1;
var MAX_ZOOM = 20;
TaskScheduler.register(() => {
  if (!SpectatingManager.hasActiveSpectators()) return;
  for (const p of SpectatingManager.getActiveSpectators()) {
    if (!p.isValid) {
      SpectatingManager.clearOnLeave(p);
      continue;
    }
    if (p.getGameMode() !== GameMode4.Spectator) continue;
    const state2 = SpectatingManager.getSpectatingState(p);
    if (!state2) continue;
    if (!state2.target.isValid) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage(
        messageBuilder(
          "Unlocked camera because the target left the game.",
          "Spectating"
        )
      );
      continue;
    }
    if (state2.target.dimension.id !== p.dimension.id) {
      SpectatingManager.setSpectatingState(p);
      p.sendMessage(
        messageBuilder(
          "Unlocked camera because the target changed dimension.",
          "Spectating"
        )
      );
      continue;
    }
    const target = state2.target;
    const center = target.getHeadLocation();
    const viewDirection = p.getViewDirection();
    const delta = vec3utils.multiplyScalar(viewDirection, -1 * state2.zoom);
    p.camera.setCamera("minecraft:free", {
      location: vec3utils.add(center, delta),
      rotation: p.getRotation(),
      easeOptions: {
        easeTime: 0.1,
        easeType: EasingType.Linear
      }
    });
    if (p.inputInfo.getButtonState(InputButton2.Sneak) === ButtonState2.Pressed) {
      state2.zoom += 0.1;
    }
    if (p.inputInfo.getButtonState(InputButton2.Jump) === ButtonState2.Pressed) {
      state2.zoom -= 0.1;
    }
    state2.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, state2.zoom));
  }
});

// src/modules/CustomItemTools/tools/blockStateChecker.ts
import { ItemStack as ItemStack2 } from "@minecraft/server";
var blockStateChecker = new CustomItemBuilder(
  "blockStateChecker",
  () => new ItemStack2(MinecraftItemTypes.Stick)
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const element = [];
  element.push(`${ev.block.typeId} | ${Object.values(ev.block.location)}`);
  element.push(JSON.stringify(ev.block.permutation.getAllStates(), null, 1));
  ev.player.sendMessage(
    messageBuilder(element.join("\n"), "BlockStateChecker")
  );
});
CustomItemManager.register(blockStateChecker);

// src/modules/CustomItemTools/tools/blockStateEditor.ts
import {
  BlockPermutation,
  BlockStates,
  CommandPermissionLevel as CommandPermissionLevel10,
  ItemStack as ItemStack3,
  system as system14
} from "@minecraft/server";
import {
  CustomForm as CustomForm7,
  ObservableBoolean as ObservableBoolean3,
  ObservableNumber as ObservableNumber4
} from "@minecraft/server-ui";
var openBlockStateEditor = async (player, block) => {
  if (!player.isValid || !block.isValid) return;
  const currentStates = block.permutation.getAllStates();
  const entries = Object.entries(currentStates);
  if (entries.length === 0) {
    player.sendMessage(
      messageBuilder(`"${block.typeId}" has no editable states.`, "BlockStateEditor")
    );
    return;
  }
  const form = new CustomForm7(player, "Block State Editor");
  const state2 = { action: void 0 };
  const fields = [];
  form.label(indentLabel(`Block: ${block.typeId}`));
  form.label(
    indentLabel(`Pos: ${block.location.x}, ${block.location.y}, ${block.location.z}`)
  );
  form.divider();
  for (const [key, currentVal] of entries) {
    if (typeof currentVal === "boolean") {
      const obs = new ObservableBoolean3(currentVal, { clientWritable: true });
      form.toggle(key, obs);
      fields.push({ key, read: () => obs.getData() });
      continue;
    }
    const validValues = BlockStates.get(key)?.validValues;
    if (validValues && validValues.length > 0) {
      const items = validValues.map((value, index) => ({
        label: String(value),
        value: index
      }));
      const initIndex = Math.max(0, validValues.indexOf(currentVal));
      const obs = new ObservableNumber4(initIndex, { clientWritable: true });
      form.dropdown(key, obs, items);
      fields.push({
        key,
        read: () => validValues[obs.getData()] ?? currentVal
      });
      continue;
    }
    form.label(indentLabel(`${key}: ${String(currentVal)} (read-only)`));
  }
  addTwoButtonRow(
    form,
    "Apply",
    () => {
      state2.action = "apply";
    },
    "Cancel",
    () => {
      state2.action = "cancel";
    }
  );
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "BlockStateEditor");
  if (closedReason === void 0 || state2.action !== "apply") return;
  if (!block.isValid) {
    player.sendMessage(messageBuilder("Target block is no longer valid.", "BlockStateEditor"));
    return;
  }
  const nextStates = { ...currentStates };
  for (const field of fields) {
    nextStates[field.key] = field.read();
  }
  try {
    const permutation = BlockPermutation.resolve(block.typeId, nextStates);
    block.setPermutation(permutation);
    player.sendMessage(
      messageBuilder(`Updated states for "${block.typeId}".`, "BlockStateEditor")
    );
  } catch (err) {
    player.sendMessage(
      messageBuilder(`Failed to update block states: ${String(err)}`, "BlockStateEditor")
    );
  }
};
var blockStateEditor = new CustomItemBuilder(
  "blockStateEditor",
  () => new ItemStack3(MinecraftItemTypes.BlazeRod)
).setPermissionLevel(CommandPermissionLevel10.Admin).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  if (!ev.isFirstEvent) return;
  ev.cancel = true;
  const player = ev.player;
  const block = ev.block;
  system14.run(() => {
    void openBlockStateEditor(player, block);
  });
});
CustomItemManager.register(blockStateEditor);

// src/modules/CustomItemTools/tools/signEditor.ts
import {
  BlockComponentTypes,
  DyeColor,
  ItemStack as ItemStack4,
  SignSide,
  system as system15
} from "@minecraft/server";
import {
  CustomForm as CustomForm8,
  ObservableBoolean as ObservableBoolean4,
  ObservableNumber as ObservableNumber5,
  ObservableString as ObservableString2
} from "@minecraft/server-ui";
var DYE_COLOR_KEYS = Object.keys(DyeColor);
var DYE_COLOR_VALUES = ["none", ...DYE_COLOR_KEYS];
var DYE_COLOR_ITEMS = [
  { label: "None", value: 0 },
  ...DYE_COLOR_KEYS.map((key, index) => ({ label: key, value: index + 1 }))
];
function resolveDyeColor(index) {
  const key = DYE_COLOR_VALUES[Math.round(index)];
  if (!key || key === "none") return void 0;
  return DyeColor[key];
}
var signEditor = new CustomItemBuilder(
  "signEditor",
  () => new ItemStack4(MinecraftItemTypes.Stick)
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  if (!ev.isFirstEvent) return;
  const component = ev.block.getComponent(BlockComponentTypes.Sign);
  if (!component) return;
  ev.cancel = true;
  if (component.isWaxed && !isAdmin(ev.player)) {
    ev.player.sendMessage(
      messageBuilder("Admin permission is required to edit a waxed sign.", "SignEditor")
    );
    return;
  }
  const openSignEditor = async (player) => {
    if (!player.isValid || !component.isValid) return;
    const frontText = component.getText(SignSide.Front)?.replace(/\r?\n/g, "\\n") ?? "";
    const frontColor = component.getTextDyeColor(SignSide.Front) ?? "none";
    const backText = component.getText(SignSide.Back)?.replace(/\r?\n/g, "\\n") ?? "";
    const backColor = component.getTextDyeColor(SignSide.Back) ?? "none";
    const waxedObs = new ObservableBoolean4(component.isWaxed, {
      clientWritable: true
    });
    const frontTextObs = new ObservableString2(frontText, {
      clientWritable: true
    });
    const frontColorObs = new ObservableNumber5(
      Math.max(0, DYE_COLOR_VALUES.indexOf(frontColor)),
      { clientWritable: true }
    );
    const backTextObs = new ObservableString2(backText, {
      clientWritable: true
    });
    const backColorObs = new ObservableNumber5(
      Math.max(0, DYE_COLOR_VALUES.indexOf(backColor)),
      { clientWritable: true }
    );
    const form = new CustomForm8(player, "Sign Editor");
    const state2 = {
      action: void 0
    };
    form.toggle("Waxed", waxedObs);
    form.divider();
    form.header("Front");
    form.textField("Text (use \\n for newline)", frontTextObs);
    form.dropdown("Dye Color", frontColorObs, DYE_COLOR_ITEMS);
    form.divider();
    form.header("Back");
    form.textField("Text (use \\n for newline)", backTextObs);
    form.dropdown("Dye Color", backColorObs, DYE_COLOR_ITEMS);
    addTwoButtonRow(
      form,
      "Save",
      () => {
        state2.action = "save";
      },
      "Cancel",
      () => {
        state2.action = "cancel";
      }
    );
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "SignEditor");
    if (closedReason === void 0 || state2.action !== "save") return;
    if (!player.isValid || !component.isValid) return;
    component.setWaxed(waxedObs.getData());
    component.setText(
      frontTextObs.getData().replaceAll("\\n", "\n"),
      SignSide.Front
    );
    component.setTextDyeColor(
      resolveDyeColor(frontColorObs.getData()),
      SignSide.Front
    );
    component.setText(
      backTextObs.getData().replaceAll("\\n", "\n"),
      SignSide.Back
    );
    component.setTextDyeColor(
      resolveDyeColor(backColorObs.getData()),
      SignSide.Back
    );
    player.sendMessage(messageBuilder("Sign updated.", "SignEditor"));
  };
  system15.run(() => {
    void openSignEditor(ev.player);
  });
});
CustomItemManager.register(signEditor);

// src/modules/CustomItemTools/tools/teleporter.ts
import {
  ItemStack as ItemStack5,
  system as system16
} from "@minecraft/server";
var MAX_DISTANCE = 200;
var unstuck = (player) => {
  if (!player.isValid) return;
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
  } catch {
    return;
  }
};
var teleporter = new CustomItemBuilder(
  "teleporter",
  () => new ItemStack5(MinecraftItemTypes.Compass)
).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  system16.run(() => {
    if (!player.isValid) return;
    const headLocation = player.getHeadLocation();
    const viewDirection = player.getViewDirection();
    let destination = vec3utils.add(
      headLocation,
      vec3utils.multiplyScalar(viewDirection, MAX_DISTANCE)
    );
    try {
      const hit = player.getBlockFromViewDirection({
        maxDistance: MAX_DISTANCE
      });
      if (hit?.block) {
        const hitLocation = vec3utils.add(hit.block.location, hit.faceLocation);
        const distance = vec3utils.distance(headLocation, hitLocation);
        const travelDistance = Math.max(0, distance - 1);
        destination = vec3utils.add(
          headLocation,
          vec3utils.multiplyScalar(viewDirection, travelDistance)
        );
      }
    } catch {
      return;
    }
    try {
      player.teleport(destination, {
        dimension: player.dimension,
        checkForBlocks: true
      });
    } catch {
      return;
    }
    system16.run(() => {
      unstuck(player);
    });
  });
});
CustomItemManager.register(teleporter);

// src/modules/CustomItemTools/tools/chainDestruction.ts
import {
  CommandPermissionLevel as CommandPermissionLevel11,
  EntityComponentTypes as EntityComponentTypes2,
  EquipmentSlot,
  ItemStack as ItemStack6,
  Player as Player13,
  system as system17,
  world as world10
} from "@minecraft/server";
var chainDestruction = (ev, allowedBlockTypeIds, customItem, maxDistance = 16) => {
  const blockTypeId = ev.brokenBlockPermutation.type.id;
  const playerItem = ev.player.getComponent(EntityComponentTypes2.Equippable)?.getEquipment(EquipmentSlot.Mainhand);
  if (!playerItem || !customItem.is(playerItem) || !allowedBlockTypeIds?.includes(blockTypeId) && allowedBlockTypeIds !== null)
    return;
  const dimension = ev.block.dimension;
  const targets = /* @__PURE__ */ new Set();
  const firstLocation = ev.block.location;
  let jobId;
  let interrupted = false;
  let finished = false;
  const interrupt = (interruptEv) => {
    if (interrupted || finished) return;
    if (!(interruptEv.source instanceof Player13)) return;
    const tempInterrupter = interruptEv.source;
    if (tempInterrupter.id !== ev.player.id) return;
    if (jobId === void 0) return;
    interrupted = true;
    system17.clearJob(jobId);
    system17.run(() => {
      world10.beforeEvents.itemUse.unsubscribe(interrupt);
      if (tempInterrupter.isValid) {
        tempInterrupter.sendMessage(
          messageBuilder("Chain destruction interrupted.", customItem.name)
        );
      }
    });
  };
  jobId = system17.runJob(
    (function* () {
      world10.beforeEvents.itemUse.subscribe(interrupt);
      try {
        const blockQueue = [ev.block];
        let queueIndex = 0;
        while (queueIndex < blockQueue.length) {
          const block = blockQueue[queueIndex++];
          if (!block || !block.isValid) continue;
          const locationStr = vec3utils.toString(block.location);
          if (targets.has(locationStr)) continue;
          const distance = vec3utils.length(
            vec3utils.sub(block.location, firstLocation)
          );
          if (maxDistance !== null && distance >= maxDistance) continue;
          block.setType(MinecraftBlockTypes.Air);
          targets.add(locationStr);
          for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
              for (let k = -1; k <= 1; k++) {
                if (i === 0 && j === 0 && k === 0) continue;
                const nextBlock = dimension.getBlock(
                  vec3utils.add(block.location, { x: i, y: j, z: k })
                );
                if (nextBlock?.typeId === blockTypeId) {
                  const nextLocationStr = vec3utils.toString(nextBlock.location);
                  if (!targets.has(nextLocationStr)) {
                    blockQueue.push(nextBlock);
                  }
                }
              }
            }
          }
          yield;
        }
        if (ev.player.isValid) {
          ev.player.sendMessage(
            messageBuilder("Chain destruction finished.", customItem.name)
          );
        }
      } finally {
        finished = true;
        world10.beforeEvents.itemUse.unsubscribe(interrupt);
      }
    })()
  );
};
var superAxe = CustomItemManager.register(
  new CustomItemBuilder("superAxe", () => {
    const itemStack = new ItemStack6(MinecraftItemTypes.StoneAxe);
    itemStack.setLore(["Right-click to stop"]);
    return itemStack;
  }).addEventHandler("playerBreakBlockAfter", (ev) => {
    const allowedBlockTypeId = [
      MinecraftBlockTypes.OakLog,
      MinecraftBlockTypes.SpruceLog,
      MinecraftBlockTypes.BirchLog,
      MinecraftBlockTypes.JungleLog,
      MinecraftBlockTypes.AcaciaLog,
      MinecraftBlockTypes.DarkOakLog,
      MinecraftBlockTypes.MangroveLog,
      MinecraftBlockTypes.CherryLog,
      MinecraftBlockTypes.PaleOakLog,
      MinecraftBlockTypes.CrimsonStem,
      MinecraftBlockTypes.WarpedStem,
      MinecraftBlockTypes.OakLeaves,
      MinecraftBlockTypes.SpruceLeaves,
      MinecraftBlockTypes.BirchLeaves,
      MinecraftBlockTypes.JungleLeaves,
      MinecraftBlockTypes.AcaciaLeaves,
      MinecraftBlockTypes.DarkOakLeaves,
      MinecraftBlockTypes.MangroveLeaves,
      MinecraftBlockTypes.CherryLeaves,
      MinecraftBlockTypes.PaleOakLeaves,
      MinecraftBlockTypes.AzaleaLeaves,
      MinecraftBlockTypes.AzaleaLeavesFlowered,
      MinecraftBlockTypes.NetherWartBlock,
      MinecraftBlockTypes.WarpedWartBlock,
      MinecraftBlockTypes.LeafLitter
    ];
    chainDestruction(ev, allowedBlockTypeId, superAxe);
  })
);
var superPickaxe = CustomItemManager.register(
  new CustomItemBuilder("superPickaxe", () => {
    const itemStack = new ItemStack6(MinecraftItemTypes.StonePickaxe);
    itemStack.setLore(["Right-click to stop"]);
    return itemStack;
  }).addEventHandler("playerBreakBlockAfter", (ev) => {
    const allowedBlockTypeId = [
      MinecraftBlockTypes.Gravel,
      MinecraftBlockTypes.CoalOre,
      MinecraftBlockTypes.DeepslateCoalOre,
      MinecraftBlockTypes.IronOre,
      MinecraftBlockTypes.DeepslateIronOre,
      MinecraftBlockTypes.CopperOre,
      MinecraftBlockTypes.DeepslateCopperOre,
      MinecraftBlockTypes.GoldOre,
      MinecraftBlockTypes.DeepslateGoldOre,
      MinecraftBlockTypes.RedstoneOre,
      MinecraftBlockTypes.DeepslateRedstoneOre,
      MinecraftBlockTypes.EmeraldOre,
      MinecraftBlockTypes.DeepslateEmeraldOre,
      MinecraftBlockTypes.LapisOre,
      MinecraftBlockTypes.DeepslateLapisOre,
      MinecraftBlockTypes.DiamondOre,
      MinecraftBlockTypes.DeepslateDiamondOre,
      MinecraftBlockTypes.NetherGoldOre,
      MinecraftBlockTypes.QuartzOre,
      MinecraftBlockTypes.Granite,
      MinecraftBlockTypes.Diorite,
      MinecraftBlockTypes.Andesite,
      MinecraftBlockTypes.Tuff,
      MinecraftBlockTypes.Blackstone,
      MinecraftBlockTypes.Basalt
    ];
    chainDestruction(ev, allowedBlockTypeId, superPickaxe);
  })
);
var hyperPickaxe = CustomItemManager.register(
  new CustomItemBuilder("hyperPickaxe", () => {
    const itemStack = new ItemStack6(MinecraftItemTypes.NetheritePickaxe);
    itemStack.setLore(["Right-click to stop"]);
    return itemStack;
  }).setPermissionLevel(CommandPermissionLevel11.Admin).addEventHandler("playerBreakBlockAfter", (ev) => {
    chainDestruction(ev, null, hyperPickaxe);
  })
);

// src/modules/CustomItemTools/tools/ironDoorUnlocker.ts
import { ItemStack as ItemStack7, system as system18 } from "@minecraft/server";
var ironDoorUnlocker = new CustomItemBuilder(
  "ironDoorUnlocker",
  () => new ItemStack7(MinecraftItemTypes.TripwireHook)
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  if (!ev.isFirstEvent) return;
  let { block } = ev;
  if (block.typeId === MinecraftBlockTypes.IronDoor || block.typeId === MinecraftBlockTypes.IronTrapdoor) {
    ev.cancel = true;
    if (block.permutation.getState("upper_block_bit")) {
      const lowerBlock = block.dimension.getBlock(
        vec3utils.add(block.location, vec3utils.DOWN)
      );
      if (!lowerBlock) return;
      block = lowerBlock;
    }
    const updated = block.permutation.withState(
      "open_bit",
      !block.permutation.getState("open_bit")
    );
    system18.run(() => {
      if (!block.isValid) return;
      block.setPermutation(updated);
    });
  }
});
CustomItemManager.register(ironDoorUnlocker);

// src/modules/CustomItemTools/tools/measure.ts
import {
  ButtonState as ButtonState3,
  InputButton as InputButton3,
  ItemStack as ItemStack8
} from "@minecraft/server";
import {
  DebugBox as DebugBox2,
  debugDrawer as debugDrawer2,
  DebugLine
} from "@minecraft/debug-utilities";

// src/modules/CustomItemTools/tools/selectionHelper.ts
import { DebugBox, debugDrawer } from "@minecraft/debug-utilities";
function getSelectionBounds(pos1, pos2) {
  const min = {
    x: Math.min(pos1.x, pos2.x),
    y: Math.min(pos1.y, pos2.y),
    z: Math.min(pos1.z, pos2.z)
  };
  const max = {
    x: Math.max(pos1.x, pos2.x),
    y: Math.max(pos1.y, pos2.y),
    z: Math.max(pos1.z, pos2.z)
  };
  const size = {
    x: max.x - min.x + 1,
    y: max.y - min.y + 1,
    z: max.z - min.z + 1
  };
  return { min, max, size };
}
function safeRemoveShape(shape) {
  if (!shape) return;
  try {
    shape.remove();
  } catch {
  }
}
function clearStateShapes(state2) {
  safeRemoveShape(state2.pos1Shape);
  safeRemoveShape(state2.pos2Shape);
  for (const shape of state2.extraShapes) {
    safeRemoveShape(shape);
  }
  state2.pos1Shape = null;
  state2.pos2Shape = null;
  state2.extraShapes = [];
}
var TwoPointSelectionManager = class {
  #posScale;
  #store = createPlayerStore({
    onLeave: (_player, state2) => clearStateShapes(state2),
    onDelete: (_player, state2) => clearStateShapes(state2)
  });
  constructor(options) {
    this.#posScale = options?.posScale ?? 1.05;
  }
  get(player) {
    return this.#store.getOrCreate(player, () => ({
      dimensionId: null,
      pos1: null,
      pos2: null,
      pos1Shape: null,
      pos2Shape: null,
      extraShapes: []
    }));
  }
  #resetIfDimensionChanged(state2, dimensionId) {
    if (state2.dimensionId === null || state2.dimensionId === dimensionId) {
      state2.dimensionId = dimensionId;
      return;
    }
    clearStateShapes(state2);
    state2.pos1 = null;
    state2.pos2 = null;
    state2.dimensionId = dimensionId;
  }
  setPos1(player, pos) {
    const state2 = this.get(player);
    this.#resetIfDimensionChanged(state2, player.dimension.id);
    safeRemoveShape(state2.pos1Shape);
    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos, 0.5)
    });
    box.color = { red: 0, green: 1, blue: 0, alpha: 1 };
    box.scale = this.#posScale;
    debugDrawer.addShape(box, player.dimension);
    state2.pos1 = pos;
    state2.pos1Shape = box;
    return state2;
  }
  setPos2(player, pos) {
    const state2 = this.get(player);
    this.#resetIfDimensionChanged(state2, player.dimension.id);
    safeRemoveShape(state2.pos2Shape);
    const box = new DebugBox({
      dimension: player.dimension,
      ...vec3utils.addScalar(pos, 0.5)
    });
    box.color = { red: 1, green: 0, blue: 0, alpha: 1 };
    box.scale = this.#posScale;
    debugDrawer.addShape(box, player.dimension);
    state2.pos2 = pos;
    state2.pos2Shape = box;
    return state2;
  }
  addExtraShape(player, shape) {
    const state2 = this.get(player);
    state2.extraShapes.push(shape);
  }
  clearExtraShapes(player) {
    const state2 = this.#store.get(player);
    if (!state2) return;
    for (const shape of state2.extraShapes) {
      safeRemoveShape(shape);
    }
    state2.extraShapes = [];
  }
  clearAll(player) {
    this.#store.delete(player);
  }
};

// src/modules/CustomItemTools/tools/measure.ts
var MAX_HIGHLIGHT_BLOCKS = 256;
var selection = new TwoPointSelectionManager({ posScale: 1.1 });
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
  const add = (p) => found.set(`${p.x},${p.y},${p.z}`, { ...p });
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
  const data = selection.get(player);
  if (!data.pos1 || !data.pos2) {
    return;
  }
  const apos1 = vec3utils.add(data.pos1, vec3utils.create(0.5, 0.5, 0.5));
  const apos2 = vec3utils.add(data.pos2, vec3utils.create(0.5, 0.5, 0.5));
  const blocksOnLine = getBlocksOnLine(data.pos1, data.pos2);
  player.sendMessage(
    messageBuilder(
      `distance: ${vec3utils.distance(data.pos1, data.pos2)} / blocks: ${blocksOnLine.length}`,
      "Measure"
    )
  );
  selection.clearExtraShapes(player);
  const line = new DebugLine({ dimension: player.dimension, ...apos1 }, apos2);
  debugDrawer2.addShape(line, player.dimension);
  selection.addExtraShape(player, line);
  if (blocksOnLine.length > MAX_HIGHLIGHT_BLOCKS) {
    player.sendMessage(
      messageBuilder(
        `block highlights omitted (>${MAX_HIGHLIGHT_BLOCKS} blocks)`,
        "Measure"
      )
    );
    return;
  }
  for (const location of blocksOnLine) {
    const block = player.dimension.getBlock(location);
    if (!block) continue;
    const box = new DebugBox2(vec3utils.addScalar(location, 0.5));
    box.scale = 1.001;
    box.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 };
    debugDrawer2.addShape(box, player.dimension);
    selection.addExtraShape(player, box);
    const outlineBox = new DebugBox2(vec3utils.addScalar(location, 0.5));
    outlineBox.scale = 1.006;
    outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
    debugDrawer2.addShape(outlineBox, player.dimension);
    selection.addExtraShape(player, outlineBox);
  }
};
var measure = new CustomItemBuilder(
  "measure",
  () => new ItemStack8(MinecraftItemTypes.IronChain)
).addEventHandler("playerBreakBlockBefore", (ev) => {
  ev.cancel = true;
  selection.setPos1(ev.player, ev.block.location);
  measureAndRendering(ev.player);
}).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  selection.setPos2(ev.player, ev.block.location);
  measureAndRendering(ev.player);
}).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  if (player.inputInfo.getButtonState(InputButton3.Sneak) === ButtonState3.Pressed) {
    selection.clearAll(player);
    player.sendMessage(messageBuilder("Cleared measurement.", "Measure"));
  }
});
CustomItemManager.register(measure);

// src/modules/CustomItemTools/tools/marker.ts
import {
  DebugBox as DebugBox3,
  debugDrawer as debugDrawer3,
  DebugLine as DebugLine2
} from "@minecraft/debug-utilities";
import {
  ButtonState as ButtonState4,
  EntitySwingSource,
  InputButton as InputButton4,
  ItemStack as ItemStack9
} from "@minecraft/server";
function safeRemove(shape) {
  if (!shape) return;
  try {
    shape.remove();
  } catch {
  }
}
var MarkerData = class {
  mode = "both";
  dimensionId = null;
  boxes = [];
  previousLocation = null;
  previousBox = null;
  lines = [];
  setPrevious(dimension, location) {
    this.dimensionId = dimension.id;
    this.previousLocation = location;
    const previousBox = new DebugBox3({ dimension, ...location });
    previousBox.color = { red: 1, green: 0, blue: 1, alpha: 1 };
    previousBox.scale = 1.01;
    debugDrawer3.addShape(previousBox);
    previousBox.timeLeft = 5;
    safeRemove(this.previousBox);
    this.previousBox = previousBox;
  }
};
function clearDataShapes(data) {
  for (const shape of data.boxes) {
    safeRemove(shape);
  }
  for (const shape of data.lines) {
    safeRemove(shape);
  }
  safeRemove(data.previousBox);
}
var markerStore = createPlayerStore({
  onLeave: (_player, data) => clearDataShapes(data),
  onDelete: (_player, data) => clearDataShapes(data)
});
var getData = (player) => {
  return markerStore.getOrCreate(player, () => new MarkerData());
};
var drawBox = (player, location) => {
  const data = getData(player);
  const inlineBox = new DebugBox3({ dimension: player.dimension, ...location });
  inlineBox.color = { red: 0.3, green: 0.3, blue: 0.3, alpha: 1 };
  inlineBox.scale = 0.99;
  debugDrawer3.addShape(inlineBox);
  data.boxes.push(inlineBox);
  const outlineBox = new DebugBox3({ dimension: player.dimension, ...location });
  outlineBox.color = { red: 0.7, green: 0.7, blue: 0.7, alpha: 1 };
  outlineBox.scale = 1.01;
  debugDrawer3.addShape(outlineBox);
  data.boxes.push(outlineBox);
};
var drawLine = (player, location) => {
  const data = getData(player);
  if (!data.previousLocation || data.dimensionId !== player.dimension.id) {
    data.setPrevious(player.dimension, location);
    return;
  }
  const line = new DebugLine2(
    { dimension: player.dimension, ...data.previousLocation },
    { ...location }
  );
  line.color = { red: 1, green: 1, blue: 1, alpha: 1 };
  debugDrawer3.addShape(line);
  data.lines.push(line);
  data.setPrevious(player.dimension, location);
};
var marker = new CustomItemBuilder(
  "marker",
  () => new ItemStack9(MinecraftItemTypes.RedstoneTorch)
).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const player = ev.player;
  const data = getData(player);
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
  const data = getData(player);
  const location = vec3utils.addScalar(ev.block.location, 0.5);
  data.setPrevious(player.dimension, location);
  if (data.mode === "both" || data.mode === "box") {
    drawBox(player, location);
  }
}).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  if (player.inputInfo.getButtonState(InputButton4.Sneak) === ButtonState4.Pressed) {
    markerStore.delete(player);
    player.sendMessage(messageBuilder("Cleared markers.", "Marker"));
  }
}).addEventHandler("playerSwingStartAfter", (ev) => {
  const player = ev.player;
  if (ev.swingSource === EntitySwingSource.Attack && player.inputInfo.getButtonState(InputButton4.Sneak) === ButtonState4.Pressed) {
    const data = getData(player);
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
      messageBuilder(`${currentMode} => ${nextMode}`, "Marker")
    );
  }
});
CustomItemManager.register(marker);

// src/modules/CustomItemTools/tools/structureSaver.ts
import { DebugBox as DebugBox4, debugDrawer as debugDrawer4 } from "@minecraft/debug-utilities";
import {
  ButtonState as ButtonState5,
  CommandPermissionLevel as CommandPermissionLevel12,
  InputButton as InputButton5,
  ItemStack as ItemStack10,
  StructureSaveMode,
  system as system19,
  world as world11
} from "@minecraft/server";
import {
  CustomForm as CustomForm9,
  ObservableBoolean as ObservableBoolean5,
  ObservableNumber as ObservableNumber6,
  ObservableString as ObservableString3
} from "@minecraft/server-ui";
var SAVE_MODE_ITEMS = [
  { label: "World (Persistent)", value: 0 },
  { label: "Memory (Session)", value: 1 }
];
var selection2 = new TwoPointSelectionManager({ posScale: 1.05 });
function updateBoundsVisual(player, state2) {
  selection2.clearExtraShapes(player);
  if (!state2.pos1 || !state2.pos2) return;
  const { min, max, size } = getSelectionBounds(state2.pos1, state2.pos2);
  const center = {
    x: (min.x + max.x + 1) / 2,
    y: (min.y + max.y + 1) / 2,
    z: (min.z + max.z + 1) / 2
  };
  const box = new DebugBox4({ dimension: player.dimension, ...center });
  box.bound = size;
  box.color = { red: 1, green: 1, blue: 1, alpha: 1 };
  debugDrawer4.addShape(box, player.dimension);
  selection2.addExtraShape(player, box);
}
function formatSelectionInfo(state2) {
  if (!state2.pos1 || !state2.pos2) return "";
  const { size } = getSelectionBounds(state2.pos1, state2.pos2);
  return ` (size: ${size.x}x${size.y}x${size.z})`;
}
var openStructureSaverForm = async (player) => {
  if (!player.isValid) return;
  const state2 = selection2.get(player);
  if (!state2.pos1 || !state2.pos2 || state2.dimensionId !== player.dimension.id) {
    player.sendMessage(
      messageBuilder("Set Pos1 (left-click) and Pos2 (right-click) first.", "StructureSaver")
    );
    return;
  }
  const { min, max, size } = getSelectionBounds(state2.pos1, state2.pos2);
  const idObs = new ObservableString3("", { clientWritable: true });
  const includeBlocksObs = new ObservableBoolean5(true, { clientWritable: true });
  const includeEntitiesObs = new ObservableBoolean5(true, { clientWritable: true });
  const saveModeObs = new ObservableNumber6(0, { clientWritable: true });
  const form = new CustomForm9(player, "Structure Saver");
  const formState = { action: void 0 };
  form.label(indentLabel(`From: ${min.x}, ${min.y}, ${min.z}`));
  form.label(indentLabel(`To: ${max.x}, ${max.y}, ${max.z}`));
  form.label(indentLabel(`Size: ${size.x} x ${size.y} x ${size.z}`));
  form.divider();
  form.textField("Structure ID", idObs);
  form.toggle("Include Blocks", includeBlocksObs);
  form.toggle("Include Entities", includeEntitiesObs);
  form.dropdown("Save Mode", saveModeObs, SAVE_MODE_ITEMS);
  addTwoButtonRow(
    form,
    "Save",
    () => {
      formState.action = "save";
    },
    "Clear",
    () => {
      formState.action = "clear";
    }
  );
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "StructureSaver");
  if (closedReason === void 0) return;
  if (formState.action === "clear") {
    selection2.clearAll(player);
    player.sendMessage(messageBuilder("Selection cleared.", "StructureSaver"));
    return;
  }
  if (formState.action !== "save") return;
  const rawId = idObs.getData().trim();
  if (rawId.length === 0) {
    player.sendMessage(messageBuilder("Structure ID cannot be empty.", "StructureSaver"));
    return;
  }
  const fullId = rawId.includes(":") ? rawId : `mystructure:${rawId}`;
  let exists = false;
  try {
    exists = world11.structureManager.get(fullId) !== void 0;
  } catch {
    exists = false;
  }
  if (exists) {
    if (!await waitNextFormTick(player)) return;
    const confirmed = await confirmDialog(player, {
      title: "Overwrite Structure",
      body: `Overwrite existing structure "${fullId}"?`,
      confirmLabel: "Overwrite",
      cancelLabel: "Cancel",
      logTag: "StructureSaver"
    });
    if (!confirmed || !player.isValid) return;
    try {
      world11.structureManager.delete(fullId);
    } catch (err) {
      player.sendMessage(
        messageBuilder(`Failed to replace "${fullId}": ${String(err)}`, "StructureSaver")
      );
      return;
    }
  }
  const saveMode = saveModeObs.getData() === 1 ? StructureSaveMode.Memory : StructureSaveMode.World;
  try {
    world11.structureManager.createFromWorld(fullId, player.dimension, min, max, {
      includeBlocks: includeBlocksObs.getData(),
      includeEntities: includeEntitiesObs.getData(),
      saveMode
    });
    player.sendMessage(
      messageBuilder(
        `Saved "${fullId}" (${size.x}x${size.y}x${size.z}, ${saveMode}).`,
        "StructureSaver"
      )
    );
  } catch (err) {
    player.sendMessage(
      messageBuilder(`Failed to save "${fullId}": ${String(err)}`, "StructureSaver")
    );
  }
};
var structureSaver = new CustomItemBuilder(
  "structureSaver",
  () => new ItemStack10(MinecraftItemTypes.EchoShard)
).setPermissionLevel(CommandPermissionLevel12.Admin).addEventHandler("playerBreakBlockBefore", (ev) => {
  ev.cancel = true;
  const pos = ev.block.location;
  const state2 = selection2.setPos1(ev.player, pos);
  updateBoundsVisual(ev.player, state2);
  ev.player.sendMessage(
    messageBuilder(
      `Pos1 set to (${pos.x}, ${pos.y}, ${pos.z})${formatSelectionInfo(state2)}`,
      "StructureSaver"
    )
  );
}).addEventHandler("playerInteractWithBlockBefore", (ev) => {
  ev.cancel = true;
  if (!ev.isFirstEvent) return;
  const pos = ev.block.location;
  const state2 = selection2.setPos2(ev.player, pos);
  updateBoundsVisual(ev.player, state2);
  ev.player.sendMessage(
    messageBuilder(
      `Pos2 set to (${pos.x}, ${pos.y}, ${pos.z})${formatSelectionInfo(state2)}`,
      "StructureSaver"
    )
  );
}).addEventHandler("itemUseBefore", (ev) => {
  ev.cancel = true;
  const player = ev.source;
  if (player.inputInfo.getButtonState(InputButton5.Sneak) === ButtonState5.Pressed) {
    system19.run(() => {
      void openStructureSaverForm(player);
    });
  }
});
CustomItemManager.register(structureSaver);

// src/modules/CustomItemTools/form.ts
import { CommandPermissionLevel as CommandPermissionLevel13 } from "@minecraft/server";
import { CustomForm as CustomForm10 } from "@minecraft/server-ui";
var PAGE_SIZE2 = 10;
var customItemToolsForm = async (player) => {
  let page = 0;
  while (player.isValid) {
    const items = CustomItemManager.getAll().filter((item) => player.commandPermissionLevel >= item.permissionLevel).sort((a, b) => a.name.localeCompare(b.name));
    const paged = paginate(items, page, PAGE_SIZE2);
    page = paged.page;
    const form = new CustomForm10(player, "Custom Items");
    const state2 = { action: void 0 };
    form.header(`${paged.totalItems} items (Page ${paged.page + 1}/${paged.totalPages})`);
    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No custom items available."));
    } else {
      for (const item of paged.pageItems) {
        form.button(item.name, () => {
          state2.action = { type: "give", item };
          form.close();
        });
        if (item.permissionLevel >= CommandPermissionLevel13.Admin) {
          form.label(indentLabel("[ADMIN]"));
        }
      }
    }
    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state2.action = { type: "page", page: nextPage };
    });
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "CustomItemTools");
    if (closedReason === void 0 || !state2.action) return;
    if (state2.action.type === "page") {
      page = state2.action.page;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "give") {
      const target = state2.action.item;
      if (player.commandPermissionLevel >= target.permissionLevel) {
        target.give(player);
        player.sendMessage(messageBuilder(`Given "${target.name}".`, "CustomItemTools"));
      }
      if (!await waitNextFormTick(player)) return;
    }
  }
};
registerManifestMainForm("CustomItemTools.items", customItemToolsForm);

// src/modules/TimeSignal/loop.ts
import { world as world12 } from "@minecraft/server";

// src/modules/TimeSignal/config.ts
var TimeSignalConfig = {
  INTERVAL_MINUTES: 15
};

// src/modules/TimeSignal/loop.ts
var lastNotifiedKey;
var loop2 = () => {
  const now = /* @__PURE__ */ new Date();
  const jst = getJST(now);
  const minutes = jst.getUTCMinutes();
  const seconds = jst.getUTCSeconds();
  if (minutes % TimeSignalConfig.INTERVAL_MINUTES === 0 && seconds <= 2) {
    const key = `${jst.getUTCFullYear()}-${jst.getUTCMonth()}-${jst.getUTCDate()}-${jst.getUTCHours()}:${minutes}`;
    if (lastNotifiedKey === key) return;
    lastNotifiedKey = key;
    world12.sendMessage(messageBuilder(getStandardFormattedTime(now), "TimeSignal"));
  }
};
TaskScheduler.register(loop2, 20);

// src/modules/EffectManager/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel14, Player as Player17, system as system20 } from "@minecraft/server";

// src/modules/EffectManager/config.ts
import { EffectTypes } from "@minecraft/server";
var EFFECT_CONFIG_KEY = "EFFECT_CONFIG";
var MIN_AMPLIFIER = 0;
var MAX_AMPLIFIER = 255;
var DEFAULT_AMPLIFIER = 0;
var EFFECT_DURATION_TICKS = 2e7;
function toEffectId(fullId) {
  return fullId.startsWith("minecraft:") ? fullId.slice("minecraft:".length) : fullId;
}
var EFFECT_ENTRIES = Object.values(MinecraftEffectTypes).map((fullId) => ({
  id: toEffectId(fullId),
  fullId
}));
var EFFECT_FULL_ID_MAP = new Map(
  EFFECT_ENTRIES.map((entry) => [entry.id, entry.fullId])
);
var EFFECT_IDS = EFFECT_ENTRIES.map((entry) => entry.id);
var LEGACY_KEY_TO_EFFECT_ID = new Map(
  Object.entries(MinecraftEffectTypes).map(([legacyKey, fullId]) => [
    legacyKey,
    toEffectId(fullId)
  ])
);
function normalizeEffectId(raw) {
  if (EFFECT_FULL_ID_MAP.has(raw)) {
    return raw;
  }
  if (raw.startsWith("minecraft:")) {
    const stripped = raw.slice("minecraft:".length);
    if (EFFECT_FULL_ID_MAP.has(stripped)) {
      return stripped;
    }
  }
  return LEGACY_KEY_TO_EFFECT_ID.get(raw);
}
function isValidAmplifier(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= MIN_AMPLIFIER && value <= MAX_AMPLIFIER;
}
function clampAmplifier(value) {
  if (!Number.isFinite(value)) return DEFAULT_AMPLIFIER;
  return Math.min(MAX_AMPLIFIER, Math.max(MIN_AMPLIFIER, Math.trunc(value)));
}
function getAvailableEffectEntries() {
  const availableEntries = EFFECT_ENTRIES.filter((entry) => EffectTypes.get(entry.fullId) !== void 0);
  return availableEntries.length > 0 ? availableEntries : EFFECT_ENTRIES;
}

// src/modules/EffectManager/form.ts
import {
  CustomForm as CustomForm11,
  ObservableBoolean as ObservableBoolean6,
  ObservableNumber as ObservableNumber7
} from "@minecraft/server-ui";

// src/modules/EffectManager/storage.ts
function sanitizeEffectConfig(raw) {
  if (!isRecord(raw)) return {};
  const result = {};
  for (const [rawKey, rawValue] of Object.entries(raw)) {
    const effectId = normalizeEffectId(rawKey);
    if (!effectId || !isRecord(rawValue)) continue;
    if (typeof rawValue.enable !== "boolean") continue;
    const amplifier = typeof rawValue.amplifier === "number" && Number.isFinite(rawValue.amplifier) ? clampAmplifier(rawValue.amplifier) : DEFAULT_AMPLIFIER;
    if (!rawValue.enable && amplifier === DEFAULT_AMPLIFIER) continue;
    if (rawKey === effectId || !(effectId in result)) {
      result[effectId] = { enable: rawValue.enable, amplifier };
    }
  }
  return result;
}
var effectStore = new CachedPlayerJsonStore(
  EFFECT_CONFIG_KEY,
  sanitizeEffectConfig
);
var EffectStorage = {
  getAll(player) {
    if (!player.isValid) return void 0;
    const config = effectStore.get(player);
    return Object.keys(config).length > 0 ? config : void 0;
  },
  get(player, effectId) {
    return EffectStorage.getAll(player)?.[effectId];
  },
  setAll(player, config) {
    if (!player.isValid) return;
    effectStore.set(player, config);
  },
  set(player, effectId, setting) {
    const config = { ...EffectStorage.getAll(player) ?? {} };
    config[effectId] = {
      enable: setting.enable,
      amplifier: clampAmplifier(setting.amplifier)
    };
    EffectStorage.setAll(player, config);
  }
};

// src/modules/EffectManager/manager.ts
var EffectManager = {
  applySingle(player, effectId, setting, removeWhenDisabled = true) {
    if (!player.isValid) return;
    const fullId = EFFECT_FULL_ID_MAP.get(effectId);
    if (!fullId) return;
    try {
      if (setting.enable) {
        player.removeEffect(fullId);
        player.addEffect(fullId, EFFECT_DURATION_TICKS, {
          amplifier: clampAmplifier(setting.amplifier),
          showParticles: false
        });
      } else if (removeWhenDisabled) {
        player.removeEffect(fullId);
      }
    } catch (err) {
      Logger.warn(`[EffectManager] Failed to apply effect "${fullId}":`, err);
    }
  },
  applyAll(player) {
    if (!player.isValid) return;
    const config = EffectStorage.getAll(player);
    if (!config) return;
    for (const [id, setting] of Object.entries(config)) {
      if (setting?.enable) {
        EffectManager.applySingle(player, id, setting, false);
      }
    }
  },
  disableAll(player) {
    if (!player.isValid) return;
    const config = EffectStorage.getAll(player);
    if (!config) return;
    const nextConfig = {};
    const disabledIds = [];
    for (const [id, setting] of Object.entries(config)) {
      if (!setting) continue;
      if (setting.enable) {
        disabledIds.push(id);
        nextConfig[id] = { enable: false, amplifier: setting.amplifier };
      } else {
        nextConfig[id] = setting;
      }
    }
    if (disabledIds.length === 0) return;
    EffectStorage.setAll(player, nextConfig);
    for (const id of disabledIds) {
      EffectManager.applySingle(player, id, { enable: false, amplifier: DEFAULT_AMPLIFIER }, true);
    }
  }
};

// src/modules/EffectManager/form.ts
var showEffectListForm = async (player) => {
  if (!player.isValid) return void 0;
  const config = EffectStorage.getAll(player) ?? {};
  const entries = getAvailableEffectEntries();
  const activeEntries = [];
  const inactiveEntries = [];
  for (const entry of entries) {
    if (config[entry.id]?.enable === true) {
      activeEntries.push(entry);
    } else {
      inactiveEntries.push(entry);
    }
  }
  const form = new CustomForm11(player, "Effect Manager");
  const state2 = { action: void 0 };
  if (activeEntries.length > 0) {
    form.header("Active Effects");
    for (const entry of activeEntries) {
      const amp = config[entry.id]?.amplifier ?? DEFAULT_AMPLIFIER;
      form.button(`[ON] ${entry.id} (amp: ${amp})`, () => {
        state2.action = { type: "edit", id: entry.id };
        form.close();
      });
    }
    form.button("Disable All", () => {
      state2.action = { type: "disableAll" };
      form.close();
    });
    form.divider();
    form.header("Other Effects");
  } else {
    form.header("All Effects");
  }
  for (const entry of inactiveEntries) {
    const amp = config[entry.id]?.amplifier ?? DEFAULT_AMPLIFIER;
    const ampSuffix = amp !== DEFAULT_AMPLIFIER ? ` (amp: ${amp})` : "";
    form.button(`[OFF] ${entry.id}${ampSuffix}`, () => {
      state2.action = { type: "edit", id: entry.id };
      form.close();
    });
  }
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "EffectManager");
  if (closedReason === void 0) return void 0;
  return state2.action;
};
var showEditEffectForm = async (player, effectId) => {
  if (!player.isValid) return false;
  const before = EffectStorage.get(player, effectId) ?? { enable: false, amplifier: DEFAULT_AMPLIFIER };
  const enableObservable = new ObservableBoolean6(before.enable, { clientWritable: true });
  const amplifierObservable = new ObservableNumber7(before.amplifier, { clientWritable: true });
  const form = new CustomForm11(player, effectId);
  const state2 = { action: void 0 };
  form.toggle("Enable", enableObservable);
  form.slider("Amplifier (0-255)", amplifierObservable, MIN_AMPLIFIER, MAX_AMPLIFIER, {
    step: 1
  });
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Back",
    () => {
      state2.action = "back";
    }
  );
  const closedReason = await showCustomForm(player, form, "EffectManager");
  if (closedReason === void 0) return false;
  if (state2.action === "save") {
    const nextSetting = {
      enable: enableObservable.getData(),
      amplifier: clampAmplifier(amplifierObservable.getData())
    };
    const prevEnabled = EffectStorage.get(player, effectId)?.enable ?? before.enable;
    EffectStorage.set(player, effectId, nextSetting);
    if (nextSetting.enable) {
      EffectManager.applySingle(player, effectId, nextSetting, false);
    } else if (prevEnabled) {
      EffectManager.applySingle(player, effectId, nextSetting, true);
    }
    return true;
  }
  return state2.action === "back";
};
var effectManagerForm = async (player) => {
  while (player.isValid) {
    const action = await showEffectListForm(player);
    if (!action || !player.isValid) return;
    if (action.type === "disableAll") {
      EffectManager.disableAll(player);
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "edit") {
      if (!await waitNextFormTick(player)) return;
      const backToList = await showEditEffectForm(player, action.id);
      if (!backToList || !player.isValid) return;
      if (!await waitNextFormTick(player)) return;
    }
  }
};
registerManifestMainForm("EffectManager.main", effectManagerForm);

// src/modules/EffectManager/commands.ts
var effectManagerCommand = new CustomCommandBuilder().setName("effectmanager").setDescription("Manage persistent player effects").setPermissionLevel(CommandPermissionLevel14.Any).enum("effectid", EFFECT_IDS, true).boolean("enable", true).integer("amplifier", true).handler((origin, rawEffectId, rawEnable, rawAmplifier) => {
  if (!(origin.sourceEntity instanceof Player17)) {
    return CustomCommandBuilder.failure("This command can only be executed by a player.");
  }
  const player = origin.sourceEntity;
  if (rawEffectId === void 0) {
    system20.run(() => {
      if (!player.isValid) return;
      void effectManagerForm(player);
    });
    return CustomCommandBuilder.success();
  }
  const effectId = typeof rawEffectId === "string" ? normalizeEffectId(rawEffectId) : void 0;
  if (!effectId) {
    return CustomCommandBuilder.failure(`Unknown effect id: ${String(rawEffectId)}`);
  }
  if (rawEnable === void 0 && rawAmplifier === void 0) {
    const current = EffectStorage.get(player, effectId);
    const enabled = current?.enable ?? false;
    const amp = current?.amplifier ?? DEFAULT_AMPLIFIER;
    return CustomCommandBuilder.success(`${effectId}: enable=${enabled}, amplifier=${amp}`);
  }
  if (rawAmplifier !== void 0 && !isValidAmplifier(rawAmplifier)) {
    return CustomCommandBuilder.failure(
      `amplifier must be an integer between ${MIN_AMPLIFIER} and ${MAX_AMPLIFIER}.`
    );
  }
  const prev = EffectStorage.get(player, effectId);
  const nextSetting = {
    enable: typeof rawEnable === "boolean" ? rawEnable : prev?.enable ?? true,
    amplifier: rawAmplifier !== void 0 ? rawAmplifier : prev?.amplifier ?? DEFAULT_AMPLIFIER
  };
  system20.run(() => {
    if (!player.isValid) return;
    EffectStorage.set(player, effectId, nextSetting);
    EffectManager.applySingle(player, effectId, nextSetting, true);
  });
  return CustomCommandBuilder.success(
    `${effectId}: enable=${nextSetting.enable}, amplifier=${nextSetting.amplifier}`
  );
});
CustomCommandManager.register(effectManagerCommand);

// src/modules/EffectManager/events.ts
eventManager.worldAfterEvent.on("playerSpawn", (ev) => {
  if (!ev.player.isValid) return;
  EffectManager.applyAll(ev.player);
});

// src/modules/StructureList/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel15, Player as Player18, system as system21 } from "@minecraft/server";

// src/modules/StructureList/form.ts
import {
  StructureMirrorAxis,
  StructureRotation
} from "@minecraft/server";
import {
  CustomForm as CustomForm12,
  ObservableBoolean as ObservableBoolean7,
  ObservableNumber as ObservableNumber8,
  ObservableString as ObservableString4
} from "@minecraft/server-ui";

// src/modules/StructureList/manager.ts
import { world as world13 } from "@minecraft/server";
function getIdsSafe(getter, label) {
  try {
    return [...getter()].sort((a, b) => a.localeCompare(b));
  } catch (err) {
    Logger.warn(`[StructureList] Failed to list ${label} structures:`, err);
    return [];
  }
}
var StructureListManager = {
  getCounts() {
    const worldIds = getIdsSafe(() => world13.structureManager.getWorldStructureIds(), "world");
    const packIds = getIdsSafe(() => world13.structureManager.getPackStructureIds(), "pack");
    const unique = /* @__PURE__ */ new Set([...worldIds, ...packIds]);
    return {
      world: worldIds.length,
      pack: packIds.length,
      all: unique.size
    };
  },
  list(source, keyword) {
    let entries;
    if (source === "world") {
      entries = getIdsSafe(() => world13.structureManager.getWorldStructureIds(), "world").map(
        (id) => ({ id, source: "world" })
      );
    } else if (source === "pack") {
      entries = getIdsSafe(() => world13.structureManager.getPackStructureIds(), "pack").map(
        (id) => ({ id, source: "pack" })
      );
    } else {
      const worldIds = getIdsSafe(() => world13.structureManager.getWorldStructureIds(), "world");
      const worldIdSet = new Set(worldIds);
      const packIds = getIdsSafe(() => world13.structureManager.getPackStructureIds(), "pack");
      entries = [
        ...worldIds.map((id) => ({ id, source: "world" })),
        ...packIds.filter((id) => !worldIdSet.has(id)).map((id) => ({ id, source: "pack" }))
      ];
    }
    const normalized = keyword?.trim().toLowerCase() ?? "";
    if (!normalized) return entries;
    return entries.filter((entry) => entry.id.toLowerCase().includes(normalized));
  },
  getDetail(entry) {
    try {
      const structure = world13.structureManager.get(entry.id);
      return {
        ...entry,
        size: structure?.isValid ? structure.size : void 0
      };
    } catch (err) {
      Logger.warn(`[StructureList] Failed to get structure "${entry.id}":`, err);
      return { ...entry };
    }
  },
  placeAtLocation(player, id, location, options) {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    const floored = {
      x: Math.floor(location.x),
      y: Math.floor(location.y),
      z: Math.floor(location.z)
    };
    try {
      world13.structureManager.place(id, player.dimension, floored, options);
      return { ok: true, location: floored };
    } catch (err) {
      Logger.warn(`[StructureList] Failed to place structure "${id}":`, err);
      return { ok: false, error: String(err) };
    }
  },
  placeAtPlayer(player, id, options) {
    if (!player.isValid) {
      return { ok: false, error: "Player is no longer valid." };
    }
    return StructureListManager.placeAtLocation(player, id, player.location, options);
  },
  deleteWorldStructure(id) {
    try {
      const removed = world13.structureManager.delete(id);
      if (removed) return { ok: true };
      return { ok: false, error: `Structure "${id}" could not be deleted (not found or read-only).` };
    } catch (err) {
      Logger.warn(`[StructureList] Failed to delete structure "${id}":`, err);
      return { ok: false, error: String(err) };
    }
  }
};

// src/modules/StructureList/form.ts
var FORM_PAGE_SIZE = 10;
var SOURCE_VALUES = ["world", "pack", "all"];
var ROTATION_VALUES = [
  StructureRotation.None,
  StructureRotation.Rotate90,
  StructureRotation.Rotate180,
  StructureRotation.Rotate270
];
var ROTATION_ITEMS = [
  { label: "0 deg (None)", value: 0 },
  { label: "90 deg", value: 1 },
  { label: "180 deg", value: 2 },
  { label: "270 deg", value: 3 }
];
var MIRROR_VALUES = [
  StructureMirrorAxis.None,
  StructureMirrorAxis.X,
  StructureMirrorAxis.Z,
  StructureMirrorAxis.XZ
];
var MIRROR_ITEMS = [
  { label: "None", value: 0 },
  { label: "X", value: 1 },
  { label: "Z", value: 2 },
  { label: "XZ", value: 3 }
];
var showStructureListForm = async (player, uiState) => {
  if (!player.isValid) return void 0;
  const counts = StructureListManager.getCounts();
  const entries = StructureListManager.list(uiState.source, uiState.keyword);
  const paged = paginate(entries, uiState.page, FORM_PAGE_SIZE);
  uiState.page = paged.page;
  const form = new CustomForm12(player, "Structure List");
  const state2 = { action: void 0 };
  const sourceItems = [
    { label: `World (${counts.world})`, value: 0 },
    { label: `Pack (${counts.pack})`, value: 1 },
    { label: `All (${counts.all})`, value: 2 }
  ];
  const initialSourceIndex = Math.max(0, SOURCE_VALUES.indexOf(uiState.source));
  const sourceObs = new ObservableNumber8(initialSourceIndex, { clientWritable: true });
  const keywordObs = new ObservableString4(uiState.keyword, { clientWritable: true });
  const sourceListener = sourceObs.subscribe((value) => {
    const nextSource = SOURCE_VALUES[value] ?? "world";
    if (nextSource === uiState.source) return;
    state2.action = { type: "filter", source: nextSource, keyword: keywordObs.getData() };
    if (form.isShowing()) {
      form.close();
    }
  });
  form.dropdown("Source", sourceObs, sourceItems);
  form.textField("Filter", keywordObs);
  form.button("Apply Filter", () => {
    const selectedSource = SOURCE_VALUES[sourceObs.getData()] ?? uiState.source;
    state2.action = { type: "filter", source: selectedSource, keyword: keywordObs.getData() };
    form.close();
  });
  form.divider();
  const sourceTitle = uiState.source.toUpperCase();
  form.header(`${sourceTitle} - ${paged.totalItems} items (Page ${paged.page + 1}/${paged.totalPages})`);
  if (paged.pageItems.length === 0) {
    form.label(indentLabel("No structures found."));
  } else {
    for (let i = 0; i < paged.pageItems.length; i++) {
      if (i > 0) {
        form.divider();
      }
      const entry = paged.pageItems[i];
      const prefix = uiState.source === "all" ? `[${entry.source}] ` : "";
      form.label(indentLabel(`${prefix}${entry.id}`));
      form.button("Open", () => {
        state2.action = { type: "detail", entry };
        form.close();
      });
    }
  }
  addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
    state2.action = { type: "page", page: nextPage };
  });
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "StructureList", () => {
    sourceObs.unsubscribe(sourceListener);
  });
  if (closedReason === void 0) return void 0;
  return state2.action;
};
var showStructureDetailForm = async (player, entry) => {
  if (!player.isValid) return "exit";
  const detail = StructureListManager.getDetail(entry);
  const sizeLabel = detail.size ? `${detail.size.x} x ${detail.size.y} x ${detail.size.z}` : "N/A (pack)";
  const xObs = new ObservableString4(String(Math.floor(player.location.x)), {
    clientWritable: true
  });
  const yObs = new ObservableString4(String(Math.floor(player.location.y)), {
    clientWritable: true
  });
  const zObs = new ObservableString4(String(Math.floor(player.location.z)), {
    clientWritable: true
  });
  const rotationObs = new ObservableNumber8(0, { clientWritable: true });
  const mirrorObs = new ObservableNumber8(0, { clientWritable: true });
  const includeBlocksObs = new ObservableBoolean7(true, { clientWritable: true });
  const includeEntitiesObs = new ObservableBoolean7(true, { clientWritable: true });
  const integrityObs = new ObservableNumber8(100, { clientWritable: true });
  const form = new CustomForm12(player, entry.id);
  const state2 = { action: void 0 };
  form.label(indentLabel(`ID: ${detail.id}`));
  form.label(indentLabel(`Source: ${detail.source}`));
  form.label(indentLabel(`Size: ${sizeLabel}`));
  form.divider();
  form.header("Place Options");
  form.textField("X", xObs);
  form.textField("Y", yObs);
  form.textField("Z", zObs);
  form.button("Use Current Pos", () => {
    if (!player.isValid) return;
    xObs.setData(String(Math.floor(player.location.x)));
    yObs.setData(String(Math.floor(player.location.y)));
    zObs.setData(String(Math.floor(player.location.z)));
  });
  form.dropdown("Rotation", rotationObs, ROTATION_ITEMS);
  form.dropdown("Mirror", mirrorObs, MIRROR_ITEMS);
  form.toggle("Include Blocks", includeBlocksObs);
  form.toggle("Include Entities", includeEntitiesObs);
  form.slider("Integrity (%)", integrityObs, 1, 100, { step: 1 });
  form.button("Place", () => {
    state2.action = "place";
    form.close();
  });
  if (entry.source === "world") {
    addTwoButtonRow(
      form,
      "Delete",
      () => {
        state2.action = "delete";
      },
      "Back",
      () => {
        state2.action = "back";
      }
    );
  } else {
    form.button("Back", () => {
      state2.action = "back";
      form.close();
    });
  }
  const closedReason = await showCustomForm(player, form, "StructureList");
  if (closedReason === void 0) return "exit";
  if (state2.action === "place") {
    const x = parseFiniteNumber(xObs.getData());
    const y = parseFiniteNumber(yObs.getData());
    const z = parseFiniteNumber(zObs.getData());
    if (x === void 0 || y === void 0 || z === void 0) {
      player.sendMessage(
        messageBuilder("Coordinates X, Y, Z must be valid numbers.", "StructureList")
      );
      return "back";
    }
    const rotation = ROTATION_VALUES[rotationObs.getData()] ?? StructureRotation.None;
    const mirror = MIRROR_VALUES[mirrorObs.getData()] ?? StructureMirrorAxis.None;
    const integrity = Math.min(1, Math.max(0.01, integrityObs.getData() / 100));
    const options = {
      rotation,
      mirror,
      includeBlocks: includeBlocksObs.getData(),
      includeEntities: includeEntitiesObs.getData(),
      integrity
    };
    const result = StructureListManager.placeAtLocation(player, entry.id, { x, y, z }, options);
    if (result.ok) {
      const { x: px, y: py, z: pz } = result.location;
      player.sendMessage(
        messageBuilder(`Placed "${entry.id}" at (${px}, ${py}, ${pz}).`, "StructureList")
      );
    } else {
      player.sendMessage(
        messageBuilder(`Failed to place "${entry.id}": ${result.error}`, "StructureList")
      );
    }
    return "back";
  }
  if (state2.action === "delete") {
    if (!await waitNextFormTick(player)) return "exit";
    const confirmed = await confirmDialog(player, {
      title: "Delete Structure",
      body: `Delete "${entry.id}" from this world?`,
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      logTag: "StructureList"
    });
    if (confirmed && player.isValid) {
      const deleteResult = StructureListManager.deleteWorldStructure(entry.id);
      if (deleteResult.ok) {
        player.sendMessage(messageBuilder(`Deleted "${entry.id}".`, "StructureList"));
      } else {
        player.sendMessage(
          messageBuilder(`Failed to delete "${entry.id}": ${deleteResult.error}`, "StructureList")
        );
      }
    }
    return "back";
  }
  return state2.action === "back" ? "back" : "exit";
};
var structureListForm = async (player, initialSource = "world", initialKeyword = "") => {
  const uiState = {
    source: initialSource,
    keyword: initialKeyword,
    page: 0
  };
  while (player.isValid) {
    const action = await showStructureListForm(player, uiState);
    if (!action || !player.isValid) return;
    if (action.type === "filter") {
      uiState.source = action.source;
      uiState.keyword = action.keyword.trim();
      uiState.page = 0;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "page") {
      uiState.page = action.page;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "detail") {
      if (!await waitNextFormTick(player)) return;
      const result = await showStructureDetailForm(player, action.entry);
      if (result === "exit" || !player.isValid) return;
      if (!await waitNextFormTick(player)) return;
    }
  }
};
registerManifestMainForm("StructureList.main", (player) => structureListForm(player));

// src/modules/StructureList/commands.ts
var CHAT_PAGE_SIZE = 20;
var structureListCommand = new CustomCommandBuilder().setName("structurelist").setDescription("List, inspect, place, or delete structures").setPermissionLevel(CommandPermissionLevel15.Admin).enum("structurelistmode", ["form", "world", "pack", "all"], true).string("filter", true).integer("page", true).handler((origin, rawMode, rawFilter, rawPage) => {
  if (!(origin.sourceEntity instanceof Player18)) {
    return CustomCommandBuilder.failure("This command can only be executed by a player.");
  }
  const player = origin.sourceEntity;
  const mode = typeof rawMode === "string" ? rawMode : "form";
  if (mode !== "form" && mode !== "world" && mode !== "pack" && mode !== "all") {
    return CustomCommandBuilder.failure(`Unknown mode: ${mode}`);
  }
  if (rawPage !== void 0 && (typeof rawPage !== "number" || !Number.isInteger(rawPage) || rawPage < 1)) {
    return CustomCommandBuilder.failure("page must be an integer >= 1.");
  }
  const requestedPage = typeof rawPage === "number" ? rawPage : 1;
  const keyword = typeof rawFilter === "string" ? rawFilter.trim() : "";
  if (mode === "form") {
    system21.run(() => {
      if (!player.isValid) return;
      void structureListForm(player, "world", keyword);
    });
    return CustomCommandBuilder.success();
  }
  const source = mode;
  system21.run(() => {
    if (!player.isValid) return;
    const entries = StructureListManager.list(source, keyword);
    const totalPages = Math.max(1, Math.ceil(entries.length / CHAT_PAGE_SIZE));
    const page = Math.min(Math.max(1, requestedPage), totalPages);
    const pageEntries = entries.slice(
      (page - 1) * CHAT_PAGE_SIZE,
      page * CHAT_PAGE_SIZE
    );
    const header = keyword ? `Structures (${source}, filter="${keyword}"): ${entries.length} items [${page}/${totalPages}]` : `Structures (${source}): ${entries.length} items [${page}/${totalPages}]`;
    const lines = [header];
    if (pageEntries.length === 0) {
      lines.push("  (none)");
    } else {
      for (const entry of pageEntries) {
        const sizeSuffix = (() => {
          if (entry.source !== "world") return "";
          const detail = StructureListManager.getDetail(entry);
          return detail.size ? ` (${detail.size.x}x${detail.size.y}x${detail.size.z})` : "";
        })();
        lines.push(`  [${entry.source}] ${entry.id}${sizeSuffix}`);
      }
    }
    player.sendMessage(messageBuilder(lines.join("\n"), "StructureList"));
  });
  return CustomCommandBuilder.success();
});
CustomCommandManager.register(structureListCommand);

// src/modules/Waypoint/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel16, Player as Player19, system as system22 } from "@minecraft/server";

// src/modules/Waypoint/config.ts
var WAYPOINT_STORE_KEY = "WAYPOINT_STORE";
var WAYPOINT_QUICK_TP_KEY = "WAYPOINT_QUICK_TP";
var WAYPOINT_PREV_POS_KEY = "WAYPOINT_PREV_POS";
var WAYPOINT_FAVORITES_KEY = "WAYPOINT_FAVORITES";
var WAYPOINT_RECENT_KEY = "WAYPOINT_RECENT";
var MAX_NAME_LENGTH = 48;
var MAX_DESCRIPTION_LENGTH = 200;
var MAX_FAVORITES = 30;
var MAX_RECENT = 5;
var FORM_PAGE_SIZE2 = 10;
var CHAT_PAGE_SIZE2 = 20;
var MAX_TREE_LINES = 60;
function formatDimensionShort(dimensionId) {
  switch (dimensionId) {
    case "minecraft:overworld":
      return "Overworld";
    case "minecraft:nether":
      return "Nether";
    case "minecraft:the_end":
      return "The End";
    default:
      return dimensionId.startsWith("minecraft:") ? dimensionId.slice("minecraft:".length) : dimensionId;
  }
}
function validateNodeName(raw) {
  const name = raw.trim();
  if (name.length === 0) {
    return { ok: false, error: "Name cannot be empty." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` };
  }
  if (name.includes("/")) {
    return { ok: false, error: 'Name cannot contain "/".' };
  }
  if (name === "." || name === "..") {
    return { ok: false, error: 'Name cannot be "." or "..".' };
  }
  return { ok: true, name };
}
function sanitizeDescription(raw) {
  const trimmed = raw.trim();
  return trimmed.length > MAX_DESCRIPTION_LENGTH ? trimmed.slice(0, MAX_DESCRIPTION_LENGTH) : trimmed;
}
function roundCoord(value) {
  return Math.round(value * 100) / 100;
}
function roundRot(value) {
  return Math.round(value * 10) / 10;
}
function clampPitch(pitch) {
  return roundRot(Math.min(90, Math.max(-90, pitch)));
}

// src/modules/Waypoint/forms/detail.ts
import { CustomForm as CustomForm13 } from "@minecraft/server-ui";

// src/modules/Waypoint/playerActions.ts
import { world as world14 } from "@minecraft/server";

// src/modules/Waypoint/storage.ts
var quickTpProp = new PlayerDynamicProperty(WAYPOINT_QUICK_TP_KEY, "boolean");
function isValidPermission(value) {
  return value === "any" || value === "admin";
}
function isValidVector3(value) {
  if (!isRecord(value)) return false;
  return typeof value.x === "number" && Number.isFinite(value.x) && typeof value.y === "number" && Number.isFinite(value.y) && typeof value.z === "number" && Number.isFinite(value.z);
}
function isValidVector2(value) {
  if (!isRecord(value)) return false;
  return typeof value.x === "number" && Number.isFinite(value.x) && typeof value.y === "number" && Number.isFinite(value.y);
}
function createEmptyStore() {
  return {
    version: 1,
    nextId: 1,
    nodes: {}
  };
}
function sanitizeNode(rawId, rawNode) {
  if (!isRecord(rawNode)) return null;
  if (rawNode.type !== "folder" && rawNode.type !== "waypoint") return null;
  if (typeof rawNode.name !== "string") return null;
  const nameResult = validateNodeName(rawNode.name);
  if (!nameResult.ok) return null;
  const parentId = rawNode.parentId === null || typeof rawNode.parentId === "string" ? rawNode.parentId : null;
  const permission = isValidPermission(rawNode.permission) ? rawNode.permission : "any";
  const createdAt = typeof rawNode.createdAt === "number" && Number.isFinite(rawNode.createdAt) ? rawNode.createdAt : 0;
  const createdBy = typeof rawNode.createdBy === "string" ? rawNode.createdBy : "unknown";
  if (rawNode.type === "folder") {
    const folder = {
      id: rawId,
      type: "folder",
      name: nameResult.name,
      parentId,
      permission,
      createdAt,
      createdBy
    };
    return folder;
  }
  if (typeof rawNode.dimensionId !== "string" || rawNode.dimensionId.length === 0) {
    return null;
  }
  if (!isValidVector3(rawNode.location)) return null;
  const rotation = isValidVector2(rawNode.rotation) ? { x: roundRot(rawNode.rotation.x), y: roundRot(rawNode.rotation.y) } : { x: 0, y: 0 };
  const description = typeof rawNode.description === "string" ? sanitizeDescription(rawNode.description) : "";
  const waypoint = {
    id: rawId,
    type: "waypoint",
    name: nameResult.name,
    parentId,
    permission,
    dimensionId: rawNode.dimensionId,
    location: {
      x: roundCoord(rawNode.location.x),
      y: roundCoord(rawNode.location.y),
      z: roundCoord(rawNode.location.z)
    },
    rotation,
    description,
    createdAt,
    createdBy
  };
  return waypoint;
}
function repairStore(raw) {
  if (!isRecord(raw) || !isRecord(raw.nodes)) {
    return createEmptyStore();
  }
  const nodes = {};
  let maxNumericId = 0;
  for (const [id, rawNode] of Object.entries(raw.nodes)) {
    const sanitized = sanitizeNode(id, rawNode);
    if (!sanitized) continue;
    nodes[id] = sanitized;
    const match = /^n(\d+)$/.exec(id);
    if (match) {
      const parsedNum = Number(match[1]);
      if (Number.isSafeInteger(parsedNum) && parsedNum > maxNumericId) {
        maxNumericId = parsedNum;
      }
    }
  }
  for (const node of Object.values(nodes)) {
    if (node.parentId === null) continue;
    const parent = nodes[node.parentId];
    if (!parent || parent.type !== "folder" || node.parentId === node.id) {
      node.parentId = null;
    }
  }
  for (const node of Object.values(nodes)) {
    const visited = /* @__PURE__ */ new Set([node.id]);
    let currentParentId = node.parentId;
    while (currentParentId !== null) {
      if (visited.has(currentParentId)) {
        node.parentId = null;
        break;
      }
      visited.add(currentParentId);
      currentParentId = nodes[currentParentId]?.parentId ?? null;
    }
  }
  const rawNextId = typeof raw.nextId === "number" && Number.isInteger(raw.nextId) && raw.nextId > 0 ? raw.nextId : 1;
  const nextId2 = Math.max(rawNextId, maxNumericId + 1);
  return {
    version: 1,
    nextId: nextId2,
    nodes
  };
}
function sanitizePrevPos(raw) {
  if (!isRecord(raw)) return null;
  if (typeof raw.dimensionId !== "string" || raw.dimensionId.length === 0) {
    return null;
  }
  if (!isValidVector3(raw.location)) return null;
  const rotation = isValidVector2(raw.rotation) ? { x: roundRot(raw.rotation.x), y: roundRot(raw.rotation.y) } : { x: 0, y: 0 };
  return {
    dimensionId: raw.dimensionId,
    location: {
      x: roundCoord(raw.location.x),
      y: roundCoord(raw.location.y),
      z: roundCoord(raw.location.z)
    },
    rotation
  };
}
function sanitizeIdList(raw, max) {
  if (!Array.isArray(raw)) return [];
  const unique = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of raw) {
    if (typeof item !== "string" || seen.has(item)) continue;
    seen.add(item);
    unique.push(item);
    if (unique.length >= max) break;
  }
  return unique;
}
var waypointStore = new CachedWorldJsonStore(WAYPOINT_STORE_KEY, repairStore, {
  chunked: true
});
var prevPosStore = new CachedPlayerJsonStore(
  WAYPOINT_PREV_POS_KEY,
  sanitizePrevPos
);
var favoritesStore = new CachedPlayerJsonStore(
  WAYPOINT_FAVORITES_KEY,
  (raw) => sanitizeIdList(raw, MAX_FAVORITES)
);
var recentStore = new CachedPlayerJsonStore(
  WAYPOINT_RECENT_KEY,
  (raw) => sanitizeIdList(raw, MAX_RECENT)
);
var WaypointStorage = {
  load() {
    return waypointStore.get();
  },
  save(store) {
    waypointStore.set(store);
  },
  getQuickTp(player) {
    if (!player.isValid) return false;
    return quickTpProp.get(player) === true;
  },
  setQuickTp(player, enabled) {
    if (!player.isValid) return;
    quickTpProp.set(player, enabled ? true : void 0);
  },
  getPrevPos(player) {
    const pos = prevPosStore.get(player);
    if (!pos) return void 0;
    return {
      dimensionId: pos.dimensionId,
      location: { ...pos.location },
      rotation: { ...pos.rotation }
    };
  },
  setPrevPos(player, pos) {
    if (!player.isValid) return;
    if (!pos) {
      prevPosStore.reset(player);
      return;
    }
    prevPosStore.set(player, pos);
  },
  getFavorites(player) {
    return [...favoritesStore.get(player)];
  },
  setFavorites(player, ids) {
    if (!player.isValid) return;
    const unique = sanitizeIdList(ids, MAX_FAVORITES);
    if (unique.length === 0) {
      favoritesStore.reset(player);
      return;
    }
    favoritesStore.set(player, unique);
  },
  getRecent(player) {
    return [...recentStore.get(player)];
  },
  setRecent(player, ids) {
    if (!player.isValid) return;
    const unique = sanitizeIdList(ids, MAX_RECENT);
    if (unique.length === 0) {
      recentStore.reset(player);
      return;
    }
    recentStore.set(player, unique);
  }
};

// src/modules/Waypoint/treePure.ts
function compareByName(a, b) {
  return a.name.localeCompare(b.name);
}
function getEffectivePermissionInStore(store, nodeId) {
  const visited = /* @__PURE__ */ new Set();
  let current = store.nodes[nodeId];
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.permission === "admin") return "admin";
    current = current.parentId !== null ? store.nodes[current.parentId] : void 0;
  }
  return "any";
}
function canAccessInStore(store, nodeId, playerIsAdmin) {
  if (playerIsAdmin) return true;
  return getEffectivePermissionInStore(store, nodeId) === "any";
}
function hasDuplicateSibling(store, parentId, name, excludeId) {
  const lower = name.toLowerCase();
  for (const node of Object.values(store.nodes)) {
    if (node.parentId !== parentId) continue;
    if (excludeId !== void 0 && node.id === excludeId) continue;
    if (node.name.toLowerCase() === lower) return true;
  }
  return false;
}
function isDescendantOf(store, candidateId, ancestorId) {
  const visited = /* @__PURE__ */ new Set();
  let current = store.nodes[candidateId];
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.parentId === ancestorId) return true;
    current = current.parentId !== null ? store.nodes[current.parentId] : void 0;
  }
  return false;
}
function buildPathInStore(store, nodeId) {
  if (nodeId === null) return "/";
  const parts = [];
  const visited = /* @__PURE__ */ new Set();
  let current = store.nodes[nodeId];
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    parts.push(current.name);
    current = current.parentId !== null ? store.nodes[current.parentId] : void 0;
  }
  if (parts.length === 0) return "/";
  return `/${parts.reverse().join("/")}`;
}
function parsePathSegments(rawPath) {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === "/") {
    return { ok: true, segments: [] };
  }
  const rawParts = trimmed.split("/");
  const segments = [];
  for (const part of rawParts) {
    if (part.length === 0) continue;
    const valid = validateNodeName(part);
    if (!valid.ok) return valid;
    segments.push(valid.name);
  }
  return { ok: true, segments };
}
function resolvePathInStore(store, rawPath, playerIsAdmin) {
  const parsed = parsePathSegments(rawPath);
  if (!parsed.ok) return parsed;
  if (parsed.segments.length === 0) {
    return { ok: true, node: null };
  }
  let currentParentId = null;
  let currentNode = null;
  for (let i = 0; i < parsed.segments.length; i++) {
    const targetName = parsed.segments[i].toLowerCase();
    const match = Object.values(store.nodes).find(
      (node) => node.parentId === currentParentId && node.name.toLowerCase() === targetName
    );
    if (!match || !canAccessInStore(store, match.id, playerIsAdmin)) {
      return {
        ok: false,
        error: `Path not found: /${parsed.segments.slice(0, i + 1).join("/")}`
      };
    }
    if (i < parsed.segments.length - 1 && match.type !== "folder") {
      return {
        ok: false,
        error: `Not a folder: /${parsed.segments.slice(0, i + 1).join("/")}`
      };
    }
    currentNode = match;
    currentParentId = match.id;
  }
  return { ok: true, node: currentNode };
}
function listChildrenInStore(store, parentId, playerIsAdmin) {
  const folders = [];
  const waypoints = [];
  for (const node of Object.values(store.nodes)) {
    if (node.parentId !== parentId) continue;
    if (!canAccessInStore(store, node.id, playerIsAdmin)) continue;
    if (node.type === "folder") {
      folders.push(node);
    } else {
      waypoints.push(node);
    }
  }
  folders.sort(compareByName);
  waypoints.sort(compareByName);
  return { folders, waypoints };
}
function countVisibleChildrenInStore(store, folderId, playerIsAdmin) {
  const { folders, waypoints } = listChildrenInStore(store, folderId, playerIsAdmin);
  return folders.length + waypoints.length;
}
function buildTreeLinesInStore(store, rootFolderId, playerIsAdmin, maxLines2 = MAX_TREE_LINES) {
  const lines = [buildPathInStore(store, rootFolderId)];
  const bodyLines = [];
  const visited = /* @__PURE__ */ new Set();
  if (rootFolderId !== null) {
    visited.add(rootFolderId);
  }
  let totalFolders = 0;
  let totalWaypoints = 0;
  let omittedCount = 0;
  const walk = (folderId, prefix) => {
    const { folders, waypoints } = listChildrenInStore(store, folderId, playerIsAdmin);
    const children = [...folders, ...waypoints];
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const isLast = i === children.length - 1;
      const branch = isLast ? "\u2514\u2500\u2500 " : "\u251C\u2500\u2500 ";
      const nextPrefix = prefix + (isLast ? "    " : "\u2502   ");
      if (child.type === "folder") {
        totalFolders++;
        if (bodyLines.length < maxLines2) {
          const adminTag = child.permission === "admin" ? " [ADMIN]" : "";
          bodyLines.push(`${prefix}${branch}[DIR] ${child.name}${adminTag}`);
        } else {
          omittedCount++;
        }
        if (!visited.has(child.id)) {
          visited.add(child.id);
          walk(child.id, nextPrefix);
        }
      } else {
        totalWaypoints++;
        if (bodyLines.length < maxLines2) {
          const dim = formatDimensionShort(child.dimensionId);
          const coords = `${Math.round(child.location.x)}, ${Math.round(child.location.y)}, ${Math.round(child.location.z)}`;
          const adminTag = child.permission === "admin" ? " [ADMIN]" : "";
          bodyLines.push(`${prefix}${branch}[WP] ${child.name} (${dim} ${coords})${adminTag}`);
        } else {
          omittedCount++;
        }
      }
    }
  };
  walk(rootFolderId, "");
  if (bodyLines.length === 0) {
    lines.push("  (empty)");
  } else {
    lines.push(...bodyLines);
    if (omittedCount > 0) {
      lines.push(`...and ${omittedCount} more`);
    }
  }
  lines.push(`${totalFolders} folder(s), ${totalWaypoints} waypoint(s)`);
  return lines;
}
function searchNodesInStore(store, keyword, playerIsAdmin) {
  const query = keyword.trim().toLowerCase();
  const folders = [];
  const waypoints = [];
  for (const node of Object.values(store.nodes)) {
    if (!canAccessInStore(store, node.id, playerIsAdmin)) continue;
    const fullPath = buildPathInStore(store, node.id).toLowerCase();
    const matched = !query || node.name.toLowerCase().includes(query) || fullPath.includes(query) || node.type === "waypoint" && node.description.toLowerCase().includes(query);
    if (!matched) continue;
    if (node.type === "folder") {
      folders.push(node);
    } else {
      waypoints.push(node);
    }
  }
  const byPath = (a, b) => buildPathInStore(store, a.id).localeCompare(buildPathInStore(store, b.id));
  folders.sort(byPath);
  waypoints.sort(byPath);
  return { folders, waypoints };
}
function countDescendantsInStore(store, folderId) {
  const childrenByParent = /* @__PURE__ */ new Map();
  for (const node of Object.values(store.nodes)) {
    if (node.parentId === null) continue;
    const list = childrenByParent.get(node.parentId);
    if (list) list.push(node);
    else childrenByParent.set(node.parentId, [node]);
  }
  let folders = 0;
  let waypoints = 0;
  const stack = [folderId];
  const visited = /* @__PURE__ */ new Set([folderId]);
  while (stack.length > 0) {
    const currentId = stack.pop();
    const children = childrenByParent.get(currentId);
    if (!children) continue;
    for (const child of children) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      if (child.type === "folder") {
        folders++;
        stack.push(child.id);
      } else {
        waypoints++;
      }
    }
  }
  return { folders, waypoints };
}
function getValidMoveTargetsInStore(store, nodeId) {
  const node = store.nodes[nodeId];
  if (!node) return [];
  const targets = [];
  if (node.parentId !== null) {
    targets.push({ id: null, path: "/" });
  }
  const folderTargets = [];
  for (const candidate of Object.values(store.nodes)) {
    if (candidate.type !== "folder") continue;
    if (candidate.id === nodeId) continue;
    if (candidate.id === node.parentId) continue;
    if (node.type === "folder" && isDescendantOf(store, candidate.id, nodeId)) {
      continue;
    }
    folderTargets.push({
      id: candidate.id,
      path: buildPathInStore(store, candidate.id)
    });
  }
  folderTargets.sort((a, b) => a.path.localeCompare(b.path));
  return [...targets, ...folderTargets];
}

// src/modules/Waypoint/treeHelpers.ts
function getNode(nodeId) {
  return WaypointStorage.load().nodes[nodeId];
}
function getEffectivePermission(nodeId) {
  return getEffectivePermissionInStore(WaypointStorage.load(), nodeId);
}
function canAccess(nodeId, playerIsAdmin) {
  return canAccessInStore(WaypointStorage.load(), nodeId, playerIsAdmin);
}
function getPath(nodeId) {
  return buildPathInStore(WaypointStorage.load(), nodeId);
}
function resolvePath(rawPath, playerIsAdmin) {
  return resolvePathInStore(WaypointStorage.load(), rawPath, playerIsAdmin);
}
function listChildren(parentId, playerIsAdmin) {
  return listChildrenInStore(WaypointStorage.load(), parentId, playerIsAdmin);
}
function countVisibleChildren(folderId, playerIsAdmin) {
  return countVisibleChildrenInStore(WaypointStorage.load(), folderId, playerIsAdmin);
}
function buildTreeLines(rootFolderId, playerIsAdmin, maxLines2 = MAX_TREE_LINES) {
  return buildTreeLinesInStore(WaypointStorage.load(), rootFolderId, playerIsAdmin, maxLines2);
}
function searchNodes(keyword, playerIsAdmin) {
  return searchNodesInStore(WaypointStorage.load(), keyword, playerIsAdmin);
}
function countDescendants(folderId) {
  return countDescendantsInStore(WaypointStorage.load(), folderId);
}
function getValidMoveTargets(nodeId) {
  return getValidMoveTargetsInStore(WaypointStorage.load(), nodeId);
}

// src/modules/Waypoint/playerActions.ts
function isFavorite(player, waypointId) {
  return WaypointStorage.getFavorites(player).includes(waypointId);
}
function toggleFavorite(player, waypointId) {
  if (!player.isValid) {
    return { ok: false, error: "Player is no longer valid." };
  }
  const store = WaypointStorage.load();
  const node = store.nodes[waypointId];
  if (!node || node.type !== "waypoint") {
    return { ok: false, error: "Waypoint not found." };
  }
  if (!canAccessInStore(store, node.id, isAdmin(player))) {
    return { ok: false, error: "You do not have permission to access this waypoint." };
  }
  const favorites = WaypointStorage.getFavorites(player);
  const index = favorites.indexOf(waypointId);
  if (index >= 0) {
    favorites.splice(index, 1);
    WaypointStorage.setFavorites(player, favorites);
    return { ok: true, isFavorite: false };
  }
  if (favorites.length >= MAX_FAVORITES) {
    return { ok: false, error: `Maximum ${MAX_FAVORITES} favorites reached.` };
  }
  favorites.push(waypointId);
  WaypointStorage.setFavorites(player, favorites);
  return { ok: true, isFavorite: true };
}
function getFavoriteWaypoints(player) {
  const store = WaypointStorage.load();
  const playerIsAdmin = isAdmin(player);
  const result = [];
  for (const id of WaypointStorage.getFavorites(player)) {
    const node = store.nodes[id];
    if (node && node.type === "waypoint" && canAccessInStore(store, id, playerIsAdmin)) {
      result.push(node);
    }
  }
  return result;
}
function getRecentWaypoints(player) {
  const store = WaypointStorage.load();
  const playerIsAdmin = isAdmin(player);
  const result = [];
  for (const id of WaypointStorage.getRecent(player)) {
    const node = store.nodes[id];
    if (node && node.type === "waypoint" && canAccessInStore(store, id, playerIsAdmin)) {
      result.push(node);
    }
  }
  return result;
}
function capturePlayerPosition(player) {
  const rot = player.getRotation();
  return {
    dimensionId: player.dimension.id,
    location: {
      x: roundCoord(player.location.x),
      y: roundCoord(player.location.y),
      z: roundCoord(player.location.z)
    },
    rotation: { x: roundRot(rot.x), y: roundRot(rot.y) }
  };
}
function teleportToWaypoint(player, waypointId) {
  if (!player.isValid) {
    return { ok: false, error: "Player is no longer valid." };
  }
  const store = WaypointStorage.load();
  const node = store.nodes[waypointId];
  if (!node || node.type !== "waypoint") {
    return { ok: false, error: "Waypoint not found." };
  }
  if (!canAccessInStore(store, node.id, isAdmin(player))) {
    return { ok: false, error: "You do not have permission to access this waypoint." };
  }
  const prevPos = capturePlayerPosition(player);
  try {
    const dimension = world14.getDimension(node.dimensionId);
    player.teleport(node.location, {
      dimension,
      rotation: node.rotation,
      forceProvidedPositionOnDimensionChange: true
    });
    WaypointStorage.setPrevPos(player, prevPos);
    const nextRecent = [
      waypointId,
      ...WaypointStorage.getRecent(player).filter((id) => id !== waypointId)
    ].slice(0, MAX_RECENT);
    WaypointStorage.setRecent(player, nextRecent);
    return { ok: true, waypoint: node };
  } catch (err) {
    Logger.warn(`[Waypoint] Failed to teleport to "${node.name}":`, err);
    return { ok: false, error: String(err) };
  }
}
function teleportBack(player) {
  if (!player.isValid) {
    return { ok: false, error: "Player is no longer valid." };
  }
  const prevPos = WaypointStorage.getPrevPos(player);
  if (!prevPos) {
    return { ok: false, error: "No previous position saved." };
  }
  const currentPos = capturePlayerPosition(player);
  try {
    const dimension = world14.getDimension(prevPos.dimensionId);
    player.teleport(prevPos.location, {
      dimension,
      rotation: prevPos.rotation,
      forceProvidedPositionOnDimensionChange: true
    });
    WaypointStorage.setPrevPos(player, currentPos);
    return { ok: true, position: prevPos };
  } catch (err) {
    Logger.warn("[Waypoint] Failed to teleport back:", err);
    return { ok: false, error: String(err) };
  }
}

// src/modules/Waypoint/manager.ts
var WaypointManager = {
  isAdmin,
  getNode,
  getEffectivePermission,
  canAccess,
  getPath,
  parsePathSegments,
  resolvePath,
  listChildren,
  countVisibleChildren,
  buildTreeLines,
  search: searchNodes,
  countDescendants,
  getValidMoveTargets,
  isFavorite,
  toggleFavorite,
  getFavoriteWaypoints,
  getRecentWaypoints,
  teleportToWaypoint,
  teleportBack,
  createFolder(parentId, rawName, permission, createdBy) {
    const nameResult = validateNodeName(rawName);
    if (!nameResult.ok) return nameResult;
    const store = WaypointStorage.load();
    if (parentId !== null) {
      const parent = store.nodes[parentId];
      if (!parent || parent.type !== "folder") {
        return { ok: false, error: "Parent folder does not exist." };
      }
    }
    if (hasDuplicateSibling(store, parentId, nameResult.name)) {
      return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
    }
    const node = {
      id: `n${store.nextId++}`,
      type: "folder",
      name: nameResult.name,
      parentId,
      permission,
      createdAt: Date.now(),
      createdBy
    };
    store.nodes[node.id] = node;
    WaypointStorage.save(store);
    return { ok: true, node };
  },
  createWaypoint(parentId, rawName, dimensionId, location, rotation, description, permission, createdBy) {
    const nameResult = validateNodeName(rawName);
    if (!nameResult.ok) return nameResult;
    const store = WaypointStorage.load();
    if (parentId !== null) {
      const parent = store.nodes[parentId];
      if (!parent || parent.type !== "folder") {
        return { ok: false, error: "Parent folder does not exist." };
      }
    }
    if (hasDuplicateSibling(store, parentId, nameResult.name)) {
      return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
    }
    const node = {
      id: `n${store.nextId++}`,
      type: "waypoint",
      name: nameResult.name,
      parentId,
      permission,
      dimensionId,
      location: {
        x: roundCoord(location.x),
        y: roundCoord(location.y),
        z: roundCoord(location.z)
      },
      rotation: {
        x: roundRot(rotation.x),
        y: roundRot(rotation.y)
      },
      description: sanitizeDescription(description),
      createdAt: Date.now(),
      createdBy
    };
    store.nodes[node.id] = node;
    WaypointStorage.save(store);
    return { ok: true, node };
  },
  ensureFolderPath(segments, leafPermission, createdBy) {
    if (segments.length === 0) {
      return { ok: true, folderId: null, createdCount: 0 };
    }
    const store = WaypointStorage.load();
    let currentParentId = null;
    let createdCount = 0;
    for (let i = 0; i < segments.length; i++) {
      const nameResult = validateNodeName(segments[i]);
      if (!nameResult.ok) return nameResult;
      const existing = Object.values(store.nodes).find(
        (node) => node.parentId === currentParentId && node.name.toLowerCase() === nameResult.name.toLowerCase()
      );
      if (existing) {
        if (existing.type !== "folder") {
          return {
            ok: false,
            error: `Cannot create folder "${nameResult.name}": a waypoint with that name exists.`
          };
        }
        currentParentId = existing.id;
        continue;
      }
      const perm = i === segments.length - 1 ? leafPermission : "any";
      const folder = {
        id: `n${store.nextId++}`,
        type: "folder",
        name: nameResult.name,
        parentId: currentParentId,
        permission: perm,
        createdAt: Date.now(),
        createdBy
      };
      store.nodes[folder.id] = folder;
      currentParentId = folder.id;
      createdCount++;
    }
    if (createdCount > 0) {
      WaypointStorage.save(store);
    }
    return { ok: true, folderId: currentParentId, createdCount };
  },
  updateFolder(id, patch) {
    const store = WaypointStorage.load();
    const node = store.nodes[id];
    if (!node || node.type !== "folder") {
      return { ok: false, error: "Folder not found." };
    }
    if (patch.name !== void 0) {
      const nameResult = validateNodeName(patch.name);
      if (!nameResult.ok) return nameResult;
      if (hasDuplicateSibling(store, node.parentId, nameResult.name, node.id)) {
        return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
      }
      node.name = nameResult.name;
    }
    if (patch.permission !== void 0) {
      node.permission = patch.permission;
    }
    WaypointStorage.save(store);
    return { ok: true, node };
  },
  updateWaypoint(id, patch) {
    const store = WaypointStorage.load();
    const node = store.nodes[id];
    if (!node || node.type !== "waypoint") {
      return { ok: false, error: "Waypoint not found." };
    }
    if (patch.name !== void 0) {
      const nameResult = validateNodeName(patch.name);
      if (!nameResult.ok) return nameResult;
      if (hasDuplicateSibling(store, node.parentId, nameResult.name, node.id)) {
        return { ok: false, error: `An entry named "${nameResult.name}" already exists here.` };
      }
      node.name = nameResult.name;
    }
    if (patch.permission !== void 0) {
      node.permission = patch.permission;
    }
    if (patch.description !== void 0) {
      node.description = sanitizeDescription(patch.description);
    }
    if (patch.dimensionId !== void 0) {
      node.dimensionId = patch.dimensionId;
    }
    if (patch.location !== void 0) {
      node.location = {
        x: roundCoord(patch.location.x),
        y: roundCoord(patch.location.y),
        z: roundCoord(patch.location.z)
      };
    }
    if (patch.rotation !== void 0) {
      node.rotation = {
        x: roundRot(patch.rotation.x),
        y: roundRot(patch.rotation.y)
      };
    }
    WaypointStorage.save(store);
    return { ok: true, node };
  },
  moveNode(nodeId, targetParentId) {
    const store = WaypointStorage.load();
    const node = store.nodes[nodeId];
    if (!node) {
      return { ok: false, error: "Entry not found." };
    }
    if (targetParentId !== null) {
      const target = store.nodes[targetParentId];
      if (!target || target.type !== "folder") {
        return { ok: false, error: "Destination folder does not exist." };
      }
      if (targetParentId === nodeId) {
        return { ok: false, error: "Cannot move a folder into itself." };
      }
      if (node.type === "folder" && isDescendantOf(store, targetParentId, nodeId)) {
        return { ok: false, error: "Cannot move a folder into its own subfolder." };
      }
    }
    if (node.parentId === targetParentId) {
      return { ok: true, node };
    }
    if (hasDuplicateSibling(store, targetParentId, node.name, node.id)) {
      return {
        ok: false,
        error: `An entry named "${node.name}" already exists in the destination folder.`
      };
    }
    node.parentId = targetParentId;
    WaypointStorage.save(store);
    return { ok: true, node };
  },
  deleteNodeRecursive(nodeId) {
    const store = WaypointStorage.load();
    const rootNode = store.nodes[nodeId];
    if (!rootNode) {
      return { ok: false, error: "Entry not found." };
    }
    const toDelete = /* @__PURE__ */ new Set([nodeId]);
    if (rootNode.type === "folder") {
      const childrenByParent = /* @__PURE__ */ new Map();
      for (const node of Object.values(store.nodes)) {
        if (node.parentId === null) continue;
        const list = childrenByParent.get(node.parentId);
        if (list) list.push(node.id);
        else childrenByParent.set(node.parentId, [node.id]);
      }
      const stack = [nodeId];
      while (stack.length > 0) {
        const currentId = stack.pop();
        const children = childrenByParent.get(currentId);
        if (!children) continue;
        for (const childId of children) {
          if (toDelete.has(childId)) continue;
          toDelete.add(childId);
          if (store.nodes[childId]?.type === "folder") {
            stack.push(childId);
          }
        }
      }
    }
    let deletedFolders = 0;
    let deletedWaypoints = 0;
    for (const id of toDelete) {
      const node = store.nodes[id];
      if (!node) continue;
      if (node.type === "folder") deletedFolders++;
      else deletedWaypoints++;
      delete store.nodes[id];
    }
    WaypointStorage.save(store);
    return { ok: true, deletedFolders, deletedWaypoints };
  }
};

// src/modules/Waypoint/forms/shared.ts
var PERMISSION_VALUES = ["any", "admin"];
var DIMENSION_VALUES = [
  "minecraft:overworld",
  "minecraft:nether",
  "minecraft:the_end"
];
var FOLDER_PERMISSION_ITEMS = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only (locks subtree)", value: 1 }
];
var WAYPOINT_PERMISSION_ITEMS = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only", value: 1 }
];
function formatWaypointMeta(wp, includePath) {
  const dim = formatDimensionShort(wp.dimensionId);
  const coords = `${Math.round(wp.location.x)}, ${Math.round(wp.location.y)}, ${Math.round(wp.location.z)}`;
  const adminTag = wp.permission === "admin" ? " [ADMIN]" : "";
  const base = `${dim} (${coords})${adminTag}`;
  const text = includePath ? `${WaypointManager.getPath(wp.id)} | ${base}` : base;
  return indentLabel(text);
}
function formatFolderMeta(folder, playerIsAdmin, includePath) {
  const count = WaypointManager.countVisibleChildren(folder.id, playerIsAdmin);
  const adminTag = folder.permission === "admin" ? " [ADMIN]" : "";
  const base = `${count} item(s)${adminTag}`;
  const text = includePath ? `${WaypointManager.getPath(folder.id)} | ${base}` : base;
  return indentLabel(text);
}
function formatPermissionText(node) {
  const effectivePerm = WaypointManager.getEffectivePermission(node.id);
  return effectivePerm === "admin" && node.permission === "any" ? "any (inherited: admin)" : node.permission;
}

// src/modules/Waypoint/forms/detail.ts
var showWaypointDetailForm = async (player, waypointId, playerIsAdmin, allowEdit) => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(waypointId);
  if (!node || node.type !== "waypoint" || !WaypointManager.canAccess(node.id, playerIsAdmin)) {
    return "back";
  }
  const form = new CustomForm13(player, node.name);
  const state2 = { action: "exit" };
  form.label(indentLabel(`Path: ${WaypointManager.getPath(node.id)}`));
  form.label(indentLabel(`Dimension: ${formatDimensionShort(node.dimensionId)}`));
  form.label(indentLabel(`Pos: ${node.location.x}, ${node.location.y}, ${node.location.z}`));
  form.label(indentLabel(`Rot: pitch ${node.rotation.x}, yaw ${node.rotation.y}`));
  form.label(indentLabel(`Permission: ${formatPermissionText(node)}`));
  if (node.description.length > 0) {
    form.label(indentLabel(`Note: ${node.description}`));
  }
  form.label(indentLabel(`Created by: ${node.createdBy}`));
  form.divider();
  const isFav = WaypointManager.isFavorite(player, node.id);
  form.button("Teleport", () => {
    state2.action = "teleport";
    form.close();
  });
  form.button(isFav ? "Remove Favorite" : "Add Favorite", () => {
    state2.action = "toggleFavorite";
    form.close();
  });
  if (allowEdit && playerIsAdmin) {
    addTwoButtonRow(
      form,
      "Edit",
      () => {
        state2.action = "edit";
      },
      "Move",
      () => {
        state2.action = "move";
      }
    );
    addTwoButtonRow(
      form,
      "Delete",
      () => {
        state2.action = "delete";
      },
      "Back",
      () => {
        state2.action = "back";
      }
    );
  } else {
    form.button("Back", () => {
      state2.action = "back";
      form.close();
    });
  }
  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === void 0) return "exit";
  return state2.action;
};
var showFolderManageForm = async (player, folderId) => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(folderId);
  if (!node || node.type !== "folder") return "back";
  const descendants = WaypointManager.countDescendants(folderId);
  const form = new CustomForm13(player, `Folder: ${node.name}`);
  const state2 = { action: "exit" };
  form.label(indentLabel(`Path: ${WaypointManager.getPath(folderId)}`));
  form.label(indentLabel(`Permission: ${formatPermissionText(node)}`));
  form.label(
    indentLabel(
      `Contains: ${descendants.folders} folder(s), ${descendants.waypoints} waypoint(s)`
    )
  );
  form.divider();
  form.button("Edit", () => {
    state2.action = "edit";
    form.close();
  });
  form.button("Move", () => {
    state2.action = "move";
    form.close();
  });
  addTwoButtonRow(
    form,
    "Delete",
    () => {
      state2.action = "delete";
    },
    "Back",
    () => {
      state2.action = "back";
    }
  );
  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === void 0) return "exit";
  return state2.action;
};
var confirmDeleteNode = async (player, node) => {
  const fullPath = WaypointManager.getPath(node.id);
  let body;
  if (node.type === "folder") {
    const counts = WaypointManager.countDescendants(node.id);
    const total = counts.folders + counts.waypoints;
    body = total > 0 ? `Delete folder "${fullPath}"?
Contains: ${counts.folders} folder(s), ${counts.waypoints} waypoint(s).
All contents will be permanently deleted.` : `Delete empty folder "${fullPath}"?`;
  } else {
    body = `Delete waypoint "${fullPath}"?`;
  }
  return confirmDialog(player, {
    title: "Confirm Delete",
    body,
    confirmLabel: "Delete",
    cancelLabel: "Cancel",
    logTag: "Waypoint"
  });
};

// src/modules/Waypoint/forms/editors.ts
import {
  CustomForm as CustomForm14,
  ObservableNumber as ObservableNumber9,
  ObservableString as ObservableString5
} from "@minecraft/server-ui";
var showWaypointEditorForm = async (player, parentId, existing) => {
  if (!player.isValid) return "exit";
  const isEdit = existing !== void 0;
  const form = new CustomForm14(player, isEdit ? `Edit: ${existing.name}` : "New Waypoint");
  const state2 = { action: "exit" };
  const nameObs = new ObservableString5(existing?.name ?? "", { clientWritable: true });
  const descObs = new ObservableString5(existing?.description ?? "", { clientWritable: true });
  const permObs = new ObservableNumber9(
    existing?.permission === "admin" ? 1 : 0,
    { clientWritable: true }
  );
  const initDimId = isEdit ? existing.dimensionId : player.dimension.id;
  const initLoc = isEdit ? existing.location : {
    x: roundCoord(player.location.x),
    y: roundCoord(player.location.y),
    z: roundCoord(player.location.z)
  };
  const initRot = isEdit ? existing.rotation : {
    x: roundRot(player.getRotation().x),
    y: roundRot(player.getRotation().y)
  };
  const dimValues = DIMENSION_VALUES.includes(initDimId) ? [...DIMENSION_VALUES] : [...DIMENSION_VALUES, initDimId];
  const dimItems = dimValues.map((dimId, index) => ({
    label: formatDimensionShort(dimId),
    value: index
  }));
  const dimObs = new ObservableNumber9(Math.max(0, dimValues.indexOf(initDimId)), {
    clientWritable: true
  });
  const xObs = new ObservableString5(String(initLoc.x), { clientWritable: true });
  const yObs = new ObservableString5(String(initLoc.y), { clientWritable: true });
  const zObs = new ObservableString5(String(initLoc.z), { clientWritable: true });
  const pitchObs = new ObservableString5(String(initRot.x), { clientWritable: true });
  const yawObs = new ObservableString5(String(initRot.y), { clientWritable: true });
  form.label(
    indentLabel(
      isEdit ? `Path: ${WaypointManager.getPath(existing.id)}` : `Folder: ${WaypointManager.getPath(parentId)}`
    )
  );
  form.textField("Name", nameObs);
  form.textField("Note (optional)", descObs);
  form.dropdown("Permission", permObs, WAYPOINT_PERMISSION_ITEMS);
  form.divider();
  form.header("Position & Rotation");
  form.dropdown("Dimension", dimObs, dimItems);
  form.textField("X", xObs);
  form.textField("Y", yObs);
  form.textField("Z", zObs);
  form.textField("Pitch (-90 to 90)", pitchObs);
  form.textField("Yaw", yawObs);
  form.button("Use Current Pos", () => {
    if (!player.isValid) return;
    const currentDimIdx = dimValues.indexOf(player.dimension.id);
    if (currentDimIdx >= 0) {
      dimObs.setData(currentDimIdx);
    }
    xObs.setData(String(roundCoord(player.location.x)));
    yObs.setData(String(roundCoord(player.location.y)));
    zObs.setData(String(roundCoord(player.location.z)));
    const rot = player.getRotation();
    pitchObs.setData(String(roundRot(rot.x)));
    yawObs.setData(String(roundRot(rot.y)));
  });
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Cancel",
    () => {
      state2.action = "cancel";
    }
  );
  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === void 0) return "exit";
  if (state2.action === "save") {
    const x = parseFiniteNumber(xObs.getData());
    const y = parseFiniteNumber(yObs.getData());
    const z = parseFiniteNumber(zObs.getData());
    const pitch = parseFiniteNumber(pitchObs.getData());
    const yaw = parseFiniteNumber(yawObs.getData());
    if (x === void 0 || y === void 0 || z === void 0 || pitch === void 0 || yaw === void 0) {
      player.sendMessage(
        messageBuilder("Coordinates and rotation must be valid numbers.", "Waypoint")
      );
      return "cancel";
    }
    const dimensionId = dimValues[dimObs.getData()] ?? initDimId;
    const location = { x, y, z };
    const rotation = { x: clampPitch(pitch), y: roundRot(yaw) };
    const permission = PERMISSION_VALUES[permObs.getData()] ?? "any";
    const result = isEdit ? WaypointManager.updateWaypoint(existing.id, {
      name: nameObs.getData(),
      description: descObs.getData(),
      permission,
      dimensionId,
      location,
      rotation
    }) : WaypointManager.createWaypoint(
      parentId,
      nameObs.getData(),
      dimensionId,
      location,
      rotation,
      descObs.getData(),
      permission,
      player.name
    );
    if (result.ok) {
      player.sendMessage(
        messageBuilder(
          `${isEdit ? "Updated" : "Created"} waypoint "${WaypointManager.getPath(result.node.id)}".`,
          "Waypoint"
        )
      );
      return "saved";
    }
    player.sendMessage(messageBuilder(result.error, "Waypoint"));
    return "cancel";
  }
  return state2.action === "cancel" ? "cancel" : "exit";
};
var showFolderEditorForm = async (player, parentId, existing) => {
  if (!player.isValid) return "exit";
  const isEdit = existing !== void 0;
  const form = new CustomForm14(player, isEdit ? `Edit Folder: ${existing.name}` : "New Folder");
  const state2 = { action: "exit" };
  const nameObs = new ObservableString5(existing?.name ?? "", { clientWritable: true });
  const permObs = new ObservableNumber9(
    existing?.permission === "admin" ? 1 : 0,
    { clientWritable: true }
  );
  form.label(
    indentLabel(
      isEdit ? `Path: ${WaypointManager.getPath(existing.id)}` : `Parent: ${WaypointManager.getPath(parentId)}`
    )
  );
  form.textField("Folder Name", nameObs);
  form.dropdown("Permission", permObs, FOLDER_PERMISSION_ITEMS);
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Cancel",
    () => {
      state2.action = "cancel";
    }
  );
  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === void 0) return "exit";
  if (state2.action === "save") {
    const permission = PERMISSION_VALUES[permObs.getData()] ?? "any";
    const result = isEdit ? WaypointManager.updateFolder(existing.id, {
      name: nameObs.getData(),
      permission
    }) : WaypointManager.createFolder(parentId, nameObs.getData(), permission, player.name);
    if (result.ok) {
      player.sendMessage(
        messageBuilder(
          `${isEdit ? "Updated" : "Created"} folder "${WaypointManager.getPath(result.node.id)}".`,
          "Waypoint"
        )
      );
      return "saved";
    }
    player.sendMessage(messageBuilder(result.error, "Waypoint"));
    return "cancel";
  }
  return state2.action === "cancel" ? "cancel" : "exit";
};
var showMoveNodeForm = async (player, nodeId) => {
  if (!player.isValid) return "exit";
  const node = WaypointManager.getNode(nodeId);
  if (!node) return "cancel";
  const targets = WaypointManager.getValidMoveTargets(nodeId);
  if (targets.length === 0) {
    player.sendMessage(messageBuilder("No other folders available.", "Waypoint"));
    return "cancel";
  }
  const targetItems = targets.map((t, index) => ({
    label: t.path,
    value: index
  }));
  const targetObs = new ObservableNumber9(0, { clientWritable: true });
  const form = new CustomForm14(player, `Move: ${node.name}`);
  const state2 = { action: "exit" };
  form.label(indentLabel(`Current: ${WaypointManager.getPath(node.id)}`));
  form.dropdown("Destination", targetObs, targetItems);
  addTwoButtonRow(
    form,
    "Move",
    () => {
      state2.action = "move";
    },
    "Cancel",
    () => {
      state2.action = "cancel";
    }
  );
  const closedReason = await showCustomForm(player, form, "Waypoint");
  if (closedReason === void 0) return "exit";
  if (state2.action !== "move") return state2.action;
  const selectedTarget = targets[targetObs.getData()];
  if (!selectedTarget) return "cancel";
  const moveResult = WaypointManager.moveNode(nodeId, selectedTarget.id);
  if (moveResult.ok) {
    player.sendMessage(
      messageBuilder(`Moved to "${WaypointManager.getPath(moveResult.node.id)}".`, "Waypoint")
    );
    return "moved";
  }
  player.sendMessage(messageBuilder(moveResult.error, "Waypoint"));
  return "cancel";
};

// src/modules/Waypoint/forms/explorer.ts
import {
  CustomForm as CustomForm15,
  ObservableBoolean as ObservableBoolean8,
  ObservableString as ObservableString6
} from "@minecraft/server-ui";
var showExplorerForm = async (player, uiState, playerIsAdmin, mode) => {
  if (!player.isValid) return void 0;
  const isEditor = mode === "editor" && playerIsAdmin;
  if (uiState.currentFolderId !== null) {
    const folder = WaypointManager.getNode(uiState.currentFolderId);
    if (!folder || folder.type !== "folder" || !WaypointManager.canAccess(folder.id, playerIsAdmin)) {
      uiState.currentFolderId = null;
      uiState.page = 0;
    }
  }
  const isSearching = uiState.searchQuery.trim().length > 0;
  const quickTp = WaypointStorage.getQuickTp(player);
  const { folders, waypoints } = isSearching ? WaypointManager.search(uiState.searchQuery, playerIsAdmin) : WaypointManager.listChildren(uiState.currentFolderId, playerIsAdmin);
  const combined = [...folders, ...waypoints];
  const paged = paginate(combined, uiState.page, FORM_PAGE_SIZE2);
  uiState.page = paged.page;
  const currentPath = WaypointManager.getPath(uiState.currentFolderId);
  const form = new CustomForm15(player, isEditor ? "Waypoints (Editor)" : "Waypoints");
  const state2 = { action: void 0 };
  const quickTpObs = !isEditor ? new ObservableBoolean8(quickTp, { clientWritable: true }) : void 0;
  const quickTpListener = quickTpObs ? quickTpObs.subscribe((enabled) => {
    WaypointStorage.setQuickTp(player, enabled);
  }) : void 0;
  form.label(
    indentLabel(isSearching ? `Search: "${uiState.searchQuery}"` : `Path: ${currentPath}`)
  );
  if (!isEditor && !isSearching && uiState.currentFolderId === null) {
    const prevPos = WaypointStorage.getPrevPos(player);
    if (prevPos) {
      form.button("Back to Prev Pos", () => {
        state2.action = { type: "backPos" };
        form.close();
      });
    }
    const favorites = WaypointManager.getFavoriteWaypoints(player);
    const favIds = new Set(favorites.map((wp) => wp.id));
    if (favorites.length > 0) {
      form.header("Favorites");
      for (const wp of favorites) {
        form.button(`[FAV] ${wp.name}`, () => {
          state2.action = { type: "openWaypoint", waypointId: wp.id };
          form.close();
        });
        form.label(formatWaypointMeta(wp, true));
      }
      form.divider();
    }
    const recent = WaypointManager.getRecentWaypoints(player).filter(
      (wp) => !favIds.has(wp.id)
    );
    if (recent.length > 0) {
      form.header("Recent");
      for (const wp of recent) {
        form.button(`[REC] ${wp.name}`, () => {
          state2.action = { type: "openWaypoint", waypointId: wp.id };
          form.close();
        });
        form.label(formatWaypointMeta(wp, true));
      }
      form.divider();
    }
  }
  if (!isSearching && uiState.currentFolderId !== null) {
    form.button(".. (Up)", () => {
      state2.action = { type: "parentFolder" };
      form.close();
    });
  }
  form.header(`${paged.totalItems} items (Page ${paged.page + 1}/${paged.totalPages})`);
  if (paged.pageItems.length === 0) {
    form.label(indentLabel(isSearching ? "No matching entries." : "Empty folder."));
  } else {
    for (let i = 0; i < paged.pageItems.length; i++) {
      if (i > 0) {
        form.divider();
      }
      const item = paged.pageItems[i];
      if (item.type === "folder") {
        form.button(`[DIR] ${item.name}`, () => {
          state2.action = { type: "openFolder", folderId: item.id };
          form.close();
        });
        form.label(formatFolderMeta(item, playerIsAdmin, isSearching));
      } else {
        form.button(`[WP] ${item.name}`, () => {
          state2.action = { type: "openWaypoint", waypointId: item.id };
          form.close();
        });
        form.label(formatWaypointMeta(item, isSearching));
      }
    }
  }
  addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
    state2.action = { type: "page", page: nextPage };
  });
  form.divider();
  if (isEditor && !isSearching) {
    addTwoButtonRow(
      form,
      "+ Waypoint",
      () => {
        state2.action = { type: "createWaypoint" };
      },
      "+ Folder",
      () => {
        state2.action = { type: "createFolder" };
      }
    );
    if (uiState.currentFolderId !== null) {
      form.button("Manage Folder", () => {
        state2.action = { type: "manageFolder" };
        form.close();
      });
    }
  }
  const searchObs = new ObservableString6(uiState.searchQuery, { clientWritable: true });
  form.textField("Search (all folders)", searchObs);
  if (isSearching) {
    addTwoButtonRow(
      form,
      "Search",
      () => {
        state2.action = { type: "search", query: searchObs.getData() };
      },
      "Clear",
      () => {
        state2.action = { type: "clearSearch" };
      }
    );
  } else {
    form.button("Search", () => {
      state2.action = { type: "search", query: searchObs.getData() };
      form.close();
    });
  }
  if (quickTpObs) {
    form.toggle("Quick TP", quickTpObs);
  }
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "Waypoint", () => {
    if (quickTpObs && quickTpListener) {
      quickTpObs.unsubscribe(quickTpListener);
    }
  });
  if (closedReason === void 0) return void 0;
  return state2.action;
};

// src/modules/Waypoint/form.ts
var waypointForm = async (player, initialFolderId = null, mode = "browse") => {
  if (!player.isValid) return;
  if (mode === "editor" && !WaypointManager.isAdmin(player)) {
    player.sendMessage(
      messageBuilder("Admin permission is required for editor mode.", "Waypoint")
    );
    return;
  }
  const uiState = {
    currentFolderId: initialFolderId,
    searchQuery: "",
    page: 0
  };
  while (player.isValid) {
    const playerIsAdmin = WaypointManager.isAdmin(player);
    if (mode === "editor" && !playerIsAdmin) {
      player.sendMessage(
        messageBuilder("Admin permission is required for editor mode.", "Waypoint")
      );
      return;
    }
    const action = await showExplorerForm(player, uiState, playerIsAdmin, mode);
    if (!action || !player.isValid) return;
    if (action.type === "search") {
      uiState.searchQuery = action.query.trim();
      uiState.page = 0;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "clearSearch") {
      uiState.searchQuery = "";
      uiState.page = 0;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "page") {
      uiState.page = action.page;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "parentFolder") {
      const current = uiState.currentFolderId !== null ? WaypointManager.getNode(uiState.currentFolderId) : void 0;
      uiState.currentFolderId = current?.parentId ?? null;
      uiState.page = 0;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "openFolder") {
      uiState.currentFolderId = action.folderId;
      uiState.searchQuery = "";
      uiState.page = 0;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "backPos") {
      const backRes = WaypointManager.teleportBack(player);
      if (backRes.ok) {
        const { dimensionId, location } = backRes.position;
        player.sendMessage(
          messageBuilder(
            `Returned to ${formatDimensionShort(dimensionId)} (${Math.round(location.x)}, ${Math.round(location.y)}, ${Math.round(location.z)}).`,
            "Waypoint"
          )
        );
      } else {
        player.sendMessage(messageBuilder(backRes.error, "Waypoint"));
      }
      return;
    }
    if (action.type === "openWaypoint") {
      if (mode === "browse" && WaypointStorage.getQuickTp(player)) {
        const tpRes = WaypointManager.teleportToWaypoint(player, action.waypointId);
        if (tpRes.ok) {
          player.sendMessage(
            messageBuilder(`Teleported to "${WaypointManager.getPath(tpRes.waypoint.id)}".`, "Waypoint")
          );
        } else {
          player.sendMessage(messageBuilder(tpRes.error, "Waypoint"));
        }
        return;
      }
      if (!await waitNextFormTick(player)) return;
      let stayInDetail = true;
      while (stayInDetail && player.isValid) {
        const currentIsAdmin = WaypointManager.isAdmin(player);
        const allowEdit = mode === "editor" && currentIsAdmin;
        const detailAction = await showWaypointDetailForm(
          player,
          action.waypointId,
          currentIsAdmin,
          allowEdit
        );
        if (detailAction === "exit" || !player.isValid) return;
        if (detailAction === "back") {
          stayInDetail = false;
          if (!await waitNextFormTick(player)) return;
          break;
        }
        if (detailAction === "teleport") {
          const tpRes = WaypointManager.teleportToWaypoint(player, action.waypointId);
          if (tpRes.ok) {
            player.sendMessage(
              messageBuilder(
                `Teleported to "${WaypointManager.getPath(tpRes.waypoint.id)}".`,
                "Waypoint"
              )
            );
          } else {
            player.sendMessage(messageBuilder(tpRes.error, "Waypoint"));
          }
          return;
        }
        if (detailAction === "toggleFavorite") {
          const favRes = WaypointManager.toggleFavorite(player, action.waypointId);
          if (favRes.ok) {
            player.sendMessage(
              messageBuilder(
                favRes.isFavorite ? "Added to favorites." : "Removed from favorites.",
                "Waypoint"
              )
            );
          } else {
            player.sendMessage(messageBuilder(favRes.error, "Waypoint"));
          }
          if (!await waitNextFormTick(player)) return;
          continue;
        }
        if (!allowEdit) {
          stayInDetail = false;
          break;
        }
        if (detailAction === "edit") {
          const wp = WaypointManager.getNode(action.waypointId);
          if (!wp || wp.type !== "waypoint") break;
          if (!await waitNextFormTick(player)) return;
          const editRes = await showWaypointEditorForm(player, wp.parentId, wp);
          if (editRes === "exit" || !player.isValid) return;
          if (!await waitNextFormTick(player)) return;
          continue;
        }
        if (detailAction === "move") {
          if (!await waitNextFormTick(player)) return;
          const moveRes = await showMoveNodeForm(player, action.waypointId);
          if (moveRes === "exit" || !player.isValid) return;
          if (!await waitNextFormTick(player)) return;
          continue;
        }
        if (detailAction === "delete") {
          const wp = WaypointManager.getNode(action.waypointId);
          if (!wp || wp.type !== "waypoint") break;
          if (!await waitNextFormTick(player)) return;
          const confirmed = await confirmDeleteNode(player, wp);
          if (confirmed && player.isValid) {
            const delRes = WaypointManager.deleteNodeRecursive(wp.id);
            if (delRes.ok) {
              player.sendMessage(messageBuilder(`Deleted waypoint "${wp.name}".`, "Waypoint"));
            } else {
              player.sendMessage(messageBuilder(delRes.error, "Waypoint"));
            }
            stayInDetail = false;
          }
          if (!await waitNextFormTick(player)) return;
        }
      }
      continue;
    }
    if (mode !== "editor" || !playerIsAdmin) {
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "createWaypoint") {
      if (!await waitNextFormTick(player)) return;
      const res = await showWaypointEditorForm(player, uiState.currentFolderId);
      if (res === "exit" || !player.isValid) return;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "createFolder") {
      if (!await waitNextFormTick(player)) return;
      const res = await showFolderEditorForm(player, uiState.currentFolderId);
      if (res === "exit" || !player.isValid) return;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (action.type === "manageFolder" && uiState.currentFolderId !== null) {
      const folderId = uiState.currentFolderId;
      if (!await waitNextFormTick(player)) return;
      const manageAction = await showFolderManageForm(player, folderId);
      if (manageAction === "exit" || !player.isValid) return;
      if (manageAction === "back") {
        if (!await waitNextFormTick(player)) return;
        continue;
      }
      if (manageAction === "edit") {
        const folder = WaypointManager.getNode(folderId);
        if (folder && folder.type === "folder") {
          if (!await waitNextFormTick(player)) return;
          const editRes = await showFolderEditorForm(player, folder.parentId, folder);
          if (editRes === "exit" || !player.isValid) return;
        }
        if (!await waitNextFormTick(player)) return;
        continue;
      }
      if (manageAction === "move") {
        if (!await waitNextFormTick(player)) return;
        const moveRes = await showMoveNodeForm(player, folderId);
        if (moveRes === "exit" || !player.isValid) return;
        if (!await waitNextFormTick(player)) return;
        continue;
      }
      if (manageAction === "delete") {
        const folder = WaypointManager.getNode(folderId);
        if (folder && folder.type === "folder") {
          const parentId = folder.parentId;
          if (!await waitNextFormTick(player)) return;
          const confirmed = await confirmDeleteNode(player, folder);
          if (confirmed && player.isValid) {
            const delRes = WaypointManager.deleteNodeRecursive(folder.id);
            if (delRes.ok) {
              player.sendMessage(
                messageBuilder(
                  `Deleted folder "${folder.name}" (${delRes.deletedFolders} folder(s), ${delRes.deletedWaypoints} waypoint(s)).`,
                  "Waypoint"
                )
              );
              uiState.currentFolderId = parentId;
              uiState.page = 0;
            } else {
              player.sendMessage(messageBuilder(delRes.error, "Waypoint"));
            }
          }
        }
        if (!await waitNextFormTick(player)) return;
      }
    }
  }
};
registerManifestMainForm("Waypoint.browse", (player) => waypointForm(player, null, "browse"));
registerManifestMainForm("Waypoint.editor", (player) => waypointForm(player, null, "editor"));

// src/modules/Waypoint/commands.ts
var waypointCommand = new CustomCommandBuilder().setName("waypoint").setDescription("Manage global waypoints and folders").setPermissionLevel(CommandPermissionLevel16.Any).enum("waypointaction", ["form", "editor", "tp", "back", "add", "mkdir", "list", "tree", "rm"], true).string("path", true).enum("waypointperm", ["any", "admin"], true).handler((origin, rawAction, rawPath, rawPerm) => {
  if (!(origin.sourceEntity instanceof Player19)) {
    return CustomCommandBuilder.failure("This command can only be executed by a player.");
  }
  const player = origin.sourceEntity;
  const playerIsAdmin = WaypointManager.isAdmin(player);
  const action = typeof rawAction === "string" ? rawAction : "form";
  const pathArg = typeof rawPath === "string" ? rawPath : "";
  const permission = rawPerm === "admin" ? "admin" : "any";
  if (action === "form") {
    system22.run(() => {
      if (!player.isValid) return;
      let initialFolderId = null;
      if (pathArg.trim().length > 0) {
        const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
        if (resolved.ok && resolved.node?.type === "folder") {
          initialFolderId = resolved.node.id;
        }
      }
      void waypointForm(player, initialFolderId, "browse");
    });
    return CustomCommandBuilder.success();
  }
  if (action === "editor") {
    if (!playerIsAdmin) {
      return CustomCommandBuilder.failure("Admin permission is required for this action.");
    }
    system22.run(() => {
      if (!player.isValid) return;
      let initialFolderId = null;
      if (pathArg.trim().length > 0) {
        const resolved = WaypointManager.resolvePath(pathArg, true);
        if (resolved.ok && resolved.node?.type === "folder") {
          initialFolderId = resolved.node.id;
        }
      }
      void waypointForm(player, initialFolderId, "editor");
    });
    return CustomCommandBuilder.success();
  }
  if (action === "list") {
    system22.run(() => {
      if (!player.isValid) return;
      const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
      if (!resolved.ok) {
        player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
        return;
      }
      if (resolved.node !== null && resolved.node.type !== "folder") {
        player.sendMessage(messageBuilder("Specified path is not a folder.", "Waypoint"));
        return;
      }
      const folderId = resolved.node?.id ?? null;
      const { folders, waypoints } = WaypointManager.listChildren(folderId, playerIsAdmin);
      const lines = [`Path: ${WaypointManager.getPath(folderId)} (${folders.length} dir, ${waypoints.length} wp)`];
      const items = [
        ...folders.map(
          (f) => `  [DIR] ${f.name} (${WaypointManager.countVisibleChildren(f.id, playerIsAdmin)})${f.permission === "admin" ? " [ADMIN]" : ""}`
        ),
        ...waypoints.map(
          (w) => `  [WP] ${w.name} (${formatDimensionShort(w.dimensionId)} ${Math.round(w.location.x)}, ${Math.round(w.location.y)}, ${Math.round(w.location.z)})${w.permission === "admin" ? " [ADMIN]" : ""}`
        )
      ];
      if (items.length === 0) {
        lines.push("  (empty)");
      } else {
        const shown = items.slice(0, CHAT_PAGE_SIZE2);
        lines.push(...shown);
        if (items.length > CHAT_PAGE_SIZE2) {
          lines.push(`  ...and ${items.length - CHAT_PAGE_SIZE2} more (use /waypoint form to browse)`);
        }
      }
      player.sendMessage(messageBuilder(lines.join("\n"), "Waypoint"));
    });
    return CustomCommandBuilder.success();
  }
  if (action === "tree") {
    system22.run(() => {
      if (!player.isValid) return;
      const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
      if (!resolved.ok) {
        player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
        return;
      }
      if (resolved.node !== null && resolved.node.type !== "folder") {
        player.sendMessage(messageBuilder("Specified path is not a folder.", "Waypoint"));
        return;
      }
      const lines = WaypointManager.buildTreeLines(resolved.node?.id ?? null, playerIsAdmin);
      player.sendMessage(messageBuilder(lines.join("\n"), "Waypoint"));
    });
    return CustomCommandBuilder.success();
  }
  if (action === "back") {
    system22.run(() => {
      if (!player.isValid) return;
      const backRes = WaypointManager.teleportBack(player);
      if (backRes.ok) {
        const { dimensionId, location } = backRes.position;
        player.sendMessage(
          messageBuilder(
            `Returned to ${formatDimensionShort(dimensionId)} (${Math.round(location.x)}, ${Math.round(location.y)}, ${Math.round(location.z)}).`,
            "Waypoint"
          )
        );
      } else {
        player.sendMessage(messageBuilder(backRes.error, "Waypoint"));
      }
    });
    return CustomCommandBuilder.success();
  }
  if (action === "tp") {
    if (!pathArg.trim()) {
      return CustomCommandBuilder.failure("Path is required for tp.");
    }
    system22.run(() => {
      if (!player.isValid) return;
      const resolved = WaypointManager.resolvePath(pathArg, playerIsAdmin);
      if (!resolved.ok) {
        player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
        return;
      }
      if (!resolved.node || resolved.node.type !== "waypoint") {
        player.sendMessage(messageBuilder("Specified path is not a waypoint.", "Waypoint"));
        return;
      }
      const tpRes = WaypointManager.teleportToWaypoint(player, resolved.node.id);
      if (tpRes.ok) {
        player.sendMessage(
          messageBuilder(`Teleported to "${WaypointManager.getPath(tpRes.waypoint.id)}".`, "Waypoint")
        );
      } else {
        player.sendMessage(messageBuilder(tpRes.error, "Waypoint"));
      }
    });
    return CustomCommandBuilder.success();
  }
  if (!playerIsAdmin) {
    return CustomCommandBuilder.failure("Admin permission is required for this action.");
  }
  if (action === "add") {
    const parsed = WaypointManager.parsePathSegments(pathArg);
    if (!parsed.ok) return CustomCommandBuilder.failure(parsed.error);
    if (parsed.segments.length === 0) {
      return CustomCommandBuilder.failure("Waypoint path is required for add.");
    }
    const leafName = parsed.segments[parsed.segments.length - 1];
    const folderSegments = parsed.segments.slice(0, -1);
    system22.run(() => {
      if (!player.isValid) return;
      const ensureRes = WaypointManager.ensureFolderPath(folderSegments, "any", player.name);
      if (!ensureRes.ok) {
        player.sendMessage(messageBuilder(ensureRes.error, "Waypoint"));
        return;
      }
      const createRes = WaypointManager.createWaypoint(
        ensureRes.folderId,
        leafName,
        player.dimension.id,
        player.location,
        player.getRotation(),
        "",
        permission,
        player.name
      );
      if (createRes.ok) {
        player.sendMessage(
          messageBuilder(
            `Created waypoint "${WaypointManager.getPath(createRes.node.id)}" [${permission}].`,
            "Waypoint"
          )
        );
      } else {
        player.sendMessage(messageBuilder(createRes.error, "Waypoint"));
      }
    });
    return CustomCommandBuilder.success();
  }
  if (action === "mkdir") {
    const parsed = WaypointManager.parsePathSegments(pathArg);
    if (!parsed.ok) return CustomCommandBuilder.failure(parsed.error);
    if (parsed.segments.length === 0) {
      return CustomCommandBuilder.failure("Folder path is required for mkdir.");
    }
    system22.run(() => {
      if (!player.isValid) return;
      const ensureRes = WaypointManager.ensureFolderPath(parsed.segments, permission, player.name);
      if (!ensureRes.ok) {
        player.sendMessage(messageBuilder(ensureRes.error, "Waypoint"));
        return;
      }
      const fullPath = WaypointManager.getPath(ensureRes.folderId);
      if (ensureRes.createdCount === 0) {
        player.sendMessage(messageBuilder(`Folder "${fullPath}" already exists.`, "Waypoint"));
      } else {
        player.sendMessage(
          messageBuilder(`Created folder "${fullPath}" [${permission}].`, "Waypoint")
        );
      }
    });
    return CustomCommandBuilder.success();
  }
  if (action === "rm") {
    if (!pathArg.trim()) {
      return CustomCommandBuilder.failure("Path is required for rm.");
    }
    system22.run(() => {
      if (!player.isValid) return;
      const resolved = WaypointManager.resolvePath(pathArg, true);
      if (!resolved.ok) {
        player.sendMessage(messageBuilder(resolved.error, "Waypoint"));
        return;
      }
      if (!resolved.node) {
        player.sendMessage(messageBuilder("Cannot delete the root folder.", "Waypoint"));
        return;
      }
      const fullPath = WaypointManager.getPath(resolved.node.id);
      const delRes = WaypointManager.deleteNodeRecursive(resolved.node.id);
      if (delRes.ok) {
        player.sendMessage(
          messageBuilder(
            `Deleted "${fullPath}" (${delRes.deletedFolders} folder(s), ${delRes.deletedWaypoints} waypoint(s)).`,
            "Waypoint"
          )
        );
      } else {
        player.sendMessage(messageBuilder(delRes.error, "Waypoint"));
      }
    });
    return CustomCommandBuilder.success();
  }
  return CustomCommandBuilder.failure(`Unknown action: ${action}`);
});
CustomCommandManager.register(waypointCommand);

// src/modules/InfoBar/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel17, Player as Player20, system as system23 } from "@minecraft/server";

// src/modules/InfoBar/form.ts
import { CustomForm as CustomForm16, ObservableBoolean as ObservableBoolean9 } from "@minecraft/server-ui";

// src/modules/InfoBar/config.ts
var INFOBAR_CONFIG_KEY = "INFOBAR_CONFIG";
var INFOBAR_UPDATE_INTERVAL_TICKS = 4;
var TARGET_BLOCK_MAX_DISTANCE = 8;
var DEFAULT_INFOBAR_SETTINGS = {
  enabled: false,
  coords: true,
  facing: true,
  chunk: false,
  heldItem: false,
  tps: true,
  time: true,
  targetBlock: false,
  preciseCoords: false,
  fullItemId: false
};
var CONFLICTING_ACTIONBAR_ITEMS = /* @__PURE__ */ new Set([
  "minecraft:wooden_axe",
  "mc:debug_stick"
]);

// src/modules/InfoBar/storage.ts
function sanitizeSettings2(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_INFOBAR_SETTINGS };
  }
  const obj = raw;
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_INFOBAR_SETTINGS.enabled,
    coords: typeof obj.coords === "boolean" ? obj.coords : DEFAULT_INFOBAR_SETTINGS.coords,
    facing: typeof obj.facing === "boolean" ? obj.facing : DEFAULT_INFOBAR_SETTINGS.facing,
    chunk: typeof obj.chunk === "boolean" ? obj.chunk : DEFAULT_INFOBAR_SETTINGS.chunk,
    heldItem: typeof obj.heldItem === "boolean" ? obj.heldItem : DEFAULT_INFOBAR_SETTINGS.heldItem,
    tps: typeof obj.tps === "boolean" ? obj.tps : DEFAULT_INFOBAR_SETTINGS.tps,
    time: typeof obj.time === "boolean" ? obj.time : DEFAULT_INFOBAR_SETTINGS.time,
    targetBlock: typeof obj.targetBlock === "boolean" ? obj.targetBlock : DEFAULT_INFOBAR_SETTINGS.targetBlock,
    preciseCoords: typeof obj.preciseCoords === "boolean" ? obj.preciseCoords : DEFAULT_INFOBAR_SETTINGS.preciseCoords,
    fullItemId: typeof obj.fullItemId === "boolean" ? obj.fullItemId : DEFAULT_INFOBAR_SETTINGS.fullItemId
  };
}
var infoBarStore = new CachedPlayerJsonStore(INFOBAR_CONFIG_KEY, sanitizeSettings2);
var InfoBarStorage = {
  get(player) {
    return infoBarStore.get(player);
  },
  set(player, settings) {
    infoBarStore.set(player, settings);
  }
};

// src/modules/InfoBar/form.ts
var infoBarForm = async (player) => {
  if (!player.isValid) return;
  const current = InfoBarStorage.get(player);
  const enabledObs = new ObservableBoolean9(current.enabled, { clientWritable: true });
  const coordsObs = new ObservableBoolean9(current.coords, { clientWritable: true });
  const facingObs = new ObservableBoolean9(current.facing, { clientWritable: true });
  const chunkObs = new ObservableBoolean9(current.chunk, { clientWritable: true });
  const heldItemObs = new ObservableBoolean9(current.heldItem, { clientWritable: true });
  const tpsObs = new ObservableBoolean9(current.tps, { clientWritable: true });
  const timeObs = new ObservableBoolean9(current.time, { clientWritable: true });
  const targetBlockObs = new ObservableBoolean9(current.targetBlock, { clientWritable: true });
  const preciseCoordsObs = new ObservableBoolean9(current.preciseCoords, {
    clientWritable: true
  });
  const fullItemIdObs = new ObservableBoolean9(current.fullItemId, {
    clientWritable: true
  });
  const detailedAllObs = new ObservableBoolean9(
    current.preciseCoords && current.fullItemId,
    { clientWritable: true }
  );
  let syncing = false;
  const detailedAllListener = detailedAllObs.subscribe((all) => {
    if (syncing) return;
    syncing = true;
    preciseCoordsObs.setData(all);
    fullItemIdObs.setData(all);
    syncing = false;
  });
  const preciseListener = preciseCoordsObs.subscribe(() => {
    if (syncing) return;
    syncing = true;
    detailedAllObs.setData(preciseCoordsObs.getData() && fullItemIdObs.getData());
    syncing = false;
  });
  const fullIdListener = fullItemIdObs.subscribe(() => {
    if (syncing) return;
    syncing = true;
    detailedAllObs.setData(preciseCoordsObs.getData() && fullItemIdObs.getData());
    syncing = false;
  });
  const form = new CustomForm16(player, "Info Bar");
  const state2 = { action: void 0 };
  form.toggle("Enabled", enabledObs);
  form.divider();
  form.toggle("Coordinates", coordsObs);
  form.toggle("Chunk", chunkObs);
  form.toggle("Facing", facingObs);
  form.toggle("Held Item", heldItemObs);
  form.toggle("TPS", tpsObs);
  form.toggle("Time (JST)", timeObs);
  form.toggle("Target Block", targetBlockObs);
  form.divider();
  form.header("Detail Mode");
  form.toggle("Detailed Mode (All)", detailedAllObs);
  form.toggle("Precise Coords & Facing", preciseCoordsObs);
  form.toggle("Full Item / Block ID", fullItemIdObs);
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Cancel",
    () => {
      state2.action = "cancel";
    }
  );
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "InfoBar", () => {
    detailedAllObs.unsubscribe(detailedAllListener);
    preciseCoordsObs.unsubscribe(preciseListener);
    fullItemIdObs.unsubscribe(fullIdListener);
  });
  if (closedReason === void 0 || state2.action !== "save") return;
  const next = {
    enabled: enabledObs.getData(),
    coords: coordsObs.getData(),
    facing: facingObs.getData(),
    chunk: chunkObs.getData(),
    heldItem: heldItemObs.getData(),
    tps: tpsObs.getData(),
    time: timeObs.getData(),
    targetBlock: targetBlockObs.getData(),
    preciseCoords: preciseCoordsObs.getData(),
    fullItemId: fullItemIdObs.getData()
  };
  InfoBarStorage.set(player, next);
  player.sendMessage(
    messageBuilder(`Info bar ${next.enabled ? "enabled" : "disabled"}.`, "InfoBar")
  );
};
registerManifestMainForm("InfoBar.main", infoBarForm);

// src/modules/InfoBar/commands.ts
var infoBarCommand = new CustomCommandBuilder().setName("infobar").setDescription("Configure action bar info display").setPermissionLevel(CommandPermissionLevel17.Any).enum("infobaraction", ["form", "toggle"], true).handler((origin, rawAction) => {
  if (!(origin.sourceEntity instanceof Player20)) {
    return CustomCommandBuilder.failure("This command can only be executed by a player.");
  }
  const player = origin.sourceEntity;
  const action = typeof rawAction === "string" ? rawAction : "form";
  if (action === "toggle") {
    system23.run(() => {
      if (!player.isValid) return;
      const current = InfoBarStorage.get(player);
      const nextEnabled = !current.enabled;
      InfoBarStorage.set(player, { ...current, enabled: nextEnabled });
      player.sendMessage(
        messageBuilder(`Info bar ${nextEnabled ? "enabled" : "disabled"}.`, "InfoBar")
      );
    });
    return CustomCommandBuilder.success();
  }
  system23.run(() => {
    if (!player.isValid) return;
    void infoBarForm(player);
  });
  return CustomCommandBuilder.success();
});
CustomCommandManager.register(infoBarCommand);

// src/modules/InfoBar/loop.ts
import { EntityComponentTypes as EntityComponentTypes4, EquipmentSlot as EquipmentSlot3, system as system25 } from "@minecraft/server";

// node_modules/@hosikuzu/shared/src/core/ActionBarManager/main.ts
import { EntityComponentTypes as EntityComponentTypes3, EquipmentSlot as EquipmentSlot2, system as system24, world as world15 } from "@minecraft/server";
var defaultSink = (player, text) => {
  try {
    player.onScreenDisplay.setActionBar(text);
  } catch {
  }
};
var providers = /* @__PURE__ */ new Map();
var transientMessages = createPlayerStore();
var renderedPlayers = createPlayerStore();
var muteItems = /* @__PURE__ */ new Set();
var updateIntervalTicks = 4;
var maxLines = 4;
var sink = defaultSink;
function isMutedByHeldItem(player) {
  if (muteItems.size === 0) return false;
  try {
    const held = player.getComponent(EntityComponentTypes3.Equippable)?.getEquipment(EquipmentSlot2.Mainhand);
    return Boolean(held && muteItems.has(held.typeId));
  } catch {
    return false;
  }
}
function renderForPlayer(player, currentTick) {
  if (isMutedByHeldItem(player)) {
    renderedPlayers.delete(player);
    return;
  }
  const items = [];
  let order = 0;
  for (const provider of providers.values()) {
    let text;
    try {
      text = provider.getText(player);
    } catch (err) {
      console.error(`[ActionBarManager] Provider "${provider.id}" failed:`, err);
      continue;
    }
    if (text && text.length > 0) {
      items.push({
        text,
        priority: provider.priority,
        exclusive: provider.exclusive === true,
        order: order++
      });
    }
  }
  const transientMap = transientMessages.get(player);
  if (transientMap) {
    for (const [id, entry] of transientMap) {
      if (currentTick >= entry.expiresAtTick) {
        transientMap.delete(id);
        continue;
      }
      if (entry.text.length > 0) {
        items.push({
          text: entry.text,
          priority: entry.priority,
          exclusive: entry.exclusive,
          order: order++
        });
      }
    }
    if (transientMap.size === 0) {
      transientMessages.delete(player);
    }
  }
  if (items.length === 0) {
    if (renderedPlayers.has(player)) {
      sink(player, "");
      renderedPlayers.delete(player);
    }
    return;
  }
  items.sort((a, b) => b.priority - a.priority || a.order - b.order);
  const output = items[0].exclusive ? items[0].text : items.slice(0, maxLines).map((item) => item.text).join("\n");
  sink(player, output);
  renderedPlayers.set(player, true);
}
var renderTick = () => {
  const currentTick = system24.currentTick;
  if (currentTick % updateIntervalTicks !== 0) return;
  if (providers.size === 0 && transientMessages.size === 0 && renderedPlayers.size === 0) {
    return;
  }
  for (const player of world15.getPlayers()) {
    if (!player.isValid) continue;
    renderForPlayer(player, currentTick);
  }
};
TaskScheduler.register(renderTick, 1);
var ActionBarManager = {
  registerProvider(provider) {
    providers.set(provider.id, provider);
    return () => {
      if (providers.get(provider.id) === provider) {
        providers.delete(provider.id);
      }
    };
  },
  unregisterProvider(id) {
    providers.delete(id);
  },
  push(player, options) {
    if (!player.isValid) return;
    const duration = Number.isFinite(options.durationTicks) ? Math.max(1, Math.floor(options.durationTicks)) : 40;
    const map = transientMessages.getOrCreate(
      player,
      () => /* @__PURE__ */ new Map()
    );
    map.set(options.id, {
      id: options.id,
      text: options.text,
      priority: options.priority,
      exclusive: options.exclusive === true,
      expiresAtTick: system24.currentTick + duration
    });
  },
  pushAll(options) {
    for (const player of world15.getPlayers()) {
      if (!player.isValid) continue;
      ActionBarManager.push(player, options);
    }
  },
  clear(player, id) {
    if (id === void 0) {
      transientMessages.delete(player);
      return;
    }
    const map = transientMessages.get(player);
    if (!map) return;
    map.delete(id);
    if (map.size === 0) {
      transientMessages.delete(player);
    }
  },
  addMuteItem(itemId) {
    muteItems.add(itemId);
  },
  removeMuteItem(itemId) {
    muteItems.delete(itemId);
  },
  setMuteItems(itemIds) {
    muteItems.clear();
    for (const id of itemIds) {
      muteItems.add(id);
    }
  },
  setUpdateInterval(ticks) {
    if (!Number.isFinite(ticks)) return;
    updateIntervalTicks = Math.max(1, Math.floor(ticks));
  },
  setMaxLines(lines) {
    if (!Number.isFinite(lines)) return;
    maxLines = Math.max(1, Math.floor(lines));
  },
  setSink(customSink) {
    sink = customSink;
  },
  resetSink() {
    sink = defaultSink;
  }
};

// src/modules/InfoBar/loop.ts
var COMPASS_LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
var CHUNK_SIZE = 16;
function getCardinalFromView(dx, dz) {
  const angle = Math.atan2(dx, -dz);
  const normalized = (angle * 180 / Math.PI + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_LABELS[index];
}
function stripMinecraftPrefix(id) {
  return id.startsWith("minecraft:") ? id.slice("minecraft:".length) : id;
}
function formatTps(tps) {
  const color = tps >= 18 ? "\xA7a" : tps >= 15 ? "\xA7e" : "\xA7c";
  return `TPS ${color}${tps.toFixed(1)}\xA7r`;
}
var cachedTick = -1;
var cachedTps = 20;
var cachedTime = "";
function refreshTickCache() {
  const tick = system25.currentTick;
  if (tick === cachedTick) return;
  cachedTick = tick;
  cachedTps = getTPS();
  cachedTime = getStandardFormattedTime();
}
function buildInfoBarText(player) {
  if (!player.isValid) return void 0;
  const settings = InfoBarStorage.get(player);
  if (!settings.enabled) return void 0;
  refreshTickCache();
  const heldItem = player.getComponent(EntityComponentTypes4.Equippable)?.getEquipment(EquipmentSlot3.Mainhand);
  const segments = [];
  if (settings.coords) {
    const { x, y, z } = player.location;
    if (settings.preciseCoords) {
      segments.push(`${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
    } else {
      segments.push(`${Math.floor(x)}, ${Math.floor(y)}, ${Math.floor(z)}`);
    }
  }
  if (settings.chunk) {
    const fx = Math.floor(player.location.x);
    const fz = Math.floor(player.location.z);
    const cx = Math.floor(fx / CHUNK_SIZE);
    const cz = Math.floor(fz / CHUNK_SIZE);
    const lx = (fx % CHUNK_SIZE + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = (fz % CHUNK_SIZE + CHUNK_SIZE) % CHUNK_SIZE;
    segments.push(`Chunk ${cx}, ${cz} (${lx}, ${lz})`);
  }
  if (settings.facing) {
    const dir = player.getViewDirection();
    const rot = player.getRotation();
    const cardinal = getCardinalFromView(dir.x, dir.z);
    if (settings.preciseCoords) {
      segments.push(`${cardinal} (${rot.y.toFixed(1)}/${rot.x.toFixed(1)})`);
    } else {
      segments.push(`${cardinal} (${Math.round(rot.y)}/${Math.round(rot.x)})`);
    }
  }
  if (settings.heldItem) {
    if (settings.fullItemId) {
      segments.push(heldItem ? heldItem.typeId : "minecraft:air");
    } else {
      segments.push(heldItem ? stripMinecraftPrefix(heldItem.typeId) : "air");
    }
  }
  if (settings.tps) {
    segments.push(formatTps(cachedTps));
  }
  if (settings.time) {
    segments.push(cachedTime);
  }
  if (settings.targetBlock) {
    try {
      const hit = player.getBlockFromViewDirection({
        maxDistance: TARGET_BLOCK_MAX_DISTANCE
      });
      if (hit?.block) {
        segments.push(
          settings.fullItemId ? hit.block.typeId : stripMinecraftPrefix(hit.block.typeId)
        );
      }
    } catch {
    }
  }
  if (segments.length === 0) return void 0;
  return segments.join(" \xA78| \xA7r");
}
for (const itemId of CONFLICTING_ACTIONBAR_ITEMS) {
  ActionBarManager.addMuteItem(itemId);
}
ActionBarManager.setUpdateInterval(INFOBAR_UPDATE_INTERVAL_TICKS);
ActionBarManager.registerProvider({
  id: "infobar",
  priority: 10,
  getText: buildInfoBarText
});

// src/modules/WorldBorder/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel18 } from "@minecraft/server";

// src/modules/WorldBorder/form.ts
import {
  CustomForm as CustomForm17,
  ObservableBoolean as ObservableBoolean10,
  ObservableNumber as ObservableNumber10,
  ObservableString as ObservableString7
} from "@minecraft/server-ui";

// src/modules/WorldBorder/config.ts
var WORLD_BORDER_CONFIG_KEY = "WORLD_BORDER_CONFIG";
var WORLD_BORDER_CHECK_INTERVAL_TICKS = 4;
var MIN_RADIUS = 10;
var MAX_RADIUS = 1e6;
var MIN_HARD_MARGIN = 5;
var MAX_HARD_MARGIN = 500;
var DEFAULT_WORLD_BORDER_SETTINGS = {
  enabled: false,
  shape: "circle",
  centerX: 0,
  centerZ: 0,
  radius: 1e3,
  hardMargin: 20,
  exemptAdmins: true
};

// src/modules/WorldBorder/storage.ts
function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function sanitizeSettings3(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_WORLD_BORDER_SETTINGS };
  }
  const obj = raw;
  const shape = obj.shape === "square" ? "square" : "circle";
  const centerX = typeof obj.centerX === "number" && Number.isFinite(obj.centerX) ? obj.centerX : DEFAULT_WORLD_BORDER_SETTINGS.centerX;
  const centerZ = typeof obj.centerZ === "number" && Number.isFinite(obj.centerZ) ? obj.centerZ : DEFAULT_WORLD_BORDER_SETTINGS.centerZ;
  const radius = typeof obj.radius === "number" && Number.isFinite(obj.radius) ? clampNumber(obj.radius, MIN_RADIUS, MAX_RADIUS) : DEFAULT_WORLD_BORDER_SETTINGS.radius;
  const hardMargin = typeof obj.hardMargin === "number" && Number.isFinite(obj.hardMargin) ? clampNumber(obj.hardMargin, MIN_HARD_MARGIN, MAX_HARD_MARGIN) : DEFAULT_WORLD_BORDER_SETTINGS.hardMargin;
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_WORLD_BORDER_SETTINGS.enabled,
    shape,
    centerX,
    centerZ,
    radius,
    hardMargin,
    exemptAdmins: typeof obj.exemptAdmins === "boolean" ? obj.exemptAdmins : DEFAULT_WORLD_BORDER_SETTINGS.exemptAdmins
  };
}
var worldBorderStore = new CachedWorldJsonStore(WORLD_BORDER_CONFIG_KEY, sanitizeSettings3);
var WorldBorderStorage = {
  get() {
    return worldBorderStore.get();
  },
  set(settings) {
    return worldBorderStore.set(settings);
  },
  reset() {
    return worldBorderStore.reset();
  }
};

// src/modules/WorldBorder/form.ts
var SHAPE_VALUES = ["circle", "square"];
var SHAPE_ITEMS = [
  { label: "Circle", value: 0 },
  { label: "Square", value: 1 }
];
var worldBorderForm = async (player) => {
  if (!player.isValid) return;
  const current = WorldBorderStorage.get();
  const enabledObs = new ObservableBoolean10(current.enabled, { clientWritable: true });
  const shapeObs = new ObservableNumber10(
    Math.max(0, SHAPE_VALUES.indexOf(current.shape)),
    { clientWritable: true }
  );
  const exemptAdminsObs = new ObservableBoolean10(current.exemptAdmins, {
    clientWritable: true
  });
  const centerXObs = new ObservableString7(String(current.centerX), {
    clientWritable: true
  });
  const centerZObs = new ObservableString7(String(current.centerZ), {
    clientWritable: true
  });
  const radiusObs = new ObservableString7(String(current.radius), {
    clientWritable: true
  });
  const hardMarginObs = new ObservableString7(String(current.hardMargin), {
    clientWritable: true
  });
  const form = new CustomForm17(player, "World Border");
  const state2 = { action: void 0 };
  form.header("Status");
  form.toggle("Enabled", enabledObs);
  form.dropdown("Shape", shapeObs, SHAPE_ITEMS);
  form.toggle("Exempt Admins", exemptAdminsObs);
  form.divider();
  form.header("Center");
  form.textField("Center X", centerXObs);
  form.textField("Center Z", centerZObs);
  form.button("Use Current Center", () => {
    if (!player.isValid) return;
    centerXObs.setData(String(Math.round(player.location.x)));
    centerZObs.setData(String(Math.round(player.location.z)));
  });
  form.divider();
  form.header("Bounds");
  form.textField(`Radius (${MIN_RADIUS}-${MAX_RADIUS})`, radiusObs);
  form.textField(
    `Teleport Margin (${MIN_HARD_MARGIN}-${MAX_HARD_MARGIN})`,
    hardMarginObs
  );
  form.label(
    indentLabel(
      "Players outside the radius are pushed back; beyond the margin they are teleported inside."
    )
  );
  addTwoButtonRow(
    form,
    "Save",
    () => {
      state2.action = "save";
    },
    "Reset",
    () => {
      state2.action = "reset";
    }
  );
  form.closeButton();
  const closedReason = await showCustomForm(player, form, "WorldBorder");
  if (closedReason === void 0) return;
  if (state2.action === "reset") {
    WorldBorderStorage.reset();
    player.sendMessage(
      messageBuilder("World border settings reset to defaults.", "WorldBorder")
    );
    return;
  }
  if (state2.action !== "save") return;
  const centerX = parseFiniteNumber(centerXObs.getData());
  const centerZ = parseFiniteNumber(centerZObs.getData());
  const radius = parseFiniteNumber(radiusObs.getData());
  const hardMargin = parseFiniteNumber(hardMarginObs.getData());
  if (centerX === void 0 || centerZ === void 0 || radius === void 0 || hardMargin === void 0) {
    player.sendMessage(
      messageBuilder("Invalid number input. Settings were not saved.", "WorldBorder")
    );
    return;
  }
  const shapeIndex = Math.round(shapeObs.getData());
  const shape = SHAPE_VALUES[shapeIndex] ?? "circle";
  const saved = WorldBorderStorage.set({
    enabled: enabledObs.getData(),
    shape,
    centerX,
    centerZ,
    radius,
    hardMargin,
    exemptAdmins: exemptAdminsObs.getData()
  });
  player.sendMessage(
    messageBuilder(
      `Saved (${saved.enabled ? "ON" : "OFF"}, ${saved.shape}, center ${saved.centerX},${saved.centerZ}, r=${saved.radius}, margin=${saved.hardMargin}).`,
      "WorldBorder"
    )
  );
};
registerManifestMainForm("WorldBorder.main", worldBorderForm);

// src/modules/WorldBorder/commands.ts
registerPlayerFormCommand({
  name: "worldborder",
  description: "Configure world border settings",
  permissionLevel: CommandPermissionLevel18.Admin,
  openForm: worldBorderForm
});

// src/modules/WorldBorder/loop.ts
import {
  EntityComponentTypes as EntityComponentTypes5,
  world as world16
} from "@minecraft/server";
function ejectPlayerFromMount(mount, player) {
  try {
    mount.getComponent(EntityComponentTypes5.Rideable)?.ejectRider(player);
  } catch {
  }
}
var checkWorldBorder = () => {
  const settings = WorldBorderStorage.get();
  if (!settings.enabled) return;
  const { shape, centerX, centerZ, radius, hardMargin, exemptAdmins } = settings;
  const safeRadius = Math.max(1, radius - 3);
  for (const player of world16.getPlayers()) {
    if (!player.isValid) continue;
    if (exemptAdmins && isAdmin(player)) {
      continue;
    }
    const loc = player.location;
    const dx = loc.x - centerX;
    const dz = loc.z - centerZ;
    let overshoot = 0;
    let inX = 0;
    let inZ = 0;
    let safeX = loc.x;
    let safeZ = loc.z;
    if (shape === "circle") {
      const dist = Math.hypot(dx, dz);
      overshoot = dist - radius;
      if (overshoot > 0 && dist > 0) {
        const nx = dx / dist;
        const nz = dz / dist;
        inX = -nx;
        inZ = -nz;
        safeX = centerX + nx * safeRadius;
        safeZ = centerZ + nz * safeRadius;
      }
    } else {
      const absX = Math.abs(dx);
      const absZ = Math.abs(dz);
      overshoot = Math.max(absX, absZ) - radius;
      if (overshoot > 0) {
        const dirX = absX > radius ? -Math.sign(dx) : 0;
        const dirZ = absZ > radius ? -Math.sign(dz) : 0;
        const len = Math.hypot(dirX, dirZ) || 1;
        inX = dirX / len;
        inZ = dirZ / len;
        safeX = centerX + Math.max(-safeRadius, Math.min(safeRadius, dx));
        safeZ = centerZ + Math.max(-safeRadius, Math.min(safeRadius, dz));
      }
    }
    if (overshoot <= 0) continue;
    const mount = player.getComponent(EntityComponentTypes5.Riding)?.entityRidingOn;
    if (overshoot > hardMargin) {
      const safeTarget = { x: safeX, y: loc.y, z: safeZ };
      const tpOptions = { dimension: player.dimension, checkForBlocks: true };
      if (mount && mount.isValid) {
        let mountMoved = false;
        if (mount.dimension.id === player.dimension.id) {
          try {
            mount.teleport(safeTarget, tpOptions);
            mountMoved = true;
          } catch {
            mountMoved = false;
          }
        }
        if (mountMoved) continue;
        ejectPlayerFromMount(mount, player);
      }
      try {
        player.teleport(safeTarget, tpOptions);
      } catch (err) {
        Logger.warn("[WorldBorder] Failed to teleport player inside border:", err);
      }
      continue;
    }
    try {
      player.onScreenDisplay.setTitle("\xA7cOutside World Border", {
        fadeInDuration: 0,
        stayDuration: 15,
        fadeOutDuration: 5
      });
    } catch {
    }
    if (mount && mount.isValid) {
      let pushed = false;
      try {
        mount.applyKnockback({ x: inX * 2.5, z: inZ * 2.5 }, 0.3);
        pushed = true;
      } catch {
      }
      if (!pushed) {
        try {
          mount.applyImpulse({ x: inX * 1.2, y: 0.15, z: inZ * 1.2 });
          pushed = true;
        } catch {
          pushed = false;
        }
      }
      if (pushed) continue;
      ejectPlayerFromMount(mount, player);
    }
    try {
      player.applyKnockback({ x: inX * 2.5, z: inZ * 2.5 }, 0.3);
    } catch {
    }
  }
};
TaskScheduler.register(checkWorldBorder, WORLD_BORDER_CHECK_INTERVAL_TICKS);

// src/modules/Moderation/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel20, Player as Player22, system as system26 } from "@minecraft/server";

// src/modules/Moderation/config.ts
var MODERATION_BAN_KEY = "MODERATION_BANS";
var MAX_REASON_LENGTH = 120;
var FORM_PAGE_SIZE3 = 10;
var DEFAULT_BAN_REASON = "Banned by admin";

// src/modules/Moderation/form.ts
import { CommandPermissionLevel as CommandPermissionLevel19, world as world18 } from "@minecraft/server";
import { CustomForm as CustomForm18, ObservableString as ObservableString8 } from "@minecraft/server-ui";

// src/modules/Moderation/manager.ts
import { world as world17 } from "@minecraft/server";

// src/modules/Moderation/storage.ts
function createEmptyStore2() {
  return { version: 1, entries: {} };
}
function sanitizeEntry(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return void 0;
  }
  const obj = raw;
  if (typeof obj.id !== "string" || obj.id.length === 0) return void 0;
  if (typeof obj.name !== "string" || obj.name.length === 0) return void 0;
  const reason = typeof obj.reason === "string" ? obj.reason.slice(0, MAX_REASON_LENGTH) : "";
  const bannedBy = typeof obj.bannedBy === "string" ? obj.bannedBy : "Unknown";
  const bannedAt = typeof obj.bannedAt === "number" && Number.isFinite(obj.bannedAt) ? obj.bannedAt : 0;
  const matchType = obj.matchType === "name" ? "name" : "id";
  return {
    id: obj.id,
    matchType,
    name: obj.name,
    reason,
    bannedBy,
    bannedAt
  };
}
function sanitizeStore(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return createEmptyStore2();
  }
  const obj = raw;
  if (typeof obj.entries !== "object" || obj.entries === null || Array.isArray(obj.entries)) {
    return createEmptyStore2();
  }
  const entries = {};
  for (const [key, value] of Object.entries(obj.entries)) {
    const entry = sanitizeEntry(value);
    if (entry && entry.id === key) {
      entries[key] = entry;
    }
  }
  return { version: 1, entries };
}
var banStore = new CachedWorldJsonStore(MODERATION_BAN_KEY, sanitizeStore, {
  chunked: true
});
var ModerationStorage = {
  load() {
    return banStore.get();
  },
  save(data) {
    banStore.set(data);
  }
};

// src/modules/Moderation/manager.ts
var MAX_PLAYER_NAME_LENGTH = 32;
function sanitizeKickArg(value) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]+/g, " ");
}
function normalizeReason(raw) {
  const trimmed = raw.trim().replace(/[\r\n]+/g, " ");
  if (trimmed.length === 0) return DEFAULT_BAN_REASON;
  return trimmed.slice(0, MAX_REASON_LENGTH);
}
function nameBanKey(name) {
  return `name:${name.trim().toLowerCase()}`;
}
var ModerationManager = {
  isBanned(playerId) {
    return Object.prototype.hasOwnProperty.call(
      ModerationStorage.load().entries,
      playerId
    );
  },
  getBan(playerId) {
    const entries = ModerationStorage.load().entries;
    if (!Object.prototype.hasOwnProperty.call(entries, playerId)) return void 0;
    return entries[playerId];
  },
  findBanForPlayer(player) {
    const store = ModerationStorage.load();
    if (Object.prototype.hasOwnProperty.call(store.entries, player.id)) {
      return store.entries[player.id];
    }
    const nKey = nameBanKey(player.name);
    if (!Object.prototype.hasOwnProperty.call(store.entries, nKey)) {
      return void 0;
    }
    const nameEntry = store.entries[nKey];
    const upgraded = {
      id: player.id,
      matchType: "id",
      name: player.name,
      reason: nameEntry.reason,
      bannedBy: nameEntry.bannedBy,
      bannedAt: nameEntry.bannedAt
    };
    const nextEntries = { ...store.entries };
    delete nextEntries[nKey];
    nextEntries[player.id] = upgraded;
    ModerationStorage.save({ version: 1, entries: nextEntries });
    return upgraded;
  },
  listBans() {
    return Object.values(ModerationStorage.load().entries).sort(
      (a, b) => b.bannedAt - a.bannedAt
    );
  },
  kickPlayer(target, reason) {
    if (!target.isValid) return false;
    const safeName = sanitizeKickArg(target.name);
    const safeReason = sanitizeKickArg(normalizeReason(reason));
    try {
      const result = world17.getDimension("overworld").runCommand(`kick "${safeName}" ${safeReason}`);
      return result.successCount > 0;
    } catch (err) {
      Logger.warn(`[Moderation] Failed to kick "${target.name}":`, err);
      return false;
    }
  },
  banPlayer(target, reason, bannedBy) {
    if (!target.isValid) {
      return { ok: false, error: "Target player is no longer valid." };
    }
    if (isAdmin(target)) {
      return { ok: false, error: "Cannot ban an admin player." };
    }
    const store = ModerationStorage.load();
    const entry = {
      id: target.id,
      matchType: "id",
      name: target.name,
      reason: normalizeReason(reason),
      bannedBy,
      bannedAt: Date.now()
    };
    const nextEntries = { ...store.entries, [entry.id]: entry };
    const staleNameKey = nameBanKey(target.name);
    if (Object.prototype.hasOwnProperty.call(nextEntries, staleNameKey)) {
      delete nextEntries[staleNameKey];
    }
    ModerationStorage.save({ version: 1, entries: nextEntries });
    const kicked = this.kickPlayer(target, entry.reason);
    return { ok: true, entry, kicked, offline: false };
  },
  banByName(rawName, reason, bannedBy) {
    const trimmed = rawName.trim();
    if (trimmed.length === 0) {
      return { ok: false, error: "Player name is required." };
    }
    if (trimmed.length > MAX_PLAYER_NAME_LENGTH) {
      return {
        ok: false,
        error: `Player name must be ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`
      };
    }
    const lower = trimmed.toLowerCase();
    const online = world17.getPlayers().find((p) => p.isValid && p.name.toLowerCase() === lower);
    if (online) {
      return this.banPlayer(online, reason, bannedBy);
    }
    const key = nameBanKey(trimmed);
    const store = ModerationStorage.load();
    const entry = {
      id: key,
      matchType: "name",
      name: trimmed,
      reason: normalizeReason(reason),
      bannedBy,
      bannedAt: Date.now()
    };
    ModerationStorage.save({
      version: 1,
      entries: { ...store.entries, [key]: entry }
    });
    return { ok: true, entry, kicked: false, offline: true };
  },
  unbanById(playerId) {
    const store = ModerationStorage.load();
    if (!Object.prototype.hasOwnProperty.call(store.entries, playerId)) {
      return void 0;
    }
    const removed = store.entries[playerId];
    const nextEntries = { ...store.entries };
    delete nextEntries[playerId];
    ModerationStorage.save({ version: 1, entries: nextEntries });
    return removed;
  },
  unbanByNameOrId(query) {
    const trimmed = query.trim();
    if (trimmed.length === 0) return void 0;
    const store = ModerationStorage.load();
    if (Object.prototype.hasOwnProperty.call(store.entries, trimmed)) {
      return this.unbanById(trimmed);
    }
    const nKey = nameBanKey(trimmed);
    if (Object.prototype.hasOwnProperty.call(store.entries, nKey)) {
      return this.unbanById(nKey);
    }
    const lower = trimmed.toLowerCase();
    const match = Object.values(store.entries).find(
      (entry) => entry.name.toLowerCase() === lower
    );
    if (match) {
      return this.unbanById(match.id);
    }
    return void 0;
  }
};

// src/modules/Moderation/form.ts
var showBanReasonForm = async (admin, target) => {
  if (!admin.isValid) return void 0;
  const reasonObs = new ObservableString8(DEFAULT_BAN_REASON, {
    clientWritable: true
  });
  const form = new CustomForm18(admin, "Ban Player");
  const state2 = { confirmed: false };
  form.label(indentLabel(`Target: ${target.name}`));
  form.textField(`Reason (max ${MAX_REASON_LENGTH} chars)`, reasonObs);
  addTwoButtonRow(
    form,
    "Next",
    () => {
      state2.confirmed = true;
    },
    "Cancel",
    () => {
      state2.confirmed = false;
    }
  );
  const closedReason = await showCustomForm(admin, form, "Moderation");
  if (closedReason === void 0 || !state2.confirmed) return void 0;
  return reasonObs.getData();
};
var showBanByNameForm = async (admin) => {
  if (!admin.isValid) return;
  const nameObs = new ObservableString8("", { clientWritable: true });
  const reasonObs = new ObservableString8(DEFAULT_BAN_REASON, {
    clientWritable: true
  });
  const form = new CustomForm18(admin, "Ban by Name");
  const state2 = { confirmed: false };
  form.textField("Player Name", nameObs);
  form.textField(`Reason (max ${MAX_REASON_LENGTH} chars)`, reasonObs);
  addTwoButtonRow(
    form,
    "Next",
    () => {
      state2.confirmed = true;
    },
    "Cancel",
    () => {
      state2.confirmed = false;
    }
  );
  const closedReason = await showCustomForm(admin, form, "Moderation");
  if (closedReason === void 0 || !state2.confirmed) return;
  const targetName = nameObs.getData().trim();
  if (targetName.length === 0) {
    admin.sendMessage(messageBuilder("Player name is required.", "Moderation"));
    return;
  }
  const reason = reasonObs.getData().trim() || DEFAULT_BAN_REASON;
  if (!await waitNextFormTick(admin)) return;
  const approved = await confirmDialog(admin, {
    title: "Confirm Ban",
    body: `Ban "${targetName}"?
Reason: ${reason.slice(0, MAX_REASON_LENGTH)}`,
    confirmLabel: "Ban",
    cancelLabel: "Cancel",
    logTag: "Moderation"
  });
  if (!approved) return;
  const res = ModerationManager.banByName(targetName, reason, admin.name);
  if (res.ok) {
    const suffix = res.offline ? " (offline name ban; binds to ID on join)" : res.kicked ? "" : " (kick command failed; enforced on rejoin)";
    admin.sendMessage(
      messageBuilder(
        `Banned "${res.entry.name}": ${res.entry.reason}${suffix}`,
        "Moderation"
      )
    );
  } else {
    admin.sendMessage(messageBuilder(res.error, "Moderation"));
  }
};
var showSelectBanTargetForm = async (admin) => {
  if (!admin.isValid) return;
  const targets = world18.getPlayers().filter(
    (p) => p.isValid && p.id !== admin.id && p.commandPermissionLevel < CommandPermissionLevel19.Admin
  ).sort((a, b) => a.name.localeCompare(b.name));
  const form = new CustomForm18(admin, "Select Player to Ban");
  const state2 = {
    target: void 0,
    back: false
  };
  if (targets.length === 0) {
    form.label(indentLabel("No non-admin online players available."));
  } else {
    for (const target2 of targets) {
      form.button(target2.name, () => {
        state2.target = target2;
        form.close();
      });
    }
  }
  form.divider();
  form.button("Back", () => {
    state2.back = true;
    form.close();
  });
  const closedReason = await showCustomForm(admin, form, "Moderation");
  if (closedReason === void 0) return;
  if (!await waitNextFormTick(admin)) return;
  if (state2.back || !state2.target) return;
  const target = state2.target;
  if (!target.isValid) {
    admin.sendMessage(
      messageBuilder("Selected player is no longer online.", "Moderation")
    );
    return;
  }
  const rawReason = await showBanReasonForm(admin, target);
  if (rawReason === void 0) return;
  if (!await waitNextFormTick(admin)) return;
  const reason = rawReason.trim() || DEFAULT_BAN_REASON;
  const approved = await confirmDialog(admin, {
    title: "Confirm Ban",
    body: `Ban "${target.name}"?
Reason: ${reason.slice(0, MAX_REASON_LENGTH)}`,
    confirmLabel: "Ban",
    cancelLabel: "Cancel",
    logTag: "Moderation"
  });
  if (!approved) return;
  const res = ModerationManager.banPlayer(target, reason, admin.name);
  if (res.ok) {
    const kickNote = res.kicked ? "" : " (kick command failed; enforced on rejoin)";
    admin.sendMessage(
      messageBuilder(
        `Banned "${res.entry.name}": ${res.entry.reason}${kickNote}`,
        "Moderation"
      )
    );
  } else {
    admin.sendMessage(messageBuilder(res.error, "Moderation"));
  }
};
var moderationForm = async (player) => {
  if (!player.isValid) return;
  let page = 0;
  while (player.isValid) {
    const bans = ModerationManager.listBans();
    const paged = paginate(bans, page, FORM_PAGE_SIZE3);
    page = paged.page;
    const form = new CustomForm18(player, "Moderation");
    const state2 = { action: void 0 };
    addTwoButtonRow(
      form,
      "Ban Online",
      () => {
        state2.action = { type: "banOnline" };
      },
      "Ban by Name",
      () => {
        state2.action = { type: "banByName" };
      }
    );
    form.divider();
    form.header(`Banned Players (${paged.totalItems})`);
    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No banned players."));
    } else {
      for (let i = 0; i < paged.pageItems.length; i++) {
        if (i > 0) {
          form.divider();
        }
        const entry = paged.pageItems[i];
        const prefix = entry.matchType === "name" ? "[BAN/NAME]" : "[BAN]";
        const matchLabel = entry.matchType === "name" ? "Offline name" : "Player ID";
        form.button(`${prefix} ${entry.name}`, () => {
          state2.action = { type: "unban", entry };
          form.close();
        });
        form.label(
          indentLabel(
            `${entry.reason}
By: ${entry.bannedBy} (${matchLabel})`
          )
        );
      }
    }
    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state2.action = { type: "page", page: nextPage };
    });
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "Moderation");
    if (closedReason === void 0 || !state2.action) return;
    if (state2.action.type === "page") {
      page = state2.action.page;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "banOnline") {
      if (!await waitNextFormTick(player)) return;
      await showSelectBanTargetForm(player);
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "banByName") {
      if (!await waitNextFormTick(player)) return;
      await showBanByNameForm(player);
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "unban") {
      const targetEntry = state2.action.entry;
      if (!await waitNextFormTick(player)) return;
      const confirmed = await confirmDialog(player, {
        title: "Confirm Unban",
        body: `Unban "${targetEntry.name}"?`,
        confirmLabel: "Unban",
        cancelLabel: "Cancel",
        logTag: "Moderation"
      });
      if (confirmed) {
        const removed = ModerationManager.unbanById(targetEntry.id);
        if (removed) {
          player.sendMessage(
            messageBuilder(`Unbanned "${removed.name}".`, "Moderation")
          );
        }
      }
      if (!await waitNextFormTick(player)) return;
    }
  }
};
registerManifestMainForm("Moderation.main", moderationForm);

// src/modules/Moderation/commands.ts
var LIST_PREVIEW_LIMIT = 20;
function sendFeedback(sender, text) {
  const formatted = messageBuilder(text, "Moderation");
  if (sender?.isValid) {
    sender.sendMessage(formatted);
  } else {
    Logger.info(formatted);
  }
}
var moderationCommand = new CustomCommandBuilder().setName("moderation").setDescription("Manage player bans").setPermissionLevel(CommandPermissionLevel20.Admin).enum("moderationaction", ["form", "ban", "unban", "list"], true).string("target", true).string("reason", true).handler((origin, rawAction, rawTarget, rawReason) => {
  const sender = origin.sourceEntity instanceof Player22 ? origin.sourceEntity : void 0;
  const action = typeof rawAction === "string" ? rawAction : "form";
  const target = typeof rawTarget === "string" ? rawTarget.trim() : "";
  const reason = typeof rawReason === "string" && rawReason.trim().length > 0 ? rawReason.trim() : DEFAULT_BAN_REASON;
  const senderName = sender?.name ?? "Server";
  if (action === "form") {
    if (!sender) {
      return CustomCommandBuilder.failure(
        "This command can only be executed by a player."
      );
    }
    system26.run(() => {
      if (!sender.isValid) return;
      void moderationForm(sender);
    });
    return CustomCommandBuilder.success();
  }
  if (action === "ban") {
    if (target.length === 0) {
      return CustomCommandBuilder.failure("Target player name is required.");
    }
    system26.run(() => {
      const res = ModerationManager.banByName(target, reason, senderName);
      if (res.ok) {
        const suffix = res.offline ? " (offline name ban; binds to ID on join)" : res.kicked ? "" : " (kick command failed; enforced on rejoin)";
        sendFeedback(
          sender,
          `Banned "${res.entry.name}": ${res.entry.reason}${suffix}`
        );
      } else {
        sendFeedback(sender, res.error);
      }
    });
    return CustomCommandBuilder.success();
  }
  if (action === "unban") {
    if (target.length === 0) {
      return CustomCommandBuilder.failure(
        "Target player name or ID is required."
      );
    }
    system26.run(() => {
      const removed = ModerationManager.unbanByNameOrId(target);
      if (removed) {
        sendFeedback(sender, `Unbanned "${removed.name}".`);
      } else {
        sendFeedback(sender, `No ban entry matched "${target}".`);
      }
    });
    return CustomCommandBuilder.success();
  }
  if (action === "list") {
    system26.run(() => {
      const bans = ModerationManager.listBans();
      if (bans.length === 0) {
        sendFeedback(sender, "No banned players.");
        return;
      }
      const shown = bans.slice(0, LIST_PREVIEW_LIMIT);
      const lines = [
        `Banned Players (${bans.length}):`,
        ...shown.map((entry) => {
          const tag = entry.matchType === "name" ? "[NAME]" : "[ID]";
          return `  ${tag} ${entry.name} - ${entry.reason} (by ${entry.bannedBy})`;
        })
      ];
      if (bans.length > LIST_PREVIEW_LIMIT) {
        lines.push(`  ...and ${bans.length - LIST_PREVIEW_LIMIT} more`);
      }
      sendFeedback(sender, lines.join("\n"));
    });
    return CustomCommandBuilder.success();
  }
  return CustomCommandBuilder.failure(`Unknown action: ${action}`);
});
CustomCommandManager.register(moderationCommand);

// src/modules/Moderation/events.ts
eventManager.worldAfterEvent.on("playerSpawn", (ev) => {
  if (!ev.initialSpawn) return;
  const player = ev.player;
  if (!player.isValid) return;
  if (isAdmin(player)) return;
  const ban = ModerationManager.findBanForPlayer(player);
  if (!ban) return;
  ModerationManager.kickPlayer(player, ban.reason);
});

// src/modules/AdminUtils/commands.ts
import {
  CommandPermissionLevel as CommandPermissionLevel21,
  Entity as Entity3,
  EntityComponentTypes as EntityComponentTypes6,
  ItemStack as ItemStack11,
  Player as Player23,
  system as system27,
  world as world19
} from "@minecraft/server";
var MIN_GIVE_AMOUNT = 1;
var MAX_GIVE_AMOUNT = 2304;
function isVector3(value) {
  if (typeof value !== "object" || value === null) return false;
  const v = value;
  return typeof v.x === "number" && typeof v.y === "number" && typeof v.z === "number" && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}
var dimtpCommand = new CustomCommandBuilder().setName("dimtp").setDescription("Teleport entities to coordinates in a specified dimension").setPermissionLevel(CommandPermissionLevel21.Admin).entitySelector("targets").location("destination").enum("dimtpdimension", ["overworld", "nether", "the_end"], true).handler((origin, rawTargets, rawDestination, rawDimension) => {
  const targets = Array.isArray(rawTargets) ? rawTargets.filter((e) => e instanceof Entity3) : [];
  if (targets.length === 0) {
    return CustomCommandBuilder.failure("No valid target entities found.");
  }
  if (!isVector3(rawDestination)) {
    return CustomCommandBuilder.failure("Invalid destination coordinates.");
  }
  const dimensionId = typeof rawDimension === "string" ? rawDimension : origin.sourceEntity?.dimension.id ?? "minecraft:overworld";
  const destination = {
    x: rawDestination.x,
    y: rawDestination.y,
    z: rawDestination.z
  };
  const sender = origin.sourceEntity instanceof Player23 ? origin.sourceEntity : void 0;
  system27.run(() => {
    let targetDimension;
    try {
      targetDimension = world19.getDimension(dimensionId);
    } catch {
      sender?.sendMessage(
        messageBuilder(`Unknown dimension: ${dimensionId}`, "AdminUtils")
      );
      return;
    }
    let moved = 0;
    for (const entity of targets) {
      if (!entity.isValid) continue;
      try {
        entity.teleport(destination, {
          dimension: targetDimension,
          forceProvidedPositionOnDimensionChange: true
        });
        moved++;
      } catch {
      }
    }
    sender?.sendMessage(
      messageBuilder(
        `Teleported ${moved}/${targets.length} entity(ies) to ${targetDimension.id} (${destination.x.toFixed(1)}, ${destination.y.toFixed(1)}, ${destination.z.toFixed(1)}).`,
        "AdminUtils"
      )
    );
  });
  return CustomCommandBuilder.success();
});
var giveidCommand = new CustomCommandBuilder().setName("giveid").setDescription("Give an item by string ID to target players").setPermissionLevel(CommandPermissionLevel21.Admin).playerSelector("targets").string("itemid").integer("amount", true).handler((origin, rawTargets, rawItemId, rawAmount) => {
  const targets = Array.isArray(rawTargets) ? rawTargets.filter((p) => p instanceof Player23) : [];
  if (targets.length === 0) {
    return CustomCommandBuilder.failure("No valid target players found.");
  }
  const itemId = typeof rawItemId === "string" ? rawItemId.trim() : "";
  if (itemId.length === 0) {
    return CustomCommandBuilder.failure("Item ID is required.");
  }
  const amount = rawAmount === void 0 ? 1 : Number(rawAmount);
  if (!Number.isInteger(amount) || amount < MIN_GIVE_AMOUNT || amount > MAX_GIVE_AMOUNT) {
    return CustomCommandBuilder.failure(
      `Amount must be an integer between ${MIN_GIVE_AMOUNT} and ${MAX_GIVE_AMOUNT}.`
    );
  }
  const sender = origin.sourceEntity instanceof Player23 ? origin.sourceEntity : void 0;
  system27.run(() => {
    let probeStack;
    try {
      probeStack = new ItemStack11(itemId, 1);
    } catch {
      sender?.sendMessage(
        messageBuilder(`Invalid item ID: "${itemId}".`, "AdminUtils")
      );
      return;
    }
    const maxStack = Math.max(1, probeStack.maxAmount);
    let playersGiven = 0;
    let totalFailed = 0;
    for (const target of targets) {
      if (!target.isValid) continue;
      const container = target.getComponent(EntityComponentTypes6.Inventory)?.container;
      if (!container) continue;
      let remaining = amount;
      while (remaining > 0) {
        const stackCount = Math.min(remaining, maxStack);
        const stack = new ItemStack11(itemId, stackCount);
        const leftover = container.addItem(stack);
        if (leftover) {
          totalFailed += leftover.amount;
        }
        remaining -= stackCount;
      }
      playersGiven++;
    }
    const overflowNote = totalFailed > 0 ? ` (${totalFailed} could not fit)` : "";
    sender?.sendMessage(
      messageBuilder(
        `Gave ${amount}x ${itemId} to ${playersGiven} player(s)${overflowNote}.`,
        "AdminUtils"
      )
    );
  });
  return CustomCommandBuilder.success();
});
CustomCommandManager.registerAll(dimtpCommand, giveidCommand);

// src/modules/AdminUtils/form.ts
import { system as system28, world as world20 } from "@minecraft/server";
import { collectPluginStats, collectRuntimeStats } from "@minecraft/debug-utilities";
import { CustomForm as CustomForm19 } from "@minecraft/server-ui";

// src/modules/AdminUtils/dpUtils.ts
var CHUNK_KEY_PATTERN = /^(.+):(__count|__chunk_\d+)$/;
function groupWorldDpEntries(ids) {
  const map = /* @__PURE__ */ new Map();
  for (const rawKey of ids) {
    const match = CHUNK_KEY_PATTERN.exec(rawKey);
    const logicalKey = match ? match[1] : rawKey;
    const isChunkPart = match !== null;
    const existing = map.get(logicalKey);
    if (existing) {
      existing.rawKeys.push(rawKey);
      if (isChunkPart) existing.isChunked = true;
    } else {
      map.set(logicalKey, {
        key: logicalKey,
        rawKeys: [rawKey],
        isChunked: isChunkPart
      });
    }
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// src/modules/AdminUtils/form.ts
var DP_LIST_PREVIEW_LIMIT = 40;
var DP_MANAGER_PAGE_SIZE = 10;
function printRuntimeStats(player) {
  const lines = [];
  try {
    const rt = collectRuntimeStats();
    lines.push(
      `Memory Used: ${formatBytes(rt.memoryUsedSize)} / Allocated: ${formatBytes(rt.memoryAllocatedSize)} (limit: ${formatBytes(rt.memoryAllocatedLimit)})`,
      `Objects: ${rt.objectCount} (${formatBytes(rt.objectSize)}), Props: ${rt.propertyCount}, Strings: ${rt.stringCount} (${formatBytes(rt.stringSize)})`,
      `Functions: ${rt.functionCount} (${formatBytes(rt.functionSize)}), Arrays: ${rt.arrayCount}, FastArrays: ${rt.fastArrayCount}`
    );
  } catch (err) {
    lines.push(`Runtime stats unavailable: ${String(err)}`);
  }
  try {
    const pluginStats = collectPluginStats();
    lines.push(`Active Plugins: ${pluginStats.plugins.length}`);
    for (const plugin of pluginStats.plugins) {
      const totalHandles = Object.values(plugin.handleCounts).reduce(
        (sum, count) => sum + count,
        0
      );
      lines.push(`  - ${plugin.name}: ${totalHandles} handle(s)`);
    }
  } catch (err) {
    lines.push(`Plugin stats unavailable: ${String(err)}`);
  }
  player.sendMessage(messageBuilder(lines.join("\n"), "AdminUtils"));
}
function listWorldDpKeys(player) {
  const rawIds = world20.getDynamicPropertyIds();
  if (rawIds.length === 0) {
    player.sendMessage(messageBuilder("No world dynamic properties found.", "AdminUtils"));
    return;
  }
  const entries = groupWorldDpEntries(rawIds);
  const shown = entries.slice(0, DP_LIST_PREVIEW_LIMIT);
  const lines = [
    `World DP Keys (${entries.length} logical / ${rawIds.length} raw, total ${formatBytes(world20.getDynamicPropertyTotalByteCount())}):`,
    ...shown.map(
      (entry) => entry.isChunked ? `  - ${entry.key} (chunked, ${entry.rawKeys.length} keys)` : `  - ${entry.key}`
    )
  ];
  if (entries.length > DP_LIST_PREVIEW_LIMIT) {
    lines.push(`  ...and ${entries.length - DP_LIST_PREVIEW_LIMIT} more`);
  }
  player.sendMessage(messageBuilder(lines.join("\n"), "AdminUtils"));
}
var showWorldDpManagerForm = async (player) => {
  if (!player.isValid) return;
  let page = 0;
  while (player.isValid) {
    const entries = groupWorldDpEntries(world20.getDynamicPropertyIds());
    const paged = paginate(entries, page, DP_MANAGER_PAGE_SIZE);
    page = paged.page;
    const form = new CustomForm19(player, "Manage World DPs");
    const state2 = { action: void 0 };
    form.label(
      indentLabel(
        `World DP Keys: ${paged.totalItems} (Page ${paged.page + 1}/${paged.totalPages})`
      )
    );
    form.divider();
    if (paged.pageItems.length === 0) {
      form.label(indentLabel("No world dynamic properties found."));
    } else {
      for (const entry of paged.pageItems) {
        const label = entry.isChunked ? `${entry.key} [${entry.rawKeys.length} chunks]` : entry.key;
        form.button(label, () => {
          state2.action = { type: "delete", entry };
          form.close();
        });
      }
    }
    addPaginationRow(form, paged.page, paged.totalPages, (nextPage) => {
      state2.action = { type: "page", page: nextPage };
    });
    form.divider();
    form.button("Back", () => {
      state2.action = { type: "back" };
      form.close();
    });
    const closedReason = await showCustomForm(player, form, "AdminUtils");
    if (closedReason === void 0 || !state2.action || state2.action.type === "back") {
      return;
    }
    if (state2.action.type === "page") {
      page = state2.action.page;
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "delete") {
      const targetEntry = state2.action.entry;
      if (!await waitNextFormTick(player)) return;
      const chunkNote = targetEntry.isChunked ? `
Removes all ${targetEntry.rawKeys.length} chunk keys.` : "";
      const confirmed = await confirmDialog(player, {
        title: "Delete World DP",
        body: `Delete world DP "${targetEntry.key}"?${chunkNote}`,
        confirmLabel: "Delete",
        cancelLabel: "Cancel",
        logTag: "AdminUtils"
      });
      if (confirmed) {
        for (const rawKey of targetEntry.rawKeys) {
          world20.setDynamicProperty(rawKey, void 0);
        }
        invalidateWorldDpCaches();
        player.sendMessage(
          messageBuilder(
            `Deleted world DP "${targetEntry.key}"${targetEntry.isChunked ? ` (${targetEntry.rawKeys.length} keys)` : ""}.`,
            "AdminUtils"
          )
        );
      }
      if (!await waitNextFormTick(player)) return;
    }
  }
};
var adminDiagnosticsForm = async (player) => {
  if (!player.isValid) return;
  while (player.isValid) {
    const tps = getTPS();
    const tick = system28.currentTick;
    const onlineCount = world20.getPlayers().length;
    const worldDpIds = world20.getDynamicPropertyIds();
    const worldDpBytes = world20.getDynamicPropertyTotalByteCount();
    const selfDpIds = player.getDynamicPropertyIds();
    const selfDpBytes = player.getDynamicPropertyTotalByteCount();
    const form = new CustomForm19(player, "Admin Diagnostics");
    const state2 = { action: void 0 };
    form.header("Server");
    form.label(
      indentLabel(
        `TPS: ${tps.toFixed(2)}
Tick: ${tick}
Online Players: ${onlineCount}`
      )
    );
    form.divider();
    form.header("Dynamic Properties");
    form.label(
      indentLabel(
        `World: ${worldDpIds.length} keys (${formatBytes(worldDpBytes)})
Self: ${selfDpIds.length} keys (${formatBytes(selfDpBytes)})`
      )
    );
    form.divider();
    form.header("DP Management");
    form.button("Manage World DPs", () => {
      state2.action = "manageWorldDps";
      form.close();
    });
    form.button("Clear Self DPs", () => {
      state2.action = "clearSelfDps";
      form.close();
    });
    form.divider();
    form.button("Refresh", () => {
      state2.action = "refresh";
      form.close();
    });
    form.button("Print Runtime Stats", () => {
      state2.action = "stats";
      form.close();
    });
    form.button("List World DP Keys", () => {
      state2.action = "dpKeys";
      form.close();
    });
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "AdminUtils");
    if (closedReason === void 0 || !state2.action) return;
    if (state2.action === "stats") {
      printRuntimeStats(player);
      return;
    }
    if (state2.action === "dpKeys") {
      listWorldDpKeys(player);
      return;
    }
    if (state2.action === "manageWorldDps") {
      if (!await waitNextFormTick(player)) return;
      await showWorldDpManagerForm(player);
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action === "clearSelfDps") {
      const count = player.getDynamicPropertyIds().length;
      if (count === 0) {
        player.sendMessage(
          messageBuilder("No dynamic properties found on your player.", "AdminUtils")
        );
        return;
      }
      if (!await waitNextFormTick(player)) return;
      const confirmed = await confirmDialog(player, {
        title: "Clear Self DPs",
        body: `Clear all ${count} dynamic properties on yourself?
This only removes HSKZ-utilities data stored on your player.`,
        confirmLabel: "Clear",
        cancelLabel: "Cancel",
        logTag: "AdminUtils"
      });
      if (confirmed && player.isValid) {
        player.clearDynamicProperties();
        invalidatePlayerDpCaches(player);
        player.sendMessage(
          messageBuilder(`Cleared ${count} dynamic properties on yourself.`, "AdminUtils")
        );
      }
      return;
    }
    if (!await waitNextFormTick(player)) return;
  }
};
registerManifestMainForm("AdminUtils.diagnostics", adminDiagnosticsForm);

// src/modules/Timer/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel22 } from "@minecraft/server";

// src/modules/Timer/form.ts
import {
  CustomForm as CustomForm20,
  ObservableBoolean as ObservableBoolean11,
  ObservableString as ObservableString9
} from "@minecraft/server-ui";

// src/modules/Timer/manager.ts
var DEFAULT_LABEL = "Timer";
function createInitialState() {
  return {
    mode: "countdown",
    running: false,
    elapsedMs: 0,
    durationMs: 0,
    lastUpdatedMs: 0,
    label: DEFAULT_LABEL,
    showActionBar: true
  };
}
var state = createInitialState();
function normalizeLabel(raw) {
  const trimmed = raw.trim().replace(/[\r\n]+/g, " ");
  return trimmed.length > 0 ? trimmed.slice(0, 40) : DEFAULT_LABEL;
}
function getEffectiveElapsedMs(now) {
  if (!state.running) return state.elapsedMs;
  const elapsed = state.elapsedMs + Math.max(0, now - state.lastUpdatedMs);
  if (state.mode === "countdown") {
    return Math.min(elapsed, state.durationMs);
  }
  return elapsed;
}
function getDisplayMs(elapsedMs) {
  if (state.mode === "countdown") {
    return Math.max(0, state.durationMs - elapsedMs);
  }
  return elapsedMs;
}
var TimerManager = {
  formatMs(ms) {
    const totalSeconds = Math.floor(Math.max(0, ms) / 1e3);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor(totalSeconds % 3600 / 60);
    const seconds = totalSeconds % 60;
    const mm = String(minutes).padStart(2, "0");
    const ss = String(seconds).padStart(2, "0");
    if (hours > 0) {
      return `${hours}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
  },
  isRunning() {
    return state.running;
  },
  getSnapshot() {
    const elapsedMs = getEffectiveElapsedMs(Date.now());
    const displayMs = getDisplayMs(elapsedMs);
    const active = state.running || state.elapsedMs > 0 || state.durationMs > 0;
    return {
      mode: state.mode,
      running: state.running,
      active,
      label: state.label,
      showActionBar: state.showActionBar,
      elapsedMs,
      durationMs: state.durationMs,
      displayMs,
      displayText: this.formatMs(displayMs)
    };
  },
  startCountdown(durationMs, label, showActionBar) {
    const safeDuration = Math.max(1e3, Math.round(durationMs));
    state = {
      mode: "countdown",
      running: true,
      elapsedMs: 0,
      durationMs: safeDuration,
      lastUpdatedMs: Date.now(),
      label: normalizeLabel(label),
      showActionBar
    };
  },
  startStopwatch(label, showActionBar) {
    state = {
      mode: "stopwatch",
      running: true,
      elapsedMs: 0,
      durationMs: 0,
      lastUpdatedMs: Date.now(),
      label: normalizeLabel(label),
      showActionBar
    };
  },
  pause() {
    if (!state.running) return false;
    state.elapsedMs = getEffectiveElapsedMs(Date.now());
    state.running = false;
    return true;
  },
  resume() {
    if (state.running) return false;
    if (state.mode === "countdown" && state.durationMs <= state.elapsedMs) {
      return false;
    }
    state.lastUpdatedMs = Date.now();
    state.running = true;
    return true;
  },
  reset() {
    state = createInitialState();
  },
  tick() {
    if (!state.running) return void 0;
    const now = Date.now();
    state.elapsedMs = getEffectiveElapsedMs(now);
    state.lastUpdatedMs = now;
    if (state.mode === "countdown" && state.elapsedMs >= state.durationMs) {
      state.running = false;
      return {
        finished: true,
        label: state.label,
        mode: state.mode,
        displayText: this.formatMs(0),
        showActionBar: state.showActionBar
      };
    }
    const displayMs = getDisplayMs(state.elapsedMs);
    return {
      finished: false,
      label: state.label,
      mode: state.mode,
      displayText: this.formatMs(displayMs),
      showActionBar: state.showActionBar
    };
  }
};

// src/modules/Timer/form.ts
var timerForm = async (player) => {
  if (!player.isValid) return;
  while (player.isValid) {
    const snap = TimerManager.getSnapshot();
    const labelObs = new ObservableString9(snap.active ? snap.label : "Timer", {
      clientWritable: true
    });
    const minutesObs = new ObservableString9("5", { clientWritable: true });
    const secondsObs = new ObservableString9("0", { clientWritable: true });
    const actionBarObs = new ObservableBoolean11(snap.showActionBar, {
      clientWritable: true
    });
    const form = new CustomForm20(player, "Timer");
    const state2 = { action: void 0 };
    const statusText = snap.running ? "Running" : snap.active ? "Paused / Finished" : "Idle";
    const modeText = snap.mode === "countdown" ? "Countdown" : "Stopwatch";
    form.header("Status");
    form.label(
      indentLabel(
        `State: ${statusText}
Mode: ${modeText}
Label: ${snap.label}
Time: ${snap.displayText}`
      )
    );
    if (snap.active) {
      addTwoButtonRow(
        form,
        snap.running ? "Pause" : "Resume",
        () => {
          state2.action = "toggleRun";
        },
        "Reset",
        () => {
          state2.action = "reset";
        }
      );
    }
    form.button("Refresh", () => {
      state2.action = "refresh";
      form.close();
    });
    form.divider();
    form.header("Start New");
    form.textField("Label", labelObs);
    form.textField("Minutes (Countdown)", minutesObs);
    form.textField("Seconds (Countdown)", secondsObs);
    form.toggle("Show Action Bar", actionBarObs);
    addTwoButtonRow(
      form,
      "Countdown",
      () => {
        state2.action = "startCountdown";
      },
      "Stopwatch",
      () => {
        state2.action = "startStopwatch";
      }
    );
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "Timer");
    if (closedReason === void 0 || !state2.action) return;
    if (state2.action === "toggleRun") {
      if (snap.running) {
        TimerManager.pause();
        player.sendMessage(messageBuilder("Timer paused.", "Timer"));
      } else if (TimerManager.resume()) {
        player.sendMessage(messageBuilder("Timer resumed.", "Timer"));
      } else {
        player.sendMessage(messageBuilder("Cannot resume a finished countdown.", "Timer"));
      }
    } else if (state2.action === "reset") {
      TimerManager.reset();
      player.sendMessage(messageBuilder("Timer reset.", "Timer"));
    } else if (state2.action === "startStopwatch") {
      TimerManager.startStopwatch(labelObs.getData(), actionBarObs.getData());
      player.sendMessage(
        messageBuilder(`Stopwatch "${TimerManager.getSnapshot().label}" started.`, "Timer")
      );
    } else if (state2.action === "startCountdown") {
      const minutes = parseFiniteNumber(minutesObs.getData());
      const seconds = parseFiniteNumber(secondsObs.getData());
      if (minutes === void 0 || seconds === void 0 || minutes < 0 || seconds < 0) {
        player.sendMessage(
          messageBuilder("Invalid minutes or seconds value.", "Timer")
        );
      } else {
        const totalMs = Math.round((minutes * 60 + seconds) * 1e3);
        if (totalMs < 1e3) {
          player.sendMessage(
            messageBuilder("Countdown duration must be at least 1 second.", "Timer")
          );
        } else {
          TimerManager.startCountdown(
            totalMs,
            labelObs.getData(),
            actionBarObs.getData()
          );
          const next = TimerManager.getSnapshot();
          player.sendMessage(
            messageBuilder(
              `Countdown "${next.label}" started (${next.displayText}).`,
              "Timer"
            )
          );
        }
      }
    }
    if (!await waitNextFormTick(player)) return;
  }
};
registerManifestMainForm("Timer.main", timerForm);

// src/modules/Timer/commands.ts
registerPlayerFormCommand({
  name: "timer",
  description: "Manage global countdown timer and stopwatch",
  permissionLevel: CommandPermissionLevel22.Admin,
  openForm: timerForm
});

// src/modules/Timer/loop.ts
import { world as world21 } from "@minecraft/server";
var TIMER_UPDATE_INTERVAL_TICKS = 4;
var updateTimer = () => {
  if (!TimerManager.isRunning()) return;
  const result = TimerManager.tick();
  if (!result || !result.finished) return;
  world21.sendMessage(
    messageBuilder(`Timer "${result.label}" finished.`, "Timer")
  );
  for (const player of world21.getPlayers()) {
    if (!player.isValid) continue;
    try {
      player.onScreenDisplay.setTitle("\xA7eTimer Finished", {
        subtitle: result.label,
        fadeInDuration: 5,
        stayDuration: 40,
        fadeOutDuration: 10
      });
    } catch {
    }
  }
};
TaskScheduler.register(updateTimer, TIMER_UPDATE_INTERVAL_TICKS);
ActionBarManager.registerProvider({
  id: "timer",
  priority: 50,
  getText: () => {
    const snap = TimerManager.getSnapshot();
    if (!snap.running || !snap.showActionBar) return void 0;
    return `\xA7e${snap.label}\xA7r \xA7f${snap.displayText}`;
  }
});

// src/modules/ItemPalette/commands.ts
import { CommandPermissionLevel as CommandPermissionLevel23, Player as Player24, system as system30 } from "@minecraft/server";

// src/modules/ItemPalette/container.ts
import {
  EntityComponentTypes as EntityComponentTypes7,
  ItemStack as ItemStack14,
  system as system29,
  VirtualContainerCloseReason,
  VirtualContainerOpenError,
  VirtualContainerOpenErrorReason,
  world as world22
} from "@minecraft/server";

// src/modules/ItemPalette/config.ts
var GLOBAL_PALETTE_KEY = "ITEM_PALETTE_GLOBAL";
var PERSONAL_PALETTE_KEY = "ITEM_PALETTE_PERSONAL";
var PALETTE_CONTENT_SLOTS = 45;
var BROWSER_CONTAINER_SIZE = 54;
var VISIBLE_TAB_COUNT = 6;
var SLOT_PREV_TABS = 45;
var SLOT_TAB_START = 46;
var SLOT_NEXT_TABS = 52;
var SLOT_MANAGE = 53;
var MAX_GLOBAL_PALETTES = 20;
var MAX_PERSONAL_PALETTES = 10;
var MAX_PALETTE_NAME_LENGTH = 32;
var DEFAULT_PALETTE_ICON = MinecraftItemTypes.Chest;
var UI_MARKER_LORE = "\xA78[ItemPalette:UI]";

// src/modules/ItemPalette/manager.ts
import { ItemStack as ItemStack13 } from "@minecraft/server";

// src/modules/ItemPalette/presets.ts
var BUILTIN_PALETTES = [
  {
    id: "custom_items",
    name: "Custom Items",
    icon: MinecraftItemTypes.NetherStar,
    permission: "any",
    source: "customItems"
  },
  {
    id: "redstone",
    name: "Redstone",
    icon: MinecraftItemTypes.Redstone,
    permission: "any",
    source: "static",
    items: [
      MinecraftItemTypes.Redstone,
      MinecraftItemTypes.RedstoneTorch,
      MinecraftItemTypes.RedstoneBlock,
      MinecraftItemTypes.Repeater,
      MinecraftItemTypes.Comparator,
      MinecraftItemTypes.Piston,
      MinecraftItemTypes.StickyPiston,
      MinecraftItemTypes.Observer,
      MinecraftItemTypes.Hopper,
      MinecraftItemTypes.Dropper,
      MinecraftItemTypes.Dispenser,
      MinecraftItemTypes.Crafter,
      MinecraftItemTypes.Lever,
      MinecraftItemTypes.StoneButton,
      MinecraftItemTypes.WoodenButton,
      MinecraftItemTypes.Target,
      MinecraftItemTypes.DaylightDetector,
      MinecraftItemTypes.TripwireHook,
      MinecraftItemTypes.SculkSensor,
      MinecraftItemTypes.CalibratedSculkSensor,
      MinecraftItemTypes.RedstoneLamp,
      MinecraftItemTypes.CopperBulb,
      MinecraftItemTypes.Slime,
      MinecraftItemTypes.HoneyBlock,
      MinecraftItemTypes.Tnt,
      MinecraftItemTypes.Rail,
      MinecraftItemTypes.GoldenRail,
      MinecraftItemTypes.DetectorRail,
      MinecraftItemTypes.ActivatorRail,
      MinecraftItemTypes.Minecart,
      MinecraftItemTypes.ChestMinecart,
      MinecraftItemTypes.HopperMinecart,
      MinecraftItemTypes.Lectern,
      MinecraftItemTypes.Noteblock,
      MinecraftItemTypes.Trapdoor,
      MinecraftItemTypes.IronTrapdoor,
      MinecraftItemTypes.IronDoor,
      MinecraftItemTypes.WoodenPressurePlate,
      MinecraftItemTypes.StonePressurePlate,
      MinecraftItemTypes.HeavyWeightedPressurePlate,
      MinecraftItemTypes.TrappedChest,
      MinecraftItemTypes.Barrel,
      MinecraftItemTypes.Glass,
      MinecraftItemTypes.WhiteWool
    ]
  },
  {
    id: "technical",
    name: "Admin / Tech",
    icon: MinecraftItemTypes.CommandBlock,
    permission: "admin",
    source: "static",
    items: [
      MinecraftItemTypes.CommandBlock,
      MinecraftItemTypes.RepeatingCommandBlock,
      MinecraftItemTypes.ChainCommandBlock,
      MinecraftItemTypes.CommandBlockMinecart,
      MinecraftItemTypes.StructureBlock,
      MinecraftItemTypes.StructureVoid,
      MinecraftItemTypes.Jigsaw,
      MinecraftItemTypes.Barrier,
      MinecraftItemTypes.LightBlock15,
      MinecraftItemTypes.LightBlock12,
      MinecraftItemTypes.LightBlock8,
      MinecraftItemTypes.LightBlock0,
      MinecraftItemTypes.BorderBlock,
      MinecraftItemTypes.Allow,
      MinecraftItemTypes.Deny,
      MinecraftItemTypes.Bedrock,
      MinecraftItemTypes.MobSpawner,
      MinecraftItemTypes.NameTag,
      MinecraftItemTypes.WritableBook
    ]
  },
  {
    id: "building",
    name: "Building",
    icon: MinecraftItemTypes.Scaffolding,
    permission: "any",
    source: "static",
    items: [
      MinecraftItemTypes.Scaffolding,
      MinecraftItemTypes.WhiteConcrete,
      MinecraftItemTypes.WhiteWool,
      MinecraftItemTypes.Glass,
      MinecraftItemTypes.TintedGlass,
      MinecraftItemTypes.Torch,
      MinecraftItemTypes.Lantern,
      MinecraftItemTypes.Glowstone,
      MinecraftItemTypes.SeaLantern,
      MinecraftItemTypes.OchreFroglight,
      MinecraftItemTypes.PearlescentFroglight,
      MinecraftItemTypes.VerdantFroglight,
      MinecraftItemTypes.EndRod,
      MinecraftItemTypes.UndyedShulkerBox,
      MinecraftItemTypes.EnderChest,
      MinecraftItemTypes.Chest,
      MinecraftItemTypes.Barrel,
      MinecraftItemTypes.CraftingTable,
      MinecraftItemTypes.Anvil,
      MinecraftItemTypes.WaterBucket,
      MinecraftItemTypes.Sponge,
      MinecraftItemTypes.WetSponge,
      MinecraftItemTypes.Spyglass
    ]
  }
];

// src/modules/ItemPalette/serializer.ts
import {
  EnchantmentTypes,
  ItemComponentTypes,
  ItemLockMode,
  ItemStack as ItemStack12
} from "@minecraft/server";

// src/modules/ItemPalette/sanitize.ts
var VALID_LOCK_MODES = /* @__PURE__ */ new Set(["inventory", "slot"]);
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isValidRgb(value) {
  if (!isRecord2(value)) return false;
  return typeof value.red === "number" && Number.isFinite(value.red) && typeof value.green === "number" && Number.isFinite(value.green) && typeof value.blue === "number" && Number.isFinite(value.blue);
}
function sanitizeSerializedItem(raw) {
  if (!isRecord2(raw)) return null;
  if (typeof raw.typeId !== "string" || raw.typeId.length === 0) return null;
  const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) ? Math.max(1, Math.round(raw.amount)) : 1;
  const result = {
    typeId: raw.typeId,
    amount
  };
  if (typeof raw.nameTag === "string" && raw.nameTag.length > 0) {
    result.nameTag = raw.nameTag;
  }
  if (Array.isArray(raw.lore)) {
    const lore = raw.lore.filter((line) => typeof line === "string");
    if (lore.length > 0) {
      result.lore = lore;
    }
  }
  if (raw.keepOnDeath === true) {
    result.keepOnDeath = true;
  }
  if (typeof raw.lockMode === "string" && VALID_LOCK_MODES.has(raw.lockMode)) {
    result.lockMode = raw.lockMode;
  }
  if (typeof raw.damage === "number" && Number.isFinite(raw.damage) && raw.damage > 0) {
    result.damage = Math.round(raw.damage);
  }
  if (Array.isArray(raw.enchantments)) {
    const enchantments = [];
    for (const enc of raw.enchantments) {
      if (!isRecord2(enc)) continue;
      if (typeof enc.id !== "string" || enc.id.length === 0) continue;
      if (typeof enc.level !== "number" || !Number.isFinite(enc.level)) continue;
      enchantments.push({ id: enc.id, level: Math.max(1, Math.round(enc.level)) });
    }
    if (enchantments.length > 0) {
      result.enchantments = enchantments;
    }
  }
  if (isValidRgb(raw.dyeColor)) {
    result.dyeColor = {
      red: raw.dyeColor.red,
      green: raw.dyeColor.green,
      blue: raw.dyeColor.blue
    };
  }
  return result;
}

// src/modules/ItemPalette/serializer.ts
function resolveLockMode(raw) {
  if (raw === ItemLockMode.inventory) return ItemLockMode.inventory;
  if (raw === ItemLockMode.slot) return ItemLockMode.slot;
  return void 0;
}
function serializeItemStack(item) {
  const data = {
    typeId: item.typeId,
    amount: item.amount
  };
  if (item.nameTag !== void 0 && item.nameTag.length > 0) {
    data.nameTag = item.nameTag;
  }
  const lore = item.getLore();
  if (lore.length > 0) {
    data.lore = lore;
  }
  if (item.keepOnDeath) {
    data.keepOnDeath = true;
  }
  if (item.lockMode !== ItemLockMode.none) {
    data.lockMode = item.lockMode;
  }
  const durability = item.getComponent(ItemComponentTypes.Durability);
  if (durability && durability.damage > 0) {
    data.damage = durability.damage;
  }
  const enchantable = item.getComponent(ItemComponentTypes.Enchantable);
  if (enchantable) {
    const enchantments = enchantable.getEnchantments();
    if (enchantments.length > 0) {
      data.enchantments = enchantments.map((enc) => ({
        id: enc.type.id,
        level: enc.level
      }));
    }
  }
  const dyeable = item.getComponent(ItemComponentTypes.Dyeable);
  if (dyeable?.color) {
    data.dyeColor = {
      red: dyeable.color.red,
      green: dyeable.color.green,
      blue: dyeable.color.blue
    };
  }
  return data;
}
function deserializeItemStack(data) {
  let stack;
  try {
    stack = new ItemStack12(data.typeId, 1);
  } catch {
    return void 0;
  }
  const amount = Math.min(stack.maxAmount, Math.max(1, Math.round(data.amount)));
  stack.amount = amount;
  if (data.nameTag !== void 0) {
    stack.nameTag = data.nameTag;
  }
  if (data.lore && data.lore.length > 0) {
    try {
      stack.setLore(data.lore);
    } catch {
    }
  }
  if (data.keepOnDeath) {
    stack.keepOnDeath = true;
  }
  const lockMode = resolveLockMode(data.lockMode);
  if (lockMode) {
    stack.lockMode = lockMode;
  }
  if (data.damage !== void 0 && data.damage > 0) {
    const durability = stack.getComponent(ItemComponentTypes.Durability);
    if (durability) {
      try {
        durability.damage = Math.min(durability.maxDurability, Math.max(0, data.damage));
      } catch {
      }
    }
  }
  if (data.enchantments && data.enchantments.length > 0) {
    const enchantable = stack.getComponent(ItemComponentTypes.Enchantable);
    if (enchantable) {
      for (const enc of data.enchantments) {
        const encType = EnchantmentTypes.get(enc.id);
        if (!encType) continue;
        try {
          enchantable.addEnchantment({ type: encType, level: enc.level });
        } catch {
        }
      }
    }
  }
  if (data.dyeColor) {
    const dyeable = stack.getComponent(ItemComponentTypes.Dyeable);
    if (dyeable) {
      try {
        dyeable.color = {
          red: Math.min(1, Math.max(0, data.dyeColor.red)),
          green: Math.min(1, Math.max(0, data.dyeColor.green)),
          blue: Math.min(1, Math.max(0, data.dyeColor.blue))
        };
      } catch {
      }
    }
  }
  return stack;
}
function createStaticItem(entry) {
  const id = typeof entry === "string" ? entry : entry.id;
  let stack;
  try {
    stack = new ItemStack12(id, 1);
  } catch {
    return void 0;
  }
  if (typeof entry === "string") {
    return stack;
  }
  if (entry.amount === "stack") {
    stack.amount = stack.maxAmount;
  } else if (entry.amount !== void 0) {
    stack.amount = Math.min(stack.maxAmount, Math.max(1, Math.round(entry.amount)));
  }
  if (entry.nameTag !== void 0) {
    stack.nameTag = entry.nameTag;
  }
  if (entry.lore && entry.lore.length > 0) {
    try {
      stack.setLore(entry.lore);
    } catch {
    }
  }
  return stack;
}

// src/modules/ItemPalette/storage.ts
function createEmptyStore3() {
  return { version: 1, nextId: 1, palettes: {} };
}
function sanitizePaletteRecord(rawId, raw) {
  if (!isRecord(raw)) return void 0;
  if (typeof raw.name !== "string") return void 0;
  const name = raw.name.trim().slice(0, MAX_PALETTE_NAME_LENGTH);
  if (name.length === 0) return void 0;
  const icon = typeof raw.icon === "string" && raw.icon.trim().length > 0 ? raw.icon.trim() : DEFAULT_PALETTE_ICON;
  const permission = raw.permission === "admin" ? "admin" : "any";
  const updatedAt = typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0;
  const updatedBy = typeof raw.updatedBy === "string" ? raw.updatedBy : "Unknown";
  const slots = new Array(PALETTE_CONTENT_SLOTS).fill(null);
  if (Array.isArray(raw.slots)) {
    const limit = Math.min(raw.slots.length, PALETTE_CONTENT_SLOTS);
    for (let i = 0; i < limit; i++) {
      slots[i] = sanitizeSerializedItem(raw.slots[i]);
    }
  }
  return {
    id: rawId,
    name,
    icon,
    permission,
    slots,
    updatedAt,
    updatedBy
  };
}
function sanitizeStore2(raw) {
  if (!isRecord(raw) || !isRecord(raw.palettes)) {
    return createEmptyStore3();
  }
  const palettes = {};
  let maxNumericId = 0;
  for (const [id, rawPalette] of Object.entries(raw.palettes)) {
    const record = sanitizePaletteRecord(id, rawPalette);
    if (!record) continue;
    palettes[id] = record;
    const match = /^p(\d+)$/.exec(id);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isSafeInteger(parsed) && parsed > maxNumericId) {
        maxNumericId = parsed;
      }
    }
  }
  const rawNextId = typeof raw.nextId === "number" && Number.isInteger(raw.nextId) && raw.nextId > 0 ? raw.nextId : 1;
  return {
    version: 1,
    nextId: Math.max(rawNextId, maxNumericId + 1),
    palettes
  };
}
var globalStore = new CachedWorldJsonStore(GLOBAL_PALETTE_KEY, sanitizeStore2, {
  chunked: true
});
var personalStore = new CachedPlayerJsonStore(PERSONAL_PALETTE_KEY, sanitizeStore2, {
  chunked: true
});
var ItemPaletteStorage = {
  loadGlobal() {
    return globalStore.get();
  },
  saveGlobal(data) {
    globalStore.set(data);
  },
  loadPersonal(player) {
    return personalStore.get(player);
  },
  savePersonal(player, data) {
    personalStore.set(player, data);
  }
};

// src/modules/ItemPalette/manager.ts
function isValidItemId(itemId) {
  try {
    new ItemStack13(itemId, 1);
    return true;
  } catch {
    return false;
  }
}
function normalizeName(raw) {
  return raw.trim().replace(/[\r\n]+/g, " ");
}
function normalizeIcon(raw) {
  const trimmed = raw.trim();
  if (trimmed.length > 0 && isValidItemId(trimmed)) {
    return trimmed;
  }
  return DEFAULT_PALETTE_ICON;
}
function loadScopeStore(scope, player) {
  return scope === "global" ? ItemPaletteStorage.loadGlobal() : ItemPaletteStorage.loadPersonal(player);
}
function saveScopeStore(scope, player, store) {
  if (scope === "global") {
    ItemPaletteStorage.saveGlobal(store);
  } else {
    ItemPaletteStorage.savePersonal(player, store);
  }
}
function padItems(items) {
  const result = items.slice(0, PALETTE_CONTENT_SLOTS);
  while (result.length < PALETTE_CONTENT_SLOTS) {
    result.push(void 0);
  }
  return result;
}
var ItemPaletteManager = {
  isAdmin,
  countFilledSlots(palette) {
    let count = 0;
    for (const slot of palette.slots) {
      if (slot !== null) count++;
    }
    return count;
  },
  listGlobal(playerIsAdmin) {
    return Object.values(ItemPaletteStorage.loadGlobal().palettes).filter((p) => playerIsAdmin || p.permission === "any").sort((a, b) => a.name.localeCompare(b.name));
  },
  listPersonal(player) {
    return Object.values(ItemPaletteStorage.loadPersonal(player).palettes).sort(
      (a, b) => a.name.localeCompare(b.name)
    );
  },
  getPalette(scope, player, id) {
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return void 0;
    }
    return store.palettes[id];
  },
  getVisibleTabs(player) {
    const admin = this.isAdmin(player);
    const tabs = [];
    for (const preset of BUILTIN_PALETTES) {
      if (preset.permission === "admin" && !admin) continue;
      let rawItems;
      if (preset.source === "customItems") {
        rawItems = CustomItemManager.getAll().filter((item) => player.commandPermissionLevel >= item.permissionLevel).map((item) => {
          try {
            return item.createItemStack();
          } catch {
            return void 0;
          }
        });
      } else {
        rawItems = (preset.items ?? []).map((entry) => createStaticItem(entry));
      }
      tabs.push({
        key: `builtin:${preset.id}`,
        id: preset.id,
        scope: "builtin",
        name: preset.name,
        icon: preset.icon,
        permission: preset.permission,
        items: padItems(rawItems)
      });
    }
    for (const palette of this.listGlobal(admin)) {
      tabs.push({
        key: `global:${palette.id}`,
        id: palette.id,
        scope: "global",
        name: palette.name,
        icon: palette.icon,
        permission: palette.permission,
        items: padItems(
          palette.slots.map((slot) => slot ? deserializeItemStack(slot) : void 0)
        )
      });
    }
    for (const palette of this.listPersonal(player)) {
      tabs.push({
        key: `personal:${palette.id}`,
        id: palette.id,
        scope: "personal",
        name: palette.name,
        icon: palette.icon,
        permission: "any",
        items: padItems(
          palette.slots.map((slot) => slot ? deserializeItemStack(slot) : void 0)
        )
      });
    }
    return tabs;
  },
  createPalette(scope, player, rawName, rawIcon, permission) {
    if (scope === "global" && !this.isAdmin(player)) {
      return { ok: false, error: "Admin permission is required for global palettes." };
    }
    const name = normalizeName(rawName);
    if (name.length === 0) {
      return { ok: false, error: "Palette name is required." };
    }
    if (name.length > MAX_PALETTE_NAME_LENGTH) {
      return {
        ok: false,
        error: `Palette name must be ${MAX_PALETTE_NAME_LENGTH} characters or fewer.`
      };
    }
    const store = loadScopeStore(scope, player);
    const maxCount = scope === "global" ? MAX_GLOBAL_PALETTES : MAX_PERSONAL_PALETTES;
    if (Object.keys(store.palettes).length >= maxCount) {
      return {
        ok: false,
        error: `Maximum ${maxCount} ${scope} palettes reached.`
      };
    }
    const id = `p${store.nextId++}`;
    const palette = {
      id,
      name,
      icon: normalizeIcon(rawIcon),
      permission: scope === "global" ? permission : "any",
      slots: new Array(PALETTE_CONTENT_SLOTS).fill(null),
      updatedAt: Date.now(),
      updatedBy: player.name
    };
    const nextStore = {
      version: 1,
      nextId: store.nextId,
      palettes: { ...store.palettes, [id]: palette }
    };
    saveScopeStore(scope, player, nextStore);
    return { ok: true, palette };
  },
  updatePaletteMeta(scope, player, id, patch) {
    if (scope === "global" && !this.isAdmin(player)) {
      return { ok: false, error: "Admin permission is required for global palettes." };
    }
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return { ok: false, error: "Palette not found." };
    }
    const current = store.palettes[id];
    const nextName = patch.name !== void 0 ? normalizeName(patch.name) : current.name;
    if (nextName.length === 0) {
      return { ok: false, error: "Palette name is required." };
    }
    if (nextName.length > MAX_PALETTE_NAME_LENGTH) {
      return {
        ok: false,
        error: `Palette name must be ${MAX_PALETTE_NAME_LENGTH} characters or fewer.`
      };
    }
    const updated = {
      ...current,
      name: nextName,
      icon: patch.icon !== void 0 ? normalizeIcon(patch.icon) : current.icon,
      permission: scope === "global" && patch.permission !== void 0 ? patch.permission : current.permission,
      updatedAt: Date.now(),
      updatedBy: player.name
    };
    saveScopeStore(scope, player, {
      version: 1,
      nextId: store.nextId,
      palettes: { ...store.palettes, [id]: updated }
    });
    return { ok: true, palette: updated };
  },
  updatePaletteSlots(scope, player, id, items) {
    if (scope === "global" && !this.isAdmin(player)) {
      return { ok: false, error: "Admin permission is required for global palettes." };
    }
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return { ok: false, error: "Palette not found." };
    }
    const slots = new Array(PALETTE_CONTENT_SLOTS).fill(null);
    let filledCount = 0;
    const limit = Math.min(items.length, PALETTE_CONTENT_SLOTS);
    for (let i = 0; i < limit; i++) {
      const item = items[i];
      if (!item) continue;
      slots[i] = serializeItemStack(item);
      filledCount++;
    }
    const updated = {
      ...store.palettes[id],
      slots,
      updatedAt: Date.now(),
      updatedBy: player.name
    };
    saveScopeStore(scope, player, {
      version: 1,
      nextId: store.nextId,
      palettes: { ...store.palettes, [id]: updated }
    });
    return { ok: true, palette: updated, filledCount };
  },
  deletePalette(scope, player, id) {
    if (scope === "global" && !this.isAdmin(player)) return false;
    const store = loadScopeStore(scope, player);
    if (!Object.prototype.hasOwnProperty.call(store.palettes, id)) {
      return false;
    }
    const nextPalettes = { ...store.palettes };
    delete nextPalettes[id];
    saveScopeStore(scope, player, {
      version: 1,
      nextId: store.nextId,
      palettes: nextPalettes
    });
    return true;
  }
};

// src/modules/ItemPalette/container.ts
var activeSessions = /* @__PURE__ */ new Map();
var openManageHandler;
function setOpenManageHandler(handler) {
  openManageHandler = handler;
}
function isUiMarker(item) {
  if (!item) return false;
  return item.getLore().includes(UI_MARKER_LORE);
}
function makeUiMarkerItem(typeId, nameTag, loreLines = []) {
  let stack;
  try {
    stack = new ItemStack14(typeId, 1);
  } catch {
    stack = new ItemStack14(MinecraftItemTypes.Paper, 1);
  }
  stack.nameTag = nameTag;
  try {
    stack.setLore([...loreLines, UI_MARKER_LORE]);
  } catch {
  }
  return stack;
}
function makeSpacerItem() {
  return makeUiMarkerItem(MinecraftItemTypes.GrayStainedGlassPane, " ");
}
function formatScopeLabel(scope) {
  switch (scope) {
    case "builtin":
      return "\xA78Built-in";
    case "global":
      return "\xA78Global";
    case "personal":
      return "\xA78Personal";
  }
}
function removeUiMarkersFromPlayer(player) {
  if (!player.isValid) return;
  try {
    const cursor = player.getComponent(EntityComponentTypes7.CursorInventory);
    if (cursor?.item && isUiMarker(cursor.item)) {
      cursor.clear();
    }
  } catch {
  }
  try {
    const container = player.getComponent(EntityComponentTypes7.Inventory)?.container;
    if (!container) return;
    for (let i = 0; i < container.size; i++) {
      const item = container.getItem(i);
      if (isUiMarker(item)) {
        container.setItem(i, void 0);
      }
    }
  } catch {
  }
}
function returnForeignItemToPlayer(player, item) {
  if (!player.isValid || isUiMarker(item)) return;
  try {
    const container = player.getComponent(EntityComponentTypes7.Inventory)?.container;
    const leftover = container ? container.addItem(item) : item;
    if (leftover) {
      player.dimension.spawnItem(leftover, player.location);
    }
  } catch {
    try {
      player.dimension.spawnItem(item, player.location);
    } catch {
    }
  }
}
function renderBrowserTab(vc, session) {
  const activeTab = session.tabs[session.activeTabIndex];
  const templates = new Array(
    PALETTE_CONTENT_SLOTS
  ).fill(void 0);
  if (activeTab) {
    for (let i = 0; i < PALETTE_CONTENT_SLOTS; i++) {
      const source = activeTab.items[i];
      if (source) {
        templates[i] = source.clone();
        vc.setItem(i, source.clone());
      } else {
        vc.setItem(i, void 0);
      }
    }
  } else {
    for (let i = 0; i < PALETTE_CONTENT_SLOTS; i++) {
      vc.setItem(i, void 0);
    }
  }
  session.templates = templates;
  const hasPrevPage = session.tabPage > 0;
  vc.setItem(
    SLOT_PREV_TABS,
    hasPrevPage ? makeUiMarkerItem(MinecraftItemTypes.Arrow, "\xA7e\u25C0 Prev Tabs", [
      `\xA77Page ${session.tabPage}`
    ]) : makeSpacerItem()
  );
  const startIndex = session.tabPage * VISIBLE_TAB_COUNT;
  for (let offset = 0; offset < VISIBLE_TAB_COUNT; offset++) {
    const tabIndex = startIndex + offset;
    const slot = SLOT_TAB_START + offset;
    const tab = session.tabs[tabIndex];
    if (!tab) {
      vc.setItem(slot, makeSpacerItem());
      continue;
    }
    const isActive = tabIndex === session.activeTabIndex;
    const title = isActive ? `\xA7a\u25B6 ${tab.name}` : `\xA7f${tab.name}`;
    const hint = isActive ? "\xA77[Active]" : "\xA77Click to switch";
    vc.setItem(slot, makeUiMarkerItem(tab.icon, title, [hint, formatScopeLabel(tab.scope)]));
  }
  const hasNextPage = startIndex + VISIBLE_TAB_COUNT < session.tabs.length;
  vc.setItem(
    SLOT_NEXT_TABS,
    hasNextPage ? makeUiMarkerItem(MinecraftItemTypes.Arrow, "\xA7eNext Tabs \u25B6", [
      `\xA77Page ${session.tabPage + 2}`
    ]) : makeSpacerItem()
  );
  vc.setItem(
    SLOT_MANAGE,
    makeUiMarkerItem(MinecraftItemTypes.WritableBook, "\xA7eManage Palettes", [
      "\xA77Create / Edit / Delete"
    ])
  );
}
function handleBrowserItemChange(vc, session, slot, newItem) {
  const player = session.player;
  if (!player.isValid) return;
  if (slot >= PALETTE_CONTENT_SLOTS) {
    if (newItem && !isUiMarker(newItem)) {
      returnForeignItemToPlayer(player, newItem);
    }
    removeUiMarkersFromPlayer(player);
    system29.run(() => {
      removeUiMarkersFromPlayer(player);
    });
    const maxTabPage = Math.max(
      0,
      Math.ceil(session.tabs.length / VISIBLE_TAB_COUNT) - 1
    );
    if (slot === SLOT_PREV_TABS) {
      if (session.tabPage > 0) {
        session.tabPage--;
      }
      renderBrowserTab(vc, session);
      return;
    }
    if (slot === SLOT_NEXT_TABS) {
      if (session.tabPage < maxTabPage) {
        session.tabPage++;
      }
      renderBrowserTab(vc, session);
      return;
    }
    if (slot === SLOT_MANAGE) {
      session.openManageOnClose = true;
      try {
        vc.close(player);
      } catch {
      }
      return;
    }
    if (slot >= SLOT_TAB_START && slot < SLOT_TAB_START + VISIBLE_TAB_COUNT) {
      const targetTabIndex = session.tabPage * VISIBLE_TAB_COUNT + (slot - SLOT_TAB_START);
      if (targetTabIndex >= 0 && targetTabIndex < session.tabs.length) {
        session.activeTabIndex = targetTabIndex;
      }
      renderBrowserTab(vc, session);
    }
    return;
  }
  const template = session.templates[slot];
  if (newItem) {
    if (isUiMarker(newItem)) {
      removeUiMarkersFromPlayer(player);
      system29.run(() => {
        removeUiMarkersFromPlayer(player);
      });
    } else if (!template || newItem.typeId !== template.typeId || newItem.nameTag !== template.nameTag) {
      returnForeignItemToPlayer(player, newItem);
    }
  }
  vc.setItem(slot, template ? template.clone() : void 0);
}
world22.afterEvents.virtualContainerItemChange.subscribe((ev) => {
  const session = activeSessions.get(ev.container);
  if (!session || session.kind !== "browser") return;
  if (ev.player.id !== session.player.id) return;
  handleBrowserItemChange(ev.container, session, ev.slot, ev.itemStack);
});
world22.afterEvents.virtualContainerClose.subscribe((ev) => {
  const session = activeSessions.get(ev.container);
  if (!session) return;
  activeSessions.delete(ev.container);
  if (session.kind === "browser") {
    if (ev.player.isValid) {
      removeUiMarkersFromPlayer(ev.player);
    }
    if (session.openManageOnClose && openManageHandler && ev.player.isValid) {
      const handler = openManageHandler;
      const player = ev.player;
      system29.run(() => {
        if (!player.isValid) return;
        void handler(player);
      });
    }
    return;
  }
  if (session.kind === "editor") {
    if (ev.reason === VirtualContainerCloseReason.UserBusy) return;
    if (!ev.player.isValid) return;
    const res = ItemPaletteManager.updatePaletteSlots(
      session.scope,
      ev.player,
      session.paletteId,
      ev.items
    );
    if (res.ok) {
      ev.player.sendMessage(
        messageBuilder(
          `Saved palette "${session.paletteName}" (${res.filledCount} slot(s)).`,
          "ItemPalette"
        )
      );
    } else {
      ev.player.sendMessage(messageBuilder(res.error, "ItemPalette"));
    }
  }
});
async function openVirtualContainerWithRetry(player, vc, maxAttempts = 6) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (!player.isValid) return false;
    try {
      vc.open(player);
      return true;
    } catch (err) {
      if (err instanceof VirtualContainerOpenError) {
        const retryable = err.reason === VirtualContainerOpenErrorReason.PreviousScreenClosing || err.reason === VirtualContainerOpenErrorReason.ContainerScreenOpen || err.reason === VirtualContainerOpenErrorReason.PlayerNotReady;
        if (retryable && attempt < maxAttempts - 1) {
          await system29.waitTicks(2);
          continue;
        }
        player.sendMessage(
          messageBuilder(`Could not open palette (${err.reason}).`, "ItemPalette")
        );
        return false;
      }
      Logger.warn("[ItemPalette] Failed to open VirtualContainer:", err);
      return false;
    }
  }
  return false;
}
function findInitialTabIndex(tabs, query) {
  if (!query || query.trim().length === 0) return 0;
  const lower = query.trim().toLowerCase();
  const exactId = tabs.findIndex(
    (t) => t.id.toLowerCase() === lower || t.key.toLowerCase() === lower
  );
  if (exactId >= 0) return exactId;
  const nameMatch = tabs.findIndex((t) => t.name.toLowerCase().includes(lower));
  return nameMatch >= 0 ? nameMatch : 0;
}
async function openPaletteBrowser(player, initialTabQuery) {
  if (!player.isValid) return;
  const tabs = ItemPaletteManager.getVisibleTabs(player);
  const activeTabIndex = findInitialTabIndex(tabs, initialTabQuery);
  const tabPage = Math.floor(activeTabIndex / VISIBLE_TAB_COUNT);
  const vc = world22.virtualContainerManager.create({
    size: BROWSER_CONTAINER_SIZE,
    title: "Item Palette"
  });
  const session = {
    kind: "browser",
    player,
    tabs,
    activeTabIndex,
    tabPage,
    templates: new Array(PALETTE_CONTENT_SLOTS).fill(void 0),
    openManageOnClose: false
  };
  renderBrowserTab(vc, session);
  activeSessions.set(vc, session);
  const opened = await openVirtualContainerWithRetry(player, vc);
  if (!opened) {
    activeSessions.delete(vc);
  }
}
async function openPaletteEditor(player, scope, paletteId) {
  if (!player.isValid) return;
  if (scope === "global" && !ItemPaletteManager.isAdmin(player)) {
    player.sendMessage(
      messageBuilder("Admin permission is required to edit global palettes.", "ItemPalette")
    );
    return;
  }
  const palette = ItemPaletteManager.getPalette(scope, player, paletteId);
  if (!palette) {
    player.sendMessage(messageBuilder("Palette not found.", "ItemPalette"));
    return;
  }
  const vc = world22.virtualContainerManager.create({
    size: PALETTE_CONTENT_SLOTS,
    title: `Edit: ${palette.name}`
  });
  for (let i = 0; i < PALETTE_CONTENT_SLOTS; i++) {
    const slot = palette.slots[i];
    if (!slot) continue;
    const stack = deserializeItemStack(slot);
    if (stack) {
      vc.setItem(i, stack);
    }
  }
  const session = {
    kind: "editor",
    player,
    scope,
    paletteId: palette.id,
    paletteName: palette.name
  };
  activeSessions.set(vc, session);
  const opened = await openVirtualContainerWithRetry(player, vc);
  if (!opened) {
    activeSessions.delete(vc);
    return;
  }
  player.sendMessage(
    messageBuilder("Place items in the slots and close to save.", "ItemPalette")
  );
}

// src/modules/ItemPalette/form.ts
import {
  EntityComponentTypes as EntityComponentTypes8,
  EquipmentSlot as EquipmentSlot4
} from "@minecraft/server";
import {
  CustomForm as CustomForm21,
  ObservableNumber as ObservableNumber11,
  ObservableString as ObservableString10
} from "@minecraft/server-ui";
var PERMISSION_VALUES2 = ["any", "admin"];
var PERMISSION_ITEMS = [
  { label: "Any (Everyone)", value: 0 },
  { label: "Admin Only", value: 1 }
];
var showPaletteMetaForm = async (player, scope, existing) => {
  if (!player.isValid) return void 0;
  const isEdit = existing !== void 0;
  const scopeTitle = scope === "global" ? "Global" : "Personal";
  const form = new CustomForm21(
    player,
    isEdit ? `Edit ${scopeTitle} Palette` : `New ${scopeTitle} Palette`
  );
  const state2 = {
    action: void 0
  };
  const nameObs = new ObservableString10(existing?.name ?? "", {
    clientWritable: true
  });
  const iconObs = new ObservableString10(existing?.icon ?? DEFAULT_PALETTE_ICON, {
    clientWritable: true
  });
  const permObs = new ObservableNumber11(
    existing?.permission === "admin" ? 1 : 0,
    { clientWritable: true }
  );
  form.textField("Name", nameObs);
  form.textField("Icon Item ID (e.g. minecraft:chest)", iconObs);
  form.button("Use Held Item as Icon", () => {
    if (!player.isValid) return;
    const held = player.getComponent(EntityComponentTypes8.Equippable)?.getEquipment(EquipmentSlot4.Mainhand);
    if (held) {
      iconObs.setData(held.typeId);
    }
  });
  if (scope === "global") {
    form.dropdown("Permission", permObs, PERMISSION_ITEMS);
  }
  addTwoButtonRow(
    form,
    isEdit ? "Save" : "Create & Edit Items",
    () => {
      state2.action = "save";
    },
    "Cancel",
    () => {
      state2.action = "cancel";
    }
  );
  const closedReason = await showCustomForm(player, form, "ItemPalette");
  if (closedReason === void 0 || state2.action !== "save") return void 0;
  const permission = scope === "global" ? PERMISSION_VALUES2[Math.round(permObs.getData())] ?? "any" : "any";
  const result = isEdit ? ItemPaletteManager.updatePaletteMeta(scope, player, existing.id, {
    name: nameObs.getData(),
    icon: iconObs.getData(),
    permission
  }) : ItemPaletteManager.createPalette(
    scope,
    player,
    nameObs.getData(),
    iconObs.getData(),
    permission
  );
  if (!result.ok) {
    player.sendMessage(messageBuilder(result.error, "ItemPalette"));
    return void 0;
  }
  player.sendMessage(
    messageBuilder(
      `${isEdit ? "Updated" : "Created"} ${scope} palette "${result.palette.name}".`,
      "ItemPalette"
    )
  );
  return result.palette;
};
var showPaletteActionsForm = async (player, scope, paletteId) => {
  while (player.isValid) {
    const palette = ItemPaletteManager.getPalette(scope, player, paletteId);
    if (!palette) return true;
    const filledCount = ItemPaletteManager.countFilledSlots(palette);
    const form = new CustomForm21(player, palette.name);
    const state2 = { action: void 0 };
    form.label(indentLabel(`Scope: ${scope === "global" ? "Global" : "Personal"}`));
    form.label(indentLabel(`Icon: ${palette.icon}`));
    form.label(indentLabel(`Items: ${filledCount} / 45 slot(s)`));
    if (scope === "global") {
      form.label(indentLabel(`Permission: ${palette.permission}`));
    }
    form.divider();
    form.button("Open Palette", () => {
      state2.action = "open";
      form.close();
    });
    form.button("Edit Items (Chest)", () => {
      state2.action = "editItems";
      form.close();
    });
    addTwoButtonRow(
      form,
      "Edit Info",
      () => {
        state2.action = "editMeta";
      },
      "Delete",
      () => {
        state2.action = "delete";
      }
    );
    form.button("Back", () => {
      state2.action = "back";
      form.close();
    });
    const closedReason = await showCustomForm(player, form, "ItemPalette");
    if (closedReason === void 0 || !state2.action) return false;
    if (state2.action === "back") return true;
    if (state2.action === "open") {
      if (!await waitNextFormTick(player)) return false;
      await openPaletteBrowser(player, `${scope}:${palette.id}`);
      return false;
    }
    if (state2.action === "editItems") {
      if (!await waitNextFormTick(player)) return false;
      await openPaletteEditor(player, scope, palette.id);
      return false;
    }
    if (state2.action === "editMeta") {
      if (!await waitNextFormTick(player)) return false;
      await showPaletteMetaForm(player, scope, palette);
      if (!await waitNextFormTick(player)) return false;
      continue;
    }
    if (state2.action === "delete") {
      if (!await waitNextFormTick(player)) return false;
      const confirmed = await confirmDialog(player, {
        title: "Delete Palette",
        body: `Delete ${scope} palette "${palette.name}"?`,
        confirmLabel: "Delete",
        cancelLabel: "Cancel",
        logTag: "ItemPalette"
      });
      if (confirmed) {
        if (ItemPaletteManager.deletePalette(scope, player, palette.id)) {
          player.sendMessage(
            messageBuilder(`Deleted palette "${palette.name}".`, "ItemPalette")
          );
          return true;
        }
        player.sendMessage(
          messageBuilder("Failed to delete palette.", "ItemPalette")
        );
      }
      if (!await waitNextFormTick(player)) return false;
    }
  }
  return false;
};
var itemPaletteForm = async (player) => {
  if (!player.isValid) return;
  while (player.isValid) {
    const admin = ItemPaletteManager.isAdmin(player);
    const builtins = BUILTIN_PALETTES.filter(
      (p) => p.permission === "any" || admin
    );
    const globalPalettes = ItemPaletteManager.listGlobal(admin);
    const personalPalettes = ItemPaletteManager.listPersonal(player);
    const form = new CustomForm21(player, "Item Palette");
    const state2 = { action: void 0 };
    form.button("Open Palette Container", () => {
      state2.action = { type: "openBrowser" };
      form.close();
    });
    form.divider();
    form.header("Built-in Palettes");
    for (const preset of builtins) {
      form.button(preset.name, () => {
        state2.action = { type: "openBrowser", tabQuery: preset.id };
        form.close();
      });
    }
    form.divider();
    form.header("Global Palettes");
    if (admin) {
      form.button("+ New Global Palette", () => {
        state2.action = { type: "create", scope: "global" };
        form.close();
      });
    }
    if (globalPalettes.length === 0) {
      form.label(indentLabel("No global palettes."));
    } else {
      for (const palette of globalPalettes) {
        const count = ItemPaletteManager.countFilledSlots(palette);
        const permTag = palette.permission === "admin" ? " [ADMIN]" : "";
        form.button(`[GLOBAL] ${palette.name}`, () => {
          state2.action = admin ? { type: "manage", scope: "global", paletteId: palette.id } : { type: "openBrowser", tabQuery: `global:${palette.id}` };
          form.close();
        });
        form.label(indentLabel(`${count} slot(s)${permTag}`));
      }
    }
    form.divider();
    form.header("Personal Palettes");
    form.button("+ New Personal Palette", () => {
      state2.action = { type: "create", scope: "personal" };
      form.close();
    });
    if (personalPalettes.length === 0) {
      form.label(indentLabel("No personal palettes."));
    } else {
      for (const palette of personalPalettes) {
        const count = ItemPaletteManager.countFilledSlots(palette);
        form.button(`[MY] ${palette.name}`, () => {
          state2.action = {
            type: "manage",
            scope: "personal",
            paletteId: palette.id
          };
          form.close();
        });
        form.label(indentLabel(`${count} slot(s)`));
      }
    }
    form.closeButton();
    const closedReason = await showCustomForm(player, form, "ItemPalette");
    if (closedReason === void 0 || !state2.action) return;
    if (state2.action.type === "openBrowser") {
      if (!await waitNextFormTick(player)) return;
      await openPaletteBrowser(player, state2.action.tabQuery);
      return;
    }
    if (state2.action.type === "create") {
      const scope = state2.action.scope;
      if (!await waitNextFormTick(player)) return;
      const created = await showPaletteMetaForm(player, scope);
      if (created) {
        if (!await waitNextFormTick(player)) return;
        await openPaletteEditor(player, scope, created.id);
        return;
      }
      if (!await waitNextFormTick(player)) return;
      continue;
    }
    if (state2.action.type === "manage") {
      if (!await waitNextFormTick(player)) return;
      const goBack = await showPaletteActionsForm(
        player,
        state2.action.scope,
        state2.action.paletteId
      );
      if (!goBack) return;
      if (!await waitNextFormTick(player)) return;
    }
  }
};
setOpenManageHandler(itemPaletteForm);
registerManifestMainForm("ItemPalette.browser", (player) => openPaletteBrowser(player));

// src/modules/ItemPalette/commands.ts
var paletteCommand = new CustomCommandBuilder().setName("palette").setDescription("Open item palette virtual container or manager").setPermissionLevel(CommandPermissionLevel23.Any).enum("paletteaction", ["open", "manage"], true).string("name", true).handler((origin, rawAction, rawName) => {
  if (!(origin.sourceEntity instanceof Player24)) {
    return CustomCommandBuilder.failure(
      "This command can only be executed by a player."
    );
  }
  const player = origin.sourceEntity;
  const action = typeof rawAction === "string" ? rawAction : "open";
  const name = typeof rawName === "string" ? rawName : void 0;
  if (action === "manage") {
    system30.run(() => {
      if (!player.isValid) return;
      void itemPaletteForm(player);
    });
    return CustomCommandBuilder.success();
  }
  system30.run(() => {
    if (!player.isValid) return;
    void openPaletteBrowser(player, name);
  });
  return CustomCommandBuilder.success();
});
CustomCommandManager.register(paletteCommand);
