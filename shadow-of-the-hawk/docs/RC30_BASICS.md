# RC30 — Back to Basics

Current owner decision; supersedes older RC23–29 references to removed systems. Baseline: RC29.1 Unjam. All three profiles have the same rules and different enemy spawns.

## Removed
- Dancer/S-curve accumulation, bonus speed, rhythm HUD, settings and reward; ordinary countersteering, acceleration and turn slowdown remain. Default cruise is 63.
- Odd/even slot modifiers (including hunter trap radius parity, now fixed at 49); retain front/middle/rear, bodyguard, speed and detached role modifiers.
- Style/score and bodyguard cooldown reductions for wall bounces; physical wall slide and ricochet remain.
- Late-recall damage/rate/cooldown bonus. The 30-second hold expiration, ordinary pickup momentum, individual reward cooldown and pickup grace remain unchanged. Valid pending pickup still pauses expiry until safe placement.
- Defensive ring group, timer, shielding lifecycle and ring UI. F cannot transform the chain into a ring.
- Six hard-coded adjacency procs; keep existing independent class skills, mage/trap ignition and crossfire. Universal catalysts/field finishers are not yet implemented.

## F (leader, separate from automatic signature skill)
New F casts on press edge, not held repeat. No useful target: offensive F and full-health priest F do not consume cooldown; bard requires enemies and a nearby ally. Classless legacy sandbox/campaign captain uses knight guard, preserving the old captain behavior; selected Endless leader uses chosen class. The default paladin F is retained as before, except removed ring; values are experimental. Damage uses existing modifiers and critical rolls.

| Class | F | Cooldown | Rule |
|---|---|---:|---|
| Knight | Paladin guard | 18s | 6s, speed cap 100, frontal block 150°, team damage ×1.25 and crit multiplier ×1.5, nearby slow 0.5 in radius 110 |
| Warrior | Great sweep | 12s | Wide sweep, range 92, base damage 48, up to 9 |
| Samurai | Twin cut | 13s | Range 75, 2 × 22 base damage, up to 8 |
| Rogue | Execution | 12s | Range 65, 32/64 base damage (double below half HP), up to 5 |
| Hunter | Pinning volley | 15s | Range 140, up to 10, damage 20, slow ×0.3 for 3s |
| Mage | Inferno | 16s | Target search 135, explosion radius 65, 42 base damage, up to 16 |
| Priest | Mass healing | 18s | Restore up to 38 HP per wounded ally within 90 |
| Gunner | Piercing shot | 14s | Range 190, width tolerance 12, up to 12, base damage 65 |
| Bard | War hymn | 17s | Radius 100, rally 6s, nearby ally skill cooldown -2s, up to 12 foes slowed ×0.55 for 2s |

HUD and dossier show class-specific name, cooldown and description. Six game locales updated. Existing signature auto-skills remain intact except the removals above.

## Battle Trance
Ranks and score multipliers unchanged. Automatic damage/kills alone capped at 44. No rank reward simply for pressing dash or splitting near an enemy: eligible detached fighter must deal damage or heal under threat; crossfire damage earns style; collection earns style if recovered cat fought, healed in danger or took damage and pickup is reward-eligible. Dash earns style only if it actually exits close threat (one initially close enemy now >65 away, no enemy within 38). F earns style for successful damage/control/healing, not button press. Front block, revival, diversity decay, inactivity decay and damage penalties retained. No wall reward. The thresholds and numbers need manual playtesting; no claim of final balance.

## Verification
`npm run verify`: 693 passes, zero failures, six legacy invalid-configuration skips. 48 suites over three profiles, including RC30 tests. Targeted actual Chromium checks for class F, formation auto skills, deployment and HUD; independent build reproducibility. Full release gate not run for this handoff. No long manual playtest. See actual verification JSON for precise evidence.
