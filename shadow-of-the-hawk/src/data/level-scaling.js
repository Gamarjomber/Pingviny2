// Ріст від рівня героїв: стати котів і сила ворогів. Числа правляться в дев-панелі (клавіша ', вкладка «Прокачка»)
// і зберігаються в localStorage (LEVEL_SCALING_STORAGE); дефолти — тут.
// Рівень героїв для ворогів — середній рівень живих котів (u.perk.level), округлений.
var LEVEL_SCALING_STORAGE = `hawk.levelScaling.v1`;
/** Ріст статів кота за кожен рівень понад перший (ті самі одиниці, що й бонуси луту: hp/attackSpeed/healing — %, attack — пласкі одиниці Атаки, решта — пункти). Атака — стат Attack, не афікс Damage %. */
var STAT_LEVEL_GROWTH_DEFAULTS = Object.freeze({hp:4, attack:3, attackSpeed:0, critChance:1, critDamage:3, defence:2, healing:2});
/** Вороги: множник = base + perLevel × (рівень героїв − 1). База нижча за 1, приріст — з рівнем. */
var ENEMY_LEVEL_SCALING_DEFAULTS = Object.freeze({
    hpBase:.4, hpPerLevel:.4,           // ХП
    damageBase:.9, damagePerLevel:.04,  // урон
    countBase:.3, countPerLevel:.3      // кількість (темп появи й ліміт на екрані)
});
var STAT_LEVEL_GROWTH = {...STAT_LEVEL_GROWTH_DEFAULTS};
var ENEMY_LEVEL_SCALING = {...ENEMY_LEVEL_SCALING_DEFAULTS};
/** Росте при кожній зміні з дев-панелі — лут перераховує стати котів. */
var levelScalingRev = 0;
/** Поля для дев-панелі: [таблиця, ключ, підпис, крок]. */
var LEVEL_SCALING_FIELDS = Object.freeze([
    ['stat', 'hp', 'ХП кота, % за рівень', 1], ['stat', 'attack', 'Атака кота, од. за рівень', .5], ['stat', 'attackSpeed', 'Швидкість атаки, % за рівень', .5],
    ['stat', 'critChance', 'Шанс криту, пункти за рівень', .5], ['stat', 'critDamage', 'Шкода криту, пункти за рівень', 1],
    ['stat', 'defence', 'Захист, пункти за рівень', .5], ['stat', 'healing', 'Лікування, % за рівень', 1],
    ['enemy', 'hpBase', 'Вороги: ХП, база (множ.)', .05], ['enemy', 'hpPerLevel', 'Вороги: ХП, + за рівень', .01],
    ['enemy', 'damageBase', 'Вороги: урон, база (множ.)', .05], ['enemy', 'damagePerLevel', 'Вороги: урон, + за рівень', .01],
    ['enemy', 'countBase', 'Вороги: кількість, база (множ.)', .05], ['enemy', 'countPerLevel', 'Вороги: кількість, + за рівень', .01]
]);
function levelScalingTable(kind) { return kind === 'stat' ? STAT_LEVEL_GROWTH : ENEMY_LEVEL_SCALING; }
function loadLevelScaling() {
    let saved = {};
    try { saved = JSON.parse(globalThis.localStorage?.getItem(LEVEL_SCALING_STORAGE) ?? '{}') ?? {}; } catch (e) { saved = {}; }
    for (const [kind, key] of LEVEL_SCALING_FIELDS) {
        const v = saved[kind]?.[key];
        if (Number.isFinite(v)) levelScalingTable(kind)[key] = v;
    }
}
function setLevelScaling(kind, key, value) {
    if (!Number.isFinite(value)) return;
    levelScalingTable(kind)[key] = value;
    levelScalingRev++;
    try { globalThis.localStorage?.setItem(LEVEL_SCALING_STORAGE, JSON.stringify({stat:STAT_LEVEL_GROWTH, enemy:ENEMY_LEVEL_SCALING})); } catch (e) { /* немає сховища */ }
}
function resetLevelScaling() {
    Object.assign(STAT_LEVEL_GROWTH, STAT_LEVEL_GROWTH_DEFAULTS);
    Object.assign(ENEMY_LEVEL_SCALING, ENEMY_LEVEL_SCALING_DEFAULTS);
    levelScalingRev++;
    try { globalThis.localStorage?.removeItem(LEVEL_SCALING_STORAGE); } catch (e) { /* немає сховища */ }
}
/** Середній рівень живих котів загону (≥ 1). */
function heroAverageLevel(squad) {
    const heroes = [squad?.leader, ...(squad?.aliveUnits?.() ?? [])].filter(u => u && !u.dead && u.mode !== 'down');
    if (!heroes.length) return 1;
    return Math.max(1, Math.round(heroes.reduce((s, u) => s + (u.perk?.level ?? 1), 0) / heroes.length));
}
/** Множник ворогів за видом ('hp' | 'damage' | 'count') для рівня героїв. */
function enemyLevelMult(kind, level) {
    const c = ENEMY_LEVEL_SCALING;
    return Math.max(.05, c[kind + 'Base'] + c[kind + 'PerLevel'] * Math.max(0, level - 1));
}
loadLevelScaling();
