# Інструкції студії (Vupline)

Збережені промпти власника — `docs/VUPLINE_PROMPTS.md`: AI Native Foundation, Resource Efficiency Protocol, Git Foundation, CI Pipeline, шаблон Development Task. Читати лише розділ, потрібний для поточної задачі. Постійно: економити контекст (не читати `dist/*.html`, Base64, рушій), одна задача — одна гілка від main, без субагентів за замовчуванням, без push і злиття в main без дозволу.

# Таблиця бафів (Google Sheets)

Усі бафи (картки) і їхні числа — у Google-таблиці: https://docs.google.com/spreadsheets/d/1x9IIszVsrHOfMf0yl_pA_UPY4L2mgCJNJgDiLj6tqu0/edit . Власник міняє числа там; перенести їх у гру — `docs/PERKS_SHEET.md` (`node tools/perks-sheet.cjs diff|apply`). Після змін балансу в коді — оновити таблицю.

# 0.82.2 Alpha

One build only: `dist/Shadow-of-the-Hawk-Alpha-0.82.2.html` (version from package.json `x.y.z-alpha`; no horde/tactical profiles). Owner rules: chests ONLY from bosses/mini-bosses, events (sealed circle chests), quests and mini-puzzles (ruined temple) — not from elites; 1 chest = 1 item; enemies never drop items (only chests/quests/events/merchant). Items have just a name, a description and numbers — no categories. See `docs/RC37.90-loot-economy.md`.

# RC37.90 — Loot & Economy

Current build: `dist/Shadow-alpha-0.01-RC37.90-loot-economy-balanced.html`. See `docs/RC37.90-loot-economy.md`. Owner-requested gameplay change: direct steering (no waltz/brake/reverse bite), Shift slow time, Alt highlight, RMB detach, 4-cat squads; items in 5 tiers, elites, chests (sealed/guarded, chest-in-chest), gold with blacksmith and merchant, stat points for EXP, ruined-temple event, EFB audio, six-language loot text. Loot stays off unless a scene calls `installLoot`.

# RC37.72 — Boss Hunt

Current build: `dist/Shadow-alpha-0.01-RC37.72-boss-hunt-balanced.html`. See `docs/RC37.72-boss-hunt.md`. Boss attack patterns, committed windup and recovery, rear counterattack, terrain impacts. Content freeze; no normal crowd movement changes or new art. Windows x64.

# RC37.71 — Crowd Mastery

Current build: `dist/Shadow-alpha-0.01-RC37.71-crowd-mastery-balanced.html`. Moving-chain crossfire and actual multi-target skill style credit, no movement or art changes. See `docs/RC37.71-crowd-mastery.md`. Windows x64, content freeze.

# RC37.70 — Battle Trance

Current build: `dist/Shadow-alpha-0.01-RC37.70-battle-trance-balanced.html`. Rank-based cooldown acceleration with capped stacking, no art or movement changes. See `docs/RC37.70-battle-trance.md`. Windows x64; content freeze.

# RC37.69 — Combo & Carnage

Bounded physical enemy dominoes, wall impacts and fire propagation. Content stays frozen; see `docs/RC37.69-combo-carnage.md`.

# RC37.68 — Tactical Impact

Current release: `dist/Shadow-alpha-0.01-RC37.68-tactical-impact-balanced.html`. See `docs/RC37.68-tactical-impact.md`. Content freeze; Windows x64; existing player class skills deliberately rebalanced. Preserve movement, original assets and no camera shake. Older entries are historical.

# RC37.65 — Combat Animation Lab

Current release: `dist/Shadow-alpha-0.01-RC37.65-combat-animation-lab-balanced.html`. See `docs/RC37_65_COMBAT_ANIMATION_LAB.md`. The default Animation Lab now plays actual production combat, effects and fall/revive/death scenarios; the previous raw gallery remains available. No gameplay or asset changes.

# RC37.64 — Animation Lab

Current release: `dist/Shadow-alpha-0.01-RC37.64-animation-lab-balanced.html`. See `docs/RC37_64_ANIMATION_LAB.md`. Isolated inspector of all loaded class animations and VFX; no changes to gameplay or art. Content freeze remains in effect. Windows x64 is release target.

# RC37.62 — Self Defense

Current release: `dist/Shadow-alpha-0.01-RC37.62-self-defense-balanced.html`. See `docs/RC37_62_SELF_DEFENSE.md`. Content freeze, no player skill boundary rings, autonomous held defense, original assets and Windows x64 release. Earlier sections are historical.

# RC37.61 — Contact

Current release: `dist/Shadow-alpha-0.01-RC37.61-contact-balanced.html`. See `docs/RC37_61_CONTACT.md`. Content freeze; P0 game feel; Windows x64 release. Preserve original assets, combat values, movement and no screen shake. Earlier release headings below are history.

# RC37.55 — Procedural Dark Forest

Current build: `dist/Shadow-alpha-0.01-RC37.55-procedural-forest-balanced.html`. See `docs/RC37_55_PROCEDURAL_FOREST.md`. Windows x64 EXE is the release target. Preserve RC37.54 combat and RC38–RC40 cancellation.

# RC37.49 — Step Combat

Current build: `dist/Shadow-alpha-0.01-RC37.49-step-combat-balanced.html`. See `docs/RC37_49_STEP_COMBAT.md`. Fixed-step windup/contact/recovery and shared gait for available basic/class skill art. Preserve physics, existing damage/cooldown values, F priority and original assets. RC38–RC40 remain cancelled.

# RC37.48 — PixelLab Combat

Current build: `dist/Shadow-alpha-0.01-RC37.48-pixellab-combat-balanced.html`. See `docs/RC37_48_PIXELLAB_COMBAT.md`. Animation-only integration; do not replace ordinary walk or change combat timing. RC38–RC40 remain cancelled.

# RC37.47 — Quick Dispatch

Current build: `dist/Shadow-alpha-0.01-RC37.47-quick-dispatch-balanced.html`. Classic bite default and Tactical Command dispatch cooldown: 0.3 s; launch pickup protection remains 0.6 s plus clearance. See `docs/RC37_47_QUICK_DISPATCH.md`. RC38–RC40 remain cancelled.

# RC37.46 — Auto Studio

Current build: `dist/Shadow-alpha-0.01-RC37.46-auto-studio-balanced.html`. See `docs/RC37_46_AUTO_STUDIO.md`. No pre-intro input prompt. Audible autoplay when permitted; automatic timed visual fallback if blocked. RC38–RC40 remain cancelled.

# RC37.45 — Studio Audio Sync

Current build: `dist/Shadow-alpha-0.01-RC37.45-studio-audio-sync-balanced.html`. See `docs/RC37_45_STUDIO_AUDIO_SYNC.md`. Studio reveal exactly 45% of original audio; never silently mute after autoplay denial. RC38–RC40 remain cancelled.

# RC37.44 — Studio Sequence

Current build: `dist/Shadow-alpha-0.01-RC37.44-studio-sequence-balanced.html`. See `docs/RC37_44_STUDIO_SEQUENCE.md`. RC38–RC40 remain cancelled.

# RC37.43 — Intro Timing

Current build: `dist/Shadow-alpha-0.01-RC37.43-intro-timing-balanced.html`. See `docs/RC37_43_INTRO_TIMING.md`. RC38–RC40 remain cancelled.

# RC37.42 — Stable Camera

Current build: `dist/Shadow-alpha-0.01-RC37.42-stable-camera-balanced.html`. No combat screen shake; preserve local effects, follow and zoom. See `docs/RC37_42_STABLE_CAMERA.md`. RC38–RC40 remain cancelled.

# RC37.41 — Crossing Travel & Studio Splash

Current build: `dist/Shadow-alpha-0.01-RC37.41-crossing-studio-balanced.html`. See `docs/RC37_41_CROSSING_STUDIO.md`. RC38–RC40 remain cancelled.

# RC37.40 — Battle Trance

Current build: `dist/Shadow-alpha-0.01-RC37.40-battle-trance-balanced.html`. See `docs/RC37_40_BATTLE_TRANCE.md`. RC38–RC40 remain cancelled.

# RC37.39.2 — Launch Clearance

Current build: `dist/Shadow-alpha-0.01-RC37.39.2-launch-clearance-balanced.html`. See `docs/RC37_39_2_LAUNCH_CLEARANCE.md`. RC38–RC40 remain cancelled.

# RC37.39.1 — Hair Palette

Current build: `dist/Shadow-alpha-0.01-RC37.39.1-hair-palette-balanced.html`. No grey/silver randomized hair. See `docs/RC37_39_1_HAIR_PALETTE.md`. RC38–RC40 remain cancelled.

# RC37.39 — Roster Appearance / Screen Recall

Current build: `dist/Shadow-alpha-0.01-RC37.39-roster-appearance-balanced.html`. See `docs/RC37_39_ROSTER_APPEARANCE.md`. RC38–RC40 remain cancelled.

# RC37.37 — Dynamic Guard

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.37-dynamic-guard-balanced.html`. Касательные контакты и динамический телохранитель в Tactical Command. Контракт: `docs/RC37_37_DYNAMIC_GUARD.md`. RC38–RC40 отменены. Ниже — история.

# RC37.36 — Fear Recovery

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.36-fear-recovery-balanced.html`. Исправлены повторный Fear и ускорение за сбор. Контракт: `docs/RC37_36_FEAR_RECOVERY.md`. RC38–RC40 отменены. Ниже — история.

# RC37.35 — Fear Ricochet

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.35-fear-ricochet-balanced.html`. RC37.34 с поправкой на реакцию головы на столкновение с хвостом в Tactical Command. Classic и другие механики без намеренных изменений.

Контракт: `docs/RC37_35_FEAR_RICOCHET.md`. RC38–RC40 отменены.

# RC37.34 — Tactical Command

Текущая базовая сборка: `dist/Shadow-alpha-0.01-RC37.34-tactical-command-balanced.html`. Экспериментальный режим в Settings → Controls, Classic по умолчанию. Контракт: `docs/RC37_34_TACTICAL_COMMAND.md`. Проверки: `npm run verify`, `npm run verify:tactical-command`. RC38–RC40 отменены. История ниже не заменяет текущий контракт.

# RC37.33 — Fast Intro

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.33-fast-intro-balanced.html`. Контракт: `docs/RC37_33_FAST_INTRO.md`. Заставка 1,4 с, загружается до ввода; меню проявляется за 100 мс. Сохранять механику XP и паузы RC37.32. `npm run verify:intro`.

# RC37.32 — XP & Pause

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.32-xp-pause-balanced.html`. Контракт: `docs/RC37_32_XP_PAUSE.md`. Источник опыта — подбор сфер, не убийство. `npm run verify:xp-pause`.

RC37.31: `docs/RC37_31_EMBEDDED_INTRO.md`. Вступление встроено в автономные сборки. Первый кадр ждёт ввода, финальный кадр служит фоном меню. Не восстанавливать ручную загрузку. `npm run verify:intro`.

RC37.29 — актуальный контракт: `docs/RC37_29_COMBAT_SUSTAIN.md`. Не отменять вампиризм обычной атаки и малое лечение дальников по попаданию. Проверять `tests/rc3729_sustain.cjs`.

RC37.28 — актуальный контракт: `docs/RC37_28_RANGED_SUSTAIN.md`. Сохранять малое лечение на успешном касте, дистанционные поля и дальние пассивки. Проверять `tests/rc3728_ranged.cjs` и `tests/browser-rc3728-ranged.py`.

# Agent instructions — Shadow of the Hawk

## Read first
Read README.md, docs/GAMEPLAY_CONTRACT.md, docs/ARCHITECTURE.md and docs/TESTING.md. Use docs/SOURCE_INDEX.md to locate actual methods. The movement/control baseline is RC22 Performance; RC23 Formation intentionally changes combat: RC16 control plus all intentional RC17–21 additions and RC22 optimizations. RC16 fixtures are historical; do not roll back RC22. For repository import read docs/MIGRATION_RU.md and docs/CLAUDE_MIGRATION_PROMPT_RU.md. Older changelogs are history, not instructions. Work in `src/`, `assets/`, `ui/`, and test/build infrastructure. Never patch `dist/*.html` as the source of truth. Do not edit the vendored Phaser bundle, generated verification cores, or frozen baseline fixtures to make tests pass.

## Non-negotiable invariants (unless the owner explicitly requests a gameplay change)
- Mouse-driven, responsive waltz. Base cruise 63; only knight F speed cap 100; no Dancer rhythm; dash instantly overrides speed. Braking depends on current sharp steering. No post-turn stall or tail stretching.
- Leader and first follower (bodyguard) protected from cutting; first detachable is `chain[1]`, the third character counting leader. Last follower is detachable. Bite cooldown 0.6s and exit from contact; no movement lock. No cut through walls or passive cut caused by follower movement.
- Scatter into individual cats, not an old group formation. Shift requests 50% scatter radius; use safe class-aware placements, preserve distinct pickup zones whenever possible and relax formation preferences before physical safety. Each cat has a pickup zone, class transfer FX, and immediately available collection after a new valid contact. Individual pickup momentum cooldown 8s; enemy arrival recoil 5s per cat per transfer direction; same-kind style repetition still diminishes. See docs/RC27_DEPLOYMENT.md. Pickup order establishes tail order. No ordinary chase-to-rejoin movement; ordinary attached followers never teleport.
- Natural narrow-corridor formation: calm, individual offsets; no alternating checkerboard, persistent sway, stack or ally-induced deadlock. Keep wall collision, swept contacts and Y-sorting. Leader must slide/ricochet rather than get trapped by allies.
- Distinguish wall sliding from a fresh wall bounce. Wall bounce grants no style or skill cooldown reward. Ordinary pursuit is slower than unboosted cruise. F aura uses bounded spatial queries and a 0.1s pulse; never restore per-enemy LOS at every physics step.
- Leader-only sweeping slash; follower warrior normal melee. Battle Trance affects score, not damage. Only useful diverse actions raise high ranks. No duplicate UI listeners after scene restart.

## Workflow
1. Describe the requested change and locate its owning module. Reproduce the bug with a failing test; inspect actual current source, not old reports.
2. Change the smallest coherent set of systems. Preserve stable class IDs, save keys, public diagnostic APIs and numeric defaults unless requested. Update docs and explicit source manifest when needed.
3. `npm run verify` must succeed. For behavior-preserving refactors compare against the current RC23 snapshot; `verify:baseline` is historical RC16 and is not a release gate after intentional RC21 changes; for UI/runtime changes run `npm run verify:browser`. A skipped, timed-out, missing or stale test is not a pass. Baseline mismatches must be investigated, not hidden. Add new tests for changed contracts.
4. Before delivery, run `npm run verify:release` with browser dependencies installed. Rebuild all three profiles, deliver HTML plus source ZIP and actual reports. Do not assert universal bug-freedom or claim unrun tests. Never silently substitute a new game design for an implementation fix.

## Technical conventions
Use descriptive English identifiers, explicit units (`dt` seconds, world-unit distances, angles radians except `*Deg`), small focused methods, no unnecessary dependencies. `Simulation` owns the tick; `Squad` owns positions and membership; renderer reads state, never fixes physics. Maintain event contracts on `EventBus`. The current JS files share one ordered module scope; do not add ESM imports without deliberately migrating the build. Keep pure physics reproducible with seeded randomness. For new code prefer explicit conditionals over comma expressions, named constants over unexplained magic values, and JSDoc at ownership boundaries. Do not mass-rename serialized properties or tweak constants during formatting.

RC17 dossier UI is read-only: use HERO_CLASSES, live timers and Modifiers; never invent active spells or positional multipliers. Keep authored descriptions in src/data/hero-dossiers.js. Pause/resume must freeze simulation and clean up DOM/listeners. Run npm run verify:dossier after UI changes.

## RC21 localization

Edit `localization/*.tsv`, not the generated catalog or exports. All visible player text uses `tr()`; diagnostic controls use `debugText()` in Russian. Preserve stable IDs and placeholders. `npm run locale:sync` validates and regenerates. The RC16 differential fixture remains frozen and must not be rewritten to conceal intentional pickup changes.

RC21 pickup: `Squad.grantPickupBoost` owns the successful-rejoin reward; `pickupBonus()` is the authoritative remaining speed bonus. Do not restore the RC20 acceleration ramp or +10/0.65s behavior. Use `npm run verify:momentum` for the targeted browser integration test.

## RC22 performance invariants
Keep 120 Hz fixed simulation, five crowd separation passes, enemy counts, collision semantics, and the RC21 pickup response. Conservative broad phases must preserve obstacle order and sampling. Camera culling is presentation only; never pause offscreen enemy simulation. Use the RC21-to-RC22 benchmark in README to check gameplay equivalence and report measured simulation time separately from actual FPS.

## Repository migration
Use a clean working tree, a backup branch and a dedicated migration branch. Preserve existing history and unrelated work, never overwrite `.git` or force-push. Generated `dist/`, `verification/`, and release checksums are excluded from Git; the ZIP carries ready HTML and actual reports. The standalone Git bundle is a reference snapshot, not the existing repository history.

RC23 class skills are documented in docs/FORMATION_SKILLS.md. Preserve existing class IDs and localized text keys. Do not reset skill cooldowns on ordinary cut/rejoin. Combat changes are intentional; do not require state identity to RC22.

RC28: read docs/RC28_WING.md. Preserve four-slot selected Endless starts, aggro weights, crossfire guardrails (bounce cooldown bonus removed in RC30). Do not restore tail elasticity. Selected leader uses class attack except warrior sweep; F is class-specific in RC30. Run npm run verify:wing.

RC29: fixed preferred class zones replace relative depth normalization; preserve safe placement, independent pickup, Shift request and RC28 combat except RC30 intentional removals. See docs/RC29_FORMATION.md and tests/rc29_zones.cjs.

RC30: read docs/RC30_BASICS.md first. No Dancer, parity, late recall, ring, ricochet bonuses or hard-coded adjacency links. 30-second hold expiration stays. F is class-specific, separate from automatic class skill. Trance rewards productive deployment/collection, crossfire, actual evasion and useful F.

RC31: see docs/RC31_TACTICS.md. Keep soft bounded tactical targeting, wall/range/self-defence guardrails, no extra attacks, one infusion per projectile, holy entry once per cat per field. Do not restore ally-damage style penalty. F and full class redesign are not part of this iteration.

RC36: read docs/RC36_CATALYSTS.md. Keep state ownership, terminal secondary damage, bounded spatial queries, self-defence, shared CC immunity, and style vs DPS separation.

RC37–37.20: read docs/RC37_MASTERY.md and docs/DEVELOPMENT_HANDOFF_RC37.20.md. Preserve squad-level XP and simultaneous upgrades of eligible living heroes, individual branches, pending-choice pause, baseline L1, bounded upgrades, terminal catalysts and no overhead HP. RC38–RC40 (guilds, recruitment, expanded run) are explicitly cancelled unless the owner changes scope. Browser tests resolve build filenames through package.json; do not hardcode release filenames.


RC37.21: read `docs/RC37_21_HAIR_REVAMP.md`. Preserve 8-frame uniform walk and per-unit hairColorId. Do not reroll on render or consume the combat PRNG. Preserve original keyed sheets, keep class colours and alpha. Older action masks and personal portraits require further artistic review.

RC37.22: read `docs/RC37_22_MATERIAL_POLISH.md`. Original Blonde is now subdued. Preserve per-cat palette ID, exact keyed non-hair pixels and alpha. Do not introduce artificial highlights or use global tinting for palette swap. Old action artwork is only harmonized, not identical to new PixelLab frames.

RC37.27: read `docs/RC37_27_COMBAT_FIXES.md`. Preserve target-direction VFX, shared ground-contact shadows and distance-driven Paladin walk. Do not loop attack_move_knight for F. Existing shield-bearing walk is a temporary substitute for raised-shield marching art. Use `python tests/browser-rc3727-fixes.py` for the new checks.
