// Базові стати класів — єдине джерело HP, атаки, швидкості атаки, криту, захисту, підсилення шкоди й дальності.
// Значення за замовчуванням дорівнюють старим числам HERO_CLASSES (баланс не змінився).
// Редагуються в дев-панелі (клавіша ') → «Стати класів»; правки зберігаються в браузері (localStorage) і застосовуються одразу.
//   hp          — здоров'я, од.            attack      — атака (шкода АА), од.; у жриці — «сила» для F і променя
//   attackSpeed — % від базової швидкості (100% = одна атака раз на BASE_ATTACK_INTERVAL = 1.5 с, однаково для всіх)
//   critChance  — шанс криту, %            critDamage  — шкода криту, % від звичайної (150 = ×1.5)
//   defence     — захист, % знятої вхідної шкоди
//   damage      — загальне підсилення шкоди, % (з бафів і вмінь; база 0)
//   range       — дальність атаки, од.
//   healing     — множник лікування, яке дає цей кіт (АА жриці, F, вампіризм, бафи), %; 100 = ×1
// Нішеві підсилення (окремо АА чи окремо вміння) — не базові стати: їх дають бафи з карток через masteryValue/perks.
var CLASS_STAT_KEYS = Object.freeze(['hp', 'attack', 'attackSpeed', 'critChance', 'critDamage', 'defence', 'damage', 'range', 'healing']);
var CLASS_STAT_LIMITS = Object.freeze({hp:[1, 5000], attack:[0, 1000], attackSpeed:[10, 1000], critChance:[0, 100], critDamage:[100, 1000], defence:[0, 90], damage:[-90, 1000], range:[5, 400], healing:[0, 1000]});
// Базові числа (CLASS_BASE_STATS, LEADER_BASE_HP) — у data/class-base-stats.js; його перезаписує «Set as default».
// Одна атака раз на BASE_ATTACK_INTERVAL с при 100% швидкості атаки — однаково для всіх класів (у жриці — лікування АА).
var BASE_ATTACK_INTERVAL = 1.5;
var CLASS_STATS_STORAGE = `hawk.classStats.v1`;
/** @type {Record<string, Record<string, number>>} поточні стати (база + правки з меню) */
var CLASS_STATS = {};
// Остання створена симуляція: меню оновлює ХП котів у ній.
/** @type {any} */
var classStatsSim = null;
// Стати завантажуються ліниво — при першому зверненні (і в грі, і в тестовому ядрі).
function ensureClassStats() { if (!CLASS_STATS.knight) loadClassStats(); }
function classStats(cls) { ensureClassStats(); return CLASS_STATS[cls || 'knight'] ?? CLASS_STATS.knight; }
// Стати кота; лідер без класу — паладин.
// Лут (gameplay/loot.js): u.statBonus — спорядження, плюсики статів, ріст з рівнем, артефакти. Кеш за u.statRev.
var classStatsRev = 0;
function unitStats(u) {
    const base = classStats(u?.classId), b = u?.statBonus;
    if (!b) return base;
    let c = u.statCache;
    if (!c || c.base !== base || c.rev !== u.statRev || c.classRev !== classStatsRev) {
        const s = {...base};
        s.hp = base.hp * (1 + b.hp / 100);
        s.attack = base.attack + (b.attack ?? 0);   // Атака: плюсики й ріст з рівнем — пласкі одиниці
        s.damage = base.damage + b.damage;
        // Швидкість атаки зі спорядження/плюсиків рахує formationStats().rate — тут її немає, інакше подвійний облік
        // у формулах rate × attackSpeed (серія самурая, темп розбійниці, сфери мага, бонус лідера).
        s.critChance = Math.min(100, Math.max(0, base.critChance + b.critChance));
        s.critDamage = base.critDamage + b.critDamage;
        s.defence = Math.min(90, base.defence + b.defence);
        s.healing = base.healing * (1 + b.healing / 100);
        c = u.statCache = {base, rev: u.statRev, classRev: classStatsRev, s};
    }
    return c.s;
}
/** Атака кота / базова Атака класу (1 без бонусів). */
function unitAttackRatio(u) { const base = classStats(u?.classId).attack; return base > 0 ? unitStats(u).attack / base : 1; }
/** Вампіризм котів ближнього бою (роль melee): pct% від завданої шкоди, не частіше раз на cd с, не більше cap ХП за раз. Дев-панель → «Стати класів». */
// v2: нові дефолти (50% / 3 с / 30 ХП) — старі збережені правки v1 не перекривають їх.
// Melee-класи, крім самурая: АА й melee-бафи на 50% більші — і хітбокс, і візуал (рішення власника, 0.84.x).
// Дальність АА цих класів уже ×1.5 у CLASS_BASE_STATS; множник — для замаху лідера-воїна й арту ударів.
var MELEE_REACH_SCALE = Object.freeze({knight:1.5, rogue:1.5, warrior:1.5});
function meleeReachScale(classId) { return MELEE_REACH_SCALE[classId] ?? 1; }
var MELEE_LIFESTEAL_STORAGE = `hawk.meleeLifesteal.v2`;
var MELEE_LIFESTEAL_DEFAULTS = Object.freeze({pct:50, cd:3, cap:30});
var MELEE_LIFESTEAL = {...MELEE_LIFESTEAL_DEFAULTS};
function loadMeleeLifesteal() {
    try { const v = JSON.parse(globalThis.localStorage?.getItem(MELEE_LIFESTEAL_STORAGE) ?? '{}') ?? {}; for (const k of Object.keys(MELEE_LIFESTEAL_DEFAULTS)) if (Number.isFinite(v[k])) MELEE_LIFESTEAL[k] = v[k]; } catch (e) { /* без сховища */ }
}
function setMeleeLifesteal(key, value) {
    if (!(key in MELEE_LIFESTEAL_DEFAULTS) || !Number.isFinite(value)) return;
    MELEE_LIFESTEAL[key] = Math.max(0, value);
    try { globalThis.localStorage?.setItem(MELEE_LIFESTEAL_STORAGE, JSON.stringify(MELEE_LIFESTEAL)); } catch (e) { /* без сховища */ }
}
loadMeleeLifesteal();
function clampClassStat(key, value) { const [lo, hi] = CLASS_STAT_LIMITS[key]; return Math.min(hi, Math.max(lo, Number.isFinite(value) ? value : 0)); }
function loadClassStats() {
    let saved = {};
    try { saved = JSON.parse(globalThis.localStorage?.getItem(CLASS_STATS_STORAGE) ?? '{}') ?? {}; } catch (e) { saved = {}; }
    for (const cls of Object.keys(CLASS_BASE_STATS)) {
        CLASS_STATS[cls] = {...CLASS_BASE_STATS[cls]};
        for (const key of CLASS_STAT_KEYS) if (Number.isFinite(saved?.[cls]?.[key])) CLASS_STATS[cls][key] = clampClassStat(key, saved[cls][key]);
    }
}
function saveClassStats() {
    ensureClassStats();
    const diff = {};
    for (const cls of Object.keys(CLASS_BASE_STATS)) for (const key of CLASS_STAT_KEYS)
        if (CLASS_STATS[cls][key] !== CLASS_BASE_STATS[cls][key]) (diff[cls] ??= {})[key] = CLASS_STATS[cls][key];
    try { globalThis.localStorage?.setItem(CLASS_STATS_STORAGE, JSON.stringify(diff)); } catch (e) {}
}
// Переносить стати в HERO_CLASSES (звідти їх читає весь бій) і оновлює ХП котів у поточній симуляції.
function applyClassStats() {
    ensureClassStats();
    for (const cls of Object.keys(CLASS_BASE_STATS)) {
        const s = CLASS_STATS[cls], d = HERO_CLASSES[cls];
        if (!d) continue;
        const speed = Math.max(1, s.attackSpeed) / 100;
        d.maxHp = s.hp;
        classStatsRev++;
        d.attack.interval = BASE_ATTACK_INTERVAL / speed;
        d.attack.range = s.range;
        if (d.attack.kind !== 'heal') d.attack.damage = s.attack;
        if (d.offense) d.offense.interval = BASE_ATTACK_INTERVAL / speed;
    }
    const q = classStatsSim?.squad;
    if (q) for (const u of [...q.chain, ...q.groups.flatMap(g => g.units), ...q.fallen]) {
        const max = HERO_CLASSES[u.classId]?.maxHp;
        if (!max || max === u.maxHp) continue;
        if (u.statBonus) { u.lootHpBase = max; const next = Math.round(max * (1 + (u.lootHpPct ?? 0) / 100)); u.hp = Math.min(next, u.hp * next / Math.max(1, u.maxHp)); u.maxHp = next; continue; }
        u.hp = Math.min(max, u.hp * max / Math.max(1, u.maxHp)); u.maxHp = max;
    }
}
function setClassStat(cls, key, value) {
    ensureClassStats();
    if (!CLASS_STATS[cls] || !CLASS_STAT_KEYS.includes(key)) return;
    CLASS_STATS[cls][key] = clampClassStat(key, value);
    saveClassStats(); applyClassStats();
}
function resetClassStats() {
    try { globalThis.localStorage?.removeItem(CLASS_STATS_STORAGE); } catch (e) {}
    for (const cls of Object.keys(CLASS_BASE_STATS)) CLASS_STATS[cls] = {...CLASS_BASE_STATS[cls]};
    applyClassStats();
}
// Шанс і множник криту кота (база класу + бонуси здібностей лідера).
// + бонус криту з карток (Гостре лезо самурая).
function critChanceOf(u, squad) { return (u ? unitStats(u).critChance / 100 : damageConfig.critChance) + (squad?.leaderArts?.critBonus(u) ?? 0) + (u ? perkN(u, 'swordsman.sharp') / 100 + perkN(u, 'gunner.allin', undefined, 'r') / 100 + (u.gf?.stealth ? perkN(u, 'gunner.sniper') / 100 : 0) : 0); }
function critMultOf(u) { return u ? unitStats(u).critDamage / 100 + perkN(u, 'rogue.agility') / 100 : damageConfig.critMult; }
// Множник лікування від кота-цілителя (стат Healing %).
function healMultOf(healer) { return healer ? Math.max(0, unitStats(healer).healing ?? 100) / 100 : 1; }
// Лікування АА (жриця): частка атаки цілителя + частка максимального ХП цілі.
function basicHealAmount(healer, attack, target) { return unitStats(healer).attack * (attack.healAttack ?? 0) + (target?.maxHp ?? 0) * (attack.healMaxHp ?? 0); }
// Частка шкоди, що проходить крізь захист.
function defenceFactor(u) { return 1 - Math.min(90, Math.max(0, unitStats(u).defence)) / 100; }
loadClassStats();
