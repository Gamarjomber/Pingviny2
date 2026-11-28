# RC37.27 — Combat Fixes & Ground Shadows

Base: RC37.25 source project. Supersedes the provisional RC37.26 HTML-only patch; its repeating mace attack and missing rotation were not carried forward.

## Fixes
- Paladin F: initial guard pose, actual distance/speed-driven eight-frame shield-bearing walk during movement, stationary guard, then recovery. No looping mace attacks, no physics change. The existing PixelLab walk has the shield held forward; a separate raised-shield marching sheet has not been authored.
- Shield Bash: directional VFX uses the selected target coordinates, rotation and forward offset. Damage/knockback still apply to the original capped AoE targets; no hitbox redesign. Directionless defensive effects use the caster heading rather than defaulting right.
- Rear Ward: visual points toward a rear enemy affected by the ability, not an unrelated front target.
- Detached hunter: do not commit a trap field, mark or cooldown if every placement is obstructed. Place the setup VFX at an actual trap.
- Paladin: clear speed/guard/damage modifiers when leader changes to a different class, or dies.
- Knight/warrior follower anticipation uses the same target selector as the actual attack.
- Ground shadows: two translucent nested ellipses, shared function, two graphics layers under character sprites. Leaders, chain, deployed and fallen cats covered independent of Natural mode; visible ground/flying enemies covered, with flying offset. No per-enemy shadow object, new sprite textures or gameplay state.
- Remove constant-only waveScale wrapper, replace its stale unit assertion with a real sweep-range assertion. Add eight targeted core tests per profile and focused browser checks. Update source index and release metadata.

## Verification
- Full existing core regression matrix plus new cases: 1140 passed, 0 failed, 6 historical skips. Static JS analysis: 48 source files, 0 diagnostics or duplicate members.
- Chromium: all three profiles verified eight walking frames, unchanged hair ID, stationary F pose, actual Shield Bash texture rotation and forward offset in four cardinal directions, shadow counts/layers, and a crowded render (250/320/160 enemies). No page errors. The timings are CPU-side draw-call measurements, not FPS benchmarks.
- Three profiles rebuilt byte-identically; frozen inputs unchanged; 388 registered textures preserved.
- Reviewed F dispatch, formation casts, detached forms, role arts and catalysts against existing tests; this is not a guarantee of absence of bugs. Full browser release gate, long manual playtest, and new PixelLab animation package for remaining classes are not complete. Old art and balance values are otherwise retained.
