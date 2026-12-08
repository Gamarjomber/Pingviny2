// Бафи жриці (priest): стилі АА (Взмах кадилом, Жертва, Засліплення), автокасти світла, підтримка загону, дебаф Злодій.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS, id priest.*), числа без карток — PRIEST_PERKS. Викликається з PerkSystem.
// Стандартна АА — «Лікувальний дотик» (не картка): звичайне лікування жриці з combat-system (50% Атаки + 1% макс. ХП цілі).
// Атака жриці (стат Attack) — сила і лікування, і шкоди її бафів. Не заморожено: панель тюнінгу пише перевизначення прямо сюди.
var PRIEST_PERKS = ({
    // Взмах кадилом: хмара диму на ворогові (або на пораненому союзнику, коли ворогів нема); тік шкоди й лікування.
    censer:{tick:.75, radius:24, heal:.5, maxClouds:4},          // heal — лікування союзника як частка шкоди тіку
    sacrifice:{kick:40},                                          // ціна — n% макс. ХП жриці; та сама кількість іде в шкоду
    blind:{delay:.5, radius:22, again:3},                         // again — не частіше одного оглушення ціль, с
    power:{damage:5, range:2000, width:24},              // Сила світла: промінь 500% Атаки крізь ворогів — на весь екран (2000), удвічі товщий
    paths:{time:4, min:100, max:300, slow:.5, pull:80},           // Пута світла: вир на 4 с, pull — швидкість стягування, од./с
    back:{radius:50, kick:220},                                   // «Назад!»: спалах на прибутті в Deployment
    rescue:{heal:.1},                                             // Божественний порятунок: 10% ХП і назад до лідера
    dire:{hp:.5, cooldown:30, speed:220, range:170, width:14},    // Скрутне становище: хвилі світла крізь ворогів
    retribution:{radius:40, fall:.6, range:320},                  // Відплата: промінь з неба в найміцнішого ворога в межах range
    blessed:{every:12, range:500, radius:40, time:10, attack:15, tick:.5},
    villain:{time:6, damage:1}                                    // Злодій: мітка на 6 с; бонус — 100% Атаки ініціатора, один раз
});
// Джерела шкоди, що НЕ рахуються «здібністю або бафом» для Злодія: звичайна АА, періодична шкода, фізика, сам Злодій.
var PRIEST_VILLAIN_IGNORED = new Set(['melee', 'ranged', 'bleed', 'poison', 'notch', 'fieldCombo', 'domino', 'catalyst', 'villain']);
var PriestPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.clouds = []; this.flashes = []; this.vortices = []; this.waves = []; this.strikes = []; this.lands = [];
        this.marked = new Set; this.rescueReady = new Map;
        this.bus.on('heal', e => this.onHeal(e));
        this.bus.on('damage', e => this.onDamage(e));
    }
    get clock() { return this.enemies.clock; }
    get priests() { return this.perks.units.filter(u => u.classId === 'priest'); }
    st(u) {
        const c = PRIEST_PERKS;
        return u.pf ??= {power:0, paths:perkN(u, 'priest.paths') || 0, retri:perkN(u, 'priest.retribution') || 0, blessed:c.blessed.every,
            direReady:0, eradReady:0, reliefReady:0, prevMode:u.mode};
    }
    fx(key, x, y, angle, size, life = .4, extra = {}) { this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }
    clear() { for (const l of [this.fxList, this.clouds, this.flashes, this.vortices, this.waves, this.strikes, this.lands]) l.length = 0; this.marked.clear(); this.rescueReady.clear(); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    /** Атака жриці (стат Attack) з множниками шкоди кота. */
    attack(u) { return classStats('priest').attack * formationStats(this.squad, u).damage; }
    hit(u, e, amount, kick = 0, source = 'perk') { return this.perks.hit(u, e, amount, kick, source); }
    allies() { return [this.squad.leader, ...this.squad.aliveUnits()].filter(a => a && !a.dead && a.hp > 0 && a.mode !== 'down'); }
    heal(by, a, amount) { if (!(amount > 0)) return; if (a === this.squad.leader) this.squad.healLeader(amount, by); else this.squad.healUnit(a, amount, by); }
    byId(id) { return this.perks.units.find(u => (u.id ?? 'leader') === id) ?? null; }
    emit(u, x, y) { playHeroAttackArt(u, Math.atan2(y - u.y, x - u.x)); this.bus.emit('attack', {kind:'ranged', classId:'priest', x:u.x, y:u.y, tx:x, ty:y, unitId:u.id, color:0xffedb0}); }

    // ─────────── стилі АА ───────────
    basicAttack(u, attack, stats) {
        const style = perkStyle(u);
        if (style === 'touch') return false;                                   // стандарт — лікування з combat-system
        const range = (HERO_CLASSES.priest.offense?.range ?? 115) * stats.range;
        const enemy = this.combat.selectTargets(u, range, 1)[0];
        if (style === 'censer') {
            const wounded = enemy ? null : this.allies().filter(a => a.hp < a.maxHp && Math.hypot(a.x - u.x, a.y - u.y) <= range).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            const at = enemy ?? wounded; if (!at) { u.atkCd = .1; return true; }
            this.censer(u, at.x, at.y);
            this.emit(u, at.x, at.y);
        } else {
            if (!enemy) { u.atkCd = .1; return true; }
            if (style === 'sacrifice') this.sacrifice(u, enemy);
            else if (style === 'blind') this.blindCast(u, enemy);
            this.emit(u, enemy.x, enemy.y);
        }
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    // Взмах кадилом: дим на n с; кожні 0.75 с — k% Атаки ворогам і половина того лікування союзникам у хмарі.
    censer(u, x, y) {
        const c = PRIEST_PERKS.censer, mine = this.clouds.filter(k => k.owner === u);
        if (mine.length >= c.maxClouds) this.clouds.splice(this.clouds.indexOf(mine[0]), 1);
        this.clouds.push({owner:u, x, y, r:c.radius, left:perkN(u, 'priest.style.censer'), max:perkN(u, 'priest.style.censer'), tick:0,
            dmg:this.attack(u) * perkN(u, 'priest.style.censer', undefined, 'k') / 100, seed:this.clouds.length * 7 + Math.floor(this.clock * 13)});
    }
    updateClouds(dt) {
        const c = PRIEST_PERKS.censer;
        for (const k of this.clouds) {
            k.left -= dt; k.tick -= dt; if (k.tick > 0) continue; k.tick += c.tick;
            for (const e of this.near(k.x, k.y, k.r, 16)) this.hit(k.owner, e, k.dmg, 0, 'ranged');
            for (const a of this.allies()) if (Math.hypot(a.x - k.x, a.y - k.y) <= k.r && a.hp < a.maxHp) this.heal(k.owner, a, k.dmg * c.heal);
        }
        this.clouds = this.clouds.filter(k => k.left > 0);
    }
    // Жертва: 100% Атаки + n% макс. ХП жриці, яке вона й платить (ХП не нижче 1; не вистачає — без бонусу).
    sacrifice(u, e) {
        const cost = u.maxHp * perkN(u, 'priest.style.sacrifice') / 100, paid = u.hp > cost + 1 ? cost : 0;
        if (paid > 0) { u.hp -= paid; this.fx('blood', u.x, u.y - 6, 0, 14, .4); }
        this.hit(u, e, this.attack(u) + paid, PRIEST_PERKS.sacrifice.kick, 'ranged');
        this.fx('sacrifice', e.x, e.y - 4, Math.atan2(e.y - u.y, e.x - u.x), 18, .3, {x0:u.x, y0:u.y - 6});
    }
    // Засліплення: за 0.5 с на місці цілі — спалах: n% Атаки й оглушення k с (не частіше раз на 3 с на ціль).
    blindCast(u, e) {
        this.flashes.push({owner:u, x:e.x, y:e.y, t:PRIEST_PERKS.blind.delay});
        this.fx('telegraph', e.x, e.y, 0, PRIEST_PERKS.blind.radius, PRIEST_PERKS.blind.delay);
    }
    updateFlashes(dt) {
        const c = PRIEST_PERKS.blind;
        for (const f of this.flashes) {
            f.t -= dt; if (f.t > 0) continue;
            const u = f.owner, dmg = this.attack(u) * perkN(u, 'priest.style.blind') / 100, stun = perkN(u, 'priest.style.blind', undefined, 'k');
            for (const e of this.near(f.x, f.y, c.radius, 16)) {
                this.hit(u, e, dmg, 0, 'ranged');
                if (!e.dead && this.clock >= (e.blindReady ?? 0)) { e.blindReady = this.clock + c.again; this.perks.stun(e, stun); }
            }
            this.fx('flash', f.x, f.y, 0, c.radius, .35);
        }
        this.flashes = this.flashes.filter(f => f.t > 0);
    }

    // ─────────── лікування: Сила світла, Полегшення ───────────
    onHeal(ev) {
        const u = this.byId(ev.healerId); if (!u || u.classId !== 'priest' || !(ev.amount > 0)) return;
        const s = this.st(u);
        if (perkHas(u, 'priest.power')) {
            s.power += ev.amount;
            if (s.power >= perkN(u, 'priest.power') && this.powerBeam(u)) s.power = 0;
        }
        if (perkHas(u, 'priest.relief') && this.clock >= s.reliefReady) {
            const t = ev.unitId === 'leader' ? this.squad.leader : this.squad.aliveUnits().find(a => a.id === ev.unitId); if (!t) return;
            const cut = perkN(u, 'priest.relief', undefined, 'k') / 100;
            t.skillCd = Math.max(0, (t.skillCd ?? 0) * (1 - cut));
            if (t === this.squad.leader && this.sim.warrior) this.sim.warrior.abilityCooldownLeft = Math.max(0, (this.sim.warrior.abilityCooldownLeft ?? 0) * (1 - cut));
            s.reliefReady = this.clock + perkN(u, 'priest.relief');
            this.fx('relief', t.x, t.y - 10, 0, 14, .6);
        }
    }
    // Сила світла: метр повний — після касту промінь світла до найближчого ворога, 500% Атаки крізь усіх на лінії.
    powerBeam(u) {
        const c = PRIEST_PERKS.power, t = this.near(u.x, u.y, c.range, 1)[0]; if (!t) return false;
        const a = Math.atan2(t.y - u.y, t.x - u.x), dx = Math.cos(a), dy = Math.sin(a), dmg = this.attack(u) * c.damage;
        for (const e of this.near(u.x, u.y, c.range + 16, 128)) {
            const ox = e.x - u.x, oy = e.y - u.y, along = ox * dx + oy * dy;
            if (along >= 0 && along <= c.range && Math.abs(ox * dy - oy * dx) <= c.width / 2 + ENEMY_DEFS[e.defId].radius) this.hit(u, e, dmg, 60, 'perk');
        }
        this.fx('beam', u.x, u.y - 6, a, c.range, .45, {x1:u.x + dx * c.range, y1:u.y + dy * c.range - 6, width:c.width, glow:12});
        return true;
    }

    // ─────────── шкода по ворогах: Викорінення зла, Злодій ───────────
    mark(e) {
        if (!e || e.dead) return;
        e.villain = {until:this.clock + PRIEST_PERKS.villain.time}; this.marked.add(e);
    }
    onDamage(ev) {
        if (ev.kind !== 'enemy' || ev.source === 'villain') return;
        // Викорінення зла: раз на n с шкода жриці від АА чи бафа накладає Злодій.
        const u = ev.classId === 'priest' ? this.byId(ev.attackerId) : null;
        if (u && perkHas(u, 'priest.eradicate')) {
            const s = this.st(u);
            if (this.clock >= s.eradReady) { const e = this.enemies.list.find(x => x.id === ev.enemyId); if (e && !e.dead) { this.mark(e); s.eradReady = this.clock + perkN(u, 'priest.eradicate'); } }
        }
        // Злодій: шкода від здібності або бафа по мітці — +100% Атаки ініціатора, мітка зникає.
        if (!this.marked.size || PRIEST_VILLAIN_IGNORED.has(ev.source) || !ev.classId) return;
        for (const e of this.marked) {
            if (e.id !== ev.enemyId) continue;
            this.marked.delete(e); e.villain = null; if (e.dead) return;
            const by = this.byId(ev.attackerId), atk = classStats(ev.classId).attack * (by ? formationStats(this.squad, by).damage : 1);
            this.enemies.hurt(e, atk * PRIEST_PERKS.villain.damage, e.x, e.y, 0, 'villain', by ? attackOrigin(by) : {id:ev.attackerId, classId:ev.classId, x:e.x, y:e.y});
            this.fx('villainPop', e.x, e.y - 12, 0, 18, .45);
            return;
        }
    }
    updateMarks() { for (const e of this.marked) if (e.dead || !e.villain || this.clock >= e.villain.until) { e.villain = null; this.marked.delete(e); } }

    // ─────────── автокасти ───────────
    // Шляхи світла: вир у найщільнішій купі ворогів на відстані 100–300; уповільнює й стягує до центру (радіус k).
    paths(u) {
        const c = PRIEST_PERKS.paths, list = this.near(u.x, u.y, c.max, 32).filter(e => Math.hypot(e.x - u.x, e.y - u.y) >= c.min); if (!list.length) return false;
        const r = perkN(u, 'priest.paths', undefined, 'k');
        const best = list.reduce((b, e) => { const n = list.filter(o => Math.hypot(o.x - e.x, o.y - e.y) <= r * 2).length; return n > b.n ? {e, n} : b; }, {e:list[0], n:0}).e;
        this.vortices.push({owner:u, x:best.x, y:best.y, r, left:c.time, max:c.time});
        return true;
    }
    updateVortices(dt) {
        const c = PRIEST_PERKS.paths;
        for (const v of this.vortices) {
            v.left -= dt;
            for (const e of this.near(v.x, v.y, v.r + 16, 24)) {
                if (Math.hypot(e.x - v.x, e.y - v.y) > v.r + ENEMY_DEFS[e.defId].radius) continue;
                this.enemies.slow(e, c.slow, .3);
                const d = Math.hypot(v.x - e.x, v.y - e.y), step = Math.min(d, c.pull * dt * (ENEMY_DEFS[e.defId].bossTier ? .3 : 1));
                if (d > 1) { const nx = e.x + (v.x - e.x) * step / d, ny = e.y + (v.y - e.y) * step / d; if (!solidContact(this.sim.arena.solids, nx, ny, ENEMY_DEFS[e.defId].radius)) { e.x = nx; e.y = ny; } }
            }
        }
        this.vortices = this.vortices.filter(v => v.left > 0);
    }
    // «Назад!»: прибула в Deployment — удар посохом: відкидання, оглушення n с і Злодій на всіх у радіусі.
    back(u) {
        const c = PRIEST_PERKS.back, stun = perkN(u, 'priest.back');
        for (const e of this.near(u.x, u.y, c.radius, 24)) {
            const d = Math.hypot(e.x - u.x, e.y - u.y) || 1, k = c.kick * (ENEMY_DEFS[e.defId].knockResist ?? 1) * (ENEMY_DEFS[e.defId].bossTier ? .2 : 1);
            e.kx += (e.x - u.x) / d * k; e.ky += (e.y - u.y) / d * k;
            this.perks.stun(e, stun); this.mark(e);
        }
        this.fx('back', u.x, u.y, 0, c.radius, .5);
    }
    // Скрутне становище: ХП жриці < 50% — по хвилі світла за кожного члена загону з ХП < 50%; крізь ворогів, n% Атаки.
    dire(u) {
        const c = PRIEST_PERKS.dire, count = this.allies().filter(a => a.hp < a.maxHp * c.hp).length; if (!count) return;
        const targets = this.near(u.x, u.y, c.range, count), dmg = this.attack(u) * perkN(u, 'priest.dire') / 100;
        for (let i = 0; i < count; i++) {
            const t = targets[i % Math.max(1, targets.length)], a = t ? Math.atan2(t.y - u.y, t.x - u.x) + (i >= targets.length ? .35 * i : 0) : i * TAU / count;
            this.waves.push({owner:u, x:u.x, y:u.y, a, left:c.range / c.speed, dmg, hit:new Set});
        }
        this.fx('back', u.x, u.y, 0, 26, .35);
    }
    updateWaves(dt) {
        const c = PRIEST_PERKS.dire;
        for (const w of this.waves) {
            w.left -= dt; w.x += Math.cos(w.a) * c.speed * dt; w.y += Math.sin(w.a) * c.speed * dt;
            for (const e of this.near(w.x, w.y, c.width + 16, 16)) if (!w.hit.has(e.id) && Math.hypot(e.x - w.x, e.y - w.y) <= c.width / 2 + ENEMY_DEFS[e.defId].radius) { w.hit.add(e.id); this.hit(w.owner, e, w.dmg, 50, 'perk'); }
        }
        this.waves = this.waves.filter(w => w.left > 0);
    }
    // Відплата: з неба товстий промінь у ворога з найбільшим макс. ХП (в межах range); за fall с — k% Атаки в радіусі 40.
    retribution(u) {
        const c = PRIEST_PERKS.retribution, list = this.near(u.x, u.y, c.range, 32); if (!list.length) return false;
        const t = list.reduce((a, b) => b.maxHp > a.maxHp ? b : a);
        this.strikes.push({owner:u, x:t.x, y:t.y, target:t, t:c.fall, max:c.fall});
        return true;
    }
    updateStrikes(dt) {
        const c = PRIEST_PERKS.retribution;
        for (const s of this.strikes) {
            if (s.target && !s.target.dead) { s.x = s.target.x; s.y = s.target.y; }            // промінь веде ціль, доки падає
            s.t -= dt; if (s.t > 0) continue;
            const dmg = this.attack(s.owner) * perkN(s.owner, 'priest.retribution', undefined, 'k') / 100;
            for (const e of this.near(s.x, s.y, c.radius + 16, 24)) if (Math.hypot(e.x - s.x, e.y - s.y) <= c.radius + ENEMY_DEFS[e.defId].radius) this.hit(s.owner, e, dmg, 90, 'perk');
            this.fx('skybeam', s.x, s.y, 0, c.radius, .5);
        }
        this.strikes = this.strikes.filter(s => s.t > 0);
    }
    // Благословенна земля: раз на 12 с у випадковому місці в радіусі 500 — освітлене коло r 40 на 10 с:
    // союзники в ньому лікуються на n ХП/с і мають +15 Атаки.
    blessed(u) {
        const c = PRIEST_PERKS.blessed, arena = this.sim.arena, rng = this.sim.rng;
        let at = null;
        for (let k = 0; k < 24 && !at; k++) {
            const a = rng.next() * TAU, d = Math.sqrt(rng.next()) * c.range, x = u.x + Math.cos(a) * d, y = u.y + Math.sin(a) * d;
            if (x > c.radius && y > c.radius && x < arena.width - c.radius && y < arena.height - c.radius && !solidContact(arena.solids, x, y, 8)) at = {x, y};
        }
        at ??= {x:u.x, y:u.y};
        this.lands.push({owner:u, x:at.x, y:at.y, r:c.radius, left:c.time, max:c.time, tick:0, hp:perkN(u, 'priest.blessed')});
    }
    updateLands(dt) {
        const c = PRIEST_PERKS.blessed;
        for (const l of this.lands) {
            l.left -= dt; l.tick -= dt; if (l.tick > 0) continue; l.tick += c.tick;
            for (const a of this.allies()) if (Math.hypot(a.x - l.x, a.y - l.y) <= l.r && a.hp < a.maxHp) this.heal(l.owner, a, l.hp * c.tick);
        }
        this.lands = this.lands.filter(l => l.left > 0);
    }
    // Плоска Атака від жриці на кожному коті (Надхнення загону + Благословенна земля) — читає perkMasteryBonus('damage').
    updateAttackBonus() {
        const inspire = this.perks.best('priest.inspire'), c = PRIEST_PERKS.blessed;
        for (const a of this.allies()) {
            const inLand = this.lands.some(l => Math.hypot(a.x - l.x, a.y - l.y) <= l.r);
            a.priestAtk = inspire + (inLand ? c.attack : 0);
        }
    }

    // ─────────── Божественний порятунок ───────────
    /**
     * Кіт у Deployment мав упасти: бере 10% ХП і повертається до лідера (у хвіст ланцюга). КД на кожного кота окремо.
     * Викликає Squad.knockDown до звичайного падіння. @returns {boolean} true — падіння скасовано.
     */
    rescue(unit) {
        if (!unit || unit === this.squad.leader || !['hold', 'travel'].includes(unit.mode)) return false;
        const priest = this.priests.find(p => p !== unit && perkHas(p, 'priest.rescue')); if (!priest) return false;
        if (this.clock < (this.rescueReady.get(unit.id) ?? 0)) return false;
        this.rescueReady.set(unit.id, this.clock + perkN(priest, 'priest.rescue'));
        const q = this.squad, from = {x:unit.x, y:unit.y};
        for (let i = 0; i < q.groups.length; i++) { const g = q.groups[i], k = g.units.indexOf(unit); if (k >= 0) { g.units.splice(k, 1); if (!g.units.length) q.groups.splice(i, 1); break; } }
        q.cutContactLocks?.delete(unit.id);
        unit.groupId = null; unit.mode = 'chain'; unit.hp = Math.max(1, unit.maxHp * PRIEST_PERKS.rescue.heal); unit.reviveGuard = REVIVE_GUARD;
        unit.unsettled = false; unit.recoverPath = null; unit.recovering = false;
        q.chain.push(unit); q.placeChain();
        const i = q.chain.length - 1, pin = {x:q.pinX[i], y:q.pinY[i]};
        if (Number.isFinite(pin.x) && !solidContact(q.world.solids, pin.x, pin.y, q.cfg.unitRadius)) { unit.x = pin.x; unit.y = pin.y; }
        else { const tail = q.chain[i - 1] ?? q.leader; unit.x = tail.x; unit.y = tail.y; }
        q.markRejoined([unit]);
        this.fx('rescue', from.x, from.y, 0, 20, .7); this.fx('rescue', unit.x, unit.y, 0, 20, .7);
        this.bus.emit('unitRevived', {unitId:unit.id, classId:unit.classId, hp:unit.hp, x:unit.x, y:unit.y, by:'priest.rescue'});
        return true;
    }

    // ─────────── щокадрове оновлення ───────────
    update(dt) {
        this.updateMarks(); this.updateClouds(dt); this.updateFlashes(dt); this.updateVortices(dt); this.updateWaves(dt); this.updateStrikes(dt); this.updateLands(dt);
        for (const u of this.priests) {
            const s = this.st(u);
            if (s.prevMode !== 'hold' && u.mode === 'hold' && perkHas(u, 'priest.back')) this.back(u);
            s.prevMode = u.mode;
            if (perkHas(u, 'priest.paths')) { s.paths -= dt; if (s.paths <= 0) s.paths = this.paths(u) ? perkN(u, 'priest.paths') : .5; }
            if (perkHas(u, 'priest.retribution')) { s.retri -= dt; if (s.retri <= 0) s.retri = this.retribution(u) ? perkN(u, 'priest.retribution') : .5; }
            if (perkHas(u, 'priest.blessed')) { s.blessed -= dt; if (s.blessed <= 0) { s.blessed = PRIEST_PERKS.blessed.every; this.blessed(u); } }
            if (perkHas(u, 'priest.dire') && u.hp < u.maxHp * PRIEST_PERKS.dire.hp && this.clock >= s.direReady) { s.direReady = this.clock + PRIEST_PERKS.dire.cooldown; this.dire(u); }
        }
        this.updateAttackBonus();
        for (const f of this.fxList) f.life -= dt;
        this.fxList = this.fxList.filter(f => f.life > 0);
    }
};
