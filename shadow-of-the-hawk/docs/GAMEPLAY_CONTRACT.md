# RC37.28 — Ranged Sustain

Актуальная версия: `dist/Shadow-alpha-0.01-RC37.28-ranged-sustain-balanced.html`. Новый контракт: `docs/RC37_28_RANGED_SUSTAIN.md`. История ниже относится к предыдущим сборкам.

> Актуальные отделённые формы RC34 и изменения старого контракта: [RC34_DEPLOYED.md](RC34_DEPLOYED.md). Ниже исторический контекст; при расхождениях использовать RC34 и исходники.

# Current gameplay contract — RC30

This file describes the approved control laboratory, not speculative future features. The precise implementation/defaults in `src/data/` and `src/gameplay/` are authoritative. The natural movement preset is loaded first, then validated persisted user settings can override it.

| System | Default / intended behavior |
|---|---|
| Formation | Leader + up to 9 tracked followers; natural spacing 20.5 world units, strict 19.5; lateral sway 2.2 |
| Movement | Cruise 63; only knight F cap 100; only current turn demand brakes; immediate recovery on straight |
| Dash | Space, velocity override ×2.3, 0.4s duration, 3s cooldown; no acceleration ramp |
| Brake | Shift ×0.45; enables compact scatter |
| Wall | Angle relative to surface; <45° slide, ≥45° fresh bounce, speed ×1.25; short exit steering phase |
| Bite | Third character onward, including last link; .6s cooldown, contact exit, no movement lock |
| Scatter | Ordinary cut creates separate stationary cats; angle/range grows with count; default throw distance 60; compact Shift ×0.5 requested radius, fixed class zone preferences in depth and lateral position; safe destination reservation before commit, wider fallback only as required |
| Pickup | Independent circle per cat; swept entry + LOS; immediate eligibility, pending if no safe tail slot; no follow-the-leader chase to collect; eligible successful rejoin grants +30 momentum (8s per-cat reward cooldown, collection always available), additional pickups add +15 to remaining bonus (minimum +30, cap +60); 2.5s refreshed, last 1s linear fade; next-step instant speed kick when steering permits; excluded during F/dash/brake/bounce |
| Transfer | Existing procedural class FX .46s; arrival pushes enemies, with 5s per-cat cooldown for each transfer direction; no hit damage from arrival recoil |
| HP | Damage grace .65s; separate shield/block rules; recovery immunity cannot refresh indefinitely; down timers 10/7/5/3s |
| F | Class-specific active; knight retains 6s/18s guard with .1s aura pulse; other leaders have separate instantaneous tactical abilities. See RC30_BASICS.md. |
| Slash | Leader-only arc 140° (half angle 70°), default radius 58, normal range cap 90; warrior F radius 92; follower warrior uses ordinary melee |
| Enemy pace | Rats 30, dashers 38; chase cap .58/.68 of unboosted cruise; lunge range 105, windup .48s, ×3.4 speed for .9s, recover .85s |
| Trance | D/C/B/A/S/SS/SSS thresholds 0/12/28/45/63/80/94, multipliers 1/1.25/1.5/2/2.5/3/4; affects score, not damage |
| Bounce reward | None; physical ricochet remains |
| Hold | 30s expiry unless valid collection is already pending; no late-recall buff |

These are defaults, not a claim that every scenario is bug-free. In particular, saved presets may vary speed/radius, a safe scatter may use fallback geometry, and a pending pickup can wait for a valid slot. Do not reintroduce automatic detached formations or arbitrary teleports to simplify the code. Preserve the player-approved game feel.

## Regressions to avoid

- Leader stalls against an ally or at a corner; followers stack or jump to their desired position.
- Last follower cannot be cut; one cut accidentally causes a second cut; wall crossing causes a cut/pickup.
- Detached cat has to run across the map to collect; pickup fails when the leader crosses the circle during a dash.
- Black-square textures; unnatural checkerboard or high-frequency visual sway.
- Mob chase velocity increases through crowd separation; dashers start a tiny lunge only at point-blank range.
- F produces per-tick global wall checks; style rewards farm wall sliding; +/- cat clicks fire twice after restarts.

## UI, language and performance invariants
- HP HUD: actual idle sprite silhouette, bottom-up class color, leader right; detached cohorts left, linked by original cut only visually; local 240 ms shake on transfers/damage. Camera shake half previous amplitude.
- Dossiers and encyclopedia: read-only live stats, actual cooldowns, actual dynamic positional modifiers and class cooldowns; Esc truly pauses simulation.
- Live reactions (RC26): class-specific unique names, localized display names, 54 original portraits, 20 events with low/mid/high trance mapping, one speaker and original queue/cooldowns; preserve campaign names.
- Six player languages EN/JA/BE/PL/RU/UK, English default, diagnostic panels always Russian; owner-reviewed translations in TSV.
- 120 Hz physics, five crowd separation passes, conservative broad phases, offscreen culling presentation-only, no enemy count reduction. Reaction anchor layout checks capped at 20 Hz.

## RC23 formation combat (experimental, intentional balance changes)
- FormationSkills owns signature skills, fields, cooldowns and temporary rally. Squad still owns movement and transfers. No new input: skills trigger when ready and useful; F remains leader ability.
- Living chain thirds recalculate on membership change; first follower always front/bodyguard; preferred zone gives skill cooldown ×0.88 plus class-specific damage, reach or healing. Detached cats have ×1.18 damage, samurai attacks ×1.3; stationary gunner fires harder. Fast warrior/samurai/rogue deal ×1.22 damage; gunner attack rate ×0.72.
- No forced adjacency procs. Mage can ignite detached hunter trap once.
- Late pickup grants no extra buff. Regular pickup momentum magnitude/decay unchanged; RC27 restricts repeat rewards per cat. No cooldown reset on normal cut/rejoin.
- Knight shield bash; warrior war cry; samurai cross cut; rogue shadow strike; archer snaring volley; mage fireburst; priest sanctuary; gunner piercing shot; bard battle hymn. Detached fields expire on collection/death; ring removed. See `FORMATION_SKILLS.md` for details.
- Skill FX are bounded procedural graphics and sprite cast poses, not new hand-drawn frames. HP HUD dot: class color ready, gold casting.

## RC27 deployment
See `RC27_DEPLOYMENT.md` for historical behavior and `RC29_FORMATION.md` for the current class zones. No automatic reposition after landing. Existing rally uses max duration rather than stacking damage multipliers; independent healing still adds.

RC28 changes combat intentionally: see RC28_WING.md for target weights, crossfire; guard bounce reward removed in RC30. These do not modify movement, scatter or transfer cooldowns.
