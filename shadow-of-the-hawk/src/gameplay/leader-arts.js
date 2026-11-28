// Лідерські здібності (F) для всіх класів, крім лицаря (щит і бафи лицаря — у WarriorSystem).
// Числа — тут; ефекти в бою — LeaderArts (sim.warrior.arts, squad.leaderArts); малювання — rendering/leader-arts-view.js.
var LEADER_ARTS = Object.freeze({
    // Копії мага: лише АА, ті самі бафи, 40% шкоди, 20% ХП, 8 с.
    mage:      {time:8, count:2, damage:.4, hp:.2, spread:26},
    // Воїн: собі +100% дальності, +30% шкоди, +5% криту за кожного кота; загону −30% руху й швидкості атаки.
    warrior:   {time:6, range:2, damage:1.3, critPerUnit:.05, teamSpeed:.7, teamRate:.7},
    // Розбійниця: невидимість, +30% криту всім, −30% швидкості.
    rogue:     {time:5, crit:.3, speed:.7},
    // Жриця: 200% «атаки» лікування за 5 тіків; купол росте; через 1 с після останнього тіку — вибух оверхілом.
    priest:    {attack:40, total:2, ticks:5, tickEvery:1, r0:34, rStep:12, burstDelay:1, burst:1},
    // Мушкетерка: 3 с підготовки, постріл АА у напрямі руху: 100% крит, +100% дальності, +20% шкоди.
    gunner:    {charge:3, range:2, damage:1.2},
    // Мисливець: сигнальна стріла, далі злива з верхнього кута: 10 стріл +1 за кожні 10% бонусу швидкості атаки.
    archer:    {flare:.4, base:10, perRate:.1, window:2.2, flight:.75, radius:18, damage:1.3, nearR:150, nearW:2.2, bossW:3, jitter:70},
    // Самурай: мітки на 9 (+1 за 10% швидкості атаки) ворогів, −50% швидкості, через 4 с — удар 100% атаки зі 100% критом.
    swordsman: {time:4, radius:130, base:9, perRate:.1, slow:.5, size:1.5},
    // Скальд: 5 хвиль одна за одною, сповільнення й +30% вхідної шкоди на 10 с.
    bard:      {waves:5, gap:.45, speed:115, range:140, width:10, slow:.6, slowTime:1.5, vuln:1.3, vulnTime:10}
});
var LEADER_ART_ID = `leaderArt`;
// Шкода з гарантованим критом (ті самі множники, що й у rollDamage).
function critDamage(base, squad) { return base * squad.modifiers.get(`damage`) * damageConfig.critMult * squad.modifiers.get(`critMult`); }
var LeaderArts = class {
    /** @type {any} */ w;
    /** @type {any} */ squad;
    /** @type {any} */ enemies;
    /** @type {any} */ bus;
    /** @type {any} */ rng;
    /** @type {any} поточна здібність */ cur = null;
    /** @type {any[]} */ clones = [];
    /** @type {any[]} */ flights = [];
    /** @type {any[]} */ waves = [];
    /** @type {any[]} */ strikes = [];
    constructor(warrior) {
        this.w = warrior; this.squad = warrior.squad; this.enemies = warrior.enemies; this.bus = warrior.bus; this.rng = warrior.rng;
        this.squad.leaderArts = this;
    }
    get skills() { return this.w.skills; }
    get combat() { return this.w.skills?.combat; }
    get leader() { return this.squad.leader; }
    get active() { return !!this.cur; }
    has(cls) { return !!LEADER_ARTS[cls]; }
    // Бонус швидкості атаки понад базову (для кількості стріл/цілей).
    bonusRate(u) { return Math.max(0, formationStats(this.squad, u).rate - 1); }
    aa(u) { return (HERO_CLASSES[u.classId]?.attack?.damage ?? 0) * formationStats(this.squad, u).damage; }
    // ─────────── хуки для інших систем ───────────
    critBonus(u) {
        const a = this.cur; if (!a || !u) return 0;
        if (a.cls === 'rogue') return LEADER_ARTS.rogue.crit;
        if (a.cls === 'warrior' && u === this.leader) return LEADER_ARTS.warrior.critPerUnit * this.squad.aliveUnits().length;
        return 0;
    }
    rateMult(u) { return this.cur?.cls === 'warrior' && u !== this.leader && !u.artClone ? LEADER_ARTS.warrior.teamRate : 1; }
    selfMult(u) { return this.cur?.cls === 'warrior' && u === this.leader ? {range:LEADER_ARTS.warrior.range, damage:LEADER_ARTS.warrior.damage} : {range:1, damage:1}; }
    suppressBasic(u) { const a = this.cur; return !!a && u === this.leader && (a.cls === 'swordsman' || (a.cls === 'gunner' && !a.fired)); }
    get invisible() { return this.cur?.cls === 'rogue'; }
    // ─────────── запуск ───────────
    start(cls) {
        if (!this.skills || this.cur) return false;
        const h = this.leader, d = LEADER_ARTS[cls], k = this.skills;
        if (!d) return false;
        const a = {cls, owner:h, age:0, left:0, credited:false};
        if (cls === 'mage') {
            a.left = d.time + masteryValue(h, 'commandTime');
            this.spawnClones(h, d, a.left);
            k.fx(h, 'inferno', h.x, h.y, 30);
        } else if (cls === 'warrior') {
            a.left = d.time;
            k.fx(h, 'perkRage', h.x, h.y - 14, 12, h.x, h.y, a.left);
            k.fx(h, 'warriorSpin', h.x, h.y, 34);
        } else if (cls === 'rogue') {
            a.left = d.time + masteryValue(h, 'commandTime');
            a.lastSeen = {x:h.x, y:h.y, concealed:true};
            this.squad.concealment = a;
            k.fx(h, 'smoke', h.x, h.y, 34);
        } else if (cls === 'priest') {
            a.left = (d.ticks - 1) * d.tickEvery + d.burstDelay + .4;
            a.tick = 0; a.over = 0; a.r = d.r0; a.burst = false;
            k.fx(h, 'holy', h.x, h.y, 40);
        } else if (cls === 'gunner') {
            a.left = d.charge + .35; a.charge = 0; a.fired = false;
        } else if (cls === 'archer') {
            a.count = d.base + Math.floor(this.bonusRate(h) / d.perRate + 1e-7);
            a.launched = 0; a.next = d.flare; a.side = this.rng.next() < .5 ? -1 : 1;
            a.left = d.flare + d.window + d.flight + .1;
            k.fx(h, 'shot', h.x, h.y, 8, h.x, h.y - 90, .4);
        } else if (cls === 'swordsman') {
            const list = k.targets(h.x, h.y, d.radius, 64).filter(e => !e.dead);
            if (!list.length) return false;
            // Випадкові цілі в радіусі (детерміновано від rng симуляції).
            for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(this.rng.next() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
            a.targets = list.slice(0, d.base + Math.floor(this.bonusRate(h) / d.perRate + 1e-7));
            a.left = d.time;
            for (const e of a.targets) { e.samuraiMarkUntil = this.enemies.clock + d.time; this.enemies.slow(e, d.slow, d.time); }
            k.fx(h, 'samuraiF', h.x, h.y, 40);
        } else if (cls === 'bard') {
            a.emitted = 0; a.next = 0;
            a.left = (d.waves - 1) * d.gap + d.range / d.speed + .1;
            k.fx(h, 'song', h.x, h.y, 60);
        }
        this.cur = a;
        return true;
    }
    // ─────────── кадр ───────────
    update(dt) {
        this.updateClones(dt);
        this.updateFlights(dt);
        this.updateWaves(dt);
        for (const s of this.strikes) s.life -= dt;
        this.strikes = this.strikes.filter(s => s.life > 0);
        const a = this.cur, h = this.leader;
        if (!a) return;
        if (a.owner !== h || h.dead || (h.classId || 'knight') !== a.cls) { this.end(); return; }
        a.age += dt; a.left -= dt;
        const d = LEADER_ARTS[a.cls];
        if (a.cls === 'warrior') this.squad.modifiers.set(LEADER_ART_ID, 'speed', d.teamSpeed);
        if (a.cls === 'rogue') { this.squad.modifiers.set(LEADER_ART_ID, 'speed', d.speed); a.lastSeen = a.lastSeen ?? {x:h.x, y:h.y, concealed:true}; }
        if (a.cls === 'priest') this.updatePriest(a, d, h);
        if (a.cls === 'gunner') this.updateGunner(a, d, h);
        if (a.cls === 'archer') this.updateArcher(a, d, h);
        if (a.cls === 'bard') this.updateBard(a, d, h);
        if (a.cls === 'swordsman' && a.left <= 0) this.samuraiStrike(a, d, h);
        if (a.left <= 0) this.end();
    }
    credit(a, count = 1) {
        if (a.credited || count <= 0) return;
        a.credited = true; this.skills?.lightSustain(a.owner);
        this.bus.emit('abilityUseful', {count, x:a.owner.x, y:a.owner.y, classId:a.cls});
    }
    end() {
        const a = this.cur; if (!a) return;
        this.cur = null;
        this.squad.modifiers.clear(LEADER_ART_ID);
        if (this.squad.concealment === a) this.squad.concealment = null;
        if (a.targets) for (const e of a.targets) e.samuraiMarkUntil = 0;
        this.bus.emit('abilityEnd', {x:a.owner.x, y:a.owner.y, classId:a.cls});
    }
    clear() {
        this.end();
        for (const c of this.clones) heroAttackArt.delete(c);
        this.clones = []; this.flights = []; this.waves = []; this.strikes = [];
    }
    // ─────────── маг: копії ───────────
    spawnClones(h, d, life) {
        for (const c of this.clones) heroAttackArt.delete(c);
        this.clones = [];
        // Корона без звичайної АА — копії стріляють звичайною кулею.
        const perk = h.perk ? {...h.perk, style: h.perk.style === 'corona' ? null : h.perk.style} : null;
        for (let k = 0; k < d.count; k++) {
            const side = k % 2 ? -1 : 1, ring = 1 + Math.floor(k / 2) * .6, ang = h.heading + side * 2.1;
            this.clones.push({id:-(901 + k), classId:'mage', artClone:true, side, ring, x:h.x, y:h.y,
                heading:h.heading, speed:0, hp:h.maxHp * d.hp, maxHp:h.maxHp * d.hp, mode:'clone', perk, mastery:h.mastery, atkCd:.25 * k,
                hairColorId:h.hairColorId, artDamageScale:d.damage, life, duration:life, dead:false});
            this.skills.fx(h, 'perkLevel', this.clones.at(-1).x, this.clones.at(-1).y, 14);
        }
    }
    updateClones(dt) {
        if (!this.clones.length) return;
        const h = this.leader, d = LEADER_ARTS.mage, clock = this.enemies.clock;
        for (const c of this.clones) {
            c.life -= dt;
            if (c.life <= 0 || c.hp <= 0 || h.dead || (h.classId || 'knight') !== 'mage') { c.dead = true; continue; }
            const ang = h.heading + c.side * 2.1, world = this.squad.world;
            let tx = clamp(h.x + Math.cos(ang) * d.spread * c.ring, 6, world.width - 6), ty = clamp(h.y + Math.sin(ang) * d.spread * c.ring, 6, world.height - 6);
            // Не в стіні й не за стіною від лідера: тоді копія тримається біля нього.
            if (solidContact(world.solids, tx, ty, 5) || !this.enemies.lineClear(h.x, h.y, tx, ty)) { tx = h.x; ty = h.y; }
            const f = 1 - Math.exp(-dt / .12), ox = c.x, oy = c.y;
            c.x += (tx - c.x) * f; c.y += (ty - c.y) * f; c.heading = h.heading;
            c.speed = Math.hypot(c.x - ox, c.y - oy) / Math.max(dt, 1e-6);
            const pose = heroAttackArt.get(c);
            if (pose) { pose.remaining -= dt; if (pose.remaining <= 0) heroAttackArt.delete(c); }
            // Лише АА: та сама логіка цілі/кулі/бафів, що й у справжнього мага.
            if (dt > 0) this.combat?.updateUnit(c, dt);
            // Вороги б'ють копію дотиком (самі за нею не женуться).
            this.combat?.nearestEnemies(c.x, c.y, 10, 6).forEach(e => {
                if (c.hp <= 0 || (e.cloneHitReady ?? 0) > clock || !(e.state === 'chase' || e.state === 'lunge')) return;
                if (Math.hypot(e.x - c.x, e.y - c.y) > ENEMY_DEFS[e.defId].radius + 6) return;
                e.cloneHitReady = clock + .8; c.hp -= ENEMY_DEFS[e.defId].contactDamage ?? 6;
            });
        }
        for (const c of this.clones) if (c.dead) { heroAttackArt.delete(c); this.skills?.fx(h, 'smoke', c.x, c.y, 16); }
        this.clones = this.clones.filter(c => !c.dead);
    }
    // ─────────── жриця: лікування й купол ───────────
    updatePriest(a, d, h) {
        while (a.tick < d.ticks && a.age >= a.tick * d.tickEvery) {
            const amount = d.attack * d.total / d.ticks * masteryMultiplier(h, 'healing');
            let healed = 0;
            for (const u of [h, ...this.squad.aliveUnits()]) {
                if (u.dead || u.hp <= 0 || u.mode === 'down') continue;
                const before = u.hp;
                if (u === h) this.squad.healLeader(amount, h); else this.squad.healUnit(u, amount, h);
                const gain = u.hp - before; a.over += Math.max(0, amount - gain);
                if (gain > 0) { healed++; this.skills.fx(h, 'holyPillar', u.x, u.y, 14, u.x, u.y, .6); }
            }
            if (healed) this.credit(a, healed);
            a.tick++; a.r = d.r0 + d.rStep * a.tick;
        }
        if (!a.burst && a.tick >= d.ticks && a.age >= (d.ticks - 1) * d.tickEvery + d.burstDelay) {
            a.burst = true; a.left = Math.min(a.left, .35);
            const dmg = a.over * d.burst;
            this.skills.fx(h, 'holy', h.x, h.y, a.r);
            this.skills.fx(h, 'perkWave', h.x, h.y, a.r);
            if (dmg > 0) {
                let hits = 0;
                for (const e of this.skills.targets(h.x, h.y, a.r, 48)) if ((this.enemies.hurt(e, dmg, h.x, h.y, 120, 'leaderArt', attackOrigin(h)) ?? 0) > 0) hits++;
                if (hits) this.credit(a, hits);
            }
            a.burstDamage = dmg;
        }
    }
    // ─────────── мушкетерка: підготовка й постріл ───────────
    updateGunner(a, d, h) {
        if (a.fired) return;
        a.charge = a.age;
        if (a.charge < d.charge) return;
        a.fired = true; a.left = Math.min(a.left, .35);
        const att = HERO_CLASSES.gunner.attack, st = formationStats(this.squad, h), ang = h.heading, s = att.projectileSpeed ?? 400;
        const p = {x:h.x, y:h.y, vx:Math.cos(ang) * s, vy:Math.sin(ang) * s, damage:critDamage(att.damage * st.damage * d.damage, this.squad), life:att.range * st.range * d.range * 1.4 / s,
            radius:3, pierceLeft:att.pierce ?? 0, color:att.color ?? 0xffffff, visual:att.visual ?? 'bullet', infused:false, sourceUnit:h, sourceClass:'gunner', origin:attackOrigin(h), hit:new Set, dead:false, sustainSpent:false, leaderShot:true};
        this.combat.projectiles.push(p);
        this.combat.perks?.onProjectile(p, h);
        const v = this.w.leaderVisual; if (v?.cls === 'gunner') { v.firedAt = v.age; v.firedAim = ang; }
        h.recoilLeft = .11; h.recoilAim = ang; h.skillPose = .36;
        this.bus.emit('weaponRelease', {classId:'gunner', unitId:h.id, x:h.x, y:h.y, heavy:true});
        this.bus.emit('attack', {kind:'projectile', classId:'gunner', x:h.x, y:h.y, tx:h.x + Math.cos(ang) * 60, ty:h.y + Math.sin(ang) * 60, unitId:h.id, color:att.color ?? 0xffffff});
        this.skills.fx(h, 'perkWave', h.x, h.y, 16);
        this.credit(a);
    }
    // ─────────── мисливець: злива стріл ───────────
    updateArcher(a, d, h) {
        while (a.launched < a.count && a.age >= a.next) {
            this.launchArrow(a, d, h);
            a.launched++; a.next += d.window / Math.max(1, a.count);
        }
    }
    launchArrow(a, d, h) {
        const view = this.squad.commandViewport, reach = view ? Math.hypot(view.w, view.h) / 2 : 260;
        const list = this.skills.targets(h.x, h.y, reach, 64).filter(e => !e.dead);
        let tx, ty, target = null;
        if (list.length) {
            // Рандом, але ближчі до лідера й боси — частіше.
            const weight = e => 1 + (Math.hypot(e.x - h.x, e.y - h.y) <= d.nearR ? d.nearW - 1 : 0) + (ENEMY_DEFS[e.defId]?.bossTier ? d.bossW - 1 : 0);
            let sum = 0; for (const e of list) sum += weight(e);
            let roll = this.rng.next() * sum; target = list[list.length - 1];
            for (const e of list) { roll -= weight(e); if (roll <= 0) { target = e; break; } }
            tx = target.x + (this.rng.next() - .5) * 8; ty = target.y + (this.rng.next() - .5) * 8;
        } else {
            const r = 30 + this.rng.next() * 90, t = this.rng.next() * TAU; tx = h.x + Math.cos(t) * r; ty = h.y + Math.sin(t) * r;
        }
        // Звідки летить: верхній лівий/правий кут екрана, з розкидом.
        const cx = view ? (a.side < 0 ? view.x : view.x + view.w) : h.x + a.side * 220, cy = view ? view.y : h.y - 200;
        const sx = cx + (this.rng.next() - .5) * 2 * d.jitter, sy = cy - 20 + (this.rng.next() - .5) * d.jitter;
        this.flights.push({owner:h, a, sx, sy, tx, ty, t:0, dur:d.flight * (.85 + this.rng.next() * .3), dmg:this.aa(h) * d.damage, r:d.radius, target});
    }
    updateFlights(dt) {
        if (!this.flights.length) return;
        const h = this.leader;
        for (const f of this.flights) {
            f.t += dt;
            if (f.t < f.dur) continue;
            f.done = true;
            if (f.owner !== h || h.dead) continue;
            let hits = 0;
            for (const e of this.skills.targets(f.tx, f.ty, f.r, 8)) {
                if ((this.enemies.hurt(e, rollDamage(f.dmg, this.squad, this.rng, h), f.tx, f.ty, 40, 'leaderArt', attackOrigin(h)) ?? 0) > 0) hits++;
                if (!e.dead) { this.skills.innate(h, e); this.combat.perks?.onBasicHit(h, e); }
            }
            this.skills.fx(h, 'arrow', f.sx, f.sy, 8, f.tx, f.ty, .3);
            this.skills.fx(h, 'impact', f.tx, f.ty, f.r * .8, f.tx, f.ty, .35);
            if (hits && f.a) this.credit(f.a, hits);
        }
        this.flights = this.flights.filter(f => !f.done);
    }
    // ─────────── самурай: мітки й одночасний удар ───────────
    samuraiStrike(a, d, h) {
        const att = HERO_CLASSES.swordsman.attack, base = att.damage * formationStats(this.squad, h).damage;
        let hits = 0;
        for (const e of a.targets) {
            e.samuraiMarkUntil = 0;
            if (e.dead) continue;
            if ((this.enemies.hurt(e, critDamage(base, this.squad), e.x - Math.cos(h.heading), e.y - Math.sin(h.heading), 100, 'leaderArt', attackOrigin(h)) ?? 0) > 0) hits++;
            this.strikes.push({x:e.x, y:e.y, angle:this.rng.next() * TAU, size:d.size, life:.45, max:.45});
            this.skills.fx(h, 'crit', e.x, e.y, 10);
        }
        h.skillPose = .35;
        if (hits) this.credit(a, hits);
    }
    // ─────────── скальд: хвилі ───────────
    updateBard(a, d, h) {
        while (a.emitted < d.waves && a.age >= a.next) {
            this.waves.push({owner:h, a, x:h.x, y:h.y, r:4, hit:new Set});
            a.emitted++; a.next += d.gap;
            if (a.emitted === 1) this.skills.fx(h, 'bardBurst', h.x, h.y, 26);
        }
    }
    updateWaves(dt) {
        if (!this.waves.length) return;
        const d = LEADER_ARTS.bard, clock = this.enemies.clock;
        for (const w of this.waves) {
            const prev = w.r; w.r += d.speed * dt;
            if (w.r > d.range) { w.done = true; continue; }
            let hits = 0;
            for (const e of this.skills.targets(w.x, w.y, w.r + d.width, 64)) {
                const dist = Math.hypot(e.x - w.x, e.y - w.y);
                if (w.hit.has(e.id) || dist < prev - d.width - ENEMY_DEFS[e.defId].radius) continue;
                w.hit.add(e.id); hits++;
                this.enemies.slow(e, d.slow, d.slowTime);
                e.leaderVuln = d.vuln; e.leaderVulnUntil = clock + d.vulnTime;
            }
            if (hits && w.a) this.credit(w.a, hits);
        }
        this.waves = this.waves.filter(w => !w.done);
    }
};
