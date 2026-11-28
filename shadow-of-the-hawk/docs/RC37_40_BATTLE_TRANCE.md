# RC37.40 — Battle Trance

Base RC37.39.2. Tactical Command style now rewards successful maneuvers, not input alone. Classic scoring is unchanged. Rank thresholds and score multipliers D–SSS are unchanged; no damage, speed or other balance buffs were added.

- Ordinary attacks, kills, healing and blocking can build up to B (44). Crossfire and catalysts can build up to A (62) without a recent maneuver, or S (79) for six seconds after one. Successful manual maneuvers can reach 100; repeated action types have diminishing returns in a 12-second window.
- Useful deployment +10; manual rewarded collection after useful work +18; manual evacuation of a newly wounded living hero at <=35% HP +20 instead of collection; focus +16 once per order after two distinct attackers hit the ordered area/target or a designated enemy is killed. Actual F +15, successful escape dash +8, revival +18. Empty orders, transit damage and automatic recall do not earn maneuver credit. Existing cooldown/reward constraints remain.
- Crossfire +12; detached catalyst +12, otherwise +5. Formation collision -14 once per event, leader damage -8, down -6, death -12; follower damage has no direct style penalty. Rank decays after 4 seconds without useful gain, or after 6 seconds without fresh maneuvers at S and above. Score is not deducted by collision. Maneuver HUD feedback persists for 1.5 seconds against ordinary attacks.
- No changes to tactical movement, recruitment, screen recall, recovery, classes, graphics or existing title sequence. RC38–RC40 remain cancelled.

Verification: final summary 1425 passed, 0 failed, 6 historical skips; 45 targeted assertions across 3 profiles. Static analysis 48 sources, no diagnostics in non-strict mode. Reproducibility report passes for all three HTML files. Initial Balanced browser test passed focus and collision (no page errors); its HUD output exposed an overwritten action label. The final regression includes a fix and targeted assertion for this; the repeated browser test timed out and is not a confirmed pass. No extended manual playtest or complete release gate.

Studio splash requested separately: black screen, rapid reveal at 45% of the actual audio playback, before the existing game title. The requested image and audio were not available as source files in the active environment; no placeholder media or splash changes included in this build.
