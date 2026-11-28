# Source symbol index

Generated with `npm run index`. Line numbers are navigation aids, not a public API.

## `src/data/localization-catalog.js`

- `LOCALIZATION_CATALOG` — L2
- `DEBUG_RUSSIAN` — L4428
- `REACTION_LANGUAGES` — L4588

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
- `heroAttackArt` — L108
- `playHeroAttackArt()` — L109
- `heroWarriorWindup()` — L114
- `heroAttackPose()` — L120
- `deployedCastArt` — L140
- `deployedCastPose()` — L141
- `spriteTextureKey` — L148
- `combatArtTextures` — L149
- `preloadSprites()` — L246
- `countSpriteFrames()` — L251
- `resolveSpriteVariant()` — L259
- `rosterKeys` — L262
- `rosterOrder` — L265
- `rosterVisual` — L268
- `walkInfo` — L269
- `spriteScale()` — L271
- `directionalSprites` — L275
- `ENEMY_OUTLINE_COLOR` — L278
- `enemyTextureDefinitions` — L280
- `createEnemyTextures()` — L295
- `pixelClip()` — L325
- `pixelPose()` — L326
- `pixelImpact()` — L330
- `pixelLoop()` — L334
- `basicCycles` — L338
- `heroGaits` — L339
- `advanceHeroGait()` — L340
- `basicCycleKind()` — L351
- `actionCycleKind()` — L354
- `basicCycleTiming()` — L357
- `clearBasicCycle()` — L363
- `advanceBasicCycle()` — L366
- `scheduledBasicPose()` — L402
- `pixelBasicPose()` — L411
- `pixelSkillPose()` — L421
- `pixelLeaderPose()` — L426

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
- `DebugNavScene` — L23
  - `constructor` — L24
  - `create` — L27
  - `jump` — L35
- `leaderChoiceDefinitions` — L45
- `JourneyScene` — L56
  - `constructor` — L57
  - `create` — L60
- `KingHallScene` — L82
  - `constructor` — L85
  - `create` — L88
  - `clearInfo` — L121
  - `showInfo` — L125
  - `pick` — L137
- `wrapWords()` — L143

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
- `alphaProfile` — L11
- `spawnConfig` — L12
- `enemyBehavior` — L15
- `enemySettingFields` — L18
- `enemyAttackFields` — L44
- `enemyControls` — L64
- `enemyDefaults` — L111
- `ENEMY_SAVE_KEY` — L112
- `loadEnemySettings()` — L113
- `saveEnemySettings()` — L125
- `resetEnemySettings()` — L132

## `src/engine/input-and-geometry.js`

- `InputController` — L1
  - `constructor` — L8
  - `read` — L29
- `TAU` — L40
- `clamp` — L41
- `lerp` — L42
- `wrapAngle()` — L43
- `CameraRig` — L47
  - `constructor` — L53
  - `update` — L63
  - `shake` — L75
  - `impact` — L76
- `SpatialGrid` — L78
  - `constructor` — L81
  - `clear` — L84
  - `key` — L87
  - `insert` — L90
  - `query` — L94
- `circleRectContact()` — L105
- `circleCircleContact()` — L116
- `solidContact()` — L120
- `solidsAlongSegment()` — L140

## `src/gameplay/enemy-system.js`

- `EnemySystem` — L1
  - `constructor` — L13
  - `spawn` — L19
  - `clear` — L32
  - `slow` — L35
  - `burn` — L39
  - `hurt` — L40
  - `crossfire` — L60
  - `rebuildGrid` — L79
  - `update` — L87
  - `pickTarget` — L103
  - `targetPos` — L115
  - `step` — L130
  - `chaseWaypoint` — L236
  - `wallResolve` — L295
  - `lineClear` — L309
  - `heroContacts` — L320
  - `contacts` — L362
  - `arrivalPulse` — L405
  - `afterHit` — L424

## `src/gameplay/warrior-system.js`

- `damageConfig` — L1
- `rollDamage()` — L2
- `WARRIOR_ID` — L6
- `WAVE_ARC` — L7
- `wavePoints()` — L8
- `waveHitsCircle()` — L16
- `LEADER_ABILITIES` — L25
- `PATH_ARTS` — L29
- `WarriorSystem` — L30
  - `constructor` — L51
  - `abilityActive` — L67
  - `setEnabled` — L70
  - `update` — L73
  - `leaderArtPose` — L84
  - `leaderClass` — L132
  - `abilityDefinition` — L133
  - `abilityCooldown` — L134
  - `updateAbility` — L135
  - `startPathArt` — L171
  - `pathHit` — L175
  - `pathStrike` — L185
  - `rangedPathPoint` — L190
  - `updatePathArt` — L202
  - `recordPath` — L244
  - `castLeader` — L256
  - `creditCommand` — L279
  - `rescue` — L283
  - `endCommand` — L296
  - `updateCommand` — L304
  - `clearAbilityEffects` — L333
  - `slashRange` — L338
  - `updateAnimatedSlash` — L342
  - `updateSlash` — L351
  - `sweep` — L363
  - `moveWaves` — L396
  - `clearEffects` — L412

## `src/rendering/formation-effects.js`

- `drawGroundShadow()` — L2
- `drawFormationSkills()` — L8
- `VFX_FRAME_KEYS` — L49
- `FORMATION_EFFECT_TEXTURE` — L50
- `CombatArtPool` — L51
  - `constructor` — L52
  - `begin` — L53
  - `end` — L54
  - `inView` — L55
  - `stamp` — L59
  - `stampTexture` — L63
  - `paint` — L70

## `src/rendering/combat-view.js`

- `EnemyView` — L1
  - `constructor` — L8
  - `draw` — L16
  - `drawExperience` — L30
  - `drawCommand` — L42
  - `drawPath` — L64
  - `drawWarriorStrikes` — L77
  - `drawProjectiles` — L88
- `CombatView` — L109
  - `constructor` — L116
  - `draw` — L123
  - `clear` — L191
- `COMBAT_TEXT_STYLE` — L199
- `spawnHitParticles()` — L202

## `src/data/squad-config.js`

- `COMMAND_SEND_COOLDOWN` — L1
- `DEFAULT_SQUAD_CONFIG` — L2
- `DOWN_TIMERS` — L5
- `movementControls` — L6
- `HERO_COLOR` — L164
- `SHADOW_COLOR` — L165
- `OTHER_COLOR` — L166
- `shadeColor()` — L167

## `src/rendering/squad-view.js`

- `SquadView` — L1
  - `interp` — L6
  - `constructor` — L23
  - `heroDepth` — L33
  - `natPose` — L39
  - `shadowAt` — L77
  - `draw` — L81
  - `drawCat` — L125
  - `placeSprite` — L158
  - `drawTransfers` — L260
  - `drawFallen` — L272
  - `drawLeader` — L285
  - `drawEyes` — L308
  - `drawDebug` — L314

## `src/world/castle.js`

- `CASTLE_BASE_WIDTH` — L1
- `CASTLE_BASE_HEIGHT` — L2
- `castleSolids` — L3
- `CASTLE_WIDTH` — L131
- `CASTLE_HEIGHT` — L132
- `createCastleArena()` — L133
- `castleLabels` — L151
- `castleDecor` — L154
- `castleDetails` — L155
- `drawCastleDecor()` — L158
- `FLOOR_TEXTURE_KEY` — L184
- `createFloorTexture()` — L185
- `drawArena()` — L200

## `src/engine/event-bus.js`

- `EventBus` — L1
  - `on` — L3
  - `emit` — L12

## `src/gameplay/formation-skills.js`

- `CLASS_SKILLS` — L3
- `ROLE_ARTS` — L16
- `RANGED_CLASS_IDS` — L28
- `LIGHT_SUSTAIN_HP` — L29
- `tacticalRole()` — L30
- `formationSlot()` — L34
- `formationStats()` — L43
- `FormationSkills` — L60
  - `constructor` — L68
  - `clear` — L80
  - `update` — L81
  - `fieldOwner` — L125
  - `holyCrossings` — L126
  - `targets` — L137
  - `allies` — L138
  - `healArea` — L139
  - `restoreSustainHp` — L147
  - `meleeSustain` — L153
  - `lightSustain` — L157
  - `rally` — L166
  - `shield` — L167
  - `hit` — L168
  - `fx` — L169
  - `field` — L174
  - `intercept` — L180
  - `control` — L194
  - `ward` — L202
  - `innate` — L208
  - `roleArt` — L226
  - `pickupArt` — L260
  - `holdCast` — L265
  - `capstone` — L329
  - `advanceAnimatedCast` — L349
  - `cast` — L367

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
  - `resolve` — L30

## `src/gameplay/combat-system.js`

- `attackOrigin()` — L1
- `CombatSystem` — L2
  - `constructor` — L12
  - `clear` — L22
  - `update` — L30
  - `actionSnapshot` — L47
  - `updateAnimatedUnit` — L51
  - `preparationTarget` — L60
  - `updateUnit` — L68
  - `nearestEnemies` — L119
  - `selectTargets` — L130
  - `markTarget` — L161
  - `infuse` — L169
  - `finishInfusion` — L178
  - `tryHeal` — L188
  - `updateProjectiles` — L205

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
  - `commandTargets` — L72
  - `sendTail` — L80
  - `deployTravel` — L101
  - `updateTravel` — L105
  - `tailContact` — L140
  - `selfRicochet` — L153
  - `fearPathClear` — L178
  - `moveFeared` — L196
  - `constructor` — L234
  - `pickupBonus` — L250
  - `grantPickupBoost` — L253
  - `movementCap` — L260
  - `invulnerable` — L263
  - `aliveUnits` — L266
  - `addUnit` — L273
  - `removeLastUnit` — L298
  - `absorbFieldShield` — L304
  - `damageUnit` — L307
  - `damageLeader` — L330
  - `healUnit` — L362
  - `healLeader` — L369
  - `knockDown` — L376
  - `updateFallen` — L400
  - `update` — L410
  - `markSplitSnapshot` — L449
  - `updateAbilities` — L453
  - `minTurnRadius` — L459
  - `lazyRadius` — L463
  - `moveLeader` — L467
  - `accumulateSpiral` — L509
  - `recordHeadPath` — L518
  - `resolveLeaderCollisions` — L522
  - `applyLeaderContact` — L533
  - `trackedUnitCount` — L554
  - `updatePen` — L560
  - `segmentClear` — L568
  - `baseSpacing` — L579
  - `prepareFollow` — L582
  - `recordRoute` — L594
  - `routeIndex` — L604
  - `routePoint` — L615
  - `trimRoute` — L622
  - `placeChain` — L637
  - `pushChainOutOfSolids` — L641
  - `markRejoined` — L647
  - `corridorPoint` — L673
  - `followChain` — L694
  - `catGhost` — L838
  - `followClear` — L841
  - `followPath` — L852
  - `walkToward` — L909
  - `moveToward` — L930
  - `biteLinkDistance` — L934
  - `checkSplit` — L938
  - `resolveCatHead` — L1001
  - `resolveCatSpacing` — L1072
  - `transferUnit` — L1123
  - `safeTransferPoint` — L1138
  - `findScatterPlacement` — L1143
  - `splitAt` — L1248
  - `groupRadius` — L1276
  - `safeHoldSlot` — L1279
  - `outsideCommandView` — L1290
  - `requestOffscreenRecall` — L1294
  - `recallSlots` — L1302
  - `updateLaunchPickup` — L1327
  - `updateGroups` — L1335
  - `joinSlots` — L1369
  - `joinCapacity` — L1391
  - `canAcceptGroup` — L1392
  - `detectCollectEntry` — L1394
  - `checkRejoin` — L1437

## `src/gameplay/battle-trance.js`

- `TRANCE_RANKS` — L1
- `BattleTrance` — L7
  - `constructor` — L21
  - `bindTactical` — L58
  - `maneuver` — L117
  - `tacticalCombo` — L123
  - `creditFocus` — L126
  - `markUseful` — L139
  - `threat` — L141
  - `rank` — L142
  - `points` — L145
  - `action` — L147
  - `update` — L166
  - `snapshot` — L181

## `src/ui/trance-hud.js`

- `createTranceHud()` — L1

## `src/gameplay/mastery.js`

- `MASTERY_DEFS` — L3
- `MASTERY_CAPSTONES` — L14
- `masteryRank()` — L25
- `masteryValue()` — L26
- `masteryMultiplier()` — L27
- `masteryExtra()` — L28
- `SQUAD_XP_COSTS` — L31
- `RunMastery` — L33
  - `constructor` — L36
  - `drop` — L37
  - `updatePickups` — L44
  - `heroes` — L72
  - `level` — L73
  - `cost` — L74
  - `eligible` — L75
  - `earn` — L76
  - `offer` — L77
  - `refresh` — L83
  - `choose` — L90
  - `ready` — L94
  - `commit` — L95

## `src/gameplay/simulation.js`

- `tacticalModePreference` — L1
- `tacticalSetting()` — L2
- `setTacticalSetting()` — L3
- `Simulation` — L4
  - `constructor` — L20
  - `update` — L45
  - `setViewport` — L76
  - `spawnRect` — L85
  - `updateSpawner` — L91
  - `spawnRandom` — L114
  - `pickDef` — L146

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
  - `constructor` — L12
  - `dispose` — L109
  - `setChainButton` — L113
  - `setWarriorButton` — L120
  - `toggle` — L124
  - `setStats` — L127
  - `applyPreset` — L130
  - `syncPresetSelect` — L134
  - `refreshSliders` — L150
  - `reset` — L154
  - `save` — L165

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
- `renderDossierDetail()` — L101
- `openHeroDossier()` — L150
- `closeHeroDossier()` — L210
- `installSquadDossier()` — L222

## `src/scenes/location.js`

- `tutorialHints` — L1
- `LocationScene` — L2
  - `constructor` — L24
  - `create` — L27
  - `drawZones` — L97
  - `say` — L106
  - `onLeaderDown` — L111
  - `tryExit` — L121
  - `probeWorld` — L132
  - `tutorialDirector` — L142
  - `update` — L157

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
- `introSlides` — L179
- `NewGameScene` — L180
  - `constructor` — L184
  - `create` — L187
  - `show` — L198
  - `advance` — L209
  - `finish` — L216
- `starRating` — L220
- `Prep2Scene` — L221
  - `constructor` — L223
  - `create` — L226
  - `render` — L232
- `wrapText()` — L280
- `cityZones` — L291
- `cityExit` — L302
- `shopItems` — L305
- `CITY_MOVE_SPEED` — L312
- `PrepCityScene` — L313
  - `constructor` — L321
  - `create` — L324
  - `toSquad` — L354
  - `update` — L357
  - `gate` — L377
  - `interact` — L387
- `PrepSquadScene` — L426
  - `constructor` — L429
  - `create` — L432
  - `render` — L437
  - `move` — L488
  - `dismiss` — L492
  - `confirmDepart` — L498
- `drawCityHeader()` — L504
- `SettingsScene` — L508
  - `constructor` — L509
  - `create` — L512
- `CreditsScene` — L542
  - `constructor` — L543
  - `create` — L546
- `EndingScene` — L559
  - `constructor` — L560
  - `create` — L563

## `src/scenes/sandbox.js`

- `SANDBOX_BORDER` — L1
- `createSandboxArena()` — L2
- `SANDBOX_MAX_STEPS` — L48
- `SnakeDemoScene` — L49
  - `constructor` — L63
  - `preload` — L66
  - `create` — L69
  - `toggleWarrior` — L122
  - `toggleChainMode` — L126
  - `addCat` — L131
  - `spawnEnemies` — L137
  - `damageRandom` — L141
  - `update` — L145
- `formatSeconds` — L157
- `warriorStatus()` — L158

## `src/ui/mastery-panel.js`

- `installMasteryPanel()` — L2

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
  - `init` — L69
  - `restartRun` — L74
  - `preload` — L75
  - `create` — L78
  - `toggleWarrior` — L161
  - `toggleChainMode` — L165
  - `damageRandom` — L170
  - `addCat` — L174
  - `say` — L178
  - `update` — L182
  - `drawHud` — L194

## `src/engine/launch.js`

- `gameInstance` — L2
