# RC37.42 — Stable Camera

- No screen shake on gameplay events, in Classic or Tactical Command. Arrival used the legacy `split` event, which triggered a whole-camera shake. Removed the shake subscribers and calls for split, rejoin, bounce, leader damage, down and revive. Legacy CameraRig shake/impact hooks are inert.
- Preserve local impact sprites, combat text, transfer/arrival effects, HUD feedback, camera follow and adaptive zoom; no simulation or balance changes.
- Regression tests: `tests/rc3742_camera.cjs` checks actual source against instrumented camera and event handlers; not a visual browser test.
- Preserve RC37.41 studio audio and crossing fix. RC38–RC40 remain cancelled.
