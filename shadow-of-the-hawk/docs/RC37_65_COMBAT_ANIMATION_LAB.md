# Combat Animation Lab
Open Animation Lab in the main menu. Select any of the nine classes and an action; the stage replays automatically and stops at its end. Replay restarts the scenario. Raw clips / VFX gallery opens the previous inspector.

The sandbox owns a disposable Simulation, production SquadView, CombatView, EnemyView, spawnHitParticles and combat audio. Movement paths and enemy durability are test fixtures, not balance changes. Fall uses damageUnit, revive uses updateFallen with leader contact, final death shortens the downed timer after the fall. There is no separate native death clip; missing skill/down animations use existing production fallbacks and are labeled. The scenario is not a test of ordinary movement AI.
