# Architecture and ownership

RC22 retains the Pristine layout that separates files by responsibility while retaining a single, offline, ordered browser module. `source-order.json` is authoritative; `tools/project.cjs` rejects absent/duplicate/unlisted sources. The current architecture is not native ESM: symbols intentionally share the generated module scope. A future ESM/TypeScript migration must be its own behavior-preserving change.

## Runtime

```
Phaser scenes (Endless / SnakeDemo / Location)
  InputController -> FixedStepper (1/120 second)
                     -> Simulation.update(dt, input)
                        -> Squad.update
                           abilities -> leader movement/substeps
                           -> wall collision -> cut -> ally collision -> pickup contact
                           -> follower route / spacing -> groups / fallen -> collection
                        -> EnemySystem.update
                        -> CombatSystem.update
                        -> WarriorSystem.update
                        -> BattleTrance.update
                        -> spawner
  Rendering reads simulation: SquadView / CombatView / EnemyView / CameraRig
  EventBus -> hit FX, score/trance, HUD, event log
```

`Simulation` stops combat when game over is detected. Input is sampled by the scene, simulation time uses seconds, and screen UI coordinates may use pixels. `InputController` exposes `targetAngle` (radians or null), `turnAxis`, `dash`, `brake`, `ability`. `FixedStepper` limits frame catch-up. No game rule should depend on rendering FPS.

## Source map

| Path under src/ | Owns |
|---|---|
| `engine/bootstrap-assets.js` | Sprite registry, frame timing, texture preload, runtime binding |
| `engine/fixed-stepper.js` | Fixed timestep accumulator |
| `engine/input-and-geometry.js` | Input, camera, spatial grid, geometry contacts |
| `engine/event-bus.js` | Shared synchronous gameplay events |
| `engine/launch.js` | Phaser initialization, scene registration, F8 diagnostics |
| `data/hero-classes.js` | Stable class IDs, HP, normal attack definitions |
| `data/enemy-config.js` | Enemy stats, spawn config, enemy tuning/storage |
| `data/squad-config.js` | Squad mechanics defaults and control bounds |
| `data/movement-presets.js` | Movement presets, current save migration and validation |
| `gameplay/drive-model.js` | Turning, speed, acceleration, countersteering |
| `gameplay/trail.js` | Historical polyline and slot projection |
| `gameplay/squad.js` | Leader, chain, groups, collision, cutting, scatter, collection, HP, recovery |
| `gameplay/modifiers.js` | Modifier multipliers |
| `gameplay/enemy-system.js` | Enemy spawn, AI states, motion, contacts, recoil |
| `gameplay/combat-system.js` | Followers' autoattacks, projectiles, healing |
| `gameplay/warrior-system.js` | Leader slash, class-specific F dispatcher |
| `gameplay/battle-trance.js` | Rank, style reward, multiplier, score |
| `gameplay/simulation.js` | World/system lifecycle and tick, spawn wave scheduling |
| `rendering/squad-view.js` | Character sprites, depth sorting, class transfer FX |
| `rendering/combat-view.js` | Enemy/projectile/strike rendering and hit particles |
| `world/castle.js`, `world/location-generator.js` | Geometry and scenery |
| `ui/settings-panel.js`, `ui/chain-bar.js`, `ui/trance-hud.js` | DOM panels and lifecycle |
| `ui/campaign-components.js` | Common Phaser UI primitives |
| `campaign/progression.js`, `campaign/save-store.js` | Campaign state and persistent storage |
| `scenes/*` | Scene lifecycle, rendering wiring, keyboard/debug controls |

## Squad state machine

`Squad.leader` is distinct from `Squad.chain` (followers only). `chain[0]` is bodyguard. `groups` contains detached records: ordinary Scatter groups contain one cat; special warrior ring is explicitly `ring: true` and can hold many. `fallen` contains downed units waiting for revival/expiry. `unit.mode` is `chain`, `hold` or `down`; `groupId` links a held unit to its owner. `unsettled` is attached-position recovery, not permission to teleport. IDs and events must remain stable.

- `moveLeader` subdivides motion, resolves walls and evaluates cut/pickup contacts on actual segments.
- `checkSplit` enforces protected index and cooldown/exit; `splitAt` reserves all safe scatter destinations before removing the suffix. Failed reservation leaves chain intact.
- `transferUnit` is the deliberate discontinuity: emits a `transfer` event and records visual FX. `Simulation` responds with `enemies.arrivalPulse`. Ordinary movement must not use it as a fix for follower lag.
- `detectCollectEntry` uses swept circle intersection and line of sight; `checkRejoin` handles pending requests in request order without blocking other eligible pickups. `joinSlots` reserves positions against walls/other cats before commit. A normal group is a singleton; the retained generic atomic reservation also handles group-sized records.
- RC30 removes defensive ring group methods; only individual Scatter groups remain.
- `markRejoined` resets follower path/recovery state and enforces the existing immunity cooldown. `updateFallen` is the separate revival path.

## Enemy and combat boundaries

Enemy `state` values represent chase, telegraphed windup, lunge, recovery; external recoil is separate from chase velocity. Collision resolution is not itself damage. `EnemySystem.hurt`, `Squad.damageUnit`, `Squad.damageLeader` and healing are the central HP mutation points. `CombatSystem` handles followers; `WarriorSystem` owns leader-only slash and F. `BattleTrance` listens to actual events and never mutates damage modifiers.

## Stable integration keys

Class identifiers are `warrior`, `knight`, `swordsman`, `rogue`, `archer`, `mage`, `priest`, `gunner`, `bard` (swordsman = samurai; knight = defender). Preserve IDs even if localized names change. Important events: `split`, `rejoin`, `transfer`, `collectRequested`, `damage`, `heal`, `blocked`, `enemyDied`, `bounce`, `dash`, `abilityUseful`, `unitDown`, `unitRevived`, `unitDied`, `holdExpired`, `gameOver`. `window.__alphaReport()` and `window.__formationDebug()` expose readouts; F8 downloads the report. Existing legacy debug hooks and save keys stay for compatibility.

## RC17 — Hero dossiers
The DOM modal in `src/ui/hero-dossier.js` reads real simulation state and pauses its owning scene. `src/data/hero-dossiers.js` holds narrative metadata; `HERO_CLASSES` remains the numeric source of truth. `npm run verify:dossier` checks menu selection, image loading, pause/resume, frozen timers, detached/fallen state, and shortcut isolation.

## RC17–22 presentation and infrastructure

- `src/ui/hero-dossier.js`: pause/encyclopedia, read-only simulation stats; `src/data/hero-dossiers.js`: authored descriptions.
- `src/ui/chain-bar.js`: health masks, visual cut cohorts, and local shake. `src/ui/live-reactions.js`: event adapter, live reaction panel and naming; `src/data/reactions.js`: supplied reaction engine.
- `src/data/localization.js` and generated catalog: runtime translation, with TSV source under `localization/`; `tools/localization.cjs` regenerates it and text exports.
- RC21 momentum is granted only on successful rejoin via Squad; drive model consumes the current bonus and respects steering and ability priorities.
- RC22 conservative spatial filtering and offscreen visual culling must preserve simulation results. No rendered visibility state may decide gameplay.

## RC23 formation combat
`src/gameplay/formation-skills.js` owns role calculation, skill cooldowns, casts and fields. `CombatSystem.update` ticks skills before autoattacks. `src/rendering/formation-effects.js` draws them on the existing combat layer. `hero-dossier.js` reads real values; `chain-bar.js` adds readiness markers.

## RC37 — Mastery
`gameplay/mastery.js` owns rank/branch modifiers and XP choices; `ui/mastery-panel.js` owns the modal. `Simulation` halts fixed updates while a choice is pending. `formation-skills.js`, `warrior-system.js`, `combat-system.js` and `catalysts.js` read per-unit mastery. See `RC37_MASTERY.md`.
