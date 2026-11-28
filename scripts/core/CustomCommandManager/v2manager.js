// @ts-check

import {
  CommandPermissionLevel,
  CustomCommandOrigin,
  CustomCommandParamType,
  CustomCommandStatus,
  StartupEvent,
  system,
} from "@minecraft/server";
import { CustomCommandConfig } from "./config";

/**
 * this is CustomCommandManager for Minecraft Bedrock ScriptAPI
 * v 1.0.0
 * last modified 2026 1121
 */

const config = CustomCommandConfig;
/**
 * @type {((arg0: StartupEvent) => void)[]}
 */
const CustomCommandLoaders = [];
system.beforeEvents.startup.subscribe((ev) => {
  for (const loader of CustomCommandLoaders) {
    loader(ev);
  }
});

class CustomCommandManager {
  /**
   * @param {CustomCommandBuilder} customCommand
   */
  static register(customCommand) {
    /**@param {StartupEvent} ev */
    const loader = (ev) => {
      const customCommandRegistry = ev.customCommandRegistry;
      for (const CCenum of customCommand._CCenums) {
        customCommandRegistry.registerEnum(CCenum.name, CCenum.values);
      }
      if (
        customCommand._name !== undefined &&
        customCommand._description !== undefined &&
        customCommand._permissionLevel !== undefined
      ) {
        const customCommandData = {
          name: customCommand._name,
          description: customCommand._description,
          permissionLevel: customCommand._permissionLevel,
          cheatsRequired: customCommand._cheatsRequired,
          mandatoryParameters: customCommand._mandatoryParameters,
          optionalParameters: customCommand._optionalParameters,
        };
        if (customCommand._handler) {
          customCommandRegistry.registerCommand(
            customCommandData,
            customCommand._handler,
          );
        } else {
          throw new Error("The handler is undefined.");
        }
      } else {
        throw new Error(
          "The parameters name, description, or permissionLevel is missing.\n" +
            `name:${customCommand._name}, description:${customCommand._description}, permissionLevel:${customCommand._permissionLevel}`,
        );
      }
    };
    CustomCommandLoaders.push(loader);
  }
}

class CustomCommandBuilder {
  /**
   * @param {string | undefined} [message = undefined]
   * @returns {import('@minecraft/server').CustomCommandResult}
   */
  static success(message = undefined) {
    return { message: message, status: CustomCommandStatus.Success };
  }
  /**
   * @param {string | undefined} [message = undefined]
   * @returns {import('@minecraft/server').CustomCommandResult}
   */
  static failure(message = undefined) {
    return { message: message, status: CustomCommandStatus.Failure };
  }

  /** @type {string | undefined} */
  _name;
  /** @type {string | undefined} */
  _description;
  /** @type {import('@minecraft/server').CommandPermissionLevel | undefined} */
  _permissionLevel;
  /** @type {boolean} */
  _cheatsRequired;

  /** @type {import('@minecraft/server').CustomCommandParameter[]} */
  _mandatoryParameters;
  /** @type {import('@minecraft/server').CustomCommandParameter[]} */
  _optionalParameters;
  /** @type {import('./types').CustomCommandEnum[]} */
  _CCenums;
  /** @type {null | ((arg0: CustomCommandOrigin, ...args: any[])=>(import('@minecraft/server').CustomCommandResult | undefined))} */
  _handler;

  constructor() {
    this._name = undefined;
    this._description = undefined;
    this._permissionLevel = undefined;
    this._cheatsRequired = config.defaultSettings.cheatsRequired;
    this._mandatoryParameters = [];
    this._optionalParameters = [];
    this._CCenums = [];
    this._handler = null;
  }

  /**
   * Prepends the namespace to a given name and converts it to lower case.
   * @param {string} name
   * @returns {string}
   */
  #getNamespacedName(name) {
    return `${config.NAME_SPACE}:${name.toLowerCase()}`;
  }

  /**
   * Adds a command parameter, ensuring that mandatory parameters are not added after optional ones.
   * @param {import('@minecraft/server').CustomCommandParameter} customCommandParameter
   * @param {boolean} isOptional
   */
  #addParameter(customCommandParameter, isOptional) {
    if (isOptional) {
      this._optionalParameters.push(customCommandParameter);
      return;
    }
    if (this._optionalParameters.length > 0) {
      throw new Error(
        "You cannot add a mandatory parameter after adding an optional parameter.",
      );
    }
    this._mandatoryParameters.push(customCommandParameter);
  }

  /**
   * Creates a parameter object and adds it to the command.
   * @param {string} name
   * @param {import('@minecraft/server').CustomCommandParamType} type
   * @param {boolean} isOptional
   */
  #createAndAddParameter(name, type, isOptional) {
    this.#addParameter(
      {
        name: this.#getNamespacedName(name),
        type: type,
      },
      isOptional,
    );
  }

  /**
   * @deprecated
   * @param {import('./types').CustomCommandDetails} customCommandDetails
   */
  details(customCommandDetails) {
    this.name = this.#getNamespacedName(customCommandDetails.name);
    this.description = customCommandDetails.description;
    this.permissionLevel = customCommandDetails.permissionLevel;
    if (customCommandDetails.cheatsRequired !== undefined)
      this.cheatsRequired = customCommandDetails.cheatsRequired;
    return this;
  }

  /** @param {string} name */
  setName(name) {
    this.name = this.#getNamespacedName(name);
    return this;
  }
  /** @param {string} contents */
  setDescription(contents) {
    this.description = contents;
    return this;
  }
  /** @param {CommandPermissionLevel} permissionLevel*/
  setPermissionLevel(permissionLevel) {
    this.permissionLevel = permissionLevel;
    return this;
  }
  /** @param {boolean} cheatsRequired */
  setCheatsRequired(cheatsRequired) {
    this.cheatsRequired = cheatsRequired;
  }
  // ------parameters------

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  blockType(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.BlockType,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  boolean(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.Boolean,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  entitySelector(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.EntitySelector,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  entityType(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.EntityType,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {string[]} values
   * @param {boolean} [isOptional=false] default false
   */
  enum(name, values, isOptional = false) {
    const namespacedName = this.#getNamespacedName(name);
    this.#addParameter(
      {
        name: namespacedName,
        type: CustomCommandParamType.Enum,
      },
      isOptional,
    );

    this._CCenums.push({
      name: namespacedName,
      values: values,
    });

    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  float(name, isOptional = false) {
    this.#createAndAddParameter(name, CustomCommandParamType.Float, isOptional);
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  integer(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.Integer,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  itemtype(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.ItemType,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  location(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.Location,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  playerSelector(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.PlayerSelector,
      isOptional,
    );
    return this;
  }

  /**
   * @param {string} name
   * @param {boolean} [isOptional=false] default false
   */
  string(name, isOptional = false) {
    this.#createAndAddParameter(
      name,
      CustomCommandParamType.String,
      isOptional,
    );
    return this;
  }

  // ------handler------

  /**
   * @param {(arg0: CustomCommandOrigin, ...args: any[])=>import('@minecraft/server').CustomCommandResult | undefined} handler
   */
  handler(handler) {
    this._handler = handler;
    return this;
  }
}

export { CustomCommandManager };
