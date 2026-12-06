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
