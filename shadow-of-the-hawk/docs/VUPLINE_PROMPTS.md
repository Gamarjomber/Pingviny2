# Vupline Studio — шаблони промптів (Even Falcons Bleed)

Збережені інструкції власника. Читай лише той розділ, що стосується поточної задачі.
Розділ 5 — шаблон для щоденних задач: підстав `[описание изменения]` і `[ожидаемый результат]`.

Зміст:
1. AI Native Development Foundation — документація та маршрутизація контексту
2. Resource Efficiency Protocol — економія ресурсів (постійна політика для AGENTS.md)
3. Git Foundation — репозиторій, гілки, GitHub
4. Automated Build Pipeline — GitHub Actions CI
5. Development Task — шаблон звичайної задачі

---

## 1. VUPLINE STUDIO — AI NATIVE DEVELOPMENT FOUNDATION

Мы разрабатываем Even Falcons Bleed вдвоём, используя Claude Code и OpenAI Codex.

Перед тобой существующий проект игры. Не начинай разработку с нуля.

Цель — подготовить проект к эффективной совместной AI Native разработке с минимальным расходом токенов и лимитов.

### 1.1 Project Context

Используй актуальное состояние текущей рабочей папки.

Если документация уже существует, переиспользуй её. Не проводи повторный полный аудит.

Выполни компактную техническую инвентаризацию:
- Структура проекта.
- Движок и технологии.
- Команды сборки и запуска.
- Основные игровые системы.
- Расположение исходников и ресурсов.
- Доступные тесты.

Не анализируй все игровые механики подробно.

### 1.2 Shared Agent Memory

Создай или актуализируй корневой AGENTS.md — единый источник инструкций для Claude Code и Codex.

Проверь, поддерживает ли установленная версия Claude Code непосредственное чтение AGENTS.md. Если нет, настрой минимальный CLAUDE.md с импортом AGENTS.md.

Не дублируй инструкции в двух файлах.

AGENTS.md должен быть компактным, желательно до 100 строк.

Создай или актуализируй:
- README.md — запуск и сборка.
- docs/MODULE_INDEX.md — навигация по исходникам.
- docs/ARCHITECTURE.md — техническая архитектура.
- docs/GAMEPLAY_CURRENT.md — подтверждённая реализация.
- docs/GAME_DESIGN.md — утверждённые решения.
- docs/KNOWN_BUGS.md — известные ошибки.
- docs/DEPRECATED.md — отменённые механики.
- docs/OPEN_QUESTIONS.md — нерешённые вопросы.
- docs/BUILD.md — сборочный процесс.
- docs/TESTING.md — команды проверок.
- CHANGELOG.md — история изменений.

Не создавай пустые или дублирующие документы.

Сохрани существующие полезные сведения.

### 1.3 Context Routing

Создай карту игровых систем с путями к соответствующим файлам.

Отдельно обозначь:
- Gameplay.
- Snake formation.
- Combat.
- Heroes and skills.
- Enemy AI.
- World generation.
- Campaign.
- Loot and inventory.
- UI.
- Audio.
- Assets.
- Save system.
- Build.

Используй автоматизированное индексирование, существующие манифесты и точечный поиск.

Агент должен находить нужную систему без чтения всего проекта.

### 1.4 Rules

Не изменяй игровой код, графику, звук, баланс или управление.

Не восстанавливай отменённые механики.

Не переносись на другой движок.

Не подменяй фактическое состояние игры предположениями.

Не перезаписывай более свежие исходники файлами старых версий.

Не запускай субагентов.

Не создавай новые игровые системы.

В конце представь краткий отчёт о созданных документах, командах запуска и обнаруженных блокерах.

После завершения остановись.

---

## 2. VUPLINE STUDIO — RESOURCE EFFICIENCY PROTOCOL

Добавь в AGENTS.md постоянную политику экономного использования вычислительных ресурсов.

Сохрани существующие обязательные правила проекта.

### Context Management

- Start with the project instructions and module index.
- Read only task-relevant documentation.
- Read only necessary source files and relevant line ranges.
- Prefer targeted searches over recursive repository exploration.
- Do not automatically load all project documentation.
- Reuse previously established architectural knowledge.
- Do not repeat completed audits.
- Do not repeatedly read unchanged files.
- Keep persistent instructions compact.

### Large Files

- Never load generated HTML builds into model context.
- Never print or read raw Base64 payloads.
- Do not inspect bundled engine internals unless required.
- Do not recursively inspect binary assets.
- Exclude generated builds, archives, caches and Git objects from broad searches.
- Use scripts to process large files.
- Return only relevant summaries from automated processing.

### Execution

- One task, one clearly defined objective.
- Do not perform unrelated refactoring.
- Do not expand the task scope without approval.
- Do not spawn subagents by default.
- Prefer deterministic Python or Node.js scripts for repetitive operations.
- Reuse existing tools and tests.
- Do not repeatedly rebuild the entire application without reason.
- Run targeted tests first.
- Run required regression checks before declaring completion.
- Limit command output to relevant information.

### Error Handling

- Diagnose the actual cause before modifying code.
- Do not repeatedly apply speculative fixes.
- After two unsuccessful approaches, reassess the evidence.
- If a genuine blocker remains, stop and report it.
- Never hide failed tests or incomplete implementation.

### Communication

- Keep plans concise.
- Do not restate the complete task unnecessarily.
- Do not produce oversized completion reports.
- Do not create additional documentation unless it provides lasting value.
- Record important decisions once, in the appropriate project document.
- Do not generate fictional test results.

### Session Management

For a new independent task, use a fresh session with repository instructions and targeted context.

Continue the existing session for closely related fixes.

Before context compression or session termination, preserve only essential unfinished work, decisions and relevant file paths.

Do not save entire conversations into project memory.

These rules optimize resource consumption without sacrificing correctness.

Update AGENTS.md only. Do not modify gameplay code. Do not repeat the project audit.

---

## 3. VUPLINE STUDIO — GIT FOUNDATION

Подготовь существующий проект Even Falcons Bleed к совместной разработке двумя разработчиками через GitHub, Claude Code и Codex.

### 3.1 Preserve Current Work

Проверь:
- Текущую рабочую директорию.
- Наличие Git-репозитория.
- Текущую ветку.
- Незакоммиченные изменения.
- Существующие remotes.
- Историю доступных коммитов.

Не удаляй и не откатывай существующие изменения.

Не выполняй git reset --hard, git clean -fd, force push или переписывание истории.

Если имеются незавершённые изменения, сохрани их безопасно и сообщи об этом.

### 3.2 Repository Hygiene

Настрой или актуализируй .gitignore и .gitattributes.

Исключи из отслеживания:
- dist и другие генерируемые сборки.
- Старые HTML-билды.
- Старые ZIP-архивы.
- Временные файлы.
- Кэши.
- Логи.
- Пользовательские сохранения.
- Профили браузеров.
- Локальные настройки агентов.
- API-ключи.
- .env и другие секретные файлы.

Сохрани все необходимые исходники, ассеты, манифесты, сборщики и документацию.

Учитывай фактические зависимости проекта.

Не удаляй оригинальные файлы с диска.

Не выводи значения обнаруженных секретов.

Проверь размеры файлов и наличие крупных файлов или секретов в существующей Git-истории перед подготовкой к публикации.

### 3.3 Baseline

Если Git отсутствует, инициализируй локальный репозиторий.

Если Git уже существует, сохрани его историю.

Определи фактическую версию игры.

Проверь сборку и доступные тесты.

Создай локальный commit текущего состояния после проверки состава файлов.

Создай тег стабильного baseline, если его ещё нет и сборка подтверждена.

Не выдумывай версию игры.

### 3.4 Branching Strategy

Используем простую систему веток:

- main — стабильная интегрированная версия.
- feature/* — новые механики.
- fix/* — исправления ошибок.
- chore/* — техническое обслуживание.
- asset/* — независимые изменения игровых ресурсов.

Каждая задача выполняется в отдельной ветке.

Ветки создаются от актуального main.

Не изменяй main напрямую после первоначальной настройки.

Объединение изменений производится через Pull Request после проверки.

### 3.5 GitHub Preparation

Подготовь проект к подключению общего приватного GitHub-репозитория.

Не создавай публичный репозиторий.

Не подключай неизвестный remote.

Не отправляй код в GitHub, пока я не предоставлю адрес утверждённого репозитория.

Подготовь точные команды для подключения remote, первой публикации и клонирования проекта вторым разработчиком.

### 3.6 Documentation

Создай компактный docs/GIT_WORKFLOW.md.

Опиши:
- Начало новой задачи.
- Синхронизацию с main.
- Создание ветки.
- Проверку изменений.
- Коммит.
- Pull Request.
- Обработку конфликтов.
- Создание стабильного релиза.
- Восстановление предыдущей версии.

Добавь ссылку в AGENTS.md.

Не дублируй всю инструкцию Git в AGENTS.md.

### 3.7 Definition of Done

- Игровой код сохранён.
- Актуальное состояние зафиксировано.
- Ненужные сборки исключены из Git.
- Секреты исключены.
- Подготовлена общая стратегия веток.
- Сборка проверена.
- Репозиторий готов к подключению GitHub.

Не проводи повторный аудит игры.

Предоставь краткий отчёт и укажи следующий шаг.

---

## 4. EFB — AUTOMATED BUILD PIPELINE

Настрой лёгкий CI-пайплайн проекта Even Falcons Bleed через GitHub Actions.

Используй существующие команды сборки и тестирования.

Не меняй игровой движок и не вводи новые зависимости без необходимости.

Создай workflow для:

- Проверки Pull Requests.
- Сборки стабильной ветки main.
- Ручного запуска сборки.
- Выполнения существующих автоматизированных тестов.
- Проверки целостности игровых ресурсов.
- Публикации готового HTML как build artifact после успешной сборки.

Если проект имеет рабочую Windows EXE-сборку, подключи её отдельной задачей. Если нет — не создавай новую систему упаковки в рамках текущей задачи.

Используй минимально необходимые вычислительные ресурсы.

Отменяй устаревшие CI-запуски при появлении новой ревизии в той же ветке, когда это безопасно.

Не запускай платных AI-агентов внутри CI.

Не выполняй дорогостоящие проверки при изменении исключительно документации, если они не нужны.

Не сравнивай изменённые игровые сборки со старым baseline SHA-256 как обязательный критерий успешности.

Не коммить готовые сборки в Git.

Установи ограниченный срок хранения build artifacts.

Используй минимальные разрешения GitHub Actions.

Не публикуй секреты.

Добавь краткую инструкцию получения готовой игры через GitHub Actions.

Не отправляй изменения в GitHub без разрешения.

---

## 5. EFB — DEVELOPMENT TASK (шаблон)

Задача: [описание изменения].

Критерии приёмки: [ожидаемый результат].

Используй AGENTS.md и MODULE_INDEX.md.

Работай в отдельной Git-ветке от актуальной стабильной ревизии.

Изучай только относящиеся к задаче файлы.

Реализуй минимально необходимое изменение.

Не меняй несвязанные системы.

Не проводи повторный аудит.

Не загружай сгенерированные сборки, движок и Base64 в контекст.

Проверь результат доступными тестами.

Обнови документацию только при изменении поведения или архитектуры.

Собери игру.

Проверь git diff и создай локальный коммит.

Не объединяй изменения с main без подтверждения.

Отчёт: результат, изменённые файлы, тесты, оставшиеся проблемы.

Максимально экономь Usage.
