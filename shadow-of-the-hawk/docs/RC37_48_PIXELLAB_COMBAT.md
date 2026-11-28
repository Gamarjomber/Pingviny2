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
