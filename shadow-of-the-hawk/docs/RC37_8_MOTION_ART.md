# RC37.8 — Motion Art

## Visual contract
- Four hand-generated sequences of four frames: dash, split, rejoin, revive. All 16 PNGs are 120×120 RGBA. Source atlas 1296×1213; transparent margins retained, alpha below 72 removed. Each sequence uses the same union crop, scale and center for its four frames. Source atlas and preview in art-source/; asset hashes in manifest.
- SquadView.drawTransfers uses a separate bounded pool of 96 images; one frame at each departure and arrival coordinate. Old procedural particles removed; the existing 0.46 s transfer timing is unchanged. No interpolation across transfer distance. On pool exhaustion decorative sprites are omitted.
- Dash event adds heading for directional sprite; unitRevived event adds x/y for resurrection sprite. Existing camera feedback retained. No change in movement, hits, cooldowns, XP, HP or collision rules.
- Dash and revive use existing bounded transient flash system. Decorative split event burst removed to avoid duplication with individual transfer sprites. Functional circles, cooldown and pickup indicators still drawn by code.

## Verification
- verify.cjs: 1116 pass, 0 fail, 6 historical skips, 0 errors; static check 46 source files.
- browser-rc378-motion.py: all three profiles pass; 16 textures loaded, four frame keys for both transfer endpoints, launch orientation, revive image and cleanup verified. Uses controlled transferUnit calls and emitted dash/revive events, not a full manual run.
- verify-repro.cjs: all three builds reproducible; frozen inputs unchanged.
- No full release gate, long playtest or FPS benchmark performed.
