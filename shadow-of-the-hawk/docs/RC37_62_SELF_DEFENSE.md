# RC37.62 — Self Defense

User requirement: remove technical outlines around player skill areas; detached cats must use their class abilities to survive local pressure, and a circular defense must not collapse in 20 seconds against ordinary encounters. Content remains frozen.

## Changes
- Player skill/field and meteor boundary strokes, shield fallback rings, and tactical deployed-post circles are removed. Keep source animation, hit geometry, enemy telegraphs and explicit command/debug aids. Classic group-expiry indicator is not a skill radius and remains.
- Held units prioritize a legal nearby threat (24 world units) over distant focus targets. A ready valid defensive cast reserves the next action cycle; no clipping of current recovery. Bard may cast in self-defense without allies, priest can target wounded allies.
- Existing held class skills respond to pressure with bounded cleave, counterstrike, smoke, trap/arrow volley, fire, holy pulse, gunner repel and song pulse. Shield and control budgets are finite, no invulnerability. Local cooldown clocks advance 1.65x for most classes, 2x for hunter/priest, 2.3x for bard under immediate pressure only; no transfer reset. Independent 0.85s active repel gate; bosses resist and cannot be interrupted by the new repel. Base HP, basic damage, movement, roster, world and original art unchanged.
- 3039 assets/art-source files match RC37.61 byte-for-byte.

## Validation
`tests/rc3762_defense.cjs`: 23 scenarios/profile: six kobolds vs isolated cat (30s), four actual forest raiders vs isolated cat (20s), 20 raiders vs nine held cats and leader for 30s (three seeds), 40-raider stress and outline audit. Fixed formation test isolates enemy and combat updates at 120 Hz, real damage and autonomous casts; movement and mastery not simulated in these scenarios. Existing regression checks remain. `tests/browser-rc3762-defense.py` repeats fixed-post combat on actual forest terrain with Phaser rendering. No native Windows playtest available. New hold skill tuning is experimental; not a guarantee against every wave, elite or boss. Ten-minute expedition deadline and off-screen recall preserved.
