# RC37.35 — Fear Ricochet

Текущая сборка: `dist/Shadow-alpha-0.01-RC37.35-fear-ricochet-balanced.html`. RC37.34 с поправкой на реакцию головы на столкновение с хвостом в Tactical Command. Classic и другие механики без намеренных изменений.

Контракт: `docs/RC37_35_FEAR_RICOCHET.md`. RC38–RC40 отменены.

# RC37.34 — Tactical Command

Текущая базовая сборка: `dist/Shadow-alpha-0.01-RC37.34-tactical-command-balanced.html`. Экспериментальный режим в Settings → Controls, Classic по умолчанию. Контракт: `docs/RC37_34_TACTICAL_COMMAND.md`. Проверки: `npm run verify`, `npm run verify:tactical-command`. RC38–RC40 отменены. История ниже не заменяет текущий контракт.

# RC37.28 — Ranged Sustain

Актуальная версия: `dist/Shadow-alpha-0.01-RC37.28-ranged-sustain-balanced.html`. Новый контракт: `docs/RC37_28_RANGED_SUSTAIN.md`. История ниже относится к предыдущим сборкам.

# RC37.27 — Combat Fixes

Актуальная версия: `dist/Shadow-alpha-0.01-RC37.27-combat-fixes-balanced.html`. [Изменения](RC37_27_COMBAT_FIXES.md), [история](DEVELOPMENT_HANDOFF_RC37.27.md). RC37.26 был промежуточным HTML-патчем; исходники RC37.27 являются источником истины.

# RC37.7 — Status Art

Актуальная сборка: `dist/Shadow-alpha-0.01-RC37.7-status-art-balanced.html`. Графический контракт: `docs/RC37_7_STATUS_ART.md`. История: `docs/DEVELOPMENT_HANDOFF_RC37.7.md`.

# RC37.6 — Projectile Art

Актуальная сборка: `dist/Shadow-alpha-0.01-RC37.6-projectile-art-balanced.html`. Графический контракт: `docs/RC37_6_PROJECTILE_ART.md`. История: `docs/DEVELOPMENT_HANDOFF_RC37.6.md`.

# RC37.5 — Class Animation

Актуальная сборка: `dist/Shadow-alpha-0.01-RC37.5-class-animation-balanced.html`. Графический контракт: `docs/RC37_5_CLASS_ANIMATION.md`. История: `docs/DEVELOPMENT_HANDOFF_RC37.5.md`.

# RC36 — Catalysts

Актуальная точка входа: `docs/RC36_CATALYSTS.md` и `docs/DEVELOPMENT_HANDOFF_RU.md`. Запуск: `dist/Shadow-alpha-0.01-RC36-catalysts-balanced.html`.

# RC34 — Deployed

Актуальная точка входа: `docs/RC35_ROLES.md` и `docs/DEVELOPMENT_HANDOFF_RU.md` (из каталога проекта). Запуск: `dist/Shadow-alpha-0.01-RC35-roles-balanced.html`. Предыдущий текст ниже — исторический контекст, не текущий контракт.

# Shadow of the Hawk — RC30 Back to Basics

RC30: `RC30_BASICS.md` — актуальный контракт.

RC29: `RC29_FORMATION.md` — любимые зоны классов при откусе.

RC28: `docs/RC28_WING.md`. Four-slot Endless setup, weighted aggro, crossfire and guard bounce follow-up. `npm run verify:wing`.

**RC27 — классовое развёртывание и защита от абуза.** См. `RC27_DEPLOYMENT.md`.

**RC26 — новый пакет живых реакций на базе RC25.** См. RC26_REACTIONS.md; RC23 — экспериментальный боевой билд на базе RC22. Движение и сбор сохранены. Добавлены способности, зоны, связки, поздний сбор; см. FORMATION_SKILLS.md.

## Владелец

Открой Balanced из `dist/` в браузере. Для передачи в существующий репозиторий читай `MIGRATION_RU.md`; готовый текст для Claude Code — `CLAUDE_MIGRATION_PROMPT_RU.md`. Не распаковывай ZIP поверх старого проекта. Для RC29 используй отдельную ветку от RC28.

## Разработчик / агент

1. `AGENTS.md` / `CLAUDE.md`, далее `GAMEPLAY_CONTRACT.md`, `ARCHITECTURE.md`, `SOURCE_INDEX.md`, `TESTING.md`.
2. Node.js 22+, `npm ci`, `npm run build`, `npm run verify`. Python + Playwright/Chromium для `npm run verify:release`.
3. Работай с исходниками, не с HTML. Тесты и сборки генерируются заново. RC16 baseline — только исторический сравнительный материал; RC21 momentum сознательно изменил поведение.

| Система | Где искать |
|---|---|
| Движение, рывок, подбор и скорость | `src/gameplay/drive-model.js`, `src/gameplay/squad.js` |
| Откус, рассеивание, индивидуальный сбор, строй | `src/gameplay/squad.js` |
| Враги, темп, оптимизация столкновений | `src/data/enemy-config.js`, `src/gameplay/enemy-system.js`, `src/engine/input-and-geometry.js` |
| F, лидерский слеш | `src/gameplay/warrior-system.js` |
| Боевой транс, результативные манёвры | `src/gameplay/battle-trance.js` |
| Силуэты HP, реакции, досье | `src/ui/chain-bar.js`, `src/ui/live-reactions.js`, `src/ui/hero-dossier.js` |
| Энциклопедия, классовые статы | `src/data/hero-dossiers.js`, `src/data/hero-classes.js` |
| Локализация | `localization/*.tsv`, `src/data/localization.js`, `tools/localization.cjs` |
| Графика и анимации | `assets/`, `src/rendering/`, `assets/manifest.json` |

F8 во время игры скачивает диагностику. Приложи её к шагам воспроизведения бага. Не делать массовую миграцию на TypeScript/ESM одновременно с геймдизайнерскими изменениями. Стабильные идентификаторы и save keys не менять без явного решения.
