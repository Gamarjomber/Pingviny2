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
