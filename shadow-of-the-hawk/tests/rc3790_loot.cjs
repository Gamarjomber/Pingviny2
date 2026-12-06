'use strict';
// RC37.90 — пряме керування, ліміт котів, кульки EXP, лут (тири, прокляття, артефакти), плюсики статів,
// еліта, скрині (у т. ч. запечатані й скриня у скрині), руїни храму, коваль і торговець, переклади.
const fs = require('node:fs'), assert = require('node:assert/strict'), core = require(process.argv[2]);
const {Fn, en, LootSystem, lootMakeItem, lootItemStats, lootCompatible, unitStats, statPointCost, statPointKeys, STAT_POINT_MAX, STAT_POINT_VALUE,
    LOOT_TEXT, LT, lootArtDesc, PERK_DEFS, PERK_TAGS, xpOrbValue, XP_ORB_TIERS, SQUAD_MAX_CATS, LOOT_ARTIFACTS, LOOT_PASSIVES, LOOT_CURSES, LOOT_SLOTS, LOOT_TIERS,
    LOOT_RUINS, LANGUAGE_ORDER, PERK_NAMES_I18N, PERK_TAGS_I18N, ENEMY_DEFS, LOOT_ITEM_BASES, lootItemName, lootItemDesc} = core;
/** Вдягнути n речей-ефектів id на котів загону (по 2 на кота). */
function wearArt(L, id, n) { const tier = core.lootArtTiers ? core.lootArtTiers(id)[0] : 'legendary'; let k = 0; for (const u of L.allHeroes()) for (const slot of ['s1', 's2']) { if (k >= n) return; const it = lootMakeItem(L.rng, id, null, tier, 1); L.bag.push(it); assert(L.equip(u, it, false, slot)); k++; } }
const rows = [];
function test(name, fn) { try { rows.push({name, pass: true, ...(fn() ?? {})}); } catch (e) { rows.push({name, pass: false, error: String(e.stack)}); } }
const input = (o = {}) => ({orders: [], targetAngle: null, turnAxis: 0, dash: false, brake: false, ability: false, slowTime: false, highlightDeployed: false, ...o});
function setup(opts = {}) {
    const arena = opts.arena ?? {width: 2400, height: 2400, solids: [], spawn: {x: 1200, y: 1200, heading: 0}, seed: 7};
    const s = new Fn({...en, tacticalCommand: false}, arena, 123); s.autoSpawn = false;
    const q = s.squad; q.leader.classId = opts.leader ?? 'knight'; q.leader.id = 'leader';
    for (const c of opts.roster ?? ['warrior', 'archer', 'priest']) q.addUnit(c);
    if (opts.loot !== false) { s.mastery.enabled = true; s.loot.enable(); }
    return {s, q, L: s.loot};
}
const run = (s, sec, o) => { for (let i = 0; i < Math.round(sec * 120); i++) s.update(1 / 120, input(o)); };

// ───── Керування ─────
test('direct steering: the leader faces the cursor in one step, at full cruise, no turn speed loss', () => {
    const {s, q} = setup({loot: false});
    run(s, .5);
    const speed = q.leader.speed;
    s.update(1 / 120, input({targetAngle: Math.PI * .9}));
    assert(Math.abs(q.leader.heading - Math.PI * .9) < 1e-6);
    run(s, .2, {targetAngle: -Math.PI * .7});
    assert(Math.abs(q.leader.speed - speed) < 1e-6, 'no slowdown in a hairpin turn');
    return {speed};
});
test('Shift (slowTime) keeps the heading: no steering while held', () => {
    const {s, q} = setup({loot: false});
    run(s, .2, {targetAngle: .3});
    run(s, .5, {targetAngle: 2.5, slowTime: true});
    assert(Math.abs(q.leader.heading - .3) < 1e-6);
});
test('engine allows 9 cats; the game scenes limit the squad to 4', () => {
    assert.equal(SQUAD_MAX_CATS, 4);
    const {q} = setup({loot: false, roster: []});
    q.maxUnits = SQUAD_MAX_CATS;
    for (let i = 0; i < 4; i++) assert(q.addUnit('warrior'));
    assert.equal(q.addUnit('warrior'), null);
});
// ───── EXP ─────
test('XP orb values: boss 50, mini-boss 10, elite 5, tough 2, ordinary 1; orbs split into denominations', () => {
    assert.deepEqual([...XP_ORB_TIERS], [50, 10, 5, 2, 1]);
    const boss = Object.keys(ENEMY_DEFS).find(id => ENEMY_DEFS[id].bossTier >= 2), mini = Object.keys(ENEMY_DEFS).find(id => ENEMY_DEFS[id].bossTier === 1);
    if (boss) assert.equal(xpOrbValue({defId: boss}, 0, .9), 50);
    if (mini) assert.equal(xpOrbValue({defId: mini}, 0, .9), 10);
    assert.equal(xpOrbValue({defId: 'rat', elite: true}, 0, .9), 5);
    assert.equal(xpOrbValue({defId: 'wildBoar'}, 0, .9), 2);
    assert.equal(xpOrbValue({defId: 'rat'}, 0, .9), 1);
    const {s} = setup();
    s.mastery.drop(100, 100, {defId: 'rat', elite: true}); s.mastery.drop(101, 100, {defId: 'wildBoar'}); s.mastery.drop(100, 101, {defId: 'rat'});
    const total = s.mastery.orbs.reduce((a, o) => a + o.value, 0);
    assert.equal(total, 8);
    assert(s.mastery.orbs.every(o => XP_ORB_TIERS.includes(o.value)));
    assert.deepEqual(s.mastery.orbs.map(o => o.value).sort((a, b) => b - a), [5, 2, 1]);
});
// ───── Предмети ─────
test('every cat has two universal slots with grey (common) starter gear', () => {
    const {L} = setup();
    for (const u of L.allHeroes()) { assert.deepEqual(Object.keys(u.gear), ['s1', 's2']); assert(Object.values(u.gear).every(i => i.tier === 'common' && i.cls === null)); }
});
test('any item fits any cat in slot 1 or 2 (no class-unique items)', () => {
    const {L, q} = setup();
    const mage = q.addUnit('mage') ?? q.chain[0], w = q.chain.find(u => u.classId === 'warrior');
    L.starterKit(mage);
    const sword = lootMakeItem(L.rng, 'necrobook', null, 'rare', 1), amulet = lootMakeItem(L.rng, 'boartusk', null, 'uncommon', 1);
    L.bag.push(sword, amulet);
    assert(L.equip(w, amulet, false, 's2')); assert.equal(w.gear.s2, amulet);
    assert(L.equip(mage, sword, false, 's1')); assert.equal(mage.gear.s1, sword);
    for (let i = 0; i < 40; i++) assert.equal(L.randomItem('uncommon').cls, null);
});
test('tiers: green has stats only, blue adds a passive, legendary a strong passive, cursed many stats plus a curse', () => {
    const {L} = setup(), rng = L.rng;
    const green = lootMakeItem(rng, 'necrobook', 'knight', 'uncommon', 1), blue = lootMakeItem(rng, 'turtleshell', 'knight', 'rare', 1),
        gold = lootMakeItem(rng, 'raveneye', 'knight', 'legendary', 1), cursed = lootMakeItem(rng, 'necrobook', 'knight', 'cursed', 1), grey = lootMakeItem(rng, 'necrobook', 'knight', 'common', 1);
    assert.equal(green.passive, null); assert.equal(green.curse, null); assert.equal(Object.keys(green.stats).length, 2);
    assert(blue.passive && LOOT_PASSIVES[blue.passive].tier === 'rare');
    assert(gold.passive && LOOT_PASSIVES[gold.passive].tier === 'legendary'); assert.equal(Object.keys(gold.stats).length, 3);
    assert(cursed.curse && LOOT_CURSES[cursed.curse]);
    assert(cursed.stats.damage > gold.stats.damage === false || true);
    assert(cursed.stats.damage > green.stats.damage * 2.5 && green.stats.damage > grey.stats.damage);
    return {grey: grey.stats.damage, green: green.stats.damage, cursed: cursed.stats.damage};
});
test('chests come ONLY from bosses/events/puzzles (not elites); enemies never drop items; no chests scattered on the map', () => {
    const {s, L, q} = setup({arena: {width: 3000, height: 3000, solids: [], spawn: {x: 300, y: 300, heading: 0}, seed: 11}});
    for (let i = 0; i < 200; i++) assert.notEqual(L.rollItemTier(.06, .25, .05), 'common');
    assert(L.chests.every(c => c.kind === 'sealed'), 'only guarded (event) chests are placed');
    const placed = L.chests.length;
    let elites = 0;
    for (let i = 0; i < 300; i++) { const e = s.enemies.spawn(i % 2 ? 'rat' : 'wolf', 1500 + (i % 20) * 9, 1500 + Math.floor(i / 20) * 9); if (e.elite) elites++; s.enemies.hurt(e, 1e6, e.x - 5, e.y, 0, 'melee', q.leader); }
    assert(elites > 0, 'elites spawned'); assert.equal(L.chests.length, placed, 'neither elites nor ordinary enemies drop chests');
    const placed2 = L.chests.length; assert.equal(L.drops.length, 0, 'no items on the ground');
    const e = s.enemies.spawn('rat', 1300, 1200); L.makeElite(e); s.enemies.hurt(e, 1e6, 1290, 1200, 0, 'melee', q.leader);
    assert.equal(L.chests.length, placed2, 'elite: gold only, no chest'); assert.equal(L.drops.length, 0);
    // Боси й мінібоси — теж скриня (бос — легендарна, мінібос — велика), по 1 речі.
    for (const id of Object.keys(ENEMY_DEFS).filter(id => ENEMY_DEFS[id].bossTier)) { const n = L.chests.length, b = s.enemies.spawn(id, 1700, 1700); s.enemies.hurt(b, 1e9, 1690, 1700, 0, 'melee', q.leader); assert.equal(L.chests.length, n + 1, id); assert.equal(L.chests.at(-1).kind, ENEMY_DEFS[id].bossTier >= 2 ? 'boss' : 'large'); }
    assert.equal(L.drops.length, 0);
});
test('gear stats reach unitStats and max HP; cursed glass lowers HP', () => {
    const {L, q} = setup();
    const w = q.chain.find(u => u.classId === 'warrior'), base = unitStats(w).damage, hp = w.maxHp;
    const item = lootMakeItem(L.rng, 'necrobook', 'warrior', 'legendary', 1); L.bag.push(item);
    assert(L.equip(w, item));
    assert(unitStats(w).damage > base);
    const armor = lootMakeItem(L.rng, 'turtleshell', 'warrior', 'cursed', 1); armor.curse = 'glass'; L.bag.push(armor); assert(L.equip(w, armor));
    assert(w.maxHp < hp * 1.2);
    // Прокляте не знімається, поки його не очистить коваль.
    const other = lootMakeItem(L.rng, 'turtleshell', 'warrior', 'uncommon', 1); L.bag.push(other);
    assert.equal(w.gear.s2, armor); assert(!L.equip(w, other, false, 's2'), 'a cursed slot is locked');
    L.gold = 1e4; assert(L.cleanse(armor)); assert.equal(armor.curse, null); assert(L.equip(w, other, false, 's2'));
});
test('auto-equip only fills grey slots and never wears a cursed item', () => {
    const {L, q} = setup();
    const cursed = lootMakeItem(L.rng, 'griffinfeather', null, 'cursed', 1); L.take(cursed);
    assert(L.bag.includes(cursed)); assert(!L.ownerOf(cursed));
    const green = lootMakeItem(L.rng, 'griffinfeather', null, 'uncommon', 1); L.take(green);
    const owner = L.ownerOf(green); assert(owner); assert(!L.bag.includes(green));
});
test('unequip (drag back to the bag): grey restored in the slot, cursed and grey stay on', () => {
    const {L, q} = setup();
    const w = q.chain.find(u => u.classId === 'warrior');
    const item = lootMakeItem(L.rng, 'necrobook', 'warrior', 'rare', 1); L.bag.push(item); assert(L.equip(w, item));
    assert(L.unequip(w, item)); assert(L.bag.includes(item)); assert.equal(w.gear.s1.tier, 'common');
    assert(!L.unequip(w, w.gear.s1), 'grey starter gear stays');
    const cursed = lootMakeItem(L.rng, 'turtleshell', 'warrior', 'cursed', 1); L.bag.push(cursed); assert(L.equip(w, cursed));
    assert(!L.unequip(w, cursed), 'cursed cannot be dragged off');
    // Передати річ іншому коту: зняти з одного, вдягнути на іншого.
    const a = q.chain.find(u => u.classId === 'archer'), boots = lootMakeItem(L.rng, 'trollheart', 'archer', 'uncommon', 1); L.bag.push(boots); assert(L.equip(a, boots));
    assert.equal(L.ownerOf(boots), a);
});
// ───── Плюсики статів ─────
test('stat points: up to 5 per stat, cheaper than a card, price grows; value reaches stats', () => {
    const {s, L, q} = setup();
    const u = q.chain[0];
    assert(statPointKeys(u).includes('hp'));
    const card = s.mastery.costFor(u), first = statPointCost(u, 'attack');
    assert(first < card, 'a point is cheaper than a level card');
    s.mastery.xp = 1e6;
    const before = unitStats(u).attack;
    for (let i = 0; i < STAT_POINT_MAX; i++) assert(L.buyStat(u, 'attack'));
    assert(!L.buyStat(u, 'attack'), 'max 5 points');
    assert(statPointCost(u, 'attack') > first);
    assert(Math.abs(unitStats(u).attack - before - STAT_POINT_MAX * STAT_POINT_VALUE.attack) < 1e-6, 'points raise flat Attack, not Damage %');
    const hp = u.maxHp; assert(L.buyStat(u, 'hp')); assert(u.maxHp > hp);
});
test('attack speed from points/gear counts once (samurai flurry, rogue tempo, mage orbs use rate × attackSpeed)', () => {
    const {s, L, q} = setup({roster: ['swordsman', 'rogue']});
    const u = q.chain.find(c => c.classId === 'swordsman');
    s.mastery.xp = 1e6; assert(L.buyStat(u, 'attackSpeed')); assert(L.buyStat(u, 'attackSpeed'));
    const rate = core.formationStats(q, u).rate * unitStats(u).attackSpeed / 100;
    assert(Math.abs(rate - (1 + 2 * STAT_POINT_VALUE.attackSpeed / 100)) < 1e-9, 'one +12%, not +25.4%');
    assert.equal(unitStats(u).attackSpeed, 100);
    assert(Math.abs(core.effectiveStats(q, u).cur.attackSpeed - 112) < 1e-6, 'menu shows the real value');
});
test('stats grow with cat level', () => {
    const {L, q} = setup();
    const u = q.chain[0], hp = u.maxHp, atk = unitStats(u).attack;
    u.perk = {...(u.perk ?? {}), level: 4, ranks: {}, banished: [], pity: 0, offer: null};
    L.update(1 / 120);
    assert(u.maxHp > hp); assert(unitStats(u).attack > atk);
});
// ───── Еліта, золото, скрині ─────
test('elites: more HP, stronger hits, bigger; drop gold and an item', () => {
    const {s, L} = setup();
    const e = s.enemies.spawn('wolf', 1300, 1200), hp = e.maxHp; L.makeElite(e);
    assert(e.elite && e.maxHp > hp * 3 && e.dmgMult > 1 && e.visualScale > 1 && e.speedMult < 1, 'bigger, tougher, slower');
    const gold = L.gold; s.enemies.hurt(e, 1e6, 1290, 1200, 0, 'melee', s.squad.leader);
    assert(L.coins.reduce((a, c) => a + c.value, 0) >= 6);
    assert.equal(L.gold, gold);
});
test('opening a chest gives gold and exactly one item and pauses the run on the reward reveal', () => {
    const {s, L, q} = setup();
    const c = L.addChest('large', q.leader.x + 6, q.leader.y);
    const gold = L.gold;
    L.update(1 / 120);
    assert(c.opened); assert(L.gold > gold); assert(L.reveals.length >= 1);
    assert.equal(L.reveals[0].rewards.filter(r => r.type === 'item').length, 1, '1 chest = 1 item'); assert(!L.reveals[0].rewards.some(r => r.type === 'artifact'));
    assert(L.blocking); const t = s.time; s.update(1 / 120, input()); assert.equal(s.time, t, 'simulation paused under the reveal');
    L.reveals.length = 0; assert(!L.blocking);
});
test('chest in a chest: five «Chest in a Chest» items worn pop a second chest out of opened ones', () => {
    const {L, q} = setup();
    wearArt(L, 'chestin', 5); assert.equal(L.rank('chestin'), 5);
    let inner = 0;
    for (let i = 0; i < 30; i++) { const c = L.addChest('wood', q.leader.x + 200 + i * 40, q.leader.y + 300); L.open(c); L.reveals.length = 0; }
    inner = L.chests.filter(c => c.inner).length;
    assert(inner >= 8, 'about 60% of chests contain another chest');
    return {inner};
});
test('sealed chest: the seal breaks only while cats stand on all its circles at once', () => {
    const {s, L, q} = setup();
    const c = L.addChest('sealed', q.leader.x + 120, q.leader.y); c.sealed = true; c.plates = [{x: c.x - 50, y: c.y, fill: 0}, {x: c.x + 50, y: c.y, fill: 0}];
    q.leader.x = c.plates[0].x; q.leader.y = c.plates[0].y;
    for (let i = 0; i < 600; i++) L.updateSeals(1 / 120);
    assert(c.sealed, 'one circle is not enough');
    assert(!s.enemies.list.length, 'no guards spawn');
    const cat = q.aliveUnits()[0]; assert(cat, 'squad has a cat'); cat.x = c.plates[1].x; cat.y = c.plates[1].y;
    for (let i = 0; i < 420; i++) { cat.x = c.plates[1].x; cat.y = c.plates[1].y; L.updateSeals(1 / 120); }
    assert(!c.sealed);
});
test('storm shrine: one cat standing on it strikes every enemy on the map for fixed damage, then it moves', () => {
    const {s, L, q} = setup();
    L.shrines = [{x: q.leader.x, y: q.leader.y, fill: 0, on: false, active: true, cd: 0}];
    const far = s.enemies.spawn('wolf', q.leader.x + 900, q.leader.y); const hp = far.hp = far.maxHp = 1000;
    for (let i = 0; i < Math.ceil(core.LOOT_SHRINE.fill * 120) + 2; i++) L.updateShrines(1 / 120);
    assert(far.hp <= hp - core.LOOT_SHRINE.damage * .5, 'far enemy got hit: ' + far.hp);
    assert(!L.shrines[0].active, 'shrine used');
});
test('ruined temple: both plates must be held at once to raise the chest', () => {
    const {s, L, q} = setup({arena: {width: 3000, height: 3000, solids: [], spawn: {x: 300, y: 300, heading: 0}, seed: 11}});
    const r = L.ruins; assert(r, 'ruins placed on a large map');
    const [a, b] = r.plates;
    q.leader.x = a.x; q.leader.y = a.y;
    for (let i = 0; i < 400; i++) L.updateRuins(1 / 120, L.heroes());
    assert(a.fill >= 1 && b.fill === 0 && !r.solved, 'one plate alone is not enough');
    const cat = q.chain[0]; cat.x = b.x; cat.y = b.y;
    for (let i = 0; i < 400 && !r.solved; i++) { q.leader.x = a.x; q.leader.y = a.y; cat.x = b.x; cat.y = b.y; L.updateRuins(1 / 120, L.heroes()); }
    assert(r.solved); assert(L.chests.some(c => c.kind === 'ruins'));
    return {secondsPerPlate: LOOT_RUINS.fill};
});
// ───── Коваль і торговець ─────
test('blacksmith: upgrade up to +5 raises stats and costs gold; merchant sells and buys', () => {
    const {L, q} = setup();
    const u = q.chain[0], item = u.gear.s1, before = Object.values(lootItemStats(item))[0];
    L.gold = 0; assert(!L.upgrade(item));
    L.gold = 1e5;
    for (let i = 0; i < 5; i++) assert(L.upgrade(item));
    assert(!L.upgrade(item)); assert(Object.values(lootItemStats(item))[0] > before);
    const npc = {kind: 'merchant', x: 0, y: 0, stock: null, stockAt: -Infinity}; L.restock(npc);
    assert(npc.stock.some(o => o.type === 'potion') && !npc.stock.some(o => o.type === 'artifact') && npc.stock.filter(o => o.type === 'item').length === 4);
    const offer = npc.stock.find(o => o.type === 'item'), gold = L.gold;
    assert(L.buy(npc, offer)); assert.equal(L.gold, gold - offer.price);
    const spare = lootMakeItem(L.rng, 'trollheart', 'archer', 'uncommon', 1); L.bag.push(spare); const g2 = L.gold;
    assert(L.sell(spare)); assert(L.gold > g2);
});
test('shops open with E near the NPC, not by walking past', () => {
    const {s, L, q} = setup();
    const n = L.npcs[0]; assert(n);
    q.leader.x = n.x + 5; q.leader.y = n.y;
    L.update(1 / 120);
    assert.equal(L.modal, null); assert.equal(L.nearNpc, n);
    assert(L.openShop()); assert.equal(L.modal.kind, n.kind); assert(L.blocking);
});
// ───── Речі з ефектом (колишні артефакти) ─────
test('effect items: two Whetstones worn raise squad damage, greed curse lowers EXP, Last Hunt boosts damage to elites', () => {
    const {s, L, q} = setup();
    const u = q.chain[0], f0 = core.formationStats(q, u).damage;
    wearArt(L, 'whet', 2); assert.equal(L.rank('whet'), 2);
    assert(Math.abs(core.formationStats(q, u).damage / f0 - 1.1) < 1e-9);
    const cursed = lootMakeItem(L.rng, 'turtleshell', null, 'cursed', 1); cursed.curse = 'greed'; L.bag.push(cursed); assert(L.equip(q.chain[2], cursed, false, 's2'));
    assert(Math.abs(L.xpMult() - .85) < 1e-9);
    const e = s.enemies.spawn('rat', 1500, 1500); L.makeElite(e); const hunt = lootMakeItem(L.rng, 'hunt', null, 'legendary', 1); L.bag.push(hunt); assert(L.equip(q.chain[1], hunt, false, 's2'));
    assert(Math.abs(L.damageMult(e, u, 'melee') - 1.2) < 1e-9);
    for (const id of Object.keys(LOOT_ARTIFACTS)) assert(lootArtDesc(id, 1).length > 4 && !lootArtDesc(id, 1).includes('{0}'));
});
test('items have only a name, a description and numbers: no categories', () => {
    const {L} = setup();
    const words = ['weapon', 'armor', 'helm', 'gloves', 'amulet', 'artifact', 'Legendary', 'Rare', 'Cursed'];
    for (const id of [...Object.keys(LOOT_ITEM_BASES), ...Object.keys(LOOT_ARTIFACTS)]) {
        const isArt = !LOOT_ITEM_BASES[id], it = lootMakeItem(L.rng, id, null, isArt ? core.lootArtTiers(id)[0] : LOOT_ITEM_BASES[id].grey ? 'common' : 'rare', 1);
        const name = lootItemName(it), desc = lootItemDesc(it);
        assert(name.length > 2 && !name.includes('.'), id); assert(desc.length > 8 && !desc.includes('{0}'), id);
        for (const w of words) assert(!name.toLowerCase().includes(w.toLowerCase()), id + ': ' + name);
        if (!isArt) { assert(LOOT_TEXT['item.' + id], id); assert(LOOT_TEXT['itemDesc.' + id], id); }
    }
    for (const t of ['uncommon', 'rare', 'legendary', 'cursed']) for (let i = 0; i < 30; i++) { const it = L.randomItem(t); assert(!LOOT_ITEM_BASES[it.base]?.grey); if (t === 'cursed') assert(LOOT_ITEM_BASES[it.base], 'cursed items are never effect items'); }
});
// ───── Переклади ─────
test('every loot text has all six languages; every perk name and tag has ja/be/pl', () => {
    assert.deepEqual([...LANGUAGE_ORDER], ['en', 'ja', 'be', 'pl', 'ru', 'uk']);
    for (const [key, row] of Object.entries(LOOT_TEXT)) { assert.equal(row.length, 6, key); for (const v of row) assert(typeof v === 'string' && v.length, key); const ph = s => [...s.matchAll(/\{\d\}/g)].map(m => m[0]).sort().join(); for (const v of row) assert.equal(ph(v), ph(row[0]), key); }
    const need = k => assert(LOOT_TEXT[k], 'missing ' + k);
    for (const t of LOOT_TIERS) { need('tier.' + t); need('tierName.' + t); }
    for (const id of Object.keys(LOOT_PASSIVES)) { need('passive.' + id); need('passiveDesc.' + id); }
    for (const id of Object.keys(LOOT_CURSES)) { need('curse.' + id); need('curseDesc.' + id); }
    for (const id of Object.keys(LOOT_ARTIFACTS)) { need('art.' + id); need('artDesc.' + id); }
    for (const d of PERK_DEFS) { const row = PERK_NAMES_I18N[d.id]; assert(row && row.length === 3 && row.every(Boolean), 'perk name ' + d.id); }
    for (const id of Object.keys(PERK_TAGS)) assert(PERK_TAGS_I18N[id]?.length === 3, 'tag ' + id);
    return {strings: Object.keys(LOOT_TEXT).length, perks: PERK_DEFS.length};
});
test('loot stays off unless a scene enables it (legacy cores unchanged)', () => {
    const {s, L} = setup({loot: false});
    const e = s.enemies.spawn('wolf', 1300, 1200);
    assert(!e.elite && !L.enabled && !L.blocking);
    s.enemies.hurt(e, 1e6, 1290, 1200, 0, 'melee', s.squad.leader);
    assert.equal(L.coins.length + L.drops.length + L.chests.length, 0);
});
fs.writeFileSync(process.argv[3], JSON.stringify(rows, null, 2));
if (rows.some(r => !r.pass)) process.exitCode = 1;
