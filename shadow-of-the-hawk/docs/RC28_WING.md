# RC28 — Wing & Crossfire

Endless menu opens a four-slot selector: leader, locked bodyguard, two followers. Every class can occupy any slot, with duplicates permitted. R preserves selected composition. The selected leader keeps captain HP, movement, dash, F and ring. The warrior retains the leader-only sweep; other classes use their own autoattack instead. All nine can cast their signature skill. No new recruitment system. Debug direct scene start without selection keeps the legacy test roster.

Aggro: N living detached units (hold), head weight 4+N, each detached weight 1, total 4+2N. All main pursuit is directed at the leader, contact damage can still hit followers. Stable enemy ID-derived ticket; retarget on detached roster changes and ordinary retarget interval. Existing lunge direction remains locked. Old headBias debug slider retired. For N=5: 9/14 head and 1/14 per detached. It is a target allocation, not a damage quota; walls, deaths, collision and wave composition affect actual combat.

Crossfire: two different attackers within 1.4 s, at least one detached when the attack originated, angular separation >=100 degrees and origins >=48 world units apart. +20% on the qualifying hit, per-enemy cooldown 0.65 s. Gold damage number with star. Projectile origin is snapshotted at launch. No stacked bonus.

Fresh wall bounce: if a living bodyguard has an enemy within 90 world units and LOS, reduce its current signature skill cooldown by 2 s, once per 6 s per guard. No movement physics changes.

Experimental constants; tune after playtesting.
