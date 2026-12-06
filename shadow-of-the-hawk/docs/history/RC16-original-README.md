# Shadow of the Hawk — Alpha 0.01 RC16 / Style Bounce

Run `dist/Shadow-alpha-0.01-RC16-balanced.html` in a browser. All three standalone builds, source, assets and tests are included.

## RC16 changes
- Shared settings panel: one click handler owner, replaced on initialization and released on scene shutdown. Prevents duplicate +/- cat actions and other duplicated panel actions after restarting or switching scenes.
- Genuine fresh wall ricochets award +8 Battle Trance and 50 base score (current rank multiplier applies). No reward for sliding along a wall or duplicate contacts in the same bounce window. Two-second reward cooldown; repeated actions receive the existing diminishing returns. Ricochet can score even without nearby enemies. Physics, combat and existing settings storage are unchanged.
- `npm run verify:quick` / `npm run verify`: 351 passed, 0 failed, 6 invalid starting configurations skipped, non-strict checkJS passed. 18 new bounce tests across three profiles.
- `python tests/browser-rc16.py . /path/to/Shadow-alpha-0.01-RC15-balanced.html`: real Chromium regression comparison. RC15 reproduced 2 removed/added after one restart; RC16 always removed/added exactly one after three restarts and a scene switch, and verified the ricochet score and HUD. No page errors. Long manual playtest not performed.
- `verification/summary.json`, `verification/static.json`, `verification/browser-rc16.json`: actual results from this build.

## Historical release notes

# Shadow of the Hawk — Alpha 0.01 RC14 / Battle Trance

**Current version:** RC14. Run `dist/Shadow-alpha-0.01-RC14-balanced.html` directly in a browser. No installation required. The other two presets are in `dist/`.

## RC14 changes
- Battle Trance: D → C → B → A → S → SS → SSS, with thresholds 0/12/28/45/63/80/94 and score multipliers 1/1.25/1.5/2/2.5/3/4. Actual damage and kills score points; ranks do not modify damage. Varied useful actions build rank; repetitive actions have diminishing returns and action cooldowns. Automatic combat caps its contributions below A. Tactical actions count near enemies (revival counts on actual revival); taking damage and inactivity lower rank, not earned score. These are initial playtest values, not final balance.
- F aura: visibility/slow application pulsed at 10 Hz rather than every 120 Hz physics step; slow refreshed for 0.16 s. Enemy slowdown still respects walls. Active combat particles/text effects capped at 80; bottom HUD refreshed at ~6.7 Hz.
- Restored 140° melee sweep. Leader's automatic sweep hits up to 5 enemies; warrior follower up to 4. Visible arc uses procedural graphics and actual targets respect walls. Not a traveling projectile or a new hand-drawn animation.
- RC13 scatter, per-cat collection, movement and enemy pace retained. F8 includes trance state.

## Verification (RC14 only)
- `npm run verify:quick`: 297 passed, 0 failed, 6 invalid starting configurations skipped. Static check passed in non-strict checkJS mode.
- `python tests/browser-trance.py .`: 3/3 profiles, 200 enemies spawned for real Chromium smoke test, F activation, score and HUD verified, no page errors.
- `verification/rc14-performance.json`: isolated F aura with 250 enemies, 20 obstacles, 600 physics steps, 5 repeats; RC13 150000 LOS checks vs RC14 12500. This measures aura processing, not full-game FPS. Full long-run gameplay and balance tests not performed.
- Reproduce performance comparison with `node tests/rc14-performance.cjs /path/to/RC13/core-balanced.cjs "$PWD/verification/core-balanced.cjs" "$PWD/verification/rc14-performance.json"`.
- `npm run build` rebuilds the three HTMLs; `npm run check` static check. Node >=22 and TypeScript from `npm install`. `npm run verify` currently runs the same suites as `verify:quick`.

## Historical notes (older versions; not current behavior)

# Shadow of the Hawk — Alpha 0.01 RC9 / Cone

Автономные HTML трёх пресетов находятся в `dist/`. Основной — Balanced. Ничего устанавливать для запуска HTML не нужно. Архив содержит читаемый JS, Phaser, оригинальные PNG, скрипты сборки, тесты и отчёты. Это восстановленный JavaScript из HTML-прототипа, не оригинальный TypeScript-репозиторий.

## RC9 — Размещение фигур
- Натуральная дистанция 20.5 вместо 18.5, точный строй 19.5 вместо 17.5. Старые стандартные значения мигрируют однократно; пользовательские сохраняются.
- Без Shift фигура выносится дополнительно на 30 игровых единиц. Конус ±60° направлен от лидера к центру отцепляемых котов. Проверяются границы карты, стены, союзники. Если дальняя позиция недоступна, используется ближняя безопасная позиция, а если её нет — откус не выполняется.
- С Shift прежняя логика компактного размещения. Ползунок дальности 0–60; 0 соответствует компактному режиму.
- Эффекты телепорта, отталкивание врагов, сбор по границе и КД не изменены.
- `tests/rc9_placement.cjs` — 27 сценариев на профиль, включая реальные повороты с Shift и без него. Проверка дефолтной дистанции обновлена намеренно, добавлена проверка миграции настроек.

## RC8 — Откус и классовый телепорт
- Отцепленные бойцы мгновенно занимают безопасные позиции фигуры на небольшом расстоянии от лидера. Проверяется весь контур фигуры; в тесноте уменьшается её радиус. Если нет допустимой позиции, откус не выполняется. Стены и границы мира не обходятся телепортом при размещении.
- Сбор начинается при новом пересечении внешней границы круга после `rejoinGrace` (по умолчанию 0.7 с). Срабатывание через стену запрещено. Коты не бегут за хвостом: занимают свободные места по исходному порядку. Если мест нет, ждут в круге, таймер группы остановлен; разрешён частичный сбор.
- Эффекты переноса 0.46 с: дым, свет, огонь, рывок, приземление, листья, ноты, вспышка. Это процедурные эффекты и смещение/проявление существующих спрайтов, не новые рисованные кадры. Враги при появлении отталкиваются без урона и временно не атакуют.
- Обычное движение, КД откуса и динамика RC7 сохранены. Особая способность круга лидера и возрождение оставлены с прежней логикой возвращения.
- `npm run verify:quick` включает 15 новых сценариев на каждый профиль. Старые проверки сбора теперь используют границу круга, а тест резких смещений отделяет намеренный перенос от обычного движения. `python tests/browser-transfer.py .` проверяет реальное воспроизведение переноса.

## RC7 — Вальс (история)
- Торможение определяется текущей угловой ошибкой, а не накопленным поворотом. До 15° потерь скорости нет. Разгон начинается немедленно после выхода из виража, без накопленной отрицательной акселерации.
- Стартовый натуральный пресет: скорость 63, штраф крутого поворота 80%, ускорение 220, торможение 350, отклик 0.12 с. Радиус поворота зависит от скорости.
- Откус: глобальное восстановление 0.6 с (ползунок 0.3–1.2 с) и обязательный выход из контакта. Движение не блокируется. Отдельная новая рисованная анимация откуса не добавлена.
- Новое пространство сохранённых настроек RC7 исключает перенос старых параметров разгона. Старый тест мгновенного второго откуса заменён проверкой согласованного КД. Новая серия `tests/rc7_movement.cjs` проверяет 20 сценариев на профиль.
- Три профиля боя и натуральный строй RC6 сохранены.

## Изменения RC6
- Локальный обход стен врагами (круги и прямоугольники), устойчивые промежуточные цели; не полноценный глобальный поиск пути в произвольном лабиринте.
- Круг: движение лидера учитывает его собственный радиус, обновляет маршрут и след.
- Сбор: ограниченный запас скорости регулируется существующей настройкой (коэффициент 1.36–1.72, по умолчанию 1.48). Защита 1.1 с при сборе не обновляется повторно в течение 6 с; реальное возрождение по-прежнему даёт защиту.
- Замедление от активки не проходит через стену; щит круга распространяется на участников круга, а не на отдалённые группы.
- После смерти лидера боевой цикл и спавн прекращаются в том же шаге.
- Кнопка строя и C/N переключают натуральный/строгий строй и синхронизируют UI и настройки.
- Натуральный строй, исходные анимации, три прежних профиля спавна, правила откуса и порядок сбора сохранены. Новые атаки/ауры отцепленных классов не добавлены, баланс пока не заявлен окончательным.

## Исторические проверки RC7 (не результаты RC8)
`verification/summary.json` — быстрый прогон трёх профилей: 189 успешных, 0 проваленных, 6 пропущенных невалидных конфигураций. `verification/static.json` — статическая проверка без замечаний (не strict). `verification/browser.json` — реальный запуск Balanced в Chromium, C/N, кнопка строя, управление мышью, F8. Длительные боевые симуляции RC7 не выполнены. Полный набор оставлен в `npm run verify` для последующей проверки. Историческое равенство RC4 больше не ожидается.

## Воспроизводимость
1. Node.js >=22, `npm install` (TypeScript нужен для статического анализа).
2. `npm run build` — собрать все три HTML в `dist/`.
3. `npm run check` — статический анализ checkJs, дубликаты полей/методов.
4. `npm run verify:quick` — быстрые регрессии; `npm run verify` — полный набор включая боевые симуляции. Отчёт `verification/summary.json`, ненулевой код выхода при сбое.
5. `python tests/browser.py dist verification/browser.json` — браузерная проверка (Python Playwright, Chromium по пути `/usr/bin/chromium`, при необходимости изменить путь).

## Ограничения
Статическая проверка не в strict-режиме. Длительные автоматические прогоны не заменяют ручной плейтест. Локальный обход не гарантирует решение произвольного лабиринта. У отцепления пока мало уникальных тактических выгод: нужен отдельный баланс ролей. Раздельные циклы бега и атак не готовы. Не следует считать сборку полностью свободной от багов.

## RC10 — atomic collection
A detached formation now waits for a complete, safe set of tail slots. All surviving members rejoin in one simulation step and emit a single rejoin event. No partial collection or new immunity while waiting. The prior partial-collection test has been replaced with the new contract. Leader ring / revival are unchanged.

## RC11 — distant throw and immediate readiness
- Normal throw extra distance 60 (previously 30), slider range 0–120. Compact Shift placement unchanged. Normal distant placement attempts to keep all retained units outside the formation circle; safe local fallback remains for cramped geometry.
- No minimum age or grace delay for collection. A freshly spawned group is armed when the leader is outside its circle. Collection requires a new boundary entry with line of sight; continued overlap is not an entry. Atomic group placement and wait for safe tail slots remain.
- Old default throw distance 30 migrates to 60; other saved values preserved within the new range. Removed obsolete collection-delay control.
- Added age-zero and placement regressions in tests/rc11_ready.cjs; previous age-delay test now checks the new contract.

## RC12 — instantaneous dash and swept collection
- Dash immediately sets velocity to cruise × dashSpeedMult, without an acceleration ramp. Duration, cooldown, ordinary acceleration and turn braking unchanged.
- Collection is detected on every collision-resolved leader movement substep. Circle intersection is tested at the actual contact location, not only at the end of the frame. A temporarily blocked entry can become valid while inside the circle, without requiring another exit. Walls still prevent collection through obstacles.
- Pending collection remains atomic: all members transfer together once safe slots exist. Pending circles are highlighted green; a blocked pending group no longer prevents other groups from collecting.
- RC11 saved movement settings are preserved. Added 18 targeted tests per preset. Quick verification: 429 passed, 0 failed, 6 skipped. Browser transfer smoke tests: 3/3. No long combat or manual playtest in this revision.

## RC13 — Scatter / enemy pace
- A severed segment is placed as separate stationary cats, each with its own pickup zone, class transfer effect, arrival recoil and expiry. Placement is stratified and deterministic, avoids walls and occupied zones, and grows with segment size. Shift reduces spread. The warrior's special ring ability is separate and unchanged. If no safe full placement exists, the cut is rejected. Pickup order determines the order of individually collected cats.
- Default rat/wolf chase speeds 30/38; caps at 58%/68% of unboosted party cruise also limit the combined steering and separation velocity (external recoil and collision corrections are separate). Wolf windup range 105 (limited by achievable travel), telegraph .48 s, lunge ×3.4 for .9 s, recovery .85 s. Attack direction is locked at windup. A hit can interrupt the lunge. Enemy settings use a new RC13 storage key so prior saved tuning does not overwrite the new defaults; previous settings are not deleted.
- Verification: `npm run verify:quick` and `npm run verify` both run the current 6 compatible suites per profile. 270 passed, 0 failed, 6 skipped; 75 scatter checks and 45 enemy-pace checks included. Prior formation-wide collection suites remain archived in tests but are not run against Scatter because their contract changed. `python tests/browser-scatter.py .` runs the browser scatter/pickup smoke tests (3/3 passed). No long combat or manual gameplay test in this revision.

## RC15 — Pinball / leader slash
- Only the leader uses the broad crescent slash (140°, range 58, F range 92.8). The follower warrior uses single-target melee. Damage remains immediate; the crescent effect expands and fades over 240 ms.
- F sets the ordinary cruising cap to 100 while active; sharp turns and Shift still slow the party. Full dancer flow at the standard 63 cruise gives 85. Dash continues to apply its multiplier to the active cruising cap.
- Wall approach angle measured from the wall tangent: under 45° slide, at least 45° reflect. Default bounce adds 25% speed with a cap and a 180 ms steering-recovery window; repeated contact cannot stack boosts inside that window. Old reflection settings replaced with threshold and multiplier controls.
- Settings migration updates former default slash and dancer values; custom values are preserved.
- Verification: 333 passed, 0 failed, 6 invalid configurations skipped; 36 dedicated RC15 checks. Three browser smoke tests with F and 200 enemies. No prolonged manual playtest.
