// Базові стати класів за замовчуванням.
// Файл перезаписує кнопка «Set as default» у дев-панелі (клавіша ' → вкладка «Стати класів»); можна правити й руками.
// Після зміни — перезібрати гру: node build.cjs. Опис статів — data/class-stats.js і docs/STATS.md.
var CLASS_BASE_STATS = Object.freeze({
    knight:    Object.freeze({hp:160, attack:10, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:20}),
    swordsman: Object.freeze({hp:110, attack:9, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:24}),
    rogue:     Object.freeze({hp:75, attack:7, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:30}),
    archer:    Object.freeze({hp:70, attack:8, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:140}),
    mage:      Object.freeze({hp:60, attack:16, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:120}),
    priest:    Object.freeze({hp:80, attack:40, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:70}),
    warrior:   Object.freeze({hp:125, attack:12, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:24}),
    gunner:    Object.freeze({hp:70, attack:14, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:175}),
    bard:      Object.freeze({hp:85, attack:6, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:125})
});
// HP лідера (голова змійки) — окремо від класу.
var LEADER_BASE_HP = 200;
