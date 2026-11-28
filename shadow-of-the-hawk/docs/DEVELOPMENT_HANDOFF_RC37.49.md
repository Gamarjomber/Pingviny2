# RC37.49 — Step Combat

Base: RC37.48 PixelLab Combat. Scope: native basic attacks and available auto-skill animations; no new assets. RC38–RC40 remain cancelled.

## Controller
- Fixed simulation step at 120 Hz owns anticipation, contact, recovery and locomotion phase. All nine supplied basic frames are used where the clip exists. Moving first frames match native walk frame 0; bounded alignment waits up to 120 ms when close to that footfall, otherwise starts directly. Exit returns to the nearest reviewed walk pose (frame 0 or bard frame 7). This is sprite-phase matching, not skeletal foot IK.
- Gait follows measured world displacement and attack timing scales to movement speed and actual attack interval. Held cats use held basic clips. Movement/standing clip selection adapts during ordinary actions. The original walk art is not modified.
- Damage/projectiles are emitted at the contact frame, with existing target selector, wall check, damage and cooldown. Melee preparation may begin in anticipation of an approaching target; actual contact still uses original range. Failed contacts do not deal damage and finish recovery. Transfer or fall cancels outstanding preparation. Existing F visual priority/timing retained.
- Available auto-skill clips share one full-body action timeline with ordinary attacks. They do not overlay each other; conflicts may delay the next action. No damage coefficients, cooldown constants, dispatch, physics or intro changes. First attack now has real windup; transient combat DPS can change from timing, misses and action arbitration. Sustained gunner contact interval measured at 1.1 s in controlled repeated fire.
- Contact indices revised after sheet review (zero-based): archer moving 7; gunner moving/held 4; rogue held 2; mage held 6. Mapping and importer agree. PixelLab source sheets and actual image bytes retained.

## Limits
- Existing missing clips (priest, hunter held, certain class arts and F) retain legacy fallback. F is not retimed and may visually supersede a scheduled action. Existing baked-in weapon effects remain. Several supplied moving sheets have nearly static feet during parts of their cycle (particularly knight and gunner); the controller cannot invent leg poses. No claim of eliminating all sliding or of perfect step continuity.
- At default walk playback setting the renderer uses the shared gait; debug playback-rate override retains independent render cadence. Full manual playtest not conducted.

## Verification
- `node verify.cjs`: 1494 passed, 0 failed, 6 prior skips, 0 errors; static check passed. Includes 19 new tests per profile: all frames and contact events, held poses, LOS loss, transfer cancellation, repeat cadence and skill serialization. Updated historical leader attack assertion to require windup before the shot.
- `python tests/browser-rc3749-step.py`: Balanced Chromium, 8 classes, 72 native attack frame transitions and return to walking textures with recolored hair, no page errors. Controlled simulation/render stepping, not a live run or hardware FPS benchmark.

- Independent rebuild: all three profiles are byte-for-byte reproducible; frozen inputs unchanged.

---

# Previous release history

# RC37.48 — PixelLab Combat

Base: RC37.47 Quick Dispatch. Animation-only integration. 54 supplied 384×384 RGBA sheets (3×3 native 128×128 cells); 49 assigned clips, 435 embedded frames. All 54 original sheets preserved under `art-source/pixellab-rc3748/`; `mapping.json` records the exact archive path, clip, actual count and zero-based contact frame. `tools/import-pixellab-rc3748.py <animations.zip>` reconstructs the new asset entries, masks and metadata. Five alternates unassigned: duplicate marksman lowering, three alternate knight attacks, second rogue moving combination. The marksman aiming segment uses only frames 0–2 of the supplied purported F walk sheet because frame 3 contains a shot. The source sheets are preserved unmodified. No generated replacement art, no interpolated frames. Native cells retain all original alpha and non-keyed pixels; green-dominant hair pixels mapped to existing palette and indexed masks. Render scale 3× the existing 480×400 asset factor to match the same original native grid and centered pivot. No change to ordinary walk assets, portraits, collision radii, cooldowns, damage, camera or studio intro.

## Assigned clips
- Knight (7): idle, basic_move, basic_hold, skill_move, skill_hold, f_enter, down. F walking/exit keep prior fallback; no clean shield march/exit supplied.
- Warrior (7): idle, basic_move, basic_hold, skill_move, skill_hold, f_run, down.
- Swordsman (9): idle, basic_move, basic_hold, skill_move, skill_hold, f_enter, f_walk, f_finish, down.
- Rogue (6): idle, basic_move, basic_hold, skill_move, f_feint, down. No separate held skill supplied.
- Archer (3): basic_move, f_trap, down. Idle, held ordinary attack and held trap retain old art.
- Mage (6): idle, basic_move, basic_hold, skill_move (also F), skill_hold, down.
- Priest (0): no sheets; prior art retained.
- Gunner (7): idle, basic_move, basic_hold, f_aim (3-frame pre-shot excerpt), f_fire, f_exit, down. No clean aimed walk loop supplied; existing pose/fallback retained while aiming.
- Bard (4): idle, basic_move, basic_hold, down. Other skill/F art retained.

## Runtime
`PIXEL_CLIPS` metadata plus `pixelBasicPose`, `pixelSkillPose`, `pixelLeaderPose`, `pixelLoop`, `pixelImpact` in bootstrap-assets. Render selects native clip keys in SquadView, falling advances from the existing down timer and holds last frame. Casts use the existing .36s visual timer; leader F uses existing event timestamps. Contact frames chosen visually from sheets. Instant attacks begin on the contact frame (no delaying simulation damage); existing knight/warrior anticipation is retained. This means some pre-contact frames of other clips are present in assets but not shown on instant attacks. Some original sheets contain baked weapon arcs or muzzle flashes; existing VFX retained, so overlap remains possible. No claim of perfect loop continuity, visual cleanup or full manual art approval.

## Verification
- `node verify.cjs`: 1437 passed, 0 failed, 6 old skips, 0 errors, all three profiles; static check passed.
- `python tests/browser-rc3748-pixellab.py`: Chromium Balanced, 9 class cases covering ordinary attack on move/hold, idle, falling and final fallen frame, scale, hair texture suffix and fallback; no page errors. This targeted check did not exercise every F/skill clip or a prolonged live run. Older exact-frame browser assertions refer to historical art and were not rerun.
- `node tools/verify-repro.cjs`: all three builds byte-for-byte reproducible; frozen inputs unchanged.
- RC38–RC40 remain cancelled.

---

# RC37.47 — Quick Dispatch

- Tactical Command LMB dispatch cooldown reduced from 0.6 to 0.3 s. The cooldown bar uses the same named constant. Classic default bite cooldown is 0.3 s; contact exit/reentry remains required. Old saved 0.6 defaults migrate to 0.3; subsequent manually saved tuning and other settings are preserved.
- Launch pickup lock remains 0.6 s plus contact clearance. No changes to travel speed, focus cooldown, camera, intro, combat or recall.
- Regression tests verify the 35th and 36th ticks at 120 Hz and nine consecutive dispatches with actual cooldown rather than manual reset. 1437 checks passed, 0 failed, 6 historical skips. Static check passed. Three builds byte-for-byte reproducible, frozen inputs unchanged. No new browser/manual playtest.
- RC38–RC40 remain cancelled.

---

# RC37.46 — Auto Studio

- Removed the pre-intro start-sound gate and gesture listeners. The studio ident starts automatically on entering MainMenu and cannot be skipped. No user input is required until the static game title.
- Original WAV and 45% reveal timing preserved: 180 ms fade-in, one-second hold, 280 ms fade-out, 250 ms title fade after the track ends. When audible autoplay succeeds the visuals follow actual media time.
- On autoplay denial, audio failure, or 1.2 s playback stall, continue the visual ident automatically on a monotonic clock from the current media position without displaying a prompt. Audible autoplay is subject to the browser's policy; no attempt to bypass it. No audio processing.
- Main title waits for input, first second of main animation cannot be skipped; no replay on returning to menu. Combat, camera and other systems unchanged. RC38–RC40 remain cancelled.
- Verification: 1434 regression checks passed, 0 failed, 6 historical skips, 0 runner errors. Static check passed. All three builds reproduced byte-for-byte with frozen inputs unchanged. Balanced Chromium full flow passed both with audible autoplay permitted and with simulated autoplay rejection. No real restrictive-policy or manual audiovisual check for this release; Horde and Tactical not browser-tested.

## Previous release (historical)

# RC37.45 — Studio Audio Sync

- The original 3.221043-second WAV is byte-identical to the supplied `заставка.wav` (SHA-256 e88c16d91ae1bacc29f3b94304b8e936c88a08f1fb90ff89579bd2f90fc0d11b). No trimming, gain or processing.
- Reveal starts at exactly 45% of media duration (1.44946935 s); fade in 180 ms, hold 1 s, fade out 280 ms. Alpha is computed directly from the audio clock. The title fades in after audio ends.
- Attempt audible autoplay. If the browser rejects it with NotAllowedError, display a localized start-sound prompt and hold at time zero; a trusted key or pointer release starts the whole studio ident. No muted or independent silent timer. Genuine audio failure presents an explicit continue prompt. No skip during playback.
- The existing static title waits for fresh input; the subsequent main animation is protected from skipping during its first second. Returning to menu does not replay the intros. Combat and camera unchanged; RC38–RC40 cancelled.
- 1434 regression checks passed, 0 failed, 6 historical skips, 0 errors. Static analysis and all three reproducible builds passed. Balanced Chromium full flow passed with autoplay allowed, including actual media-clock opacity samples. A targeted simulated NotAllowedError test confirmed time zero while blocked, unmuted playback after click, and arrival at title. The full restrictive-policy and longer simulated browser runs timed out; no claim that the real restrictive policy or other profiles passed. File URL navigation was blocked by environment, browser testing used set_content. No manual listening or hardware-specific verification.

## Previous release

# RC37.44 — Studio Sequence

- Restored the exact original 3.221043-second studio WAV. No audio trimming or processing.
- Automatic unskippable studio sequence: black until 1.57 s (measured second audible onset); logo fades in over 180 ms, holds at full opacity for 1 s, fades to black over 280 ms. After the track ends, the main title fades in over 250 ms.
- Original 960×540 studio image and main title retained. Title waits indefinitely for fresh keyboard/mouse input. Main animation starts only on input and cannot be skipped during its first second. No repeat on returning to menu.
- Browsers may forbid automatic audible playback: the studio visuals still play without skipping; input during the studio can unlock sound if permitted. The audible autoplay test explicitly permits autoplay in Chromium; actual device audio policy and manual audiovisual quality are not verified.
- Combat, camera, and balance unchanged. RC38–RC40 remain cancelled.
- Verification: 1434 passed, 0 failed, 6 historical skips, 0 errors across three simulation profiles. Static analysis passed. Balanced Chromium intro flow passed with autoplay permitted. Other profiles not browser-tested. File URL was blocked in the test environment, so the successful browser check used the same standalone HTML via set_content.
# RC37.43 — Intro Timing

Current build: `Shadow-alpha-0.01-RC37.43-intro-timing-balanced.html`.

- Studio audio trimmed at original 1.560 s (the second audible onset is ~1.570 s). Kept 1.661043 s of audio including the original tail; 4 ms de-click at cut. Original WAV retained as `assets/intro/studio-original.wav`.
- Studio image remains 960×540, fades from black over 180 ms using playback currentTime starting at zero. No additional delay at 45% of the shortened track.
- First user input starts studio audio (browser audio gesture); further input cannot skip the studio. Existing failure/timeout fallbacks retained. Main intro plays automatically afterwards and may be skipped only once actual video playback reaches 1.0 s. Natural ending remains 1.4 s. No replay on returning to menu within session.
- RC37.42 camera and gameplay preserved. RC38–RC40 remain cancelled.

Verification: 1434 passed, 0 failed, 6 historical skips, 0 runner errors. Balanced Chromium intro test passed (studio input lock, reveal, main first-second input lock, menu, navigation and return). Other profiles were not browser-tested for this release. No manual audiovisual playtest. Earlier browser reports are historical.

---

Historical release notes (superseded where applicable):

# RC37.42 — Stable Camera

Current build: `Shadow-alpha-0.01-RC37.42-stable-camera-balanced.html`.

Removed all combat screen shake calls in Classic and Tactical Command. Arrival emitted legacy split event. Local effects, camera follow, adaptive zoom and gameplay preserved. Compatibility CameraRig shake/impact hooks are inert. New automated checks exercise actual source with instrumented camera and event handlers.

Verification: 1434 passed, 0 failed, 6 historical skips, 0 runner errors. Static check passed (48 source files, no diagnostics). No new browser or manual visual playtest. Previous reports are historical. RC38–RC40 remain cancelled.

# Shadow of the Hawk — Development Handoff RC37.41

## Build
- Primary standalone build: `Shadow-alpha-0.01-RC37.41-crossing-studio-balanced.html`
- Version string: `0.01-rc37.41-crossing-studio`

## What changed

### 1) Tactical command travel fix
Detached cats that are traveling to commanded positions no longer deadlock each other when their trajectories cross.

Implemented behavior:
- traveling cats ignore other traveling cats as hard blockers;
- only deployed / stationary command groups block travel;
- repathing during travel ignores other transit groups as well.

Practical result: if two launched cats cross on the way to their assigned spots, they pass through and keep moving instead of bumping into each other and idling forever.

### 2) Studio splash added before the main intro
A new studio ident now plays before the existing main menu intro.

Implemented behavior:
- on the first input from the title state, the studio splash begins;
- the screen stays black first;
- the studio image fades in quickly at about 45% of the supplied audio track;
- after the audio ends, the existing main intro video starts automatically;
- pressing input during either the studio ident or the main intro skips directly to the menu.

### 3) Matching low intro/menu resolution
The supplied studio image was embedded as a 960×540 intro asset so it matches the same low presentation resolution used by the menu intro pipeline.

## Files changed
- `src/gameplay/squad.js`
- `src/scenes/menu-and-campaign.js`
- `build.cjs`
- `tests/rc3734_command.cjs`
- `tests/browser-intro.py`
- `assets/intro/studio.png`
- `assets/intro/studio.wav`
- `docs/RC37_41_CROSSING_STUDIO.md`
- `README.md`
- `AGENTS.md`
- `package.json`
- `src/engine/launch.js`

## Verification
### Automated suite
- `npm run verify`
- Result: **1428 passed, 0 failed, 6 skipped, 0 errors**.

### Browser intro smoke test
- Balanced profile studio→main intro→menu flow was smoke-tested successfully in Chromium.
- The dedicated multi-profile browser runner still hangs after the first completed profile in this environment, so the critical regression proof remains the full automated suite plus the successful balanced browser smoke test.

## Notes
- RC38–RC40 remain cancelled and were not touched.
- Existing menu art / final frame behavior was preserved after the intro sequence finishes.
