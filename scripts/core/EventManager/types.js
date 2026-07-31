// @ts-check

import {
    BlockContainerClosedAfterEvent,
    BlockContainerOpenedAfterEvent,
    BlockExplodeAfterEvent,
    ButtonPushAfterEvent,
    ChatSendAfterEvent,
    ChatSendBeforeEvent,
    DataDrivenEntityTriggerAfterEvent,
    EffectAddAfterEvent,
    EffectAddBeforeEvent,
    EntityContainerClosedAfterEvent,
    EntityContainerOpenedAfterEvent,
    EntityDieAfterEvent,
    EntityHealAfterEvent,
    EntityHealBeforeEvent,
    EntityHealthChangedAfterEvent,
    EntityHitBlockAfterEvent,
    EntityHitEntityAfterEvent,
    EntityHurtAfterEvent,
    EntityHurtBeforeEvent,
    EntityItemDropAfterEvent,
    EntityItemPickupAfterEvent,
    EntityItemPickupBeforeEvent,
    EntityLoadAfterEvent,
    EntityRemoveAfterEvent,
    EntityRemoveBeforeEvent,
    EntitySpawnAfterEvent,
    EntityStartSneakingAfterEvent,
    EntityUpgradeAfterEvent,
    ExplosionAfterEvent,
    ExplosionBeforeEvent,
    GameRuleChangeAfterEvent,
    ItemCompleteUseAfterEvent,
    ItemReleaseUseAfterEvent,
    ItemStartUseAfterEvent,
    ItemStartUseOnAfterEvent,
    ItemStopUseAfterEvent,
    ItemStopUseOnAfterEvent,
    ItemUseAfterEvent,
    ItemUseBeforeEvent,
    LeverActionAfterEvent,
    MessageReceiveAfterEvent,
    PackSettingChangeAfterEvent,
    PistonActivateAfterEvent,
    PlayerBreakBlockAfterEvent,
    PlayerBreakBlockBeforeEvent,
    PlayerButtonInputAfterEvent,
    PlayerCancelBreakingBlockAfterEvent,
    PlayerDimensionChangeAfterEvent,
    PlayerEmoteAfterEvent,
    PlayerGameModeChangeAfterEvent,
    PlayerGameModeChangeBeforeEvent,
    PlayerHotbarSelectedSlotChangeAfterEvent,
    PlayerInputModeChangeAfterEvent,
    PlayerInputPermissionCategoryChangeAfterEvent,
    PlayerInteractWithBlockAfterEvent,
    PlayerInteractWithBlockBeforeEvent,
    PlayerInteractWithEntityAfterEvent,
    PlayerInteractWithEntityBeforeEvent,
    PlayerInventoryItemChangeAfterEvent,
    PlayerJoinAfterEvent,
    PlayerLeaveAfterEvent,
    PlayerLeaveBeforeEvent,
    PlayerPlaceBlockAfterEvent,
    PlayerPlaceBlockBeforeEvent,
    PlayerSpawnAfterEvent,
    PlayerStartBreakingBlockAfterEvent,
    PlayerSwingStartAfterEvent,
    PlayerUseNameTagAfterEvent,
    PressurePlatePopAfterEvent,
    PressurePlatePushAfterEvent,
    ProjectileHitBlockAfterEvent,
    ProjectileHitEntityAfterEvent,
    ScriptEventCommandMessageAfterEvent,
    ShutdownEvent,
    StartupEvent,
    TargetBlockHitAfterEvent,
    TripWireTripAfterEvent,
    WatchdogTerminateBeforeEvent,
    WeatherChangeAfterEvent,
    WeatherChangeBeforeEvent,
    WorldLoadAfterEvent
} from "@minecraft/server"

/** world before event map
 * @typedef WorldBeforeEventMap
 * @prop {ChatSendBeforeEvent} chatSend
 * @prop {EffectAddBeforeEvent} effectAdd
 * @prop {EntityHealBeforeEvent} entityHeal
 * @prop {EntityHurtBeforeEvent} entityHurt
 * @prop {EntityItemPickupBeforeEvent} entityItemPickup
 * @prop {EntityRemoveBeforeEvent} entityRemove
 * @prop {ExplosionBeforeEvent} explosion
 * @prop {ItemUseBeforeEvent} itemUse
 * @prop {PlayerBreakBlockBeforeEvent} playerBreakBlock
 * @prop {PlayerGameModeChangeBeforeEvent} playerGameModeChange
 * @prop {PlayerInteractWithBlockBeforeEvent} playerInteractWithBlock
 * @prop {PlayerInteractWithEntityBeforeEvent} playerInteractWithEntity
 * @prop {PlayerLeaveBeforeEvent} playerLeave
 * @prop {PlayerPlaceBlockBeforeEvent} playerPlaceBlock
 * @prop {WeatherChangeBeforeEvent} weatherChange
 */

/** world after event map
 * @typedef WorldAfterEventMap
 * @prop {BlockContainerClosedAfterEvent} blockContainerClosed
 * @prop {BlockContainerOpenedAfterEvent} blockContainerOpened
 * @prop {BlockExplodeAfterEvent} blockExplode
 * @prop {ButtonPushAfterEvent} buttonPush
 * @prop {ChatSendAfterEvent} chatSend
 * @prop {DataDrivenEntityTriggerAfterEvent} dataDrivenEntityTrigger
 * @prop {EffectAddAfterEvent} effectAdd
 * @prop {EntityContainerClosedAfterEvent} entityContainerClosed
 * @prop {EntityContainerOpenedAfterEvent} entityContainerOpened
 * @prop {EntityDieAfterEvent} entityDie
 * @prop {EntityHealAfterEvent} entityHeal
 * @prop {EntityHealthChangedAfterEvent} entityHealthChanged
 * @prop {EntityHitBlockAfterEvent} entityHitBlock
 * @prop {EntityHitEntityAfterEvent} entityHitEntity
 * @prop {EntityHurtAfterEvent} EntityHurtAfterEvent
 * @prop {EntityItemDropAfterEvent} entityItemDrop
 * @prop {EntityItemPickupAfterEvent} entityItemPickup
 * @prop {EntityLoadAfterEvent} entityLoad
 * @prop {EntityRemoveAfterEvent} entityRemove
 * @prop {EntitySpawnAfterEvent} entitySpawn
 * @prop {EntityStartSneakingAfterEvent} entityStartSneaking
 * @prop {EntityUpgradeAfterEvent} entityUpgrade
 * @prop {ExplosionAfterEvent} explsoion
 * @prop {GameRuleChangeAfterEvent} gameRuleChange
 * @prop {ItemCompleteUseAfterEvent} itemCompleteUse
 * @prop {ItemReleaseUseAfterEvent} itemReleaseUse
 * @prop {ItemStartUseAfterEvent} itemStartUse
 * @prop {ItemStartUseOnAfterEvent} itemStartUseOn
 * @prop {ItemStopUseAfterEvent} itemStopUse
 * @prop {ItemStopUseOnAfterEvent} itemStopUseOn
 * @prop {ItemUseAfterEvent} itemUse
 * @prop {LeverActionAfterEvent} leverAction
 * @prop {MessageReceiveAfterEvent} messageReceive
 * @prop {PackSettingChangeAfterEvent} packSettingChange
 * @prop {PistonActivateAfterEvent} pistonActivate
 * @prop {PlayerBreakBlockAfterEvent} playerBreakBlock
 * @prop {PlayerButtonInputAfterEvent} playerButtonInput
 * @prop {PlayerCancelBreakingBlockAfterEvent} playerCancelBreakingBlock
 * @prop {PlayerDimensionChangeAfterEvent} playerDimensionChange
 * @prop {PlayerEmoteAfterEvent} playerEmote
 * @prop {PlayerGameModeChangeAfterEvent} playerGameModeChange
 * @prop {PlayerHotbarSelectedSlotChangeAfterEvent} playerHotbarSelectedSlotChange
 * @prop {PlayerInputModeChangeAfterEvent} playerInputModeChange
 * @prop {PlayerInputPermissionCategoryChangeAfterEvent} playerInputPermissionCategoryChange
 * @prop {PlayerInteractWithBlockAfterEvent} playerInteractWithBlock
 * @prop {PlayerInteractWithEntityAfterEvent} playerInteractWithEntity
 * @prop {PlayerInventoryItemChangeAfterEvent} playerInventoryItemChange
 * @prop {PlayerJoinAfterEvent} playerJoin
 * @prop {PlayerLeaveAfterEvent} playerLeave
 * @prop {PlayerPlaceBlockAfterEvent} playerPlaceBlock
 * @prop {PlayerSpawnAfterEvent} playerSpawn
 * @prop {PlayerStartBreakingBlockAfterEvent} playerStartBreakingBlock
 * @prop {PlayerSwingStartAfterEvent} playerSwingStart
 * @prop {PlayerUseNameTagAfterEvent} playerUseNameTag
 * @prop {PressurePlatePopAfterEvent} pressurePlatePop
 * @prop {PressurePlatePushAfterEvent} pressurePlatePush
 * @prop {ProjectileHitBlockAfterEvent} projectileHitBlock
 * @prop {ProjectileHitEntityAfterEvent} projectileHitEntity
 * @prop {TargetBlockHitAfterEvent} targetBlockHit
 * @prop {TripWireTripAfterEvent} tripWireTrip
 * @prop {WeatherChangeAfterEvent} weatherChange
 * @prop {WorldLoadAfterEvent} worldLoad
 */

/** system before event map
 * @typedef SystemBeforeEventMap
 * @prop {ShutdownEvent} shutdown
 * @prop {StartupEvent} startup
 * @prop {WatchdogTerminateBeforeEvent} watchdogTerminate   
 */

/** system after event map
 * @typedef SystemAfterEventMap
 * @prop {ScriptEventCommandMessageAfterEvent} scriptEventReceive
 */