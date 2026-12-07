# Alpha 0.84 · Dark Forest expedition

## Display and world

The dialogue portrait uses three layers in one rectangular box. A solid base sits behind the full rectangular portrait crop, and the original nine-slice metal sits over an opaque chamfered bezel at the front. The forest floor uses a lighter cool soil palette. The 13 blueprints add a small number of local atlas props to make approaches and landmarks easier to read. The 6900 × 4350 map, five-zone topology, source art, controls and combat definitions carry over from Alpha 0.83.1.

## Encounter Director

Dark Forest stages one group per named territory and at most two road patrols per run. It favors the direction of travel when selecting an off-camera point, checks the complete sprite allowance, terrain and separation, then draws a local group from the existing enemy pool. The available budget grows with run time and squad size. Groups contain at most eight regular slots and use the existing leaner budgets for boar and spider encounters. A group can have one planned elite in a suitable territory after 125 active seconds. Loot retains its existing modifiers, reward rules and elite stats. Final and themed bosses stage off-camera using their original anchors and unchanged attack rules.

A party can draw off the nearest part of a group or dispatch heroes to hold an approach. Directed units return toward their group anchor after exceeding their pursuit range. Retreat and line-of-sight breaks leave time before the next group. Ordinary campaign and Wave Lab spawning still follow their own existing paths. The 600 active-second deadline remains the expedition endpoint.

## Verification

Run `npm run check` and `npm run build`. Use `node tests/extract-core.cjs dist/Shadow-of-the-Hawk-Alpha-0.84.0.html core.cjs` for the targeted suites. `rc3755_forest` checks a local pool, clear off-camera starts, the group cap, recovery, scheduled elite, territorial return and delayed boss appearance. `rc3756_expedition` checks 500 routes and the exact deadline. `rc3791_arenas`, `rc3795_event_zones`, `rc3772_boss_hunt`, `rc3790_loot` and `rc3793_deploy_skills` cover shared systems.

`__alphaReport().forest` exposes current phase, counts and a history of launched groups for acceptance. Each record lists active run time, territory, enemy types, elite count and pressure stage. Real-time results and run interactions are saved with the video in the acceptance archive.
