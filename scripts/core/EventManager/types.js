// @ts-check
import {
    ChatSendBeforeEvent,
    EffectAddBeforeEvent,
    EntityHealBeforeEvent,
    EntityHurtBeforeEvent,
    EntityItemPickupBeforeEvent,
    EntityRemoveBeforeEvent,
    EntityTamedBeforeEvent,
    ExplosionBeforeEvent,
    ItemUseBeforeEvent,
    PlayerBreakBlockBeforeEvent,
    PlayerGameModeChangeBeforeEvent,
    PlayerInteractWithBlockBeforeEvent,
    PlayerInteractWithEntityBeforeEvent,
    PlayerItemAttackEntityBeforeEvent,
    PlayerLeaveBeforeEvent,
    PlayerPlaceBlockBeforeEvent,
    WeatherChangeBeforeEvent,
    WorldClockOnRestartBeforeEvent,
    BlockContainerClosedAfterEvent,
    BlockContainerOpenedAfterEvent,
    BlockExplodeAfterEvent,
    ButtonPushAfterEvent,
    ChatSendAfterEvent,
    DataDrivenEntityTriggerAfterEvent,
    EffectAddAfterEvent,
    EntityContainerClosedAfterEvent,
    EntityContainerOpenedAfterEvent,
    EntityDieAfterEvent,
    EntityHealAfterEvent,
    EntityHealthChangedAfterEvent,
    EntityHitBlockAfterEvent,
    EntityHitEntityAfterEvent,
    EntityHurtAfterEvent,
    EntityItemDropAfterEvent,
    EntityItemPickupAfterEvent,
    EntityLoadAfterEvent,
    EntityRemoveAfterEvent,
    EntitySpawnAfterEvent,
    EntityStartSneakingAfterEvent,
    EntityStopSneakingAfterEvent,
    EntityTamedAfterEvent,
    EntityUpgradeAfterEvent,
    ExplosionAfterEvent,
    GameRuleChangeAfterEvent,
    ItemCompleteUseAfterEvent,
    ItemReleaseUseAfterEvent,
    ItemStartUseAfterEvent,
    ItemStartUseOnAfterEvent,
    ItemStopUseAfterEvent,
    ItemStopUseOnAfterEvent,
    ItemUseAfterEvent,
    LeverActionAfterEvent,
    MessageReceiveAfterEvent,
    PackSettingChangeAfterEvent,
    PistonActivateAfterEvent,
    PlayerBreakBlockAfterEvent,
    PlayerButtonInputAfterEvent,
    PlayerCancelBreakingBlockAfterEvent,
    PlayerCraftRecipeAfterEvent,
    PlayerCursorItemGrabAfterEvent,
    PlayerCursorItemReleaseAfterEvent,
    PlayerDimensionChangeAfterEvent,
    PlayerEmoteAfterEvent,
    PlayerGameModeChangeAfterEvent,
    PlayerHotbarSelectedSlotChangeAfterEvent,
    PlayerInputModeChangeAfterEvent,
    PlayerInputPermissionCategoryChangeAfterEvent,
    PlayerInteractWithBlockAfterEvent,
    PlayerInteractWithEntityAfterEvent,
    PlayerInventoryItemChangeAfterEvent,
    PlayerJoinAfterEvent,
    PlayerLeaveAfterEvent,
    PlayerPlaceBlockAfterEvent,
    PlayerSpawnAfterEvent,
    PlayerStartBreakingBlockAfterEvent,
    PlayerSwingStartAfterEvent,
    PlayerUseNameTagAfterEvent,
    PressurePlatePopAfterEvent,
    PressurePlatePushAfterEvent,
    ProjectileHitBlockAfterEvent,
    ProjectileHitEntityAfterEvent,
    SoundCompletedAfterEvent,
    TargetBlockHitAfterEvent,
    TripWireTripAfterEvent,
    WeatherChangeAfterEvent,
    WorldClockOnPausedAfterEvent,
    WorldClockOnResumedAfterEvent,
    WorldClockOnTimeMarkerAfterEvent,
    WorldClockOnTimeModifiedAfterEvent,
    WorldLoadAfterEvent,
    ShutdownEvent,
    StartupEvent,
    WatchdogTerminateBeforeEvent,
    ScriptEventCommandMessageAfterEvent,
} from "@minecraft/server";

/**
 * @typedef {Object} WorldBeforeEventMap
 * @property {ChatSendBeforeEvent} chatSend
 * @property {EffectAddBeforeEvent} effectAdd
 * @property {EntityHealBeforeEvent} entityHeal
 * @property {EntityHurtBeforeEvent} entityHurt
 * @property {EntityItemPickupBeforeEvent} entityItemPickup
 * @property {EntityRemoveBeforeEvent} entityRemove
 * @property {EntityTamedBeforeEvent} entityTamed
 * @property {ExplosionBeforeEvent} explosion
 * @property {ItemUseBeforeEvent} itemUse
 * @property {PlayerBreakBlockBeforeEvent} playerBreakBlock
 * @property {PlayerGameModeChangeBeforeEvent} playerGameModeChange
 * @property {PlayerInteractWithBlockBeforeEvent} playerInteractWithBlock
 * @property {PlayerInteractWithEntityBeforeEvent} playerInteractWithEntity
 * @property {PlayerItemAttackEntityBeforeEvent} playerItemAttackEntity
 * @property {PlayerLeaveBeforeEvent} playerLeave
 * @property {PlayerPlaceBlockBeforeEvent} playerPlaceBlock
 * @property {WeatherChangeBeforeEvent} weatherChange
 * @property {WorldClockOnRestartBeforeEvent} worldClockOnRestart
 */

/**
 * @typedef {Object} WorldAfterEventMap
 * @property {BlockContainerClosedAfterEvent} blockContainerClosed
 * @property {BlockContainerOpenedAfterEvent} blockContainerOpened
 * @property {BlockExplodeAfterEvent} blockExplode
 * @property {ButtonPushAfterEvent} buttonPush
 * @property {ChatSendAfterEvent} chatSend
 * @property {DataDrivenEntityTriggerAfterEvent} dataDrivenEntityTrigger
 * @property {EffectAddAfterEvent} effectAdd
 * @property {EntityContainerClosedAfterEvent} entityContainerClosed
 * @property {EntityContainerOpenedAfterEvent} entityContainerOpened
 * @property {EntityDieAfterEvent} entityDie
 * @property {EntityHealAfterEvent} entityHeal
 * @property {EntityHealthChangedAfterEvent} entityHealthChanged
 * @property {EntityHitBlockAfterEvent} entityHitBlock
 * @property {EntityHitEntityAfterEvent} entityHitEntity
 * @property {EntityHurtAfterEvent} entityHurt
 * @property {EntityItemDropAfterEvent} entityItemDrop
 * @property {EntityItemPickupAfterEvent} entityItemPickup
 * @property {EntityLoadAfterEvent} entityLoad
 * @property {EntityRemoveAfterEvent} entityRemove
 * @property {EntitySpawnAfterEvent} entitySpawn
 * @property {EntityStartSneakingAfterEvent} entityStartSneaking
 * @property {EntityStopSneakingAfterEvent} entityStopSneaking
 * @property {EntityTamedAfterEvent} entityTamed
 * @property {EntityUpgradeAfterEvent} entityUpgrade
 * @property {ExplosionAfterEvent} explosion
 * @property {GameRuleChangeAfterEvent} gameRuleChange
 * @property {ItemCompleteUseAfterEvent} itemCompleteUse
 * @property {ItemReleaseUseAfterEvent} itemReleaseUse
 * @property {ItemStartUseAfterEvent} itemStartUse
 * @property {ItemStartUseOnAfterEvent} itemStartUseOn
 * @property {ItemStopUseAfterEvent} itemStopUse
 * @property {ItemStopUseOnAfterEvent} itemStopUseOn
 * @property {ItemUseAfterEvent} itemUse
 * @property {LeverActionAfterEvent} leverAction
 * @property {MessageReceiveAfterEvent} messageReceive
 * @property {PackSettingChangeAfterEvent} packSettingChange
 * @property {PistonActivateAfterEvent} pistonActivate
 * @property {PlayerBreakBlockAfterEvent} playerBreakBlock
 * @property {PlayerButtonInputAfterEvent} playerButtonInput
 * @property {PlayerCancelBreakingBlockAfterEvent} playerCancelBreakingBlock
 * @property {PlayerCraftRecipeAfterEvent} playerCraftRecipe
 * @property {PlayerCursorItemGrabAfterEvent} playerCursorItemGrab
 * @property {PlayerCursorItemReleaseAfterEvent} playerCursorItemRelease
 * @property {PlayerDimensionChangeAfterEvent} playerDimensionChange
 * @property {PlayerEmoteAfterEvent} playerEmote
 * @property {PlayerGameModeChangeAfterEvent} playerGameModeChange
 * @property {PlayerHotbarSelectedSlotChangeAfterEvent} playerHotbarSelectedSlotChange
 * @property {PlayerInputModeChangeAfterEvent} playerInputModeChange
 * @property {PlayerInputPermissionCategoryChangeAfterEvent} playerInputPermissionCategoryChange
 * @property {PlayerInteractWithBlockAfterEvent} playerInteractWithBlock
 * @property {PlayerInteractWithEntityAfterEvent} playerInteractWithEntity
 * @property {PlayerInventoryItemChangeAfterEvent} playerInventoryItemChange
 * @property {PlayerJoinAfterEvent} playerJoin
 * @property {PlayerLeaveAfterEvent} playerLeave
 * @property {PlayerPlaceBlockAfterEvent} playerPlaceBlock
 * @property {PlayerSpawnAfterEvent} playerSpawn
 * @property {PlayerStartBreakingBlockAfterEvent} playerStartBreakingBlock
 * @property {PlayerSwingStartAfterEvent} playerSwingStart
 * @property {PlayerUseNameTagAfterEvent} playerUseNameTag
 * @property {PressurePlatePopAfterEvent} pressurePlatePop
 * @property {PressurePlatePushAfterEvent} pressurePlatePush
 * @property {ProjectileHitBlockAfterEvent} projectileHitBlock
 * @property {ProjectileHitEntityAfterEvent} projectileHitEntity
 * @property {SoundCompletedAfterEvent} soundCompleted
 * @property {TargetBlockHitAfterEvent} targetBlockHit
 * @property {TripWireTripAfterEvent} tripWireTrip
 * @property {WeatherChangeAfterEvent} weatherChange
 * @property {WorldClockOnPausedAfterEvent} worldClockOnPaused
 * @property {WorldClockOnResumedAfterEvent} worldClockOnResumed
 * @property {WorldClockOnTimeMarkerAfterEvent} worldClockOnTimeMarker
 * @property {WorldClockOnTimeModifiedAfterEvent} worldClockOnTimeModified
 * @property {WorldLoadAfterEvent} worldLoad
 */

/**
 * @typedef {Object} SystemBeforeEventMap
 * @property {ShutdownEvent} shutdown
 * @property {StartupEvent} startup
 * @property {WatchdogTerminateBeforeEvent} watchdogTerminate
 */

/**
 * @typedef {Object} SystemAfterEventMap
 * @property {ScriptEventCommandMessageAfterEvent} scriptEventReceive
 */