'use strict';
// RC37.95/96 — одна велика локація з кількома аренами пака у випадкових місцях; Хатина відьом (1 з 3 прокльонів) і
// Бажання ельфа (1 з 3 благословень) на весь забіг; NPC зон; тексти всіма мовами.
const fs = require('node:fs'), assert = require('node:assert/strict'), core = require(process.argv[2]);
const {Fn, en, createDarkForestArena, forestSegmentDistance, solidContact, EventBoons, EVENT_BOONS, EVENT_BOON_ZONES, eventBoonDesc, eventBoonName,
    FOREST_LAYOUT, ARENA_PACK, LOOT_TEXT, LANGUAGE_ORDER, LOOT_SHRINE, LOOT_DROPS, unitStats, ENDLESS_ARENA_CYCLE} = core;
const rows = [];
function test(name, fn) { try { rows.push({name, pass: true, ...(fn() ?? {})}); } catch (e) { rows.push({name, pass: false, error: String(e.stack)}); } }
const input = (o = {}) => ({orders: [], targetAngle: null, turnAxis: 0, dash: false, brake: false, ability: false, slowTime: false, highlightDeployed: false, ...o});
const run = (s, sec, o) => { for (let i = 0; i < Math.round(sec * 120); i++) s.update(1 / 120, input(o)); };
function setup(arena = null) {
    arena ??= {width: 2400, height: 2400, solids: [], spawn: {x: 1200, y: 1200, heading: 0}, seed: 7};
    const s = new Fn({...en, tacticalCommand: false}, arena, 123); s.autoSpawn = false;
    const q = s.squad; q.leader.classId = 'knight'; q.leader.id = 'leader';
    for (const c of ['warrior', 'archer', 'priest']) q.addUnit(c);
    s.mastery.enabled = true; s.loot.enable();
    return {s, q, L: s.loot, B: s.loot.boons};
}
/** Узяти дар напряму (як вибір у діалозі біля NPC). */
const take = (B, id) => { const npc = {kind: EVENT_BOONS[id].zone === 'witchesHut' ? 'witch' : 'elf', zoneId: EVENT_BOONS[id].zone, offer: [id], used: false}; assert(B.choose(npc, id), id); return npc; };
const squad = q => [q.leader, ...q.aliveUnits()];

// ───── Одна велика локація ─────
test('Endless has a single location: the big procedural forest', () => {
    assert.deepEqual([...ENDLESS_ARENA_CYCLE], ['forest']);
    const a = createDarkForestArena(11);
    assert.equal(a.width, FOREST_LAYOUT.width); assert.equal(a.height, FOREST_LAYOUT.height);
    assert(a.width * a.height >= 5200 * 3200 * .99, 'huge map');
});
test('300 seeds: pack arenas land in random places, apart, inside the map; start by an edge, boss far away', () => {
    const villages = new Set(), wishes = new Set(), sets = new Set(), diag = Math.hypot(FOREST_LAYOUT.width, FOREST_LAYOUT.height);
    let minGap = Infinity;
    for (let seed = 0; seed < 300; seed++) {
        const a = createDarkForestArena(seed);
        assert.deepEqual(a, createDarkForestArena(seed), 'deterministic');
        assert.equal(a.zones.length, 5); sets.add(a.zones.map(z => z.id).sort().join());
        for (const z of a.zones) { const r = z.rect; assert(z.pack && ARENA_PACK[z.pack], z.id + ' is a pack arena');
            assert(r.x >= 0 && r.y >= 0 && r.x + r.w <= a.width && r.y + r.h <= a.height, `${seed} ${z.id} inside`); }
        for (let i = 0; i < a.zones.length; i++) for (let j = i + 1; j < a.zones.length; j++) { const p = a.zones[i].rect, q = a.zones[j].rect;
            minGap = Math.min(minGap, Math.max(q.x - p.x - p.w, p.x - q.x - q.w, q.y - p.y - p.h, p.y - q.y - q.h)); }
        const v = a.zones[0], t = a.zones.at(-1);
        assert.equal(v.id, 'village'); assert.equal(v.kind, 'friendly'); assert.equal(t.id, 'oldtree'); assert(t.final && t.boss);
        assert(Math.min(v.rect.x, v.rect.y, a.width - v.rect.x - v.rect.w, a.height - v.rect.y - v.rect.h) <= FOREST_LAYOUT.start + 1, `${seed} start near an edge`);
        assert(Math.hypot(v.x - t.x, v.y - t.y) >= diag * FOREST_LAYOUT.boss * .5, `${seed} boss far`);
        // Події — у двох різних випадкових аренах (не старт і не фінал).
        const ev = a.zones.filter(z => z.event); assert.deepEqual(ev.map(z => z.event).sort(), ['elfWish', 'witchesHut']);
        assert(ev.every(z => z !== v && z !== t && z.kind === 'neutral'));
        // Ліс не росте в аренах; усі арени з'єднані дорогами; старт вільний.
        for (const s of a.solids) if (s.type === 'tree') for (const z of a.zones) assert(!(s.x > z.rect.x && s.x < z.rect.x + z.rect.w && s.y > z.rect.y && s.y < z.rect.y + z.rect.h), `${seed} tree in ${z.id}`);
        const reached = new Set(['village']); for (let k = 0; k < a.zones.length; k++) for (const r of a.roads) { if (reached.has(r.from)) reached.add(r.to); if (reached.has(r.to)) reached.add(r.from); }
        assert.equal(reached.size, 5, `${seed} roads`);
        assert(!solidContact(a.solids, a.spawn.x, a.spawn.y, 14), `${seed} spawn free`);
        villages.add(`${Math.round(v.x / 400)},${Math.round(v.y / 400)}`);
        const w = ev.find(z => z.event === 'elfWish'); wishes.add(w.id + `@${Math.round(w.x / 600)},${Math.round(w.y / 600)}`);
    }
    assert(minGap > 150, `arenas keep a forest gap: ${minGap}`);
    assert(villages.size > 20 && wishes.size > 40 && sets.size > 100, 'arenas and positions vary between runs');
    return {minGap: Math.round(minGap), villageCells: villages.size, elfSpots: wishes.size, arenaSets: sets.size};
});

// ───── NPC і вибір ─────
test('Witches Hut and Elf Wish NPCs stand inside their event arenas on free ground', () => {
    for (const seed of [5, 17, 42]) {
        const {s, L} = setup(createDarkForestArena(seed));
        for (const [event, kind] of Object.entries(EVENT_BOON_ZONES)) {
            const z = s.arena.zones.find(z => z.event === event), n = L.npcs.find(n => n.kind === kind);
            assert(n, kind); assert.equal(n.zoneId, z.id); assert.equal(n.event, event);
            assert(n.x > z.rect.x && n.x < z.rect.x + z.rect.w && n.y > z.rect.y && n.y < z.rect.y + z.rect.h, `${kind} in arena`);
            assert(!solidContact(s.arena.solids, n.x, n.y, 10), `${kind} free`);
        }
    }
});
test('near the NPC: [E] offers 3 different gifts of that zone; one pick per zone for the whole run', () => {
    const {s, q, L, B} = setup(createDarkForestArena(5));
    for (const kind of ['witch', 'elf']) {
        const n = L.npcs.find(n => n.kind === kind), h = q.leader;
        h.x = n.x; h.y = n.y + 10; L.updateShops();
        assert.equal(L.nearNpc, n); assert(L.openShop(), 'opens');
        assert.equal(L.modal.kind, 'boon'); assert(L.blocking, 'game paused');
        const opts = L.modal.options; assert.equal(opts.length, 3); assert.equal(new Set(opts).size, 3);
        assert(opts.every(id => EVENT_BOONS[id].zone === n.event));
        // «Піти» — та сама пропозиція при поверненні.
        L.modal = null; assert(L.openShop()); assert.deepEqual(L.modal.options, opts);
        assert(B.choose(n, opts[1])); assert(B.has(opts[1])); assert.equal(L.modal, null);
        assert(!B.choose(n, opts[0]), 'only one gift per zone'); assert(!B.has(opts[0]));
        L.updateShops(); assert.notEqual(L.nearNpc, n, 'used NPC has no [E]'); assert(!L.openShop() || L.modal?.npc !== n);
        L.modal = null;
    }
    assert.equal(B.taken.size, 2);
});
test('every gift of a pool can come up (random 3 of the pool)', () => {
    const seen = new Set();
    for (let seed = 1; seed < 40; seed++) { const {B} = setup({width: 1200, height: 1200, solids: [], spawn: {x: 600, y: 600, heading: 0}, seed}); for (const z of ['witchesHut', 'elfWish']) for (const id of B.rollOffer(z)) seen.add(id); }
    assert.deepEqual([...seen].sort(), Object.keys(EVENT_BOONS).sort());
});

// ───── Прокляття ─────
test('Brittle Blood: −15% max HP for every cat; a kill may heal the squad for 50%', () => {
    const {q, B} = setup();
    const before = squad(q).map(u => u.maxHp);
    take(B, 'frail');
    squad(q).forEach((u, i) => assert(Math.abs(u.maxHp / before[i] - .85) < .015, `${u.classId} ${u.maxHp} vs ${before[i]}`));
    for (const u of squad(q)) u.hp = u.maxHp * .2;
    B.rng = {next: () => 0}; B.onKill();
    for (const u of squad(q)) assert(u.hp >= u.maxHp * .69, 'healed by 50%');
    B.rng = {next: () => .5}; for (const u of squad(q)) u.hp = u.maxHp * .2; B.onKill();
    for (const u of squad(q)) assert(u.hp < u.maxHp * .21, 'no heal on a miss (0.5%)');
});
test('Stillness: moving cats lose 1% max HP per second; standing cats deal +15% and get +20% healing', () => {
    const {s, q, B} = setup();
    take(B, 'still');
    const w = q.aliveUnits()[0], hp0 = w.hp, l0 = q.leader.hp;
    run(s, 3.05, {targetAngle: 0});
    assert(w.hp <= hp0 - w.maxHp * .02 + 1e-6 && w.hp >= hp0 - w.maxHp * .035, `moving follower ${hp0} → ${w.hp}`);
    assert(q.leader.hp < l0, 'moving leader too');
    const u = q.aliveUnits()[1]; u.boonSpeed = 0;
    assert.equal(B.damageMult(u), 1.15); assert.equal(B.healMult(u), 1.2);
    u.hp = 10; q.healUnit(u, 10); assert(Math.abs(u.hp - 22) < 1e-6, 'healing ×1.2 while standing');
    u.boonSpeed = 60; assert.equal(B.damageMult(u), 1); assert.equal(B.healMult(u), 1);
    for (const c of squad(q)) c.hp = 1.5; B.update(1.1); for (const c of squad(q)) assert(c.hp >= 1, 'never lethal');
});
test('Gilded Pact: +250 gold now, enemies spawn with +10% max HP', () => {
    const {s, L, B} = setup();
    const ref = s.enemies.spawn('forestWolf', 300, 300).maxHp, g = L.gold;
    take(B, 'pact');
    assert.equal(L.gold, g + 250);
    const e = s.enemies.spawn('forestWolf', 320, 300);
    assert(Math.abs(e.maxHp - Math.round(ref * 1.1)) <= 1 || e.elite, `${e.maxHp} vs ${ref}`);
});
test('Wild Storm: every 20 s lightning takes 50% of current HP from a random enemy or ally', () => {
    const {s, q, L, B} = setup();
    take(B, 'storm');
    const e = s.enemies.spawn('wildBoar', q.leader.x + 150, q.leader.y); e.dropLeft = 0;
    const hpOf = () => [e.hp, ...squad(q).map(u => u.hp)];
    const h0 = hpOf(); B.stormClock = 19.9; B.update(.05);
    assert.deepEqual(hpOf(), h0, 'not before 20 s');
    B.update(.06);
    const h1 = hpOf(), hit = h1.findIndex((v, i) => Math.abs(v - h0[i] * .5) < 1);
    assert(hit >= 0, `someone lost 50%: ${h0} → ${h1}`);
    assert(L.bolts.some(b => b.big), 'bolt from the sky');
    let foes = 0; B.rng = {i: 0, next() { return (this.i++ % 7) / 7; }};
    for (let i = 0; i < 14; i++) { e.hp = e.maxHp; for (const u of squad(q)) u.hp = u.maxHp; if (B.strike()?.e) foes++; }
    assert(foes > 0 && foes < 14, 'both enemies and allies can be struck');
});
test('Haggler’s Hex: items −40%, every purchase raises all prices by 20%', () => {
    const {L, B} = setup();
    const npc = {kind: 'merchant', x: 0, y: 0, stock: [{type: 'potion', price: 100}, {type: 'potion', price: 50}, {type: 'potion', price: 200}]};
    assert.equal(L.offerPrice(npc.stock[0]), 100);
    take(B, 'haggle');
    assert.equal(L.offerPrice(npc.stock[0]), 60); assert.equal(L.offerPrice(npc.stock[1]), 30);
    L.gold = 1000; assert(L.buy(npc, npc.stock[1])); assert.equal(L.gold, 970);
    assert.equal(L.offerPrice(npc.stock[0]), 72); assert(L.buy(npc, npc.stock[0])); assert.equal(L.gold, 898);
    assert.equal(L.offerPrice(npc.stock[0] ?? {price: 200}), Math.round(200 * .6 * 1.4));
});

// ───── Благословення ─────
test('Elemental Call: +2 altars, and they come back twice as fast', () => {
    const {s, L, B} = setup(createDarkForestArena(9));
    const n = L.shrines.length; assert.equal(n, LOOT_SHRINE.count);
    take(B, 'altars'); assert.equal(L.shrines.length, n + 2);
    const sh = L.shrines[0], h = s.squad.leader; sh.x = h.x; sh.y = h.y; sh.fill = .999; L.updateShrines(.1);
    assert.equal(sh.active, false); assert.equal(sh.cd, LOOT_SHRINE.respawn * .5);
});
test('Warm Welcome: entering an event zone heals the squad for 15% max HP (once per 30 s per zone)', () => {
    const {s, q, B} = setup(createDarkForestArena(3));
    take(B, 'welcome');
    const z = s.arena.zones.find(z => z.event === 'elfWish'), h = q.leader;
    h.x = z.rect.x - 100; h.y = z.y; B.update(.01);
    for (const u of squad(q)) u.hp = u.maxHp * .5;
    h.x = z.x; h.y = z.y; B.update(.01);
    for (const u of squad(q)) assert(Math.abs(u.hp - u.maxHp * .65) < 1, `${u.classId} healed 15%`);
    h.x = z.rect.x - 100; B.update(.01); h.x = z.x; B.update(.01);
    for (const u of squad(q)) assert(Math.abs(u.hp - u.maxHp * .65) < 1, 'no re-heal within 30 s');
});
test('Heavy Purses: gold pouches drop twice as often', () => {
    const {s, L, B} = setup();
    const kills = (n) => { let drops = 0; for (let i = 0; i < n; i++) { const c = L.coins.length; L.onKill({defId: 'koboldKnife', x: 100, y: 100}); if (L.coins.length > c) drops++; } return drops / n; };
    L.rng = new (Object.getPrototypeOf(L.rng).constructor)(77); const base = kills(4000);
    take(B, 'purses');
    L.rng = new (Object.getPrototypeOf(L.rng).constructor)(77); const more = kills(4000);
    assert(Math.abs(base - LOOT_DROPS.goldChance) < .03, `base ${base}`);
    assert(Math.abs(more - LOOT_DROPS.goldChance * 2) < .04, `boon ${more}`);
    return {base, more};
});
test('Keen Eyes: the whole squad gets +15% crit chance and +30% crit damage', () => {
    const {q, B} = setup();
    const before = squad(q).map(u => [unitStats(u).critChance, unitStats(u).critDamage]);
    take(B, 'keen');
    squad(q).forEach((u, i) => { const st = unitStats(u); assert(Math.abs(st.critChance - Math.min(100, before[i][0] + 15)) < 1e-6, u.classId); assert(Math.abs(st.critDamage - (before[i][1] + 30)) < 1e-6, u.classId); });
});
test('Fortune’s Favor: 7 rerolls of level-up cards, outside safe zones too', () => {
    const {s, B} = setup();
    const m = s.mastery; assert(!m.safe); assert(!m.canReroll());
    take(B, 'rerolls'); assert.equal(m.bonusRerolls, 7); assert(m.canReroll());
    m.xp = 1e6; m.open(); const u = m.pending.unit; assert(u);
    for (let i = 0; i < 7; i++) assert(m.reroll(u), `reroll ${i + 1}`);
    assert.equal(m.bonusRerolls, 0); assert(!m.canReroll()); assert(!m.reroll(u));
});
test('Swift Orders: Deploy cooldown −20%', () => {
    const {s, q, B} = setup();
    const u = q.aliveUnits()[0];
    u.deployLock = true; s.update(1 / 120, input()); assert(Math.abs(u.deployCd - 8) < .02, `base ${u.deployCd}`);
    take(B, 'swift'); assert.equal(q.deployCdMult(), .8);
    u.deployLock = true; u.deployCd = 0; s.update(1 / 120, input()); assert(Math.abs(u.deployCd - 6.4) < .02, `boon ${u.deployCd}`);
});

// ───── Тексти ─────
test('every gift, the NPC names and the dialog have all six languages with the same numbers', () => {
    assert.deepEqual([...LANGUAGE_ORDER], ['en', 'ja', 'be', 'pl', 'ru', 'uk']);
    for (const k of ['boonWitch', 'boonElf', 'boonWitchHint', 'boonElfHint', 'boonChoose', 'boonLater', 'boonHeal', ...Object.keys(EVENT_BOONS).flatMap(id => ['boon.' + id, 'boonDesc.' + id])]) {
        const row = LOOT_TEXT[k]; assert(row && row.length === 6, k);
        for (const v of row) assert(typeof v === 'string' && v.length, k);
    }
    for (const id of Object.keys(EVENT_BOONS)) { const d = eventBoonDesc(id); assert(!/\{\d\}/.test(d), `${id}: ${d}`); assert(eventBoonName(id) !== 'boon.' + id); }
    assert.match(eventBoonDesc('keen'), /15.*30/); assert.match(eventBoonDesc('frail'), /15.*0[.,]5.*50/);
    return {sample: eventBoonDesc('still')};
});

fs.writeFileSync(process.argv[3], JSON.stringify(rows, null, 2));
console.log(JSON.stringify(rows.map(r => r.pass ? r.name : {fail: r.name, error: r.error.split('\n').slice(0, 3).join(' | ')}), null, 1));
if (rows.some(x => !x.pass)) process.exitCode = 1;
