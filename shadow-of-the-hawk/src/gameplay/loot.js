// RC37.90 — Loot & Economy. Предмети (5 тирів), спорядження котів, артефакти загону, золото,
// скрині (звичайні, елітні, великі, бос, запечатані з охороною, скриня у скрині), еліта,
// плюсики статів за EXP, ріст статів з рівнем, коваль і торговець, міні-івент «Руїни храму».
// Система вимкнена, поки сцена не викличе installLootUi (як RunMastery.enabled): тестові ядра не змінюються.
// Власний SeededRandom — бойовий PRNG не витрачається.

// ─────────────── Тири предметів ───────────────
// common (сірий) — лише стартові, не випадають; uncommon (зелений) — трохи статів;
// rare (синій) — пасивка + стати; legendary (золотий) — сильна пасивка + стати; cursed (червоно-чорний) — багато статів + прокляття.
var LOOT_TIERS = Object.freeze(['common', 'uncommon', 'rare', 'legendary', 'cursed']);
var LOOT_TIER_COLOR = Object.freeze({common:'#a9a79c', uncommon:'#6fd26a', rare:'#5aa8ff', legendary:'#f2c14e', cursed:'#e0384a'});
var LOOT_TIER_HEX = Object.freeze({common:0xa9a79c, uncommon:0x6fd26a, rare:0x5aa8ff, legendary:0xf2c14e, cursed:0xe0384a});
/** Множник основного стату предмета за тиром; кількість додаткових статів. */
var LOOT_TIER_POWER = Object.freeze({common:1, uncommon:2, rare:3, legendary:4.5, cursed:6});
var LOOT_TIER_EXTRA = Object.freeze({common:0, uncommon:1, rare:1, legendary:2, cursed:1});
var LOOT_TIER_PRICE = Object.freeze({common:4, uncommon:14, rare:38, legendary:90, cursed:60});

// RC37.91: у кожного кота 2 універсальні слоти; будь-яку річ можна вдягти будь-кому в слот 1 або 2.
// RC37.92: категорій речей немає — кожна річ має власну назву, опис і цифри (LOOT_ITEM_BASES, тексти — item.<id> / itemDesc.<id>).
// stat — основний стат бази; grey — лише стартова сіра річ; ефекти колишніх артефактів — окремі бази (art), див. нижче.
var LOOT_GEAR_SLOTS = Object.freeze(['s1', 's2']);
var LOOT_SLOTS = Object.freeze(Object.fromEntries(['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard'].map(c => [c, LOOT_GEAR_SLOTS])));
var LOOT_ITEM_BASES = {
    oldcharm:{icon:'🧿', stat:'hp', grey:true}, pebble:{icon:'🪨', stat:'defence', grey:true},
    necrobook:{icon:'📕', stat:'damage'}, trollheart:{icon:'❤️', stat:'hp'}, griffinfeather:{icon:'🪶', stat:'attackSpeed'},
    raveneye:{icon:'👁', stat:'critChance'}, boartusk:{icon:'🦷', stat:'critDamage'}, turtleshell:{icon:'🐢', stat:'defence'},
    mageskull:{icon:'💀', stat:'damage'}, luckring:{icon:'💍', stat:'critChance'}, swiftboots:{icon:'👢', stat:'attackSpeed'},
    jestermask:{icon:'🎭', stat:'critDamage'}, shadowcloak:{icon:'🧥', stat:'defence'}, stonetotem:{icon:'🗿', stat:'hp'},
    dragonscale:{icon:'🐉', stat:'defence'}, emberheart:{icon:'🔥', stat:'damage'}
};
// ─────────────── Стати ───────────────
// Одиниці: damage/attackSpeed/hp/healing — %, attack — пласкі одиниці Атаки, defence/critChance/critDamage — процентні пункти.
var LOOT_STAT_KEYS = Object.freeze(['hp', 'attack', 'damage', 'attackSpeed', 'critChance', 'critDamage', 'defence', 'healing']);
var LOOT_STAT_PCT = Object.freeze({hp:true, attack:false, damage:true, attackSpeed:true, healing:true, critChance:false, critDamage:false, defence:false});
/** Величина одного «кроку» стату на предметі (сірий предмет = 1 крок основного стату). */
var LOOT_STAT_STEP = Object.freeze({hp:5, attack:4, damage:4, attackSpeed:4, healing:6, defence:2.5, critChance:2, critDamage:8});
/** Плюсик стату в меню прокачки: величина за одне очко, максимум 5 очок на стат. */
// Плюсики й ріст з рівнем качають Атаку (стат Attack, пласкі одиниці), а не Damage % — це афікс предметів, що посилює всю шкоду.
var STAT_POINT_VALUE = Object.freeze({hp:8, attack:2, attackSpeed:6, critChance:3, critDamage:12, defence:3, healing:10});
var STAT_POINT_MAX = 5;
/** Ціна плюсика — частка ціни рівня кота (рівень = картка-баф); кожне вже вкладене очко в цей стат дорожчає на 25%. */
var STAT_POINT_PRICE = Object.freeze({share:.35, growth:.25, min:6});
// Ріст статів з рівнем кота — STAT_LEVEL_GROWTH у data/level-scaling.js (правиться в дев-панелі).
function statPointKeys(u) { return ['hp','attack','attackSpeed','critChance','critDamage','defence', ...(u?.classId === 'priest' || u?.classId === 'bard' ? ['healing'] : [])]; }
function statPointCost(u, key) {
    const spent = u?.statPoints?.[key] ?? 0;
    return Math.max(STAT_POINT_PRICE.min, Math.round(perkLevelCost(u) * STAT_POINT_PRICE.share * (1 + STAT_POINT_PRICE.growth * spent)));
}

// ─────────────── Пасивки й прокляття предметів ───────────────
// rare — помірні, legendary — сильні. Числа тут; опис — LOOT_TEXT (усі мови).
var LOOT_PASSIVES = Object.freeze({
    vamp:{tier:'rare', lifesteal:.04},                 // лікується на 4% прямої шкоди
    swift:{tier:'rare', rate:.12, above:.7},           // +12% швидкості атаки, поки ХП > 70%
    bulwark:{tier:'rare', defence:8},                  // +8 захисту в Deployment
    executioner:{tier:'rare', damage:.25, below:.3},   // +25% шкоди по ворогах < 30% ХП
    slayer:{tier:'rare', damage:.2},                   // +20% шкоди по еліті й босах
    regen:{tier:'rare', pct:.01, every:2},             // 1% макс. ХП кожні 2 с
    prospector:{tier:'rare', gold:1},                  // +1 золота за кожне вбивство цим котом
    phoenix:{tier:'legendary', hp:.3, cooldown:60},    // раз на 60 с не падає, а лишається з 30% ХП
    chain:{tier:'legendary', chance:.18, share:.5, radius:42}, // 18%: удар перескакує на сусіда (50%)
    warlord:{tier:'legendary', damage:.12},            // +12% шкоди всьому загону, поки кіт живий
    bloodlust:{tier:'legendary', rate:.05, stacks:6, time:6}, // вбивство: +5% швидкості атаки на 6 с, до 6 стаків
    colossus:{tier:'legendary', hp:25, defence:10}     // +25% ХП і +10 захисту
});
var LOOT_CURSES = Object.freeze({
    glass:{hp:-25},                       // −25% макс. ХП
    frenzy:{incoming:.2},                 // +20% вхідної шкоди
    brittle:{defence:-12},                // −12 захисту
    greed:{xp:-.15},                      // −15% EXP загону з кульок
    bleeding:{pct:.01, every:3, floor:.3} // −1% макс. ХП кожні 3 с у бою (не нижче 30%)
});

// ─────────────── Артефакти загону (з RC37.87 EFB, доопрацьовані) ───────────────
// Тир 1–4 (зелений, синій, фіолетовий, золотий). Ранги складаються; максимум 5.
var LOOT_ART_TIER_COLOR = Object.freeze({1:'#6fd26a', 2:'#5aa8ff', 3:'#c08cf0', 4:'#f2c14e'});
var LOOT_ARTIFACTS = Object.freeze({
    whet:{tier:1, icon:'🗡', damage:.05},
    hide:{tier:1, icon:'🛡', defence:3},
    horseshoe:{tier:1, icon:'🧲', rate:.05},
    salt:{tier:1, icon:'🧂', heal:.04},
    chestin:{tier:1, icon:'🎁', chance:.2},
    magnet:{tier:1, icon:'✨', radius:.35},
    fang:{tier:2, icon:'🐺', damage:.12},
    bandage:{tier:2, icon:'🩹', healing:8},
    glass:{tier:2, icon:'🔮', crit:4},
    hour:{tier:2, icon:'⏳', cd:.08},
    purse:{tier:2, icon:'💰', gold:.25},
    axe:{tier:3, icon:'🪓', share:.25, targets:3},
    blood:{tier:3, icon:'🩸', lifesteal:.05},
    second:{tier:3, icon:'💨', cut:.2},
    thorn:{tier:3, icon:'🌹', stun:1.2},
    pack:{tier:4, icon:'🐾', cut:.5},
    crown:{tier:4, icon:'👑', shield:.12},
    hunt:{tier:4, icon:'🏹', damage:.2}
});
var LOOT_ART_MAX_RANK = 5;
// Колишні артефакти — тепер звичайні речі зі своїм ефектом; ефект діє, поки річ вдягнена, однакові складаються (до 5).
var LOOT_ART_STAT = Object.freeze({whet:'damage', hide:'defence', horseshoe:'attackSpeed', salt:'hp', chestin:'hp', magnet:'critChance', fang:'damage', bandage:'hp', glass:'critChance',
    hour:'attackSpeed', purse:'critChance', axe:'damage', blood:'hp', second:'attackSpeed', thorn:'critDamage', pack:'damage', crown:'defence', hunt:'critDamage'});
/** База речі: звичайна (LOOT_ITEM_BASES) або річ-ефект (LOOT_ARTIFACTS). */
function lootBase(id) { const b = LOOT_ITEM_BASES[id]; if (b) return b; const a = LOOT_ARTIFACTS[id]; return a ? {icon: a.icon, stat: LOOT_ART_STAT[id], art: true} : null; }
/** На яких тирах може випасти річ-ефект: тир 1 — зелена/синя, 2–3 — синя/золота, 4 — лише золота. */
function lootArtTiers(id) { return [['uncommon','rare'],['rare','legendary'],['rare','legendary'],['legendary']][LOOT_ARTIFACTS[id].tier - 1]; }

// ─────────────── Скрині ───────────────
var LOOT_CHEST = Object.freeze({
    // items — скільки речей: 1 скриня = 1 річ (рішення власника); tiers — шанси [проклята, синя, золота], решта — зелена.
    wood:{gold:[8,15], items:1, tiers:[.04,.2,.02]},
    elite:{gold:[15,26], items:1, tiers:[.07,.45,.1]},
    large:{gold:[30,50], items:1, tiers:[.07,.45,.15]},
    sealed:{gold:[40,60], items:1, tiers:[.08,.45,.2]},
    ruins:{gold:[50,80], items:1, tiers:[.05,.45,.4]},
    boss:{gold:[70,100], items:1, tiers:[.06,.45,.45]}
});
// Яка картинка скрині (з EFB: wood/elite/large/boss).
var LOOT_CHEST_ART = Object.freeze({wood:'wood', elite:'elite', large:'large', sealed:'large', ruins:'boss', boss:'boss'});
var LOOT_DROPS = Object.freeze({
    goldChance:.18,
    eliteBase:.02, eliteGrowth:.00012, eliteMax:.07,       // шанс еліти на звичайному спавні: 2% + 0.012%/с, ≤ 7%
    eliteHp:3.6, eliteDamage:1.6, eliteSpeed:.84, eliteScale:1.5,   // без позначок: більша, повільніша, сильніша
    sealedChests:2, pickup:26, itemPickup:18,
    chestInChestBase:.08
});
var LOOT_SHOP = Object.freeze({
    radius:22, leave:48, offers:4, refresh:90, potion:{price:25, heal:.35},
    upgrade:{base:18, max:5, step:.12}, cleanse:{base:110}, reforge:{base:22}
});
var LOOT_RUINS = Object.freeze({platformR:15, fill:2.4, decay:.45, offset:62});
// Запечатана скриня: 2–3 кола навколо; печать спадає, коли на всіх колах одночасно хтось постояв fill с.
var LOOT_SEAL = Object.freeze({plates:[2, 3], offset:52, fill:3, decay:.45, near:500});
// Грозовий вівтар: випадкове коло на мапі; одному коту треба простояти fill с — блискавка з неба б'є всіх ворогів на мапі
// на фіксовану шкоду damage. Після удару вівтар зникає й через respawn с з'являється в іншому місці.
var LOOT_SHRINE = Object.freeze({count:3, radius:15, fill:5, decay:.5, damage:25, respawn:40, minDist:300, bolts:60, boltLife:.4});

// ─────────────── Генерація предметів ───────────────
function lootRound(v) { return Math.round(v * 10) / 10; }
function lootLevelScale(level) { return 1 + .08 * Math.max(0, level - 1); }
/**
 * Новий предмет. base (LOOT_ITEM_BASES) і tier обов'язкові; cls не використовується (речей класу немає); level — рівень загону.
 * @returns {{uid:number,base:string,cls:string|null,tier:string,level:number,stats:Record<string,number>,passive:string|null,curse:string|null,up:number,cleansed:boolean}}
 */
function lootMakeItem(rng, base, cls, tier, level = 1) {
    const def = lootBase(base) ?? LOOT_ITEM_BASES.oldcharm, power = LOOT_TIER_POWER[tier], scale = lootLevelScale(level), primary = def.stat;
    /** @type {Record<string, number>} */ const stats = {};
    stats[primary] = lootRound(LOOT_STAT_STEP[primary] * power * scale);
    const pool = LOOT_STAT_KEYS.filter(k => k !== primary && k !== 'healing' && k !== 'attack');   // Атака на предметах не випадає
    for (let i = 0; i < LOOT_TIER_EXTRA[tier] && pool.length; i++) {
        const k = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
        stats[k] = lootRound(LOOT_STAT_STEP[k] * power * .45 * scale);
    }
    let passive = null, curse = null;
    const pick = list => list[Math.floor(rng.next() * list.length)];
    if (def.art) {}
    else if (tier === 'rare' || tier === 'legendary') passive = pick(Object.keys(LOOT_PASSIVES).filter(id => LOOT_PASSIVES[id].tier === tier));
    if (tier === 'cursed') { curse = pick(Object.keys(LOOT_CURSES)); if (rng.next() < .4) passive = pick(Object.keys(LOOT_PASSIVES).filter(id => LOOT_PASSIVES[id].tier === 'rare')); }
    return {uid: ++lootItemSerial, base, cls: null, tier, level, stats, passive, curse, up: 0, cleansed: false};
}
var lootItemSerial = 0;
function lootItemValue(item) { return Math.round(LOOT_TIER_PRICE[item.tier] * lootLevelScale(item.level) * (1 + .3 * item.up)); }
/** Фактичні стати предмета з урахуванням апгрейдів коваля. */
function lootItemStats(item) {
    const k = 1 + LOOT_SHOP.upgrade.step * (item.up ?? 0), out = {};
    for (const [key, v] of Object.entries(item.stats)) out[key] = lootRound(v * k);
    return out;
}
/** Клас для спорядження: лідер без класу носить речі паладина (як і б'ється). */
function lootClassOf(u) { return u?.classId || (u?.lootLeader ? 'knight' : null); }
/** Сила речі для вибору слота (тир, апгрейд). */
function lootItemScore(item) { return item ? LOOT_TIERS.indexOf(item.tier) * 100 + (item.up ?? 0) * 10 + item.level : -1; }
function lootCompatible(u, item) { return !!lootClassOf(u) && !!item; }

// ─────────────── Бонуси статів кота ───────────────
// u.statBonus — підсумок спорядження, плюсиків, росту з рівнем, статичних пасивок/прокльонів і артефактів.
// unitStats(u) і formationStats() читають його; u.statRev скидає кеш.
function lootRecompute(u, loot = null) {
    const b = Object.fromEntries(LOOT_STAT_KEYS.map(k => [k, 0]));
    const level = u.perk?.level ?? 1;
    for (const [k, v] of Object.entries(STAT_LEVEL_GROWTH)) b[k] += v * (level - 1);
    for (const [k, n] of Object.entries(u.statPoints ?? {})) b[k] += (STAT_POINT_VALUE[k] ?? 0) * n;
    for (const item of Object.values(u.gear ?? {})) {
        if (!item) continue;
        for (const [k, v] of Object.entries(lootItemStats(item))) b[k] += v;
        if (item.passive === 'colossus') { b.hp += LOOT_PASSIVES.colossus.hp; b.defence += LOOT_PASSIVES.colossus.defence; }
        const c = LOOT_CURSES[item.curse];
        if (c?.hp) b.hp += c.hp;
        if (c?.defence) b.defence += c.defence;
    }
    if (loot) {
        loot.boons?.stats(b);
        b.defence += LOOT_ARTIFACTS.hide.defence * loot.rank('hide');
        b.critChance += LOOT_ARTIFACTS.glass.crit * loot.rank('glass');
        b.healing += LOOT_ARTIFACTS.bandage.healing * loot.rank('bandage');
    }
    u.statBonus = b;
    u.statRev = (u.statRev ?? 0) + 1;
    lootApplyHp(u);
}
// Макс. ХП: база класу (або лідера) × (1 + hp%). Поточне ХП масштабується пропорційно.
function lootApplyHp(u) {
    const pct = Math.max(-80, u.statBonus?.hp ?? 0);
    u.lootHpBase ??= u.maxHp / (1 + (u.lootHpPct ?? 0) / 100);
    const next = Math.max(1, Math.round(u.lootHpBase * (1 + pct / 100)));
    if (next !== u.maxHp) { u.hp = u.hp > 0 ? Math.max(1, Math.min(next, u.hp * next / Math.max(1, u.maxHp))) : u.hp; u.maxHp = next; }
    u.lootHpPct = pct;
}
function lootHasPassive(u, id) { for (const item of Object.values(u?.gear ?? {})) if (item?.passive === id) return true; return false; }
function lootHasCurse(u, id) { for (const item of Object.values(u?.gear ?? {})) if (item?.curse === id) return true; return false; }

// ─────────────── Система ───────────────
var LootSystem = class {
    enabled = false;
    gold = 0;
    /** @type {Record<string, number>} скільки речей-ефектів кожного виду вдягнено */ artRanks = {};
    bag = [];
    coins = [];
    drops = [];
    chests = [];
    npcs = [];
    ruins = null;
    shrines = [];
    bolts = [];
    /** @type {any} NPC, біля якого стоїть лідер */ nearNpc = null;
    reveals = [];
    modal = null;          // відкритий діалог (reveal/inventory/shop) — симуляція на паузі
    recent = [];
    rev = 0;
    nextChestId = 1;
    constructor(sim) {
        this.sim = sim;
        this.rng = new SeededRandom(((sim.arena?.seed ?? 1) * 2654435761 + 4049) >>> 0);
        const bus = sim.bus;
        bus.on('enemySpawned', e => this.onSpawn(e.enemy));
        bus.on('enemyDied', e => this.onKill(e));
        bus.on('damage', e => this.onDamage(e));
        bus.on('rejoin', e => this.onRejoin(e));
        bus.on('classSkill', e => this.onSkill(e));
        sim.enemies.lootMult = (enemy, attacker, source) => this.damageMult(enemy, attacker, source);
        sim.squad.loot = this;
        sim.squad.leader.lootLeader = true;
        this.boons = new EventBoons(this);
    }
    rank(id) { return this.artRanks[id] ?? 0; }
    /** Перерахунок ефектів речей (вдягнені живими котами) і статів усіх котів. */
    gearChanged() {
        /** @type {Record<string, number>} */ const r = {};
        for (const u of this.heroes()) for (const it of Object.values(u.gear ?? {})) if (it && lootBase(it.base)?.art) r[it.base] = Math.min(LOOT_ART_MAX_RANK, (r[it.base] ?? 0) + 1);
        this.artRanks = r;
        for (const u of this.allHeroes()) { u.gearRev = (u.gearRev ?? 0) + 1; lootRecompute(u, this); }
        this.rev++;
    }
    /** Кіт за ключем події: 'leader' або id кота. */
    unitByKey(key) { if (key === null || key === undefined) return null; return key === 'leader' ? this.sim.squad.leader : this.heroes().find(u => u.id === key) ?? null; }
    heroes() { const q = this.sim.squad; return [q.leader, ...q.aliveUnits()].filter(u => u && LOOT_SLOTS[lootClassOf(u)] && !u.dead && u.hp > 0 && u.mode !== 'down'); }
    allHeroes() { const q = this.sim.squad; return [q.leader, ...q.aliveUnits(), ...q.fallen].filter((u, i, a) => u && LOOT_SLOTS[lootClassOf(u)] && a.indexOf(u) === i); }
    squadLevel() { const a = this.heroes(); return a.length ? Math.max(1, Math.round(a.reduce((s, u) => s + (u.perk?.level ?? 1), 0) / a.length)) : 1; }
    notify(text, color) { this.recent.push({text, color, at: this.sim.time}); if (this.recent.length > 5) this.recent.shift(); this.rev++; }
    // Увімкнення сценою: стартове сіре спорядження, світ (скрині, руїни, коваль, торговець).
    enable() {
        if (this.enabled) return;
        this.enabled = true;
        for (const u of this.allHeroes()) this.starterKit(u);
        this.buildWorld();
        this.rev++;
    }
    starterKit(u) {
        if (u.gear) return;
        u.gear = {}; u.statPoints ??= {};
        u.gear.s1 = lootMakeItem(this.rng, 'oldcharm', null, 'common', 1);
        u.gear.s2 = lootMakeItem(this.rng, 'pebble', null, 'common', 1);
        lootRecompute(u, this);
    }
    recomputeAll() { for (const u of this.allHeroes()) lootRecompute(u, this); this.rev++; }
    // ─── Світ ───
    buildWorld() {
        const a = this.sim.arena, h = this.sim.squad.leader, big = a.width * a.height > 1.5e6;
        const clear = (x, y, r) => x > r + 16 && y > r + 16 && x < a.width - r - 16 && y < a.height - r - 16 && !solidContact(a.solids, x, y, r);
        this.clearSpot = clear;
        const farFrom = (x, y, d) => Math.hypot(x - h.x, y - h.y) >= d && this.chests.every(c => Math.hypot(c.x - x, c.y - y) > 90);
        const place = (kind, minDist, tries = 3000) => {
            for (let i = 0; i < tries; i++) {
                const x = this.rng.range(40, a.width - 40), y = this.rng.range(40, a.height - 40);
                if (clear(x, y, 10) && farFrom(x, y, minDist) && !(this.ruins && Math.hypot(this.ruins.x - x, this.ruins.y - y) < 160)) return this.addChest(kind, x, y);
            }
            return null;
        };
        // Коваль і торговець: у першій дружній зоні (селище) або біля старту.
        const home = (a.zones ?? []).find(z => z.kind === 'friendly' && Math.hypot(z.x - h.x, z.y - h.y) < z.r + 60) ?? (a.zones ?? []).find(z => z.kind === 'friendly');
        const cx = home?.x ?? h.x, cy = home?.y ?? h.y, off = Number(home ? Math.min(70, home.r * .45) : 70);
        for (const [kind, dx] of /** @type {[string, number][]} */ ([['blacksmith', -1], ['merchant', 1]])) {
            let spot = null;
            for (let k = 0; k < 40 && !spot; k++) /* off — число */ { const x = cx + dx * (off + k * 3), y = cy - 30 + (k % 5) * 12; if (clear(x, y, 12)) spot = {x, y}; }
            if (spot) this.npcs.push({kind, ...spot, near: false, stock: null, stockAt: -Infinity});
        }
        if (big) this.buildRuins(clear);
        // Розкиданих по мапі скринь немає: лише охоронювані (івент) і храмова (пазл).
        // Запечатані скрині: печать знімають, ставши котами на всі кола довкола (не охоронці).
        if (big) for (let i = 0; i < LOOT_DROPS.sealedChests; i++) { const c = place('sealed', 420); if (c) { c.sealed = true; c.plates = this.sealPlates(c, clear); } }
        if (big) for (let i = 0; i < LOOT_SHRINE.count; i++) this.placeShrine();
        // Івент-зони з дарами на весь забіг: відьма (прокляття) і ельф (благословення).
        this.boons.setup(clear);
    }
    sealPlates(c, clear) {
        const [lo, hi] = LOOT_SEAL.plates, n = lo + Math.floor(this.rng.next() * (hi - lo + 1)), a0 = this.rng.range(0, Math.PI * 2), out = [];
        for (let i = 0; i < n; i++) {
            for (let k = 0; k < 12; k++) {
                const a = a0 + i * Math.PI * 2 / n + k * .25, x = c.x + Math.cos(a) * LOOT_SEAL.offset, y = c.y + Math.sin(a) * LOOT_SEAL.offset * .8;
                if (clear(x, y, 12) || k === 11) { out.push({x, y, fill:0}); break; }
            }
        }
        return out;
    }
    // Грозовий вівтар — у випадковому вільному місці, далеко від лідера, скринь, храму й інших вівтарів.
    placeShrine(shrine = null) {
        const a = this.sim.arena, h = this.sim.squad.leader, clear = this.clearSpot ?? (() => true);
        for (let i = 0; i < 3000; i++) {
            const x = this.rng.range(60, a.width - 60), y = this.rng.range(60, a.height - 60);
            if (!clear(x, y, 18) || Math.hypot(x - h.x, y - h.y) < LOOT_SHRINE.minDist) continue;
            if (this.chests.some(c => Math.hypot(c.x - x, c.y - y) < 120) || (this.ruins && Math.hypot(this.ruins.x - x, this.ruins.y - y) < 180)) continue;
            if (this.shrines.some(s => s !== shrine && Math.hypot(s.x - x, s.y - y) < 400)) continue;
            if (shrine) Object.assign(shrine, {x, y, fill:0, on:false, active:true, cd:0}); else this.shrines.push({x, y, fill:0, on:false, active:true, cd:0});
            return;
        }
    }
    standers() { const q = this.sim.squad; return [q.leader, ...q.aliveUnits()].filter(u => !u.dead && u.hp > 0 && u.mode !== 'down'); }
    // Кола запечатаних скринь (поруч із загоном): усі заповнені одночасно — печать спадає.
    updateSeals(dt) {
        const h = this.sim.squad.leader, standers = this.standers(), R = LOOT_RUINS.platformR;
        for (const c of this.chests) {
            if (!c.sealed || !c.plates || Math.hypot(h.x - c.x, h.y - c.y) > LOOT_SEAL.near) continue;
            for (const p of c.plates) { p.on = standers.some(u => Math.hypot(u.x - p.x, u.y - p.y) < R); p.fill = clamp(p.fill + (p.on ? dt / LOOT_SEAL.fill : -LOOT_SEAL.decay * dt), 0, 1); }
            if (c.plates.every(p => p.fill >= 1)) { c.sealed = false; this.sim.bus.emit('chestUnsealed', {x: c.x, y: c.y}); this.notify(LT('sealBroken'), '#d9b8ff'); this.rev++; }
        }
    }
    // Грозові вівтарі: один кіт на колі fill с — блискавка по всіх ворогах на мапі.
    updateShrines(dt) {
        const C = LOOT_SHRINE, standers = this.standers();
        for (const s of this.shrines) {
            if (!s.active) { s.cd -= dt; if (s.cd <= 0) this.placeShrine(s); continue; }
            s.on = standers.some(u => Math.hypot(u.x - s.x, u.y - s.y) < C.radius);
            s.fill = clamp(s.fill + (s.on ? dt / C.fill : -C.decay * dt), 0, 1);
            if (s.fill < 1) continue;
            s.active = false; s.cd = C.respawn * this.boons.shrineRespawnMult(); s.fill = 0;
            let n = 0;
            for (const e of this.sim.enemies.list) {
                if (e.dead || e.dropLeft > 0) continue;
                this.sim.enemies.hurt(e, C.damage, e.x, e.y, 0, 'shrine', null);
                if (n++ < C.bolts) this.bolts.push({x: e.x, y: e.y, life: C.boltLife, max: C.boltLife, seed: n});
            }
            this.bolts.push({x: s.x, y: s.y, life: C.boltLife * 1.5, max: C.boltLife * 1.5, seed: 99, big: true});
            this.sim.bus.emit('shrineStrike', {x: s.x, y: s.y, count: n});
            this.notify(LT('shrineStrike'), '#9fd8ff');
        }
        for (const b of this.bolts) b.life -= dt;
        this.bolts = this.bolts.filter(b => b.life > 0);
    }
    // Руїни храму: розвалений вхід, дві круглі плити ліворуч і праворуч від входу.
    buildRuins(clear) {
        const a = this.sim.arena, h = this.sim.squad.leader;
        for (let i = 0; i < 4000; i++) {
            const x = this.rng.range(160, a.width - 160), y = this.rng.range(160, a.height - 160);
            if (Math.hypot(x - h.x, y - h.y) < 380) continue;
            if ((a.zones ?? []).some(z => Math.hypot(z.x - x, z.y - y) < z.r + 110)) continue;
            let ok = true;
            for (let dx = -110; dx <= 110 && ok; dx += 22) for (let dy = -80; dy <= 70 && ok; dy += 22) if (!clear(x + dx, y + dy, 8)) ok = false;
            if (!ok) continue;
            const o = LOOT_RUINS.offset;
            // Розвалена будівля: стіни-уламки (колізія) над входом.
            const walls = [{kind:'rect', type:'eventRuin', x:Math.round(x - 92), y:Math.round(y - 74), w:64, h:14}, {kind:'rect', type:'eventRuin', x:Math.round(x + 28), y:Math.round(y - 74), w:64, h:14},
                {kind:'rect', type:'eventRuin', x:Math.round(x - 92), y:Math.round(y - 74), w:12, h:44}, {kind:'rect', type:'eventRuin', x:Math.round(x + 80), y:Math.round(y - 74), w:12, h:44}];
            a.solids.push(...walls);
            this.ruins = {x, y, walls, door:{x, y: y - 50}, plates:[{x:x - o, y:y - 8, fill:0}, {x:x + o, y:y - 8, fill:0}], solved:false};
            return;
        }
    }
    /** @returns {any} */
    addChest(kind, x, y, extra = {}) {
        /** @type {any} */ const c = {id: this.nextChestId++, kind, x, y, opened: false, openedAt: -1, born: this.sim.time, ...extra};
        this.chests.push(c); this.rev++; return c;
    }
    // ─── Еліта ───
    onSpawn(enemy) {
        if (!this.enabled || !enemy) return;
        const def = ENEMY_DEFS[enemy.defId];
        this.boons.onSpawn(enemy);
        if (!def || def.bossTier || enemy.forestBoss) return;
        const chance = Math.min(LOOT_DROPS.eliteMax, LOOT_DROPS.eliteBase + LOOT_DROPS.eliteGrowth * this.sim.time);
        if (enemy.forceElite || !enemy.directedEncounter && this.rng.next() < chance) this.makeElite(enemy);
    }
    makeElite(enemy) {
        const D = LOOT_DROPS;
        enemy.elite = true;
        enemy.hp = enemy.maxHp = Math.round(enemy.maxHp * D.eliteHp * (1 + .1 * (this.squadLevel() - 1)));
        enemy.dmgMult = (enemy.dmgMult ?? 1) * D.eliteDamage; enemy.speedMult = D.eliteSpeed; enemy.visualScale = D.eliteScale;
    }
    // ─── Вбивства: золото, предмети, скрині ───
    onKill(e) {
        if (!this.enabled) return;
        const def = ENEMY_DEFS[e.defId] ?? {}, tier = def.bossTier ?? 0;
        const killer = this.unitByKey(e.killerId);
        let gold = 0;
        if (tier >= 2) gold = 40; else if (tier === 1) gold = 18; else if (e.elite) gold = 6 + Math.floor(this.rng.next() * 5);
        else if (this.rng.next() < LOOT_DROPS.goldChance * this.boons.goldChanceMult()) gold = /wolf|boar|gnoll/i.test(e.defId) ? 2 : 1;
        if (killer && lootHasPassive(killer, 'prospector')) gold += LOOT_PASSIVES.prospector.gold;
        if (gold) this.spawnCoins(e.x, e.y, gold);
        this.boons.onKill();
        // Рішення власника: скрині — лише з босів/мінібосів (еліта скринь не дає, лише золото), івентів, квестів і міні-пазлів; речі з ворогів не падають ніколи.
        if (tier >= 1) this.chestNear(e.x, e.y, tier >= 2 ? 'boss' : tier === 1 ? 'large' : 'elite');
        if (killer && lootHasPassive(killer, 'bloodlust')) { killer.bloodlust = Math.min(LOOT_PASSIVES.bloodlust.stacks, (killer.bloodlustLeft > 0 ? killer.bloodlust ?? 0 : 0) + 1); killer.bloodlustLeft = LOOT_PASSIVES.bloodlust.time; }
    }
    /** Тир предмета: cursed/legendary/rare за шансами, інакше зелений. */
    rollItemTier(cursed, rare, legendary) {
        const r = this.rng.next();
        if (r < cursed) return 'cursed';
        if (r < cursed + legendary) return 'legendary';
        if (r < cursed + legendary + rare) return 'rare';
        return 'uncommon';
    }
    /** База для тиру: прокляті — лише звичайні бази; інакше ~третина шансу на річ-ефект, що пасує тиру. */
    pickBase(tier) {
        const plain = Object.keys(LOOT_ITEM_BASES).filter(id => !lootBase(id)?.grey && !lootBase(id)?.art);
        if (tier === 'common') return this.rng.next() < .5 ? 'oldcharm' : 'pebble';
        const arts = tier === 'cursed' ? [] : Object.keys(LOOT_ARTIFACTS).filter(id => lootArtTiers(id).includes(tier));
        const pool = arts.length && this.rng.next() < .35 ? arts : plain;
        return pool[Math.floor(this.rng.next() * pool.length)];
    }
    randomItem(tier) { return lootMakeItem(this.rng, this.pickBase(tier), null, tier, this.squadLevel()); }
    spawnCoins(x, y, total) {
        const mult = 1 + LOOT_ARTIFACTS.purse.gold * this.rank('purse');
        let left = Math.max(1, Math.round(total * mult));
        while (left > 0) { const v = left >= 10 ? 5 : left >= 3 ? 2 : 1; left -= v; this.coins.push({x: x + this.rng.range(-6, 6), y: y + this.rng.range(-5, 5), value: v, phase: this.rng.next()}); }
    }
    chestNear(x, y, kind) {
        const a = this.sim.arena;
        for (const r of [0, 14, 26, 40, 60, 90]) for (let i = 0; i < 12; i++) {
            const ang = i * Math.PI / 6, px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r;
            if (px < 14 || py < 14 || px > a.width - 14 || py > a.height - 14 || solidContact(a.solids, px, py, 7)) continue;
            if (this.chests.some(c => !c.opened && Math.hypot(c.x - px, c.y - py) < 18)) continue;
            return this.addChest(kind, px, py);
        }
        return null;
    }
    // ─── Шкода: множники, вампіризм, ланцюг, сокира, тернова печать ───
    damageMult(enemy, attacker, source) {
        if (!this.enabled || !lootClassOf(attacker)) return 1;
        const def = ENEMY_DEFS[enemy.defId] ?? {}, big = enemy.elite || def.bossTier;
        let m = 1;
        if (big) { m *= 1 + LOOT_ARTIFACTS.hunt.damage * this.rank('hunt'); if (lootHasPassive(attacker, 'slayer')) m *= 1 + LOOT_PASSIVES.slayer.damage; }
        if (lootHasPassive(attacker, 'executioner') && enemy.hp < enemy.maxHp * LOOT_PASSIVES.executioner.below) m *= 1 + LOOT_PASSIVES.executioner.damage;
        return m;
    }
    onDamage(e) {
        if (!this.enabled || e.kind !== 'enemy' || !(e.amount > 0) || e.source === 'loot') return;
        if (!['melee', 'sweep', 'ranged', 'classSkill', 'leaderArt'].includes(e.source)) return;
        const u = this.unitByKey(e.leaderHit ? 'leader' : e.attackerId);
        if (!u) return;
        const q = this.sim.squad;
        let steal = lootHasPassive(u, 'vamp') ? LOOT_PASSIVES.vamp.lifesteal : 0;
        if (isDeployed(u)) steal += LOOT_ARTIFACTS.blood.lifesteal * this.rank('blood');
        if (steal > 0) { const amount = e.amount * steal; if (u === q.leader) q.healLeader(amount); else q.healUnit(u, amount); }
        const enemy = this.sim.enemies.list.find(m => m.id === e.enemyId);
        const near = (r, n) => this.sim.enemies.list.filter(m => !m.dead && m !== enemy && Math.hypot(m.x - e.x, m.y - e.y) <= r).slice(0, n);
        if (lootHasPassive(u, 'chain') && this.rng.next() < LOOT_PASSIVES.chain.chance) {
            const t = near(LOOT_PASSIVES.chain.radius, 1)[0];
            if (t) { this.sim.enemies.hurt(t, e.amount * LOOT_PASSIVES.chain.share, e.x, e.y, 30, 'loot', u); this.sim.bus.emit('lootChain', {x: e.x, y: e.y, tx: t.x, ty: t.y}); }
        }
        if (this.rank('axe') && e.source === 'melee') for (const t of near(22, LOOT_ARTIFACTS.axe.targets)) this.sim.enemies.hurt(t, e.amount * LOOT_ARTIFACTS.axe.share * this.rank('axe') / 1, e.x, e.y, 20, 'loot', u);
        if (this.rank('thorn') && e.crit && enemy && !enemy.dead && !ENEMY_DEFS[enemy.defId]?.bossTier && !enemy.elite) this.sim.perks?.stun?.(enemy, LOOT_ARTIFACTS.thorn.stun * Math.min(2, .7 + .3 * this.rank('thorn')));
    }
    // Ручний підбір котів лідером: сіль, друге дихання, корона.
    onRejoin(e) {
        if (!this.enabled || e.autoRecall) return;
        const q = this.sim.squad;
        for (const id of e.unitIds ?? []) {
            const u = q.chain.find(c => c.id === id); if (!u) continue;
            if (this.rank('salt')) q.healUnit(u, u.maxHp * LOOT_ARTIFACTS.salt.heal * this.rank('salt'));
            if (this.rank('second') && u.skillCd > 0) u.skillCd *= Math.max(0, 1 - LOOT_ARTIFACTS.second.cut * this.rank('second'));
            if (this.rank('crown')) u.shield = Math.max(u.shield ?? 0, u.maxHp * LOOT_ARTIFACTS.crown.shield * this.rank('crown'));
        }
    }
    onSkill(e) {
        if (!this.enabled || !this.rank('pack')) return;
        const q = this.sim.squad, caster = q.aliveUnits().find(u => u.id === e.unitId);
        if (!isDeployed(caster) || (this.packCd ?? 0) > this.sim.time) return;
        this.packCd = this.sim.time + 2;
        for (const u of q.aliveUnits()) if (u !== caster && isDeployed(u) && u.skillCd > 0) u.skillCd = Math.max(0, u.skillCd - LOOT_ARTIFACTS.pack.cut * this.rank('pack'));
    }
    // Динамічні множники для formationStats (шкода/швидкість атаки) і вхідної шкоди.
    dynamicDamage(u) {
        if (!this.enabled) return 1;
        let m = 1 + LOOT_ARTIFACTS.whet.damage * this.rank('whet');
        if (isDeployed(u)) m *= 1 + LOOT_ARTIFACTS.fang.damage * this.rank('fang');
        const lords = this.warlords ?? 0; if (lords) m *= 1 + LOOT_PASSIVES.warlord.damage * lords;
        return m * this.boons.damageMult(u);
    }
    dynamicRate(u) {
        if (!this.enabled) return 1;
        let m = 1;
        if (u.mode === 'chain' || u === this.sim.squad.leader) m *= 1 + LOOT_ARTIFACTS.horseshoe.rate * this.rank('horseshoe');
        if (lootHasPassive(u, 'swift') && u.hp > u.maxHp * LOOT_PASSIVES.swift.above) m *= 1 + LOOT_PASSIVES.swift.rate;
        if ((u.bloodlustLeft ?? 0) > 0) m *= 1 + LOOT_PASSIVES.bloodlust.rate * (u.bloodlust ?? 0);
        return m;
    }
    incoming(u) {
        if (!this.enabled) return 1;
        let m = 1;
        if (lootHasCurse(u, 'frenzy')) m *= 1 + LOOT_CURSES.frenzy.incoming;
        if (isDeployed(u) && lootHasPassive(u, 'bulwark')) m *= 1 - LOOT_PASSIVES.bulwark.defence / 100;
        return m;
    }
    xpMult() {
        if (!this.enabled) return 1;
        let m = 1;
        for (const u of this.heroes()) if (lootHasCurse(u, 'greed')) m *= 1 + LOOT_CURSES.greed.xp;
        return m;
    }
    pickupRadius(base) { return base * (1 + LOOT_ARTIFACTS.magnet.radius * this.rank('magnet')); }
    skillRecovery() { return 1 + LOOT_ARTIFACTS.hour.cd * this.rank('hour'); }
    /** Перо фенікса: кіт не падає, а лишається з 30% ХП (раз на 60 с). */
    preventDown(u) {
        if (!this.enabled || !lootHasPassive(u, 'phoenix') || (u.phoenixReadyAt ?? 0) > this.sim.time) return false;
        u.phoenixReadyAt = this.sim.time + LOOT_PASSIVES.phoenix.cooldown;
        u.hp = Math.max(1, u.maxHp * LOOT_PASSIVES.phoenix.hp);
        this.sim.bus.emit('lootPhoenix', {x: u.x, y: u.y, unitId: u.id});
        return true;
    }
    // ─── Тік ───
    update(dt) {
        if (!this.enabled) return;
        const q = this.sim.squad, heroes = this.heroes(), now = this.sim.time;
        for (const u of this.allHeroes()) if (!u.gear) this.starterKit(u);
        // Склад живих котів змінився (впав, піднявся) — ефекти їхніх речей перераховуються.
        const alive = heroes.map(u => u.id ?? 'leader').join(',');
        if (alive !== this.aliveSig) { this.aliveSig = alive; this.gearChanged(); }
        // Спорядження/рівень змінились — перерахунок (рівень кота росте в меню прокачки).
        for (const u of heroes) { const sig = (u.perk?.level ?? 1) + ':' + (u.gearRev ?? 0) + ':' + levelScalingRev; if (u.lootSig !== sig) { u.lootSig = sig; lootRecompute(u, this); } }
        this.warlords = heroes.filter(u => lootHasPassive(u, 'warlord')).length;
        for (const u of heroes) {
            if ((u.bloodlustLeft ?? 0) > 0) u.bloodlustLeft -= dt;
            if (lootHasPassive(u, 'regen')) { u.regenClock = (u.regenClock ?? 0) + dt; if (u.regenClock >= LOOT_PASSIVES.regen.every) { u.regenClock = 0; if (u === q.leader) q.healLeader(u.maxHp * LOOT_PASSIVES.regen.pct); else q.healUnit(u, u.maxHp * LOOT_PASSIVES.regen.pct); } }
            if (lootHasCurse(u, 'bleeding')) {
                u.bleedClock = (u.bleedClock ?? 0) + dt;
                const C = LOOT_CURSES.bleeding;
                if (u.bleedClock >= C.every) { u.bleedClock = 0; const fighting = this.sim.enemies.list.some(m => !m.dead && Math.hypot(m.x - u.x, m.y - u.y) < 70); if (fighting && u.hp > u.maxHp * C.floor) u.hp = Math.max(u.maxHp * C.floor, u.hp - u.maxHp * C.pct); }
            }
        }
        this.updatePickups(dt, heroes);
        this.updateChests(heroes);
        this.updateRuins(dt, heroes);
        this.updateSeals(dt);
        this.updateShrines(dt);
        this.updateShops();
        this.boons.update(dt);
    }
    updatePickups(dt, heroes) {
        const R = this.pickupRadius(LOOT_DROPS.pickup), lineClear = (a, b) => this.sim.enemies.lineClear(a.x, a.y, b.x, b.y);
        let earned = 0, w = 0;
        for (const c of this.coins) {
            let best = null, bd = R;
            for (const u of heroes) { const d = Math.hypot(u.x - c.x, u.y - c.y); if (d < bd && lineClear(c, u)) { bd = d; best = u; } }
            if (best) { const step = Math.min(bd, 150 * dt); if (bd <= 6 + step) { earned += c.value; this.sim.bus.emit('goldCollected', {x: c.x, y: c.y, amount: c.value}); continue; } c.x += (best.x - c.x) * step / bd; c.y += (best.y - c.y) * step / bd; }
            this.coins[w++] = c;
        }
        this.coins.length = w;
        if (earned) { this.gold += earned; this.rev++; }
        const IR = this.pickupRadius(LOOT_DROPS.itemPickup), rest = [];
        for (const d of this.drops) {
            d.age += dt;
            const u = d.age > .4 ? heroes.find(h => Math.hypot(h.x - d.x, h.y - d.y) < IR && lineClear(d, h)) : null;
            if (u) this.take(d.item, d.x, d.y); else rest.push(d);
        }
        this.drops = rest;
    }
    /** Підібраний предмет: у сумку; сам вдягається лише на порожній або сірий слот і не прокляттям. */
    take(item, x = 0, y = 0) {
        this.bag.push(item);
        this.sim.bus.emit('itemPicked', {x, y, tier: item.tier});
        this.notify(lootItemName(item), LOOT_TIER_COLOR[item.tier]);
        if (item.tier !== 'cursed') {
            for (const h of this.allHeroes()) { const key = LOOT_GEAR_SLOTS.find(k => !h.gear?.[k] || h.gear[k].tier === 'common'); if (key) { this.equip(h, item, true, key); break; } }
        }
        this.rev++;
    }
    /** Вдягнути предмет із сумки. Прокляте можна зняти лише після очищення в коваля. */
    /** Слот для речі: явно заданий, інакше порожній → сірий → найслабший; слот із проклятою річчю зайнятий. */
    pickSlot(u, key = null) {
        const free = k => !u.gear?.[k]?.curse;
        if (key) return LOOT_GEAR_SLOTS.includes(key) && free(key) ? key : null;
        const keys = LOOT_GEAR_SLOTS.filter(free);
        return keys.find(k => !u.gear?.[k]) ?? keys.find(k => u.gear[k].tier === 'common') ?? keys.sort((a, b) => lootItemScore(u.gear[a]) - lootItemScore(u.gear[b]))[0] ?? null;
    }
    equip(u, item, auto = false, key = null) {
        if (!lootCompatible(u, item)) return false;
        const slot = this.pickSlot(u, key); if (!slot) return false;
        const old = u.gear?.[slot];
        const i = this.bag.indexOf(item); if (i < 0) return false;
        this.bag.splice(i, 1);
        u.gear ??= {}; u.gear[slot] = item;
        if (old && old.tier !== 'common') this.bag.push(old);
        this.gearChanged();
        if (!auto) this.sim.bus.emit('itemEquipped', {x: u.x, y: u.y, tier: item.tier});
        this.rev++; return true;
    }
    /** Зняти річ у сумку (перетягування в інвентар). Прокляту — не можна; сіра стартова лишається на коті. */
    unequip(u, item) {
        const slot = Object.keys(u?.gear ?? {}).find(k => u.gear[k] === item);
        if (!slot || item.curse || item.tier === 'common') return false;
        u.gear[slot] = lootMakeItem(this.rng, slot === 's1' ? 'oldcharm' : 'pebble', null, 'common', 1);
        this.bag.push(item);
        this.gearChanged();
        this.rev++; return true;
    }
    // ─── Скрині ───
    updateChests(heroes) {
        const h = this.sim.squad.leader, now = this.sim.time;
        for (const c of this.chests) {
            if (c.opened) continue;
            if (c.sealed || now - c.born < (c.popUntil ?? 0) || h.dead) continue;
            if (Math.hypot(h.x - c.x, h.y - c.y) > 16 || !this.sim.enemies.lineClear(h.x, h.y, c.x, c.y)) continue;
            this.open(c);
            if (this.modal) break;
        }
    }
    open(c) {
        c.opened = true; c.openedAt = this.sim.time;
        const spec = LOOT_CHEST[c.kind], rewards = [];
        const gold = Math.round(this.rng.range(spec.gold[0], spec.gold[1]) * (1 + .1 * (this.squadLevel() - 1)) * (1 + LOOT_ARTIFACTS.purse.gold * this.rank('purse')));
        this.gold += gold; rewards.push({type: 'gold', amount: gold});
        for (let i = 0; i < spec.items; i++) {
            const [cursed, rare, legendary] = spec.tiers, item = this.randomItem(this.rollItemTier(cursed, rare, legendary));
            this.take(item, c.x, c.y); rewards.push({type: 'item', item});
        }
        // Скриня у скрині: маленька скриня вистрибує з відкритої.
        const inner = Math.min(.6, LOOT_DROPS.chestInChestBase + LOOT_ARTIFACTS.chestin.chance * this.rank('chestin'));
        if (c.kind !== 'boss' && this.rng.next() < inner) {
            const ang = this.rng.range(0, Math.PI * 2), x = c.x + Math.cos(ang) * 26, y = c.y + Math.sin(ang) * 20;
            const kind = c.kind === 'wood' ? 'wood' : 'elite';
            if (!solidContact(this.sim.arena.solids, x, y, 7)) { this.addChest(kind, x, y, {from: {x: c.x, y: c.y}, popUntil: .7, inner: true}); rewards.push({type: 'chestin'}); }
        }
        this.reveals.push({kind: c.kind, rewards});
        this.sim.bus.emit('chestOpened', {x: c.x, y: c.y, kind: c.kind});
        this.rev++;
    }
    // ─── Руїни храму ───
    updateRuins(dt, heroes) {
        const r = this.ruins; if (!r || r.solved) return;
        const q = this.sim.squad, standers = [q.leader, ...q.aliveUnits()].filter(u => !u.dead && u.hp > 0 && u.mode !== 'down');
        for (const p of r.plates) {
            p.on = standers.some(u => Math.hypot(u.x - p.x, u.y - p.y) < LOOT_RUINS.platformR);
            p.fill = clamp(p.fill + (p.on ? dt / LOOT_RUINS.fill : -LOOT_RUINS.decay * dt), 0, 1);
            if (p.fill >= 1 && !p.full) { p.full = true; this.sim.bus.emit('ruinsPlate', {x: p.x, y: p.y}); }
            if (p.fill < 1) p.full = false;
        }
        if (r.plates.every(p => p.fill >= 1)) {
            r.solved = true;
            this.addChest('ruins', r.x, r.y + 18, {from: {x: r.door.x, y: r.door.y}, popUntil: .9});
            this.sim.bus.emit('ruinsSolved', {x: r.x, y: r.y});
            this.notify(LT('ruinsSolved'), '#f2c14e');
        }
    }
    // ─── Коваль і торговець ───
    // Лідер поруч із NPC — підказка «[E]»; крамниця відкривається клавішею E (openShop), а не сама.
    updateShops() {
        const h = this.sim.squad.leader;
        let best = null, bd = Number(LOOT_SHOP.leave);
        for (const n of this.npcs) { const d = Math.hypot(h.x - n.x, h.y - n.y); n.near = !n.used && d < LOOT_SHOP.leave; if (!n.used && d < bd) { bd = d; best = n; } }
        if (this.nearNpc !== best) { this.nearNpc = best; this.rev++; }
    }
    openShop() {
        const n = this.nearNpc;
        if (!n || this.modal || this.reveals.length || this.sim.gameOver) return false;
        if (n.kind === 'witch' || n.kind === 'elf') return this.boons.open(n);
        if (n.kind === 'merchant') this.restock(n);
        this.modal = {kind: n.kind, npc: n}; this.rev++; return true;
    }
    restock(n) {
        if (n.stock && this.sim.time - n.stockAt < LOOT_SHOP.refresh) return;
        n.stockAt = this.sim.time;
        n.stock = [];
        for (let i = 0; i < LOOT_SHOP.offers; i++) { const item = this.randomItem(this.rollItemTier(.08, .35, .05)); n.stock.push({type: 'item', item, price: Math.round(lootItemValue(item) * 2.2)}); }
        n.stock.push({type: 'potion', price: LOOT_SHOP.potion.price});
    }
    pay(price) { if (this.gold < price) return false; this.gold -= price; this.rev++; this.sim.bus.emit('goldSpent', {x: this.sim.squad.leader.x, y: this.sim.squad.leader.y, amount: price}); return true; }
    /** Ціна товару зараз (з урахуванням «Прокляття торгаша»). */
    offerPrice(offer) { return Math.max(1, Math.round(offer.price * this.boons.priceMult())); }
    buy(n, offer) {
        if (!n.stock?.includes(offer) || !this.pay(this.offerPrice(offer))) return false;
        this.boons.onPurchase();
        n.stock.splice(n.stock.indexOf(offer), 1);
        if (offer.type === 'item') this.take(offer.item);
        else if (offer.type === 'potion') { const q = this.sim.squad; for (const u of [q.leader, ...q.aliveUnits()]) if (u === q.leader) q.healLeader(u.maxHp * LOOT_SHOP.potion.heal); else q.healUnit(u, u.maxHp * LOOT_SHOP.potion.heal); }
        this.rev++; return true;
    }
    sell(item) { const i = this.bag.indexOf(item); if (i < 0) return false; this.bag.splice(i, 1); this.gold += lootItemValue(item); this.rev++; return true; }
    upgradeCost(item) { return Math.round(LOOT_SHOP.upgrade.base * (LOOT_TIERS.indexOf(item.tier) + 1) * (item.up + 1) * lootLevelScale(item.level)); }
    cleanseCost(item) { return Math.round(LOOT_SHOP.cleanse.base * lootLevelScale(item.level)); }
    reforgeCost(item) { return Math.round(LOOT_SHOP.reforge.base * (LOOT_TIERS.indexOf(item.tier) + 1)); }
    ownerOf(item) { return this.allHeroes().find(u => Object.values(u.gear ?? {}).includes(item)) ?? null; }
    touch(item) { this.gearChanged(); }
    upgrade(item) { if (item.up >= LOOT_SHOP.upgrade.max || !this.pay(this.upgradeCost(item))) return false; item.up++; this.sim.bus.emit('forge', {x: this.sim.squad.leader.x, y: this.sim.squad.leader.y}); this.touch(item); return true; }
    cleanse(item) { if (!item.curse || !this.pay(this.cleanseCost(item))) return false; item.curse = null; item.cleansed = true; this.sim.bus.emit('forge', {x: this.sim.squad.leader.x, y: this.sim.squad.leader.y}); this.touch(item); return true; }
    reforge(item) {
        if (!this.pay(this.reforgeCost(item))) return false;
        const fresh = lootMakeItem(this.rng, item.base, null, item.tier, item.level);
        item.stats = fresh.stats; if (!lootBase(item.base)?.art && (item.tier === 'rare' || item.tier === 'legendary')) item.passive = fresh.passive;
        this.sim.bus.emit('forge', {x: this.sim.squad.leader.x, y: this.sim.squad.leader.y}); this.touch(item); return true;
    }
    // ─── Плюсики статів за EXP (меню прокачки) ───
    canBuyStat(u, key) { return (u.statPoints?.[key] ?? 0) < STAT_POINT_MAX && this.sim.mastery.xp >= statPointCost(u, key); }
    buyStat(u, key) {
        if (!statPointKeys(u).includes(key) || !this.canBuyStat(u, key)) return false;
        this.sim.mastery.xp -= statPointCost(u, key);
        u.statPoints ??= {}; u.statPoints[key] = (u.statPoints[key] ?? 0) + 1;
        if (this.sim.mastery.xp < this.sim.mastery.cap) this.sim.mastery.fullNotified = false;
        lootRecompute(u, this);
        this.sim.bus.emit('statPoint', {unitId: u.id, key, x: u.x, y: u.y});
        this.rev++; return true;
    }
    // Діалоги блокують симуляцію (як меню прокачки).
    get blocking() { return this.enabled && (!!this.modal || this.reveals.length > 0); }
};
// Назви для UI (усі мови — LOOT_TEXT).
// Назва, значок і опис речі — без категорій; рідкість видно з кольору.
function lootItemName(item) {
    const def = lootBase(item.base);
    return LT(def?.art ? 'art.' + item.base : 'item.' + item.base) + (item.up ? ' +' + item.up : '');
}
function lootItemIcon(item) { return lootBase(item?.base)?.icon ?? '◆'; }
function lootItemDesc(item) { return lootBase(item.base)?.art ? lootArtDesc(item.base, 1) : LT('itemDesc.' + item.base); }
function lootArtName(id) { return LT('art.' + id); }
function lootStatLine(key, v) {
    const n = Number(Math.abs(v).toFixed(1)).toLocaleString(GAME_NUMBER_LOCALE);
    return `${LT('stat.' + key)} ${v < 0 ? '−' : '+'}${n}${LOOT_STAT_PCT[key] ? '%' : ''}`;
}
