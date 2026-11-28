# RC37.43 — Intro Timing

Current build: `Shadow-alpha-0.01-RC37.43-intro-timing-balanced.html`.

- Studio audio trimmed at original 1.560 s (the second audible onset is ~1.570 s). Kept 1.661043 s of audio including the original tail; 4 ms de-click at cut. Original WAV retained as `assets/intro/studio-original.wav`.
- Studio image remains 960×540, fades from black over 180 ms using playback currentTime starting at zero. No additional delay at 45% of the shortened track.
- First user input starts studio audio (browser audio gesture); further input cannot skip the studio. Existing failure/timeout fallbacks retained. Main intro plays automatically afterwards and may be skipped only once actual video playback reaches 1.0 s. Natural ending remains 1.4 s. No replay on returning to menu within session.
- RC37.42 camera and gameplay preserved. RC38–RC40 remain cancelled.

Verification: 1434 passed, 0 failed, 6 historical skips, 0 runner errors. Balanced Chromium intro test passed (studio input lock, reveal, main first-second input lock, menu, navigation and return). Other profiles were not browser-tested for this release. No manual audiovisual playtest. Earlier browser reports are historical.
