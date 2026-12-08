// Базові стати класів за замовчуванням.
// Файл перезаписує кнопка «Set as default» у дев-панелі (клавіша ' → вкладка «Стати класів»); можна правити й руками.
// Після зміни — перезібрати гру: node build.cjs. Опис статів — data/class-stats.js і docs/STATS.md.
var CLASS_BASE_STATS = Object.freeze({
    knight:    Object.freeze({hp:160, attack:20, attackSpeed:90, critChance:10, critDamage:150, defence:0, damage:0, range:45, healing:100}),
    swordsman: Object.freeze({hp:110, attack:15, attackSpeed:100, critChance:15, critDamage:150, defence:0, damage:0, range:35, healing:100}),
    rogue:     Object.freeze({hp:100, attack:20, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:52.5, healing:100}),
    archer:    Object.freeze({hp:70, attack:10, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:140, healing:100}),
    mage:      Object.freeze({hp:60, attack:10, attackSpeed:140, critChance:10, critDamage:150, defence:0, damage:0, range:120, healing:100}),
    priest:    Object.freeze({hp:80, attack:10, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:70, healing:150}),
    warrior:   Object.freeze({hp:125, attack:20, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:45, healing:100}),
    gunner:    Object.freeze({hp:70, attack:18, attackSpeed:100, critChance:10, critDamage:150, defence:0, damage:0, range:175, healing:100}),
    bard:      Object.freeze({hp:85, attack:10, attackSpeed:90, critChance:10, critDamage:150, defence:0, damage:0, range:125, healing:100})
});
// HP лідера (голова змійки) — окремо від класу.
var LEADER_BASE_HP = 200;
