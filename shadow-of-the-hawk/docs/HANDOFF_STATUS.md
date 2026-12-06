# RC37.33 — Fast Intro

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.33-fast-intro-balanced.html`. Контракт: `docs/RC37_33_FAST_INTRO.md`. Заставка 1,4 с, загружается до ввода; меню проявляется за 100 мс. Сохранять механику XP и паузы RC37.32. `npm run verify:intro`.

# RC37.32 — XP & Pause

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.32-xp-pause-balanced.html`. Контракт: `docs/RC37_32_XP_PAUSE.md`. Источник опыта — подбор сфер, не убийство. `npm run verify:xp-pause`.

# RC37.29 — Combat Sustain

Актуальная версия: `dist/Shadow-alpha-0.01-RC37.29-combat-sustain-balanced.html`. Контракт: `docs/RC37_29_COMBAT_SUSTAIN.md`. История ниже относится к предыдущим сборкам.

# RC37.28 — Ranged Sustain

Актуальная версия: `dist/Shadow-alpha-0.01-RC37.28-ranged-sustain-balanced.html`. Новый контракт: `docs/RC37_28_RANGED_SUSTAIN.md`. История ниже относится к предыдущим сборкам.

# RC37.21 — Hair & Walk Revamp

1116 passed, 0 failed, 6 skips; 189 texture keys × 3 profiles; 54 attack browser scenarios and reproducibility passed. Individual portraits and perfect old mask contours pending. See `RC37_21_HAIR_REVAMP.md`.

# RC37.20 — Code Cleanup

1116 успешных проверок, 0 ошибок, 6 прежних пропусков. Три профиля: smoke, impact, crowd и reproducibility пройдены. Шесть сравнительных 30-секундных симуляций совпали с RC37.19. Полный release gate не проводился. См. `RC37_20_CODE_CLEANUP.md`.

# RC36 — Catalysts

1083 пройдено, 0 ошибок, 6 прежних пропусков. Статический анализ, 21 браузерная проверка попаданий/отрисовки и воспроизводимость 3 сборок пройдены. Полный release gate не запускался. См. `RC36_CATALYSTS.md`.

# RC35 — Roles & Control

Проверки RC35: 1032 пройдено, 0 ошибок, 6 прежних пропусков; 207 новых проверок (69 на профиль). Браузерные проверки телохранительских пассивок: 27/27 (Chromium, три профиля); предварительный браузерный прогон отделённых форм RC35: 27/27 до последнего изменения заряда скальда. Первый браузерный прогон пассивок выявил дублирующий гимн скальда, заменён зарядом следующего каста; тест жрицы очищает оставшийся щит от предыдущего сценария. Финальный повтор пройден. Статический анализ и воспроизводимость трёх HTML пройдены. Полный release gate и ручной забег не проведены.

# RC34 — Deployed

Актуальная точка входа: `docs/RC34_DEPLOYED.md` и `docs/DEVELOPMENT_HANDOFF_RU.md` (из каталога проекта). Запуск: `dist/Shadow-alpha-0.01-RC34-deployed-balanced.html`. Предыдущий текст ниже — исторический контекст, не текущий контракт.

# RC29 — verification status

- Fresh regression: 645 passed, 6 historical invalid-start skips, 0 failures/errors. 30 new zone checks across three profiles. Static: 43 source files, no diagnostics or duplicate members (non-strict).
- Chromium: smoke, deployment (including real Shift input, individual collection and reward gating), wing selection and formation combat passed in all three profiles; dossier passed. All three builds reproducible, frozen inputs unchanged. Assets unchanged from RC28.
- Full release gate interrupted at HP HUD browser test after logging successful cohorts, join and damage update; no completion report. Cause unverified; remaining sequential gates not run. Do not describe as a full release-gate pass.
- No manual long-duration playtest or performance benchmark. Zone preferences and compact fallback are subject to playtesting.
