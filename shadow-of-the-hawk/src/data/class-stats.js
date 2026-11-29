// Базові стати класів — єдине джерело HP, атаки, швидкості атаки, криту, захисту, підсилення шкоди й дальності.
// Значення за замовчуванням дорівнюють старим числам HERO_CLASSES (баланс не змінився).
// Редагуються в дев-панелі (клавіша ') → «Стати класів»; правки зберігаються в браузері (localStorage) і застосовуються одразу.
//   hp          — здоров'я, од.            attack      — атака (шкода АА), од.; у жриці — «сила» для F і променя
//   attackSpeed — % від базової швидкості (100% = одна атака раз на CLASS_BASE_INTERVAL с)
//   critChance  — шанс криту, %            critDamage  — шкода криту, % від звичайної (150 = ×1.5)
//   defence     — захист, % знятої вхідної шкоди
//   damage      — загальне підсилення шкоди, % (з бафів і вмінь; база 0)
//   range       — дальність атаки, од.
// Нішеві підсилення (окремо АА чи окремо вміння) — не базові стати: їх дають бафи з карток через masteryValue/perks.
var CLASS_STAT_KEYS = Object.freeze(['hp', 'attack', 'attackSpeed', 'critChance', 'critDamage', 'defence', 'damage', 'range']);
var CLASS_STAT_LIMITS = Object.freeze({hp:[1, 5000], attack:[0, 1000], attackSpeed:[10, 1000], critChance:[0, 100], critDamage:[100, 1000], defence:[0, 90], damage:[-90, 1000], range:[5, 400]});
var CLASS_BASE_STATS = Object.freeze({
    knight:    Object.freeze({hp:160, attack:10, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:20}),
    swordsman: Object.freeze({hp:110, attack:9,  attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:24}),
    rogue:     Object.freeze({hp:75,  attack:7,  attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:30}),
    archer:    Object.freeze({hp:70,  attack:8,  attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:140}),
    mage:      Object.freeze({hp:60,  attack:16, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:120}),
    priest:    Object.freeze({hp:80,  attack:40, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:70}),
    warrior:   Object.freeze({hp:125, attack:12, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:24}),
    gunner:    Object.freeze({hp:70,  attack:14, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:175}),
    bard:      Object.freeze({hp:85,  attack:6,  attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:125})
});
// Секунд між атаками при 100% швидкості атаки (у жриці — між лікуваннями АА).
var CLASS_BASE_INTERVAL = Object.freeze({knight:.8, swordsman:.45, rogue:.3, archer:.8, mage:1.5, priest:3.6, warrior:.7, gunner:1.1, bard:.85});
// Інтервал атакувального пострілу жриці при 100% (вона б'є, коли нікого лікувати).
var PRIEST_OFFENSE_INTERVAL = 1.4;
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
function unitStats(u) { return classStats(u?.classId); }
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
        d.attack.interval = CLASS_BASE_INTERVAL[cls] / speed;
        d.attack.range = s.range;
        if (d.attack.kind !== 'heal') d.attack.damage = s.attack;
        if (d.offense) d.offense.interval = PRIEST_OFFENSE_INTERVAL / speed;
    }
    const q = classStatsSim?.squad;
    if (q) for (const u of [...q.chain, ...q.groups.flatMap(g => g.units), ...q.fallen]) {
        const max = HERO_CLASSES[u.classId]?.maxHp;
        if (!max || max === u.maxHp) continue;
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
function critChanceOf(u, squad) { return (u ? unitStats(u).critChance / 100 : damageConfig.critChance) + (squad?.leaderArts?.critBonus(u) ?? 0); }
function critMultOf(u) { return u ? unitStats(u).critDamage / 100 : damageConfig.critMult; }
// Частка шкоди, що проходить крізь захист.
function defenceFactor(u) { return 1 - Math.min(90, Math.max(0, unitStats(u).defence)) / 100; }
loadClassStats();
