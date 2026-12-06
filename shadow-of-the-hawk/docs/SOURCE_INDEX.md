# Source symbol index

Generated with `npm run index`. Line numbers are navigation aids, not a public API.

## `src/data/localization-catalog.js`

- `LOCALIZATION_CATALOG` — L2
- `DEBUG_RUSSIAN` — L4436
- `REACTION_LANGUAGES` — L4596

## `src/data/localization.js`

- `GAME_LANGUAGES` — L2
- `LANGUAGE_ORDER` — L3
- `LANGUAGE_STORAGE_KEY` — L4
- `GAME_LANGUAGE` — L5
- `GAME_NUMBER_LOCALE` — L11
- `formatLocalizedText()` — L12
- `tr()` — L13
- `debugText()` — L17
- `chooseGameLanguage()` — L18

## `src/data/hair-masks.js`

- `HAIR_PALETTES` — L1
- `HAIR_MASKS` — L2

## `src/engine/hair-render.js`

- `HAIR_IDS` — L2
- `HAIR_WEIGHTS` — L3
- `randomHairColorId()` — L4
- `validHairColorId()` — L10
- `hairLuts` — L11
- `hairLut()` — L12
- `applyHairMask()` — L19
- `sceneHairCache` — L27
- `hairTexture()` — L28

## `src/data/pixellab-clips.js`

- `PIXEL_CLIPS` — L1

## `src/engine/bootstrap-assets.js`

- `PhaserEngine` — L1
- `SCREEN_WIDTH` — L2
- `SCREEN_HEIGHT` — L3
- `FIXED_DT` — L4
- `spriteFrames` — L5
- `heroAttackArt` — L132
- `playHeroAttackArt()` — L133
- `heroWarriorWindup()` — L139
- `heroAttackPose()` — L145
- `deployedCastArt` — L165
- `deployedCastPose()` — L166
- `spriteTextureKey` — L173
- `combatArtTextures` — L174
- `VFX_CLIPS` — L3038
- `VFX_LAYOUT` — L3039
- `forestArtTextures` — L3040
- `preloadSprites()` — L3066
- `countSpriteFrames()` — L3073
- `resolveSpriteVariant()` — L3081
- `rosterKeys` — L3084
- `rosterOrder` — L3087
- `rosterVisual` — L3090
- `walkInfo` — L3091
- `spriteScale()` — L3093
- `directionalSprites` — L3097
- `ENEMY_OUTLINE_COLOR` — L3100
- `enemyTextureDefinitions` — L3102
- `createEnemyTextures()` — L3117
- `pixelResolvedKind()` — L3148
- `pixelClip()` — L3149
- `pixelPose()` — L3150
- `pixelImpact()` — L3154
- `pixelLoop()` — L3158
- `MEDITATE_VIEW` — L3163
- `samuraiStancePose()` — L3166
- `pixelHuntPose()` — L3173
- `pixelMeditatePose()` — L3179
- `basicCycles` — L3188
- `heroGaits` — L3189
- `advanceHeroGait()` — L3190
- `basicCycleKind()` — L3201
- `actionCycleKind()` — L3204
- `basicCycleTiming()` — L3207
- `contactAim()` — L3215
- `clearBasicCycle()` — L3219
- `advanceBasicCycle()` — L3222
- `scheduledBasicPose()` — L3258
- `pixelBasicPose()` — L3267
- `pixelSkillPose()` — L3277
- `pixelLeaderPose()` — L3282

## `src/data/reactions.js`

- `REACTION_EVENTS` — L13
- `REACTION_RULES` — L36
- `REACTION_EMOTION_FALLBACK` — L51
- `REACTION_NAMES` — L54
- `REACTION_CLASS_LABELS` — L66
- `REACTION_CLASSES` — L72

## `src/data/reaction-portraits.js`

- `REACTION_PORTRAITS` — L1

## `src/campaign/progression.js`

- `CAMPAIGN_CONFIG` — L1
- `recruitCosts` — L4
- `SeededRandom` — L7
  - `constructor` — L9
  - `next` — L12
  - `range` — L17
  - `sign` — L20
- `campaignBuffs` — L24
- `zoneDefinitions` — L44
- `routeDefinitions` — L70
- `campaignItems` — L96
- `generateRoute()` — L99
- `createRun()` — L105
- `zoneCapacity` — L112
- `zoneCost` — L113
- `zoneUsed` — L114
- `toggleZone()` — L115
- `canRecruit()` — L119
- `recruitHero()` — L123
- `lootCount` — L127
- `changeLoot()` — L128
- `hasInjuredHeroes` — L133
- `canUseHealingItem()` — L134
- `useHealingItem()` — L137
- `buyHealing()` — L145
- `buyScouting()` — L154
- `sellItem()` — L157
- `buyItem()` — L160
- `chooseBuffs()` — L163
- `applyBuff()` — L169
- `finishLocation()` — L173
- `nextSceneForAction()` — L176

## `src/campaign/save-store.js`

- `DEFAULT_META` — L1
- `RUN_SAVE_KEY` — L4
- `META_SAVE_KEY` — L5
- `getStorage` — L6
- `SaveStore` — L14
  - `constructor` — L16
  - `loadMeta` — L19
  - `saveMeta` — L28
  - `hasSave` — L35
  - `saveRun` — L38
  - `loadRun` — L45
  - `clearRun` — L59
- `campaignState` — L67

## `src/data/hero-classes.js`

- `HERO_CLASSES` — L1

## `src/data/class-base-stats.js`

- `CLASS_BASE_STATS` — L4
- `LEADER_BASE_HP` — L16

## `src/data/class-stats.js`

- `CLASS_STAT_KEYS` — L12
- `CLASS_STAT_LIMITS` — L13
- `BASE_ATTACK_INTERVAL` — L16
- `CLASS_STATS_STORAGE` — L17
- `CLASS_STATS` — L19
- `classStatsSim` — L22
- `ensureClassStats()` — L24
- `classStats()` — L25
- `unitStats()` — L27
- `clampClassStat()` — L28
- `loadClassStats()` — L29
- `saveClassStats()` — L37
- `applyClassStats()` — L45
- `setClassStat()` — L64
- `resetClassStats()` — L70
- `critChanceOf()` — L77
- `critMultOf()` — L78
- `healMultOf()` — L80
- `basicHealAmount()` — L82
- `defenceFactor()` — L84

## `src/data/hero-dossiers.js`

- `HERO_DOSSIERS` — L1

## `src/ui/campaign-components.js`

- `UI_COLORS` — L1
- `UI_WIDTH` — L4
- `UI_HEIGHT` — L5
- `addLabel()` — L6
- `addPanel()` — L11
- `addButton()` — L14
- `addHeroCard()` — L18
- `drawHeader()` — L36
- `drawFooter()` — L41
- `drawHeroSprite()` — L44
- `transitionForAction()` — L51
- `transitionTo()` — L55
- `fadeInScene()` — L60
- `showDialog()` — L63
- `showToast()` — L79
- `renderList()` — L86

## `src/scenes/campaign-entry.js`

- `BootScene` — L1
  - `constructor` — L2
  - `preload` — L5
  - `create` — L8
- `sceneShortcuts` — L20
- `DebugNavScene` — L24
  - `constructor` — L25
  - `create` — L28
  - `jump` — L36
- `leaderChoiceDefinitions` — L46
- `JourneyScene` — L57
  - `constructor` — L58
  - `create` — L61
- `KingHallScene` — L83
  - `constructor` — L86
  - `create` — L89
  - `clearInfo` — L122
  - `showInfo` — L126
  - `pick` — L138
- `wrapWords()` — L144

## `src/scenes/location-complete.js`

- `LocationCompleteScene` — L1
  - `constructor` — L2
  - `create` — L5
  - `pick` — L23

## `src/engine/fixed-stepper.js`

- `FixedStepper` — L1
  - `constructor` — L5
  - `advance` — L9

## `src/data/enemy-config.js`

- `CAMERA_CONFIG` — L1
- `ENEMY_DEFS` — L4
- `forestEnemyVisuals` — L55
- `alphaProfile` — L163
- `spawnConfig` — L164
- `enemyBehavior` — L167
- `enemySettingFields` — L170
- `enemyAttackFields` — L180
- `enemyControls` — L188
- `enemyDefaults` — L218
- `ENEMY_SAVE_KEY` — L219
- `loadEnemySettings()` — L220
- `saveEnemySettings()` — L230
- `resetEnemySettings()` — L234

## `src/engine/input-and-geometry.js`

- `InputController` — L1
  - `constructor` — L8
  - `read` — L29
- `TAU` — L40
- `clamp` — L41
- `lerp` — L42
- `wrapAngle()` — L43
- `CAMERA_USER_ZOOM` — L48
- `CameraRig` — L49
  - `constructor` — L55
  - `update` — L75
  - `shake` — L87
  - `impact` — L88
- `SpatialGrid` — L90
  - `constructor` — L93
  - `clear` — L96
  - `key` — L99
  - `insert` — L102
  - `query` — L106
- `circleRectContact()` — L117
- `circleCircleContact()` — L128
- `solidContact()` — L132
- `solidsAlongSegment()` — L152

## `src/gameplay/enemy-system.js`

- `IMPACT_PROFILES` — L3
- `BOSS_PATTERNS` — L12
- `impactPresentation()` — L19
- `EnemySystem` — L25
  - `recordLeaderMotion` — L42
  - `constructor` — L49
  - `spawn` — L55
  - `clear` — L68
  - `slow` — L75
  - `burn` — L81
  - `burnPct` — L88
  - `hurt` — L90
  - `dominoContact` — L155
  - `dominoStagger` — L175
  - `dominoWall` — L180
  - `crossfire` — L190
  - `rebuildGrid` — L214
  - `update` — L222
  - `updateCorpses` — L240
  - `expeditionSafe` — L251
  - `updateMissiles` — L252
  - `decoys` — L267
  - `decoyAlive` — L271
  - `pickTarget` — L274
  - `targetPos` — L284
  - `step` — L302
  - `resolveBossSweep` — L433
  - `chaseWaypoint` — L447
  - `wallResolve` — L506
  - `lineClear` — L521
  - `heroContacts` — L532
  - `contacts` — L575
  - `arrivalPulse` — L621
  - `afterHit` — L640

## `src/gameplay/warrior-system.js`

- `damageConfig` — L1
- `LAST_DAMAGE_ROLL_CRIT` — L4
- `rollDamage()` — L5
- `WARRIOR_ID` — L12
- `WAVE_ARC` — L13
- `wavePoints()` — L14
- `waveHitsCircle()` — L22
- `LEADER_ABILITIES` — L31
- `PATH_ARTS` — L35
- `WarriorSystem` — L36
  - `constructor` — L59
  - `abilityActive` — L76
  - `setEnabled` — L79
  - `update` — L82
  - `leaderArtPose` — L93
  - `leaderClass` — L142
  - `abilityDefinition` — L143
  - `abilityCooldown` — L144
  - `updateAbility` — L145
  - `startPathArt` — L183
  - `pathHit` — L188
  - `pathStrike` — L199
  - `rangedPathPoint` — L204
  - `updatePathArt` — L216
  - `recordPath` — L258
  - `castLeader` — L270
  - `creditCommand` — L295
  - `rescue` — L299
  - `endCommand` — L312
  - `updateCommand` — L321
  - `clearAbilityEffects` — L352
  - `slashRange` — L357
  - `updateAnimatedSlash` — L361
  - `updateSlash` — L375
  - `sweep` — L387
  - `moveWaves` — L422
  - `clearEffects` — L438

## `src/gameplay/leader-arts.js`

- `LEADER_ARTS` — L3
- `LEADER_ART_ID` — L25
- `critDamage()` — L27
- `LeaderArts` — L28
  - `constructor` — L41
  - `skills` — L45
  - `combat` — L46
  - `leader` — L47
  - `active` — L48
  - `has` — L49
  - `bonusRate` — L52
  - `aa` — L53
  - `critBonus` — L55
  - `rateMult` — L61
  - `selfMult` — L62
  - `suppressBasic` — L63
  - `invisible` — L64
  - `steer` — L66
  - `start` — L76
  - `update` — L124
  - `credit` — L148
  - `end` — L153
  - `clear` — L161
  - `slam` — L168
  - `spawnClones` — L192
  - `updateClones` — L208
  - `updatePriest` — L231
  - `updateGunner` — L259
  - `updateArcher` — L279
  - `launchArrow` — L285
  - `updateFlights` — L304
  - `samuraiStrike` — L325
  - `updateBard` — L339
  - `updateWaves` — L349

## `src/rendering/formation-effects.js`

- `drawGroundShadow()` — L2
- `vfxLayout()` — L8
- `applyVfxSprite()` — L14
- `vfxHeroScale()` — L20
- `vfxGroundY()` — L21
- `vfxWeaponAnchor()` — L22
- `vfxContactAnchor()` — L27
- `vfxMeteorPhase()` — L33
- `drawFormationSkills()` — L38
- `VFX_FRAME_KEYS` — L90
- `vfxFrame()` — L92
- `vfxPresentationPhase()` — L101
- `FORMATION_EFFECT_TEXTURE` — L111
- `CombatArtPool` — L112
  - `constructor` — L113
  - `begin` — L114
  - `end` — L115
  - `inView` — L116
  - `stamp` — L121
  - `stampTexture` — L124
  - `paint` — L133

## `src/rendering/perk-effects.js`

- `stampVfxScaled()` — L5
- `METEOR_STRIKE_IMPACT_PHASE` — L10
- `KNIGHT_AURA_OPACITY` — L12
- `ORB_FLIGHT_LENGTH` — L14
- `ROGUE_BOMB_ART` — L17
- `ROGUE_BOMB_ART_SCALE` — L18
- `ROGUE_SICKLE_ART_SCALE` — L20
- `ROGUE_VIAL_ART_SCALE` — L20
- `vfxLoopPhase()` — L21
- `drawPerkEffects()` — L22
- `PRIEST_FX` — L37
- `drawPriestPerks()` — L38
- `drawKnightPerks()` — L110
- `drawMagePerks()` — L144
- `stampVfxWidth()` — L259
- `drawSamuraiPerks()` — L262
- `GROUND_DUST_COLORS` — L321
- `drawGroundDust()` — L326
- `drawXSlash()` — L346
- `drawRoguePerks()` — L368

## `src/rendering/leader-arts-view.js`

- `SIGNAL_FLARE_BURST_PHASE` — L4
- `SIGNAL_FLARE_TAIL` — L4
- `LIGHT_DOME_GROW` — L6
- `LIGHT_DOME_HOLD` — L6
- `drawLeaderArts()` — L7
- `drawPaladinWall()` — L89
- `drawSlam()` — L116

## `src/rendering/class-passives-view.js`

- `NOTE_COLORS` — L3
- `passiveCompassText` — L4
- `PRIEST_BEAM_HEIGHT` — L6
- `drawClassPassives()` — L7
- `drawNote()` — L60
- `drawHunterCompass()` — L67

## `src/rendering/combat-audio.js`

- `CONTACT_SOUND` — L3
- `contactSoundSamples()` — L9
- `combatEffectsVolume` — L30
- `getCombatEffectsVolume()` — L31
- `setCombatEffectsVolume()` — L32
- `bindCombatAudio()` — L33

## `src/rendering/combat-view.js`

- `EnemyView` — L1
  - `constructor` — L12
  - `draw` — L24
  - `drawExperience` — L42
  - `drawAmbient` — L51
  - `drawCommand` — L60
  - `drawPath` — L82
  - `drawWarriorStrikes` — L92
  - `drawProjectiles` — L103
- `CombatView` — L142
  - `constructor` — L150
  - `draw` — L158
  - `clear` — L257
- `DIRECT_HIT_SOURCES` — L267
- `PROC_TEXT_RISE` — L268
- `HEAL_TEXT_FLUSH_MS` — L269
- `CRIT_DAMAGE_TEXT_COLOR` — L270
- `COMBAT_TEXT_STYLE` — L271
- `spawnHitParticles()` — L274

## `src/data/squad-config.js`

- `COMMAND_SEND_COOLDOWN` — L1
- `LEADER_DEPLOY_COOLDOWN` — L3
- `COMMAND_PICKUP_LOCK` — L5
- `REVIVE_GUARD` — L7
- `DEFAULT_SQUAD_CONFIG` — L8
- `DOWN_TIMERS` — L11
- `movementControls` — L13
- `HERO_COLOR` — L171
- `SHADOW_COLOR` — L172
- `OTHER_COLOR` — L173
- `shadeColor()` — L174

## `src/rendering/squad-view.js`

- `stampPriestWard()` — L2
- `SquadView` — L7
  - `interp` — L12
  - `constructor` — L29
  - `heroDepth` — L39
  - `natPose` — L45
  - `shadowAt` — L83
  - `draw` — L87
  - `drawCat` — L147
  - `placeSprite` — L187
  - `drawClone` — L290
  - `drawShadowDouble` — L300
  - `drawTransfers` — L305
  - `drawFallen` — L317
  - `drawLeader` — L330
  - `drawEyes` — L348
  - `drawDebug` — L354

## `src/world/terrain-art.js`

- `TERRAIN_ART` — L3
- `TERRAIN_ART_SIZE` — L114
- `preloadTerrainArt()` — L115

## `src/world/castle.js`

- `CASTLE_BASE_WIDTH` — L1
- `CASTLE_BASE_HEIGHT` — L2
- `castleSolids` — L3
- `CASTLE_WIDTH` — L131
- `CASTLE_HEIGHT` — L132
- `createCastleArena()` — L133
- `createForestWaveArena()` — L150
- `castleLabels` — L195
- `castleDecor` — L198
- `castleDetails` — L199
- `drawCastleDecor()` — L202
- `FLOOR_TEXTURE_KEY` — L228
- `createFloorTexture()` — L229
- `drawForestDecor()` — L244
- `drawForestAtmosphere()` — L287
- `drawZoneStructure()` — L309
- `GLADE_LOOK` — L371
- `drawExpeditionForest()` — L381
- `drawGladeWalls()` — L461
- `drawArena()` — L489

## `src/world/forest-generator.js`

- `forestSegmentDistance()` — L2
- `makeForestDensity()` — L8
- `FOREST_GLADE` — L24
- `forestZoneWalls()` — L31
- `createDarkForestArena()` — L68

## `src/engine/event-bus.js`

- `EventBus` — L1
  - `on` — L3
  - `emit` — L12

## `src/gameplay/formation-skills.js`

- `LEGACY_COMBAT` — L8
- `CLASS_SKILLS` — L9
- `ROLE_ARTS` — L22
- `PRIEST_HEAL` — L35
- `RANGED_CLASS_IDS` — L36
- `LIGHT_SUSTAIN_HP` — L37
- `tacticalRole()` — L38
- `formationSlot()` — L42
- `formationStats()` — L51
- `FormationSkills` — L63
  - `constructor` — L72
  - `clear` — L84
  - `updateMeteors` — L85
  - `update` — L98
  - `fieldOwner` — L153
  - `holyCrossings` — L154
  - `targets` — L165
  - `allies` — L166
  - `healArea` — L167
  - `restoreSustainHp` — L175
  - `meleeSustain` — L181
  - `lightSustain` — L186
  - `rally` — L196
  - `shield` — L197
  - `hit` — L198
  - `fx` — L199
  - `field` — L207
  - `intercept` — L213
  - `control` — L227
  - `ward` — L236
  - `innate` — L242
  - `roleArt` — L261
  - `pickupArt` — L295
  - `holdThreats` — L301
  - `skillEnemy` — L307
  - `holdSkillTarget` — L324
  - `reserveHoldCast` — L335
  - `reserveCast` — L341
  - `skillTarget` — L349
  - `holdCast` — L355
  - `capstone` — L437
  - `advanceAnimatedCast` — L462
  - `cast` — L475

## `src/gameplay/catalysts.js`

- `CATALYST_SETUP` — L3
- `CATALYST_FINISH` — L4
- `CatalystSystem` — L11
  - `constructor` — L12
  - `clear` — L13
  - `state` — L14
  - `prepare` — L15
  - `pick` — L16
  - `fireField` — L17
  - `hit` — L18
  - `resolve` — L31

## `src/gameplay/combat-system.js`

- `attackOrigin()` — L1
- `CombatSystem` — L2
  - `constructor` — L16
  - `clear` — L34
  - `update` — L42
  - `actionSnapshot` — L60
  - `updateAnimatedUnit` — L64
  - `preparationTarget` — L82
  - `updateUnit` — L90
  - `nearestEnemies` — L153
  - `selectTargets` — L164
  - `markTarget` — L202
  - `infuse` — L210
  - `finishInfusion` — L219
  - `tryHeal` — L230
  - `updateProjectiles` — L248

## `src/gameplay/modifiers.js`

- `Modifiers` — L1
  - `set` — L3
  - `clear` — L8
  - `get` — L11

## `src/gameplay/trail.js`

- `Trail` — L1
  - `seedStraight` — L4
  - `setPen` — L16
  - `points` — L20
  - `place` — L23
  - `trimTo` — L56
  - `extendBack` — L64

## `src/gameplay/drive-model.js`

- `DEGREES_PER_RADIAN` — L1
- `RADIANS_PER_DEGREE` — L2
- `DriveModel` — L3
  - `reset` — L18
  - `cap` — L21
  - `begin` — L24
  - `end` — L96

## `src/gameplay/squad.js`

- `PICKUP_BOOST` — L1
- `SCATTER_ZONES` — L4
- `TRANSFER_REWARDS` — L11
- `Squad` — L12
  - `commandTargets` — L82
  - `sendTail` — L90
  - `deployTravel` — L115
  - `deployLeader` — L124
  - `cancelLeaderDeploy` — L138
  - `moveDeployedLeader` — L145
  - `updateTravel` — L151
  - `tailContact` — L186
  - `selfRicochet` — L199
  - `fearPathClear` — L224
  - `moveFeared` — L242
  - `constructor` — L280
  - `pickupBonus` — L296
  - `grantPickupBoost` — L299
  - `movementCap` — L306
  - `invulnerable` — L309
  - `aliveUnits` — L312
  - `addUnit` — L319
  - `removeLastUnit` — L344
  - `absorbFieldShield` — L350
  - `damageUnit` — L353
  - `damageLeader` — L382
  - `healUnit` — L419
  - `healLeader` — L427
  - `knockDown` — L435
  - `updateFallen` — L461
  - `update` — L471
  - `markSplitSnapshot` — L518
  - `updateAbilities` — L522
  - `minTurnRadius` — L528
  - `lazyRadius` — L532
  - `moveLeader` — L536
  - `accumulateSpiral` — L582
  - `recordHeadPath` — L591
  - `resolveLeaderCollisions` — L595
  - `applyLeaderContact` — L606
  - `trackedUnitCount` — L627
  - `updatePen` — L633
  - `segmentClear` — L641
  - `baseSpacing` — L652
  - `prepareFollow` — L655
  - `recordRoute` — L667
  - `routeIndex` — L677
  - `routePoint` — L688
  - `trimRoute` — L695
  - `placeChain` — L710
  - `pushChainOutOfSolids` — L714
  - `markRejoined` — L720
  - `corridorPoint` — L746
  - `followChain` — L767
  - `catGhost` — L911
  - `followClear` — L914
  - `followPath` — L925
  - `walkToward` — L982
  - `moveToward` — L1003
  - `biteLinkDistance` — L1007
  - `ringGroup` — L1012
  - `paladinRingDuration` — L1014
  - `tryPaladinRing` — L1015
  - `updatePaladinRing` — L1046
  - `endPaladinRing` — L1054
  - `holdLeaderInRing` — L1062
  - `checkSplit` — L1074
  - `resolveCatHead` — L1137
  - `resolveCatSpacing` — L1208
  - `transferUnit` — L1259
  - `safeTransferPoint` — L1274
  - `findScatterPlacement` — L1279
  - `splitAt` — L1384
  - `groupRadius` — L1412
  - `safeHoldSlot` — L1415
  - `outsideCommandView` — L1426
  - `requestOffscreenRecall` — L1430
  - `recallSlots` — L1438
  - `updateLaunchPickup` — L1463
  - `updateGroups` — L1471
  - `returnHeldGroup` — L1513
  - `updateReturning` — L1519
  - `joinSlots` — L1537
  - `joinCapacity` — L1559
  - `canAcceptGroup` — L1560
  - `detectCollectEntry` — L1562
  - `checkRejoin` — L1605

## `src/gameplay/paladin-ring.js`

- `PALADIN_RING` — L5
- `PALADIN_RING_ID` — L6
- `paladinRingSlots()` — L7
- `paladinRingOrder()` — L15
- `isKnightLeader()` — L24

## `src/gameplay/battle-trance.js`

- `TRANCE_RANKS` — L1
- `TRANCE_TEMPO` — L9
- `BattleTrance` — L18
  - `constructor` — L32
  - `bindTactical` — L70
  - `maneuver` — L131
  - `tacticalCombo` — L137
  - `creditFocus` — L140
  - `markUseful` — L153
  - `threat` — L155
  - `rank` — L156
  - `tempo` — L159
  - `points` — L160
  - `action` — L162
  - `update` — L181
  - `snapshot` — L196

## `src/ui/ui-skin.js`

- `UI_SKIN` — L3
- `UI_RANK_ART` — L17
- `applyUiSkin()` — L22

## `src/ui/trance-hud.js`

- `createTranceHud()` — L1

## `src/gameplay/perks-data.js`

- `PERK_TAGS` — L6
- `PERK_ICON_ATLAS` — L19
- `PERK_ICONS` — L20
- `PERK_RULES` — L37
- `MAGE_FIRE` — L47
- `PERK_DEFS` — L67
- `PERK_BY_ID` — L342
- `PERK_FULL_CLASSES` — L344
- `PERK_DEFAULT_STYLE` — L346
- `perkStyleRank()` — L348
- `perkLang()` — L349
- `perkText()` — L350
- `perkRank()` — L351
- `perkN()` — L353
- `perkStyle()` — L354
- `perkStyleRanks()` — L356
- `perkHas()` — L357
- `perkDescribe()` — L359

## `src/gameplay/mastery.js`

- `MASTERY_DEFS` — L3
- `MASTERY_CAPSTONES` — L14
- `masteryRank()` — L25
- `masteryValue()` — L27
- `masteryMultiplier()` — L28
- `masteryExtra()` — L29
- `SQUAD_XP_COSTS` — L32
- `perkState()` — L35
- `perkPool()` — L36
- `perkWeight()` — L53
- `perkPickWeighted()` — L58
- `perkMakeOffer()` — L62
- `perkApply()` — L71
- `perkLevelCost()` — L78
- `RunMastery` — L79
  - `constructor` — L83
  - `drop` — L84
  - `updatePickups` — L91
  - `heroes` — L120
  - `level` — L122
  - `eligible` — L123
  - `costFor` — L124
  - `affordable` — L126
  - `grantFreeLevels` — L127
  - `resetLevels` — L129
  - `resetPerks` — L131
  - `cap` — L133
  - `cost` — L138
  - `earn` — L139
  - `open` — L146
  - `close` — L152
  - `select` — L153
  - `choose` — L154
  - `safe` — L166
  - `canReroll` — L167
  - `canBanish` — L168
  - `reroll` — L169
  - `banish` — L170
  - `updateSafeZone` — L179
  - `refresh` — L185

## `src/gameplay/perks.js`

- `perkMasteryBonus()` — L7
- `PERK_GROUND_TICK` — L32
- `PerkSystem` — L33
  - `constructor` — L34
  - `units` — L46
  - `with` — L47
  - `best` — L48
  - `aa` — L49
  - `hit` — L50
  - `near` — L51
  - `fx` — L52
  - `clear` — L53
  - `onPicked` — L54
  - `suppressBasic` — L59
  - `basicAttack` — L66
  - `basicMult` — L75
  - `onBasicHit` — L76
  - `stun` — L77
  - `enemyDamageMult` — L79
  - `onProjectile` — L81
  - `onProjectileHit` — L82
  - `onEnemyKilled` — L83
  - `onKill` — L84
  - `onCrit` — L85
  - `afterMageCast` — L87
  - `incoming` — L90
  - `incomingMult` — L97
  - `afterDamaged` — L98
  - `viewOverride` — L100
  - `guardShare` — L102
  - `onFrontBlock` — L104
  - `fDuration` — L105
  - `fCooldownMult` — L106
  - `fTeamDamage` — L107
  - `afterRearWard` — L108
  - `blocksRearWard` — L109
  - `gainShield` — L110
  - `ground` — L112
  - `taunt` — L117
  - `update` — L122
  - `updateGrounds` — L125

## `src/gameplay/mage-perks.js`

- `MagePerks` — L3
  - `constructor` — L4
  - `mages` — L11
  - `clones` — L13
  - `owns` — L15
  - `st` — L16
  - `aa` — L17
  - `hit` — L18
  - `near` — L19
  - `fx` — L20
  - `clear` — L21
  - `basicAttack` — L25
  - `pillarAttack` — L33
  - `updatePillars` — L43
  - `flameMax` — L57
  - `burstRate` — L60
  - `updateFlame` — L61
  - `orbSpawnTime` — L95
  - `updateOrbs` — L96
  - `updateShots` — L115
  - `onAAHit` — L139
  - `chaos` — L143
  - `onCrit` — L144
  - `enemyDamageMult` — L152
  - `onLeaderAbility` — L157
  - `onEnemyDamage` — L163
  - `onEnemyKilled` — L173
  - `onKill` — L182
  - `incoming` — L195
  - `startPhoenix` — L208
  - `phoenixBurst` — L215
  - `salamanderBurst` — L220
  - `detach` — L226
  - `updatePhoenix` — L235
  - `cluster` — L247
  - `cast` — L252
  - `updateCasts` — L258
  - `updateWorld` — L281
  - `jumpSpark` — L329
  - `update` — L336

## `src/gameplay/knight-perks.js`

- `KNIGHT_PERKS` — L3
- `KnightPerks` — L19
  - `constructor` — L20
  - `clock` — L27
  - `knights` — L28
  - `st` — L29
  - `aa` — L30
  - `near` — L31
  - `fx` — L32
  - `clear` — L33
  - `abilityHit` — L35
  - `stun` — L41
  - `basicAttack` — L52
  - `hammerAttack` — L58
  - `onHammerHit` — L68
  - `smashAttack` — L73
  - `updateSmashes` — L87
  - `onAAHit` — L107
  - `enemyDamageMult` — L116
  - `incoming` — L118
  - `afterDamaged` — L130
  - `updateAuras` — L140
  - `onAllyFell` — L159
  - `resetCooldowns` — L172
  - `onPaladinF` — L180
  - `ramStun` — L185
  - `shield` — L187
  - `shieldTotal` — L191
  - `update` — L192
  - `updateProtect` — L226

## `src/gameplay/samurai-perks.js`

- `MEDITATE_RISE` — L5
- `SAMURAI_PERKS` — L6
- `SamuraiPerks` — L27
  - `constructor` — L28
  - `clock` — L33
  - `samurai` — L34
  - `st` — L35
  - `near` — L37
  - `fx` — L38
  - `clear` — L39
  - `attack` — L41
  - `focusMult` — L47
  - `enemyDamageMult` — L55
  - `reach` — L62
  - `slowed` — L66
  - `strike` — L68
  - `onRoll` — L89
  - `addBleed` — L104
  - `updateBleed` — L109
  - `basicAttack` — L119
  - `aim` — L127
  - `emit` — L128
  - `clan` — L130
  - `clanSlash` — L139
  - `precise` — L147
  - `onLine` — L157
  - `wanderer` — L163
  - `wandererRange` — L164
  - `updateWanderer` — L166
  - `master` — L189
  - `updateWaves` — L195
  - `yokogiri` — L204
  - `lightning` — L211
  - `updateBolt` — L220
  - `hold` — L240
  - `incoming` — L249
  - `afterDamaged` — L261
  - `onKill` — L268
  - `onDash` — L282
  - `updateWind` — L287
  - `viewOverride` — L297
  - `update` — L298

## `src/gameplay/rogue-perks.js`

- `ROGUE_PERKS` — L4
- `roguePerkLine()` — L26
- `roguePerkArc()` — L30
- `RoguePerks` — L33
  - `constructor` — L34
  - `clock` — L44
  - `rogues` — L45
  - `st` — L46
  - `near` — L48
  - `fx` — L49
  - `clear` — L50
  - `attack` — L56
  - `boss` — L57
  - `debuffs` — L59
  - `strike` — L65
  - `onHit` — L89
  - `gold` — L97
  - `addPoison` — L103
  - `updatePoison` — L108
  - `addNotch` — L121
  - `popNotch` — L125
  - `updateNotch` — L131
  - `onDamage` — L134
  - `basicAttack` — L139
  - `aim` — L153
  - `emit` — L157
  - `inShape` — L159
  - `pairSlash` — L164
  - `rate` — L171
  - `wedgeSlash` — L172
  - `updateWedge` — L179
  - `needle` — L193
  - `venomSlash` — L199
  - `aaAt` — L209
  - `updateBlades` — L221
  - `updateHunt` — L236
  - `huntOrigin` — L278
  - `huntTarget` — L280
  - `huntStrike` — L284
  - `xSlash` — L295
  - `dust` — L297
  - `huntPose` — L303
  - `fan` — L310
  - `bombType` — L316
  - `throwBomb` — L317
  - `dropBomb` — L323
  - `explode` — L327
  - `updateBombs` — L340
  - `spawnDouble` — L355
  - `sendDouble` — L363
  - `releaseDouble` — L368
  - `biteDouble` — L372
  - `followPoint` — L382
  - `updateDoubles` — L388
  - `onMove` — L437
  - `useVial` — L447
  - `updateVials` — L454
  - `onEnemyKilled` — L463
  - `onKill` — L468
  - `viewOverride` — L478
  - `update` — L488

## `src/gameplay/priest-perks.js`

- `PRIEST_PERKS` — L5
- `PRIEST_VILLAIN_IGNORED` — L20
- `PriestPerks` — L21
  - `constructor` — L22
  - `clock` — L29
  - `priests` — L30
  - `st` — L31
  - `fx` — L36
  - `clear` — L37
  - `near` — L38
  - `attack` — L40
  - `hit` — L41
  - `allies` — L42
  - `heal` — L43
  - `byId` — L44
  - `emit` — L45
  - `basicAttack` — L48
  - `censer` — L67
  - `updateClouds` — L73
  - `sacrifice` — L83
  - `blindCast` — L90
  - `updateFlashes` — L94
  - `onHeal` — L109
  - `powerBeam` — L126
  - `mark` — L138
  - `onDamage` — L142
  - `updateMarks` — L161
  - `paths` — L165
  - `updateVortices` — L172
  - `back` — L186
  - `dire` — L196
  - `updateWaves` — L205
  - `retribution` — L214
  - `updateStrikes` — L220
  - `blessed` — L233
  - `updateLands` — L243
  - `updateAttackBonus` — L252
  - `rescue` — L265
  - `update` — L286

## `src/gameplay/effective-stats.js`

- `statLang()` — L3
- `effectiveStats()` — L4
- `statSources()` — L25

## `src/gameplay/class-passives.js`

- `CLASS_PASSIVES` — L4
- `PRIEST_BEAM_VISUAL` — L29
- `ClassPassives` — L30
  - `constructor` — L42
  - `clock` — L54
  - `skills` — L55
  - `leader` — L56
  - `units` — L58
  - `cls` — L59
  - `level` — L60
  - `of` — L61
  - `fx` — L63
  - `clear` — L64
  - `statMult` — L66
  - `lone` — L75
  - `incoming` — L81
  - `afterDamaged` — L96
  - `basicAttack` — L101
  - `warriorWave` — L105
  - `updateWaves` — L119
  - `afterBasic` — L134
  - `suppressBasic` — L146
  - `resetRogue` — L148
  - `attackerOf` — L150
  - `rogueReaction` — L157
  - `rogueStrikeHit` — L171
  - `updateRogueStrike` — L181
  - `strikeView` — L188
  - `alpha` — L190
  - `afterEnemyHurt` — L192
  - `onEnemyDied` — L198
  - `onDamage` — L205
  - `update` — L214
  - `onScreen` — L259
  - `priestBeam` — L264
  - `maxMarks` — L274
  - `placeMark` — L278
  - `skaldNote` — L284
  - `compassTarget` — L301

## `src/gameplay/encounter-director.js`

- `ForestEncounterDirector` — L2
  - `constructor` — L11
  - `update` — L12
  - `launch` — L38

## `src/gameplay/simulation.js`

- `tacticalModePreference` — L1
- `tacticalSetting()` — L2
- `setTacticalSetting()` — L3
- `Simulation` — L4
  - `constructor` — L30
  - `update` — L63
  - `setViewport` — L105
  - `spawnRect` — L114
  - `updateSpawner` — L120
  - `spawnRandom` — L150
  - `zoneForPoint` — L183
  - `forestSafe` — L195
  - `forestPool` — L196
  - `forestSpawnClear` — L204
  - `spawnForestBoss` — L208
  - `spawnForestEnemy` — L223
  - `pickFromPool` — L254
  - `pickDef` — L258

## `src/gameplay/skill-tuning.js`

- `SKILL_TUNING_STORAGE` — L7
- `SKILL_TUNING_SUBS` — L9
- `SKILL_TUNING_NOTES` — L12
- `SKILL_TUNING_KEY_LABELS` — L13
- `SKILL_TUNING_TABLE_PERK` — L45
- `SKILL_TUNING_RANK_FIELDS` — L60
- `skillTuningKeyLabel()` — L61
- `skillTuningPerkName()` — L62
- `buildSkillTuning()` — L67
- `SKILL_TUNING` — L125
- `skillTuningParam()` — L126
- `skillTuningValue()` — L127
- `skillTuningSave()` — L128
- `setSkillTuning()` — L132
- `resetSkillTuning()` — L140
- `resetAllSkillTuning()` — L141
- `exportSkillTuning()` — L143
- `importSkillTuning()` — L145

## `src/world/location-generator.js`

- `WORLD_BORDER` — L1
- `createLocationArena()` — L2

## `src/ui/chain-bar.js`

- `hexColor` — L1
- `healthSpriteBounds` — L2
- `ChainBar` — L3
  - `constructor` — L16
  - `shake` — L36
  - `animateShake` — L41
  - `destroy` — L47
  - `layout` — L55
  - `update` — L73
  - `createCell` — L92
  - `updateCell` — L111

## `src/ui/live-reactions.js`

- `createReactionEngine()` — L2
- `reactionNameDisplay` — L8
- `displayReactionName()` — L9
- `uniqueReactionName()` — L15
- `ensureCampaignReactionNames()` — L24
- `newCampaignReactionCat()` — L38
- `installLiveReactions()` — L193

## `src/data/movement-presets.js`

- `PRESET_DEFAULTS` — L1
- `makePreset` — L4
- `GOLDEN_RATIO` — L7
- `roundTo` — L8
- `makeGoldenPreset` — L9
- `goldenPresets()` — L15
- `movementPresets` — L21
- `getPreset` — L42
- `MOVEMENT_SAVE_KEY` — L43
- `PRESET_SAVE_KEY` — L44
- `loadMovementSettings()` — L45

## `src/ui/settings-panel.js`

- `formationLabel` — L1
- `warriorLabel` — L2
- `SettingsPanel` — L3
  - `constructor` — L14
  - `dispose` — L123
  - `setChainButton` — L127
  - `setWarriorButton` — L134
  - `toggle` — L138
  - `setStats` — L141
  - `applyPreset` — L144
  - `syncPresetSelect` — L148
  - `refreshSliders` — L164
  - `reset` — L169
  - `save` — L180

## `src/ui/hero-dossier.js`

- `dossierDialog` — L1
- `dossierNumber` — L2
- `dossierSeconds` — L3
- `dossierReady` — L4
- `dossierModNames` — L5
- `dossierEntries()` — L6
- `dossierElement()` — L16
- `dossierButton()` — L22
- `dossierSection()` — L28
- `dossierStat()` — L34
- `dossierText()` — L39
- `unitStatsForDossier()` — L40
- `dossierAttack()` — L41
- `dossierBuffs()` — L77
- `dossierClassStats()` — L91
- `renderDossierDetail()` — L101
- `openHeroDossier()` — L124
- `closeHeroDossier()` — L194
- `installSquadDossier()` — L206

## `src/scenes/location.js`

- `tutorialHints` — L1
- `LocationScene` — L2
  - `constructor` — L24
  - `create` — L27
  - `drawZones` — L98
  - `say` — L107
  - `onLeaderDown` — L112
  - `tryExit` — L122
  - `probeWorld` — L133
  - `tutorialDirector` — L143
  - `update` — L158

## `src/scenes/menu-and-campaign.js`

- `INTRO_MEDIA` — L2
- `STUDIO_TIMING` — L4
- `introPlayedThisSession` — L5
- `MainMenuScene` — L6
  - `constructor` — L19
  - `preload` — L20
  - `create` — L25
  - `unbindIntro` — L44
  - `releaseStudio` — L48
  - `releaseIntro` — L54
  - `handleIntroInput` — L58
  - `prepareStudio` — L64
  - `prepareIntro` — L68
  - `startSilentStudio` — L74
  - `startStudio` — L82
  - `studioTime` — L96
  - `showTitle` — L99
  - `startIntro` — L110
  - `paintStudio` — L126
  - `paintIntro` — L133
  - `update` — L138
  - `finishIntro` — L154
  - `showMenu` — L162
  - `activate` — L172
- `introSlides` — L180
- `NewGameScene` — L181
  - `constructor` — L185
  - `create` — L188
  - `show` — L199
  - `advance` — L210
  - `finish` — L217
- `starRating` — L221
- `Prep2Scene` — L222
  - `constructor` — L224
  - `create` — L227
  - `render` — L233
- `wrapText()` — L281
- `cityZones` — L292
- `cityExit` — L303
- `shopItems` — L306
- `CITY_MOVE_SPEED` — L313
- `PrepCityScene` — L314
  - `constructor` — L322
  - `create` — L325
  - `toSquad` — L355
  - `update` — L358
  - `gate` — L378
  - `interact` — L388
- `PrepSquadScene` — L427
  - `constructor` — L430
  - `create` — L433
  - `render` — L438
  - `move` — L489
  - `dismiss` — L493
  - `confirmDepart` — L499
- `drawCityHeader()` — L505
- `SettingsScene` — L509
  - `constructor` — L510
  - `create` — L513
- `CreditsScene` — L550
  - `constructor` — L551
  - `create` — L554
- `EndingScene` — L567
  - `constructor` — L568
  - `create` — L571

## `src/scenes/sandbox.js`

- `SANDBOX_BORDER` — L1
- `createSandboxArena()` — L2
- `SANDBOX_MAX_STEPS` — L48
- `SnakeDemoScene` — L49
  - `constructor` — L63
  - `preload` — L66
  - `create` — L69
  - `toggleWarrior` — L120
  - `toggleChainMode` — L124
  - `addCat` — L129
  - `spawnEnemies` — L135
  - `damageRandom` — L139
  - `update` — L143
- `formatSeconds` — L155
- `warriorStatus()` — L156

## `src/ui/mastery-panel.js`

- `PERK_UI` — L3
- `perkIconElement()` — L22
- `perkUi()` — L30
- `perkStyleName()` — L31
- `installMasteryPanel()` — L32

## `src/ui/class-stats-panel.js`

- `CLASS_STAT_UI` — L2
- `renderClassStats()` — L14
- `classBaseStatsSource()` — L56
- `CLASS_BASE_STATS_HANDLE_DB` — L68
- `classStatsHandleStore()` — L69
- `saveClassBaseStatsFile()` — L77

## `src/ui/skill-tuning-panel.js`

- `SKILL_TUNING_SUB_ORDER` — L4
- `SKILL_TUNING_INPUT_STYLE` — L5
- `SKILL_TUNING_BUTTON_STYLE` — L6
- `skillTuningSliderRange()` — L8
- `skillTuningEscape()` — L14
- `skillTuningClassName()` — L15
- `skillTuningRowHtml()` — L16
- `renderSkillTuning()` — L27

## `src/ui/dev-panel.js`

- `DEV_PANEL_TABS` — L3
- `DEV_PANEL_GROUPS` — L15
- `devPanelState` — L16
- `DEV_PANEL_CODES` — L17
- `DEV_PANEL_KEYS` — L18
- `devPanelTabOfGroup()` — L19
- `devPanelTabOf()` — L24
- `installDevPanel()` — L35

## `src/ui/lab-tools.js`

- `LAB_SPAWN_COUNTS` — L4
- `LAB_SPAWN_DISTANCE` — L5
- `LAB_GROUP_SPREAD` — L6
- `labSpawnEnemies()` — L11
- `labSetLeaderClass()` — L45
- `installLabTools()` — L54

## `src/scenes/endless.js`

- `startingRoster` — L1
- `MAX_ROSTER` — L4
- `ENDLESS_MAX_STEPS` — L5
- `TOAST_STYLE` — L6
- `endlessWing` — L9
- `endlessWingHair` — L10
- `EndlessWingScene` — L11
  - `constructor` — L12
  - `create` — L13
  - `render` — L22
- `EndlessScene` — L48
  - `constructor` — L64
  - `init` — L71
  - `restartRun` — L78
  - `preload` — L79
  - `create` — L82
  - `toggleWarrior` — L167
  - `toggleChainMode` — L171
  - `damageRandom` — L176
  - `addCat` — L180
  - `say` — L184
  - `update` — L188
  - `drawHud` — L200

## `src/scenes/animation-lab.js`

- `LAB_EFFECTS` — L2
- `animationLabCatalog()` — L5
- `AnimationLabScene` — L13
  - `constructor` — L14
  - `create` — L15
  - `createCombatLab` — L91

## `src/engine/launch.js`

- `gameInstance` — L2
