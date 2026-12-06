// RC37.95 — дари івент-зон на весь забіг: Хатина відьом (прокляття) і Бажання ельфа (благословення).
// Біля NPC зони — підказка [E]; вибір 1 з 3 випадкових варіантів пулу (діалог ставить гру на паузу, як крамниця).
// Кожна зона дає один вибір за забіг; «Піти» закриває діалог без вибору — можна повернутися пізніше.
// Числа — тут; тексти — LOOT_TEXT (boon.*). Підключення: LootSystem (стати, шкода, лікування, ціни, золото, вівтарі),
// Mastery (реролли), Squad (КД Deployment).
var EVENT_BOONS = Object.freeze({
    // Прокляття Хатини відьом.
    frail:{zone:'witchesHut', hp:-15, chance:.005, heal:.5},        // −15% макс. ХП; вбивство: 0.5% — лікування загону на 50%
    still:{zone:'witchesHut', move:.01, every:1, speed:4, damage:.15, healing:.2}, // рух: −1% макс. ХП/с; стоїш: +15% шкоди, +20% лікування
    pact:{zone:'witchesHut', gold:250, enemyHp:.1},                 // +250 золота; вороги +10% макс. ХП
    storm:{zone:'witchesHut', every:20, share:.5, radius:520},      // раз на 20 с блискавка: випадковий ворог або союзник, 50% поточного ХП
    haggle:{zone:'witchesHut', discount:.4, step:.2},               // предмети −40%; кожна покупка +20% до всіх цін
    // Благословення Бажання ельфа.
    altars:{zone:'elfWish', extra:2, respawn:.5},                   // +2 стихійні вівтарі, повертаються вдвічі швидше
    welcome:{zone:'elfWish', heal:.15, cooldown:30},                // вхід в івент-зону лікує на 15% макс. ХП (та сама зона — раз на 30 с)
    purses:{zone:'elfWish', gold:2},                                // мішечки золота з ворогів — удвічі частіше
    keen:{zone:'elfWish', crit:15, critDamage:30},                  // +15% шансу криту, +30% шкоди криту
    rerolls:{zone:'elfWish', count:7},                              // 7 рероллів карток прокачки будь-де
    swift:{zone:'elfWish', cd:.2}                                   // −20% перезарядки Deployment
});
// Ключ події зони (zone.event; у старих процедурних зонах — zone.id) → NPC.
var EVENT_BOON_ZONES = Object.freeze({witchesHut:'witch', elfWish:'elf'});
var EVENT_BOON_OFFER = 3;
/** Числа для опису дару (підстановки {0}, {1}, {2} у boonDesc.*). */
function eventBoonArgs(id) {
    const b = EVENT_BOONS[id], pct = v => Math.round(v * 1000) / 10;
    return {frail:[-b.hp, pct(b.chance), pct(b.heal)], still:[pct(b.move), pct(b.damage), pct(b.healing)], pact:[b.gold, pct(b.enemyHp)],
        storm:[b.every, pct(b.share)], haggle:[pct(b.discount), pct(b.step)], altars:[b.extra, pct(b.respawn)], welcome:[pct(b.heal)],
        purses:[b.gold], keen:[b.crit, b.critDamage], rerolls:[b.count], swift:[pct(b.cd)]}[id] ?? [];
}
function eventBoonName(id) { return LT('boon.' + id); }
function eventBoonDesc(id) { return LT('boonDesc.' + id, ...eventBoonArgs(id)); }

var EventBoons = class {
    /** @type {Set<string>} */ taken = new Set();
    purchases = 0;
    stormClock = 0;
    zoneId = null;
    /** @type {Map<string, number>} */ healedAt = new Map();
    constructor(loot) {
        this.loot = loot; this.sim = loot.sim;
        this.rng = new SeededRandom(((this.sim.arena?.seed ?? 1) * 2246822519 + 3266489917) >>> 0);
    }
    has(id) { return this.taken.has(id); }
    /** NPC івент-зон: відьма біля казана, ельф посеред галявини. */
    setup(clear) {
        for (const z of this.sim.arena?.zones ?? []) {
            const event = z.event ?? (EVENT_BOON_ZONES[z.id] ? z.id : null), kind = event ? EVENT_BOON_ZONES[event] : null; if (!kind) continue;
            // Арена: NPC на позначці події, якщо є, інакше біля центру.
            const cx = z.eventAt?.x ?? z.x, cy = z.eventAt?.y ?? z.y, ox = kind === 'witch' ? -22 : 0, oy = kind === 'witch' ? 14 : 6;
            let spot = null;
            for (let d = 0; d < 90 && !spot; d += 6) for (let i = 0; i < 12 && !spot; i++) {
                const x = cx + ox + Math.cos(i * Math.PI / 6) * d, y = cy + oy + Math.sin(i * Math.PI / 6) * d;
                if (clear(x, y, 12)) spot = {x: Math.round(x), y: Math.round(y)};
            }
            if (spot) this.loot.npcs.push({kind, zoneId: z.id, event, ...spot, near: false, used: false});
        }
    }
    /** Три випадкові дари пулу зони. */
    rollOffer(zoneId) {
        const pool = Object.keys(EVENT_BOONS).filter(id => EVENT_BOONS[id].zone === zoneId);
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(this.rng.next() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        return pool.slice(0, EVENT_BOON_OFFER);
    }
    /** Відкрити вибір біля NPC (пропозиція зберігається, якщо гравець пішов без вибору). */
    open(npc) {
        if (!npc || npc.used) return false;
        npc.offer ??= this.rollOffer(npc.event ?? npc.zoneId);
        this.loot.modal = {kind: 'boon', npc, options: npc.offer};
        this.loot.rev++;
        return true;
    }
    choose(npc, id) {
        if (!npc || npc.used || !npc.offer?.includes(id) || this.taken.has(id)) return false;
        npc.used = true; this.taken.add(id);
        const L = this.loot, h = this.sim.squad.leader;
        if (id === 'pact') L.gold += EVENT_BOONS.pact.gold;
        if (id === 'altars') for (let i = 0; i < EVENT_BOONS.altars.extra; i++) L.placeShrine();
        if (id === 'rerolls') this.sim.mastery.bonusRerolls = (this.sim.mastery.bonusRerolls ?? 0) + EVENT_BOONS.rerolls.count;
        L.gearChanged();
        if (L.modal?.npc === npc) L.modal = null;
        this.sim.bus.emit('boonTaken', {id, zone: npc.zoneId, event: npc.event ?? npc.zoneId, x: h.x, y: h.y});
        L.notify(eventBoonName(id), EVENT_BOONS[id].zone === 'witchesHut' ? '#c08cf0' : '#9fe3a0');
        L.rev++;
        return true;
    }
    // ─── Модифікатори ───
    /** Додатки до статів кота (lootRecompute): ХП %, шанс і шкода криту. */
    stats(b) {
        if (this.has('frail')) b.hp += EVENT_BOONS.frail.hp;
        if (this.has('keen')) { b.critChance += EVENT_BOONS.keen.crit; b.critDamage += EVENT_BOONS.keen.critDamage; }
    }
    /** Кіт стоїть (для «Нерухомості»): за зміщенням між тіками. */
    standing(u) { return (u.boonSpeed ?? 0) < EVENT_BOONS.still.speed; }
    damageMult(u) { return this.has('still') && this.standing(u) ? 1 + EVENT_BOONS.still.damage : 1; }
    healMult(u) { return this.has('still') && u && this.standing(u) ? 1 + EVENT_BOONS.still.healing : 1; }
    /** Множник ціни товару торговця. */
    priceMult() { const b = EVENT_BOONS.haggle; return this.has('haggle') ? (1 - b.discount) * (1 + b.step * this.purchases) : 1; }
    onPurchase() { if (this.has('haggle')) { this.purchases++; this.loot.rev++; } }
    goldChanceMult() { return this.has('purses') ? EVENT_BOONS.purses.gold : 1; }
    shrineRespawnMult() { return this.has('altars') ? EVENT_BOONS.altars.respawn : 1; }
    deployCdMult() { return this.has('swift') ? 1 - EVENT_BOONS.swift.cd : 1; }
    onSpawn(enemy) {
        if (!this.has('pact') || !enemy || enemy.boonHp) return;
        enemy.boonHp = true; enemy.hp = enemy.maxHp = Math.round(enemy.maxHp * (1 + EVENT_BOONS.pact.enemyHp));
    }
    onKill() {
        if (!this.has('frail') || this.rng.next() >= EVENT_BOONS.frail.chance) return;
        this.healSquad(EVENT_BOONS.frail.heal);
        this.loot.notify(LT('boonHeal'), '#9fe3a0');
    }
    healSquad(share) {
        const q = this.sim.squad;
        for (const u of [q.leader, ...q.aliveUnits()]) if (u === q.leader) q.healLeader(u.maxHp * share); else q.healUnit(u, u.maxHp * share);
    }
    // ─── Тік ───
    update(dt) {
        const q = this.sim.squad, h = q.leader, heroes = this.loot.heroes();
        // Швидкість кожного кота — для «Нерухомості».
        for (const u of heroes) { if (u.boonX !== undefined) u.boonSpeed = Math.hypot(u.x - u.boonX, u.y - u.boonY) / Math.max(dt, 1e-6); u.boonX = u.x; u.boonY = u.y; }
        if (this.has('still')) {
            const C = EVENT_BOONS.still;
            for (const u of heroes) {
                if (this.standing(u)) { u.stillClock = 0; continue; }
                u.stillClock = (u.stillClock ?? 0) + dt;
                if (u.stillClock >= C.every) { u.stillClock -= C.every; u.hp = Math.max(1, u.hp - u.maxHp * C.move); }
            }
        }
        if (this.has('storm')) {
            this.stormClock += dt;
            if (this.stormClock >= EVENT_BOONS.storm.every) { this.stormClock = 0; this.strike(); }
        }
        // Вхід у зону (будь-яку названу; арена — за прямокутником) — лікування «Теплого прийому».
        const inside = z => z.rect ? h.x > z.rect.x && h.x < z.rect.x + z.rect.w && h.y > z.rect.y && h.y < z.rect.y + z.rect.h : Math.hypot(z.x - h.x, z.y - h.y) < z.r;
        const z = (this.sim.arena?.zones ?? []).find(inside) ?? null, id = z?.id ?? null;
        if (id && id !== this.zoneId && this.has('welcome') && (this.healedAt.get(id) ?? -Infinity) + EVENT_BOONS.welcome.cooldown <= this.sim.time) {
            this.healedAt.set(id, this.sim.time); this.healSquad(EVENT_BOONS.welcome.heal);
            this.sim.bus.emit('boonHeal', {x: h.x, y: h.y}); this.loot.notify(LT('boonHeal'), '#9fe3a0');
        }
        this.zoneId = id;
    }
    /** Блискавка «Дикої бурі»: випадкова ціль серед ворогів поблизу загону і котів; 50% поточного ХП. */
    strike() {
        const C = EVENT_BOONS.storm, h = this.sim.squad.leader;
        const foes = this.sim.enemies.list.filter(e => !e.dead && !(e.dropLeft > 0) && Math.hypot(e.x - h.x, e.y - h.y) < C.radius);
        const targets = [...foes.map(e => ({e})), ...this.loot.heroes().map(u => ({u}))];
        if (!targets.length) return null;
        const t = targets[Math.floor(this.rng.next() * targets.length)], who = t.e ?? t.u;
        if (t.e) this.sim.enemies.hurt(t.e, t.e.hp * C.share, t.e.x, t.e.y, 0, 'storm', null);
        else t.u.hp = Math.max(1, t.u.hp * (1 - C.share));
        this.loot.bolts.push({x: who.x, y: who.y, life: .6, max: .6, seed: 7, big: true});
        this.sim.bus.emit('boonStorm', {x: who.x, y: who.y, ally: !!t.u});
        return t;
    }
};
