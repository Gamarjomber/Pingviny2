# RC37.47 — Quick Dispatch

- Tactical Command LMB dispatch cooldown reduced from 0.6 to 0.3 s. The cooldown bar uses the same named constant. Classic default bite cooldown is 0.3 s; contact exit/reentry remains required. Old saved 0.6 defaults migrate to 0.3; subsequent manually saved tuning and other settings are preserved.
- Launch pickup lock remains 0.6 s plus contact clearance. No changes to travel speed, focus cooldown, camera, intro, combat or recall.
- Regression tests verify the 35th and 36th ticks at 120 Hz and nine consecutive dispatches with actual cooldown rather than manual reset. 1437 checks passed, 0 failed, 6 historical skips. Static check passed. Three builds byte-for-byte reproducible, frozen inputs unchanged. No new browser/manual playtest.
- RC38–RC40 remain cancelled.
