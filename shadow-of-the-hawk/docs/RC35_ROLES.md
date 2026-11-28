# RC35 — Roles & Control

Base: RC34. User requested significantly more AoE and crowd control. Core movement, F, 30s expiration, formation and individual collection untouched. No allied head HP bars reintroduced.

## New functional layer

- `ROLE_ARTS`: nine innate rules and six contextual entries per class (leader, bodyguard, front, middle, rear, pickup), 63 entries sharing reusable effect recipes. Roles are recalculated, never selected manually. Leader and guard are exclusive roles, not extra stacked positional effects.
- Innate: successful basic hit / actual basic heal, 3s per-unit cooldown on a useful effect. Warrior leader sweep included. No proc on secondary damage. Mage ignition uses the existing burn timer; archer/gunner pin; knight self ward; samurai interrupts a charging target; rogue cripples wounded targets; priest shields the healed ally; bard rallies a nearby non-bard; warrior staggers nearby enemies.
- Role art: after a successful class skill while attached or leading. Detached units keep their RC34 forms. No additional cooldown reset. Guard requires proximity (48) and line of sight to leader. Effects have bounded local search and line-of-sight tests. Positions with overlapping recipes intentionally share implementation; these are first-pass passive rules, not 63 wholly distinct animations.
- Pickup: only actual collection eligible for the existing 8s reward and near enemies. Uses the new chain position, does not alter the pickup speed reward or cooldown, does not activate on arbitrary relocation.
- New passive CC has per-target shared 1.5s lockout, maximum 1.2s new slow duration and finite impulse, no hard-stun loop. Existing active abilities retain their old control timers; this is not universal CC immunity.
- Temporary wards use existing field shield pool (max, not additive), 2.5s. Kindle from middle mage charges up to 3 nearby ranged allies for 3s, consumed on next projectile; existing one-shot infusion rules apply. No recursive secondary explosions. Bard position arts grant one existing song charge to 2 or 4 non-bard allies, never refresh an active charge.

| Class | Leader | Guard | Front | Middle | Rear | Pickup |
|---|---|---|---|---|---|---|
| Knight | Ward 2 allies | Ward leader | Sector shock | Cover 3 allies | Slow pursuers | Cover |
| Warrior | Sector shock | Repel | Sector shock | Cripple wounded | Slow pursuers | Repel |
| Samurai | Intercept | Intercept | Intercept | Cripple wounded | Slow pursuers | Intercept |
| Rogue | Smoke | Smoke | Cripple wounded | Cripple wounded | Smoke | Smoke |
| Hunter | Pin wave | Pin wave | Pin wave | Mark | Slow pursuers | Pin wave |
| Mage | Embers | Repel | Embers | Kindle ranged allies | Embers | Embers |
| Priest | Cover | Ward leader | Cover | Mend 2 wounded | Slow pursuers | Mend |
| Gunner | Line shock | Intercept | Line shock | Mark | Line shock | Line shock |
| Bard | Charge 2 | Charge 2 | Charge 2 | Charge 4 | Slow pursuers | Chorus |

## Detached AoE / CC

Bastion: up to five additional enemies in frontal sector slowed/interrupted/repelled. Last Stand: up to eight targets slowed after sector hit. Duelist: interrupts nearby enemies around primary target (up to four candidates). Ambush: slows nearby enemies around primary target (up to five candidates). Traps: slow nearby enemies at trigger, one-shot trap remains. Existing fire/holy/song fields and gunner line retained. Other than existing burn ticks/infused attacks, new role arts focus on control/support rather than extra damage.

## UI / limitations

Dossier shows innate, current role, all slot effects and pickup. New strings translated in Russian and English; other four languages currently use English fallback for this new section only. Existing graphics reused, procedural effects, no generated animation sheets in this release. Numbers provisional; manual playtest and full release gate pending. RC36 expands catalysts and spatial interactions; RC37 levels, RC38 guilds/camp, RC39 enemies/recruiting, RC40 run/visual polish.

Проверки RC35: 1032 пройдено, 0 ошибок, 6 прежних пропусков; 207 новых проверок (69 на профиль). Браузерные проверки телохранительских пассивок: 27/27 (Chromium, три профиля); предварительный браузерный прогон отделённых форм RC35: 27/27 до последнего изменения заряда скальда. Первый браузерный прогон пассивок выявил дублирующий гимн скальда, заменён зарядом следующего каста; тест жрицы очищает оставшийся щит от предыдущего сценария. Финальный повтор пройден. Статический анализ и воспроизводимость трёх HTML пройдены. Полный release gate и ручной забег не проведены.
