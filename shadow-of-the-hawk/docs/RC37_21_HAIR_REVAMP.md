# RC37.21 — Hair & Walk Revamp

Base: RC37.20 Code Cleanup. Scope: appearance only. RC38–RC40 remain cancelled.

## PixelLab input
- Nine supplied 640×512 walk sheets (5 columns × 4 rows, 128×128 cells, 17 populated poses) and nine 128×128 keyed idle PNGs are preserved under `art-source/walk-revamp/`.
- Selected walk frames, zero-based: all classes except knight `[0,2,4,6,8,10,12,14]`; knight `[0,2,4,5,7,9,11,12]` because the source ends with identical poses. Closing repeat excluded. No exact adjacent duplicate, including seam. Native 128×128 crops are in `art-source/walk-revamp/frames-128/`; engine textures have matching 480×400 padded canvases (nearest-neighbour 3×, unchanged alpha). Shared cycle: 8×100 ms, adjusted by existing movement-speed playback.
- `src/engine/bootstrap-assets.js` uses the same walk metadata for all nine heroes. `src/ui/chain-bar.js` uses updated idle silhouette bounds.

## Per-cat appearance
- `hairColorId` is randomly assigned at unit creation, including leader. It belongs to the unit, not the class, and is not rerolled on cut, rejoin, down, revive, attack or skill. Appearance randomization uses `Math.random`, not the simulation PRNG. Campaign location handoff stores the colour on surviving roster members and leader; old saves receive a colour lazily.
- Ten bounded four-tone palettes: original_blonde, ash_blonde, honey_brown, dark_brown, auburn, muted_ginger, raven_black, warm_chestnut, strawberry_blonde, midnight_raven. Weights in the same order: 15/10/13/13/9/8/9/9/7/7. No grey or fluorescent green. Original blonde colour stops sampled from the old gunner braid: #9C6950, #D1965A, #EAB278, #F2C38F. Other stops in `src/data/hair-masks.js`.
- 189 indexed masks: 9 idle, 72 walk, 108 previously generated action frames (attack/leader/deployed, four each per class). New keyed sheets use green-key extraction; old action art uses manually reviewed regions and colour constraints. Each selected pixel uses its tone index in the assigned palette. All source alpha and unmasked pixels are retained in the recolour step. `hairTexture` caches variants per gameplay scene, removes them on shutdown, and downsamples old 800×800 action textures by 2× with scale compensation to bound texture memory. Rogue decoy uses its leader's appearance. No combat timing changes.
- Offline tools: `tools/hair-revamp.py`, `tools/hair-polygons.py`. Raw sources preserved. The full-size and dialogue emotion portraits remain original class artwork; no individual recolouring yet. The old generated action sprites are not PixelLab-identical to the new walk art, and some hair boundaries/locks need manual correction, especially priestess/gunner and the long-haired classes. This is an integrated preview, not a claim of pixel-perfect action masks. Existing hairstyles retained, not randomly changed.

## Fresh verification
- Static: 48 source files, zero diagnostics (non-strict), no duplicate members.
- Regression: 1116 passed, 0 failures, 6 historical skips. All three profiles rebuild byte-for-byte, frozen inputs unchanged.
- `browser-rc3721-hair.py`: Balanced, Horde, Tactical all pass; 189 texture/frame keys per profile, 10 palette keys, valid initial hair IDs and retention on actual split. This checks texture selection, not perfect artistic contours. `rc3721-mask-validation.json`: all masks nonempty, runs within nontransparent source pixels, 72 selected walk frames, no identical consecutive frames.
- `browser-rc3719-impact.py`: three profiles, 54 ordinary/deployed attack scenarios, aiming and density checks passed. Legacy browser checks of base texture keys normalized to ignore cosmetic suffix; the new dedicated test checks suffix explicitly.
- Full release gate, sustained manual gameplay/performance and individual portrait recolouring not completed. No changes to HP, physics, abilities, XP or enemy parameters.
