// Бафи паладина (лицаря): стилі АА (Потужний кидок, Удар з усієї сили), удар/відплата, щит і захист загону, відкус.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS, KNIGHT_PERKS). Викликається з PerkSystem (gameplay/perks.js).
var KNIGHT_PERKS = Object.freeze({
    hammer:{range:200, speed:170, radius:4, debuffTime:4},
    smash:{distance:250, time:.45, bossScale:.25, crash:6, kick:160},       // crash — запас до радіусів, щоб зіткнення рахувалось
    forge:{every:5, radius:38, kick:90},
    thorns:{radius:45, kick:60},
    ram:{targetCd:2, dashRadius:10, fRadius:60, fArc:1.2},
    wrath:{radius:200, time:6, damage:.4, tauntRadius:60, tauntTime:.6, tauntEvery:.5, tauntRepeat:.3},
    stance:{speedShare:.1, time:5, cooldown:50},
    bulwark:{every:15, time:7},
    aura:{radius:83, grow:.4, time:3, cooldown:40},
    hope:{cooldown:40},
    protect:{below:.5, time:5, cooldown:8},                        // cooldown — щоб не стрибав щокадру між кількома союзниками
    heavy:{every:6},
    shieldSword:{radius:48, cooldown:30, kick:120},
    quake:{radius:45, kick:40}
});
var KnightPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.smashes = []; this.auras = []; this.waves = [];
        this.bus.on('unitDown', e => this.onAllyFell(e));
        this.bus.on('unitDied', e => this.onAllyFell(e));
        this.bus.on('abilityStart', e => { if ((e.classId || 'knight') === 'knight') this.onPaladinF(); });
    }
    get clock() { return this.enemies.clock; }
    get knights() { return this.perks.units.filter(u => u.classId === 'knight'); }
    st(u) { return u.kp ??= {forge:0, bulwark:KNIGHT_PERKS.bulwark.every, auraReady:0, hopeReady:0, stanceReady:0, heavyReady:0, protectReady:0, swordReady:{}, lowAllies:new Set}; }
    aa(u) { return this.perks.aa(u); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(u, kind, x, y, r, tx = x, ty = y, life = .5) { this.perks.fx(u, kind, x, y, r * meleeReach(u), tx, ty, life); }   // Віщування норн (скальд): більший розмір
    clear() { this.smashes.length = 0; this.auras.length = 0; this.waves.length = 0; }
    // Шкода від здібності паладина (кувальня, терни, удар з усієї сили, щит і меч): ще й «Важка рука».
    abilityHit(u, e, amount, kick = 0) {
        const dealt = this.perks.hit(u, e, amount, kick);
        if (perkHas(u, 'knight.heavy') && !e.dead && this.clock >= this.st(u).heavyReady) { this.st(u).heavyReady = this.clock + KNIGHT_PERKS.heavy.every; this.stun(e, perkN(u, 'knight.heavy'), u); }
        return dealt;
    }
    // Оглушення + «Землетрус»: від оглушеного ворога — ударна хвиля.
    stun(e, t, by = null) {
        if (!e || e.dead) return;
        this.perks.stun(e, t);
        this.fx(by ?? {classId:'knight'}, 'perkStun', e.x, e.y - 6, 10, e.x, e.y, Math.max(.4, t));
        const q = this.perks.with('knight.quake').sort((a, b) => perkRank(b, 'knight.quake') - perkRank(a, 'knight.quake'))[0];
        if (!q) return;
        const dmg = classStats('knight').attack * formationStats(this.squad, q).damage * perkN(q, 'knight.quake') / 100;
        for (const m of this.near(e.x, e.y, KNIGHT_PERKS.quake.radius, 12)) this.perks.hit(q, m, dmg, KNIGHT_PERKS.quake.kick);
        this.waves.push({x:e.x, y:e.y, r:KNIGHT_PERKS.quake.radius, life:.4, max:.4, color:0xc8a060});
    }
    // ─────────── стилі АА ───────────
    basicAttack(u, attack, stats) {
        const s = perkStyle(u);
        if (s === 'hammer') return this.hammerAttack(u, attack, stats);
        if (s === 'smash') return this.smashAttack(u, attack, stats);
        return false;
    }
    hammerAttack(u, attack, stats) {
        const c = KNIGHT_PERKS.hammer, t = this.combat.selectTargets(u, c.range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x); playHeroAttackArt(u, a);
        this.combat.projectiles.push({x:u.x, y:u.y, vx:Math.cos(a) * c.speed, vy:Math.sin(a) * c.speed, damage:rollDamage(this.aa(u) * perkN(u, 'knight.style.hammer') / 100, this.squad, this.sim.rng, u),
            life:c.range / c.speed, radius:c.radius, pierceLeft:Infinity, color:0xd8d0c0, visual:'hammer', sourceUnit:u, sourceClass:'knight', origin:attackOrigin(u), hit:new Set, dead:false, sustainSpent:true, spin:0});
        this.bus.emit('attack', {kind:'projectile', classId:'knight', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xd8d0c0});
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    // Молот: дебаф на вхідну шкоду.
    onHammerHit(u, e) {
        if (e.dead) return;
        e.hammerUntil = this.clock + KNIGHT_PERKS.hammer.debuffTime; e.hammerMult = Math.max((e.hammerUntil > this.clock ? e.hammerMult : 0) ?? 0, perkN(u, 'knight.style.hammer', undefined, 'k') / 100);
        this.onAAHit(u, e);
    }
    smashAttack(u, attack, stats) {
        const t = this.combat.selectTargets(u, attack.range * stats.range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x), c = KNIGHT_PERKS.smash; playHeroAttackArt(u, a);
        const dmg = this.aa(u) * perkN(u, 'knight.style.smash') / 100;
        this.perks.hit(u, t, dmg, 0, 'melee'); this.onAAHit(u, t);
        if (!t.dead) {
            const dist = c.distance * (ENEMY_DEFS[t.defId]?.bossTier ? c.bossScale : 1), v0 = 2 * dist / c.time;
            this.smashes.push({owner:u, enemy:t, dx:Math.cos(a), dy:Math.sin(a), v:v0, decel:v0 / c.time, left:c.time, dmg, hit:new Set([t.id]), trail:[]});
        }
        this.bus.emit('attack', {kind:'melee', classId:'knight', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xffffff});
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    // Відкинутий ворог летить, б'ючи всіх, з ким зіткнувся.
    updateSmashes(dt) {
        const c = KNIGHT_PERKS.smash;
        for (const s of this.smashes) {
            const e = s.enemy; s.left -= dt;
            if (!e || e.dead || s.left <= 0) { s.left = 0; continue; }
            const step = Math.max(0, s.v) * dt; s.v -= s.decel * dt;
            const r = ENEMY_DEFS[e.defId].radius, ox = e.x, oy = e.y;
            e.x += s.dx * step; e.y += s.dy * step; e.kx = 0; e.ky = 0; this.enemies.wallResolve(e, r);
            if (Math.hypot(e.x - ox, e.y - oy) < step * .3) s.left = 0;   // у стіну — зупинка
            s.trail.push({x:e.x, y:e.y}); if (s.trail.length > 8) s.trail.shift();
            for (const m of this.near(e.x, e.y, r + c.crash, 8)) {
                if (s.hit.has(m.id) || m === e) continue;
                s.hit.add(m.id); this.abilityHit(s.owner, m, s.dmg, c.kick);
                this.waves.push({x:m.x, y:m.y, r:12, life:.3, max:.3, color:0xffffff});
            }
        }
        this.smashes = this.smashes.filter(s => s.left > 0);
        this.enemies.rebuildGrid?.();
    }
    // ─────────── влучання АА ───────────
    onAAHit(u, e) {
        if (!perkHas(u, 'knight.forge')) return;
        const k = this.st(u); k.forge++;
        if (k.forge % KNIGHT_PERKS.forge.every) return;
        const r = KNIGHT_PERKS.forge.radius, dmg = this.aa(u) * perkN(u, 'knight.forge') / 100;
        for (const m of this.near(e.x, e.y, r, 12)) this.abilityHit(u, m, dmg, KNIGHT_PERKS.forge.kick);
        this.fx(u, 'perkFracture', e.x, e.y, r, e.x, e.y, .6);
        this.waves.push({x:e.x, y:e.y, r, life:.45, max:.45, color:0xffd27a});
    }
    enemyDamageMult(e) { return (e.hammerUntil ?? 0) > this.clock ? 1 + (e.hammerMult ?? 0) : 1; }
    // ─────────── шкода по загону ───────────
    incoming(u, d, source) {
        if (d <= 0) return d;
        // «Я захищу!»: заблоковано наступну шкоду.
        if (u.protectBlock) { u.protectBlock = false; this.bus.emit('blocked', {x:u.x, y:u.y, amount:d, kind:'absorb'}); return 0; }
        // Щитова стіна: паладин бере частку шкоди будь-кого із загону.
        if (source !== 'shieldwall') for (const k of this.perks.with('knight.wall')) {
            if (k === u || k.mode === 'down') continue;
            const part = d * perkN(k, 'knight.wall') / 100;
            if (k === this.squad.leader ? this.squad.damageLeader(part, NaN, NaN, 'shieldwall') : this.squad.damageUnit(k, part, 'shieldwall')) { d -= part; break; }
        }
        return d;
    }
    afterDamaged(u, dealt) {
        if (u.classId !== 'knight' || !(dealt > 0)) return;
        if (perkHas(u, 'knight.thorns')) for (const e of this.near(u.x, u.y, (KNIGHT_PERKS.thorns.radius) * meleeReach(u), 8)) this.abilityHit(u, e, dealt * perkN(u, 'knight.thorns') / 100, KNIGHT_PERKS.thorns.kick);
        const k = this.st(u);
        if (perkHas(u, 'knight.aura') && this.clock >= k.auraReady) {
            k.auraReady = this.clock + KNIGHT_PERKS.aura.cooldown;
            this.auras.push({owner:u, x:u.x, y:u.y, r:0, age:0, left:KNIGHT_PERKS.aura.time});
        }
    }
    // Аура: росте до 83 (RC37.72: радіус зменшено втричі), виштовхує ворогів за край і гасить ворожі снаряди всередині.
    updateAuras(dt) {
        const c = KNIGHT_PERKS.aura;
        for (const a of this.auras) {
            a.age += dt; a.left -= dt; a.x = a.owner.x; a.y = a.owner.y;
            a.r = c.radius * Math.min(1, a.age / c.grow);
            for (const e of this.enemies.list) {
                if (e.dead) continue;
                const er = ENEMY_DEFS[e.defId].radius, dx = e.x - a.x, dy = e.y - a.y, d = Math.hypot(dx, dy) || 1;
                if (d >= a.r + er) continue;
                e.x = a.x + dx / d * (a.r + er); e.y = a.y + dy / d * (a.r + er); e.kx = 0; e.ky = 0;
                this.enemies.wallResolve(e, er);
                if (e.state === 'windup' || e.state === 'lunge') { e.state = 'chase'; e.stateTime = 0; }
            }
            for (const m of this.enemies.missiles ?? []) if (m.life > 0 && Math.hypot(m.x - a.x, m.y - a.y) < a.r) m.life = 0;
        }
        this.auras = this.auras.filter(a => a.left > 0);
        if (this.auras.length) this.enemies.rebuildGrid?.();
    }
    // ─────────── союзник упав ───────────
    onAllyFell(ev) {
        const now = this.clock, c = KNIGHT_PERKS;
        for (const k of this.knights) {
            if (k.id === ev.unitId) continue;
            if (perkHas(k, 'knight.wrath') && Math.hypot(k.x - ev.x, k.y - ev.y) <= c.wrath.radius) {
                k.wrathLeft = c.wrath.time; k.wrathRate = perkN(k, 'knight.wrath') / 100;
                this.perks.taunt(k, c.wrath.tauntRadius, c.wrath.tauntTime); this.fx(k, 'perkRage', k.x, k.y - 8, 14, k.x, k.y, .7);
            }
            const s = this.st(k);
            if (perkHas(k, 'knight.hope') && now >= s.hopeReady) { s.hopeReady = now + c.hope.cooldown; this.resetCooldowns(k); }
        }
    }
    // «Надія»: усі перезарядки паладина — нуль (F, пасивка, бафи).
    resetCooldowns(k) {
        const s = this.st(k);
        s.bulwark = 0; s.auraReady = 0; s.stanceReady = 0; s.heavyReady = 0; s.protectReady = 0; s.swordReady = {};
        k.palReady = 0;
        if (k === this.squad.leader && this.sim.warrior) this.sim.warrior.abilityCooldownLeft = 0;
        this.fx(k, 'aegis', k.x, k.y, 16, k.x, k.y, .8);
    }
    // «Таран»: ривок і F паладина оглушують.
    onPaladinF() {
        const h = this.squad.leader, c = KNIGHT_PERKS.ram;
        if ((h.classId || 'knight') !== 'knight' || !perkHas(h, 'knight.ram')) return;
        for (const e of this.near(h.x, h.y, c.fRadius, 24)) if (Math.abs(wrapAngle(Math.atan2(e.y - h.y, e.x - h.x) - h.heading)) <= c.fArc) this.ramStun(h, e);
    }
    ramStun(k, e) { if (this.clock < (e.ramReady ?? 0)) return; e.ramReady = this.clock + KNIGHT_PERKS.ram.targetCd; this.stun(e, perkN(k, 'knight.ram'), k); }
    // Щит кожному коту (не тягнеться за загальну межу щитів).
    shield(a, amount, time) {
        if (!a || a.dead || a.hp <= 0 || a.mode === 'down' || !(amount > 0)) return;
        a.fieldShield = (a.fieldShield ?? 0) + amount; a.fieldShieldTime = Math.max(a.fieldShieldTime ?? 0, time);
    }
    shieldTotal(u) { return (u.shield ?? 0) + (u.fieldShield ?? 0) + (u.mf?.sal?.amount ?? 0) + (u.mf?.phoenix?.shield ?? 0); }
    update(dt) {
        const now = this.clock, q = this.squad, h = q.leader, c = KNIGHT_PERKS;
        for (const u of this.perks.units) { u.wrathLeft = Math.max(0, (u.wrathLeft ?? 0) - dt); u.protectLeft = Math.max(0, (u.protectLeft ?? 0) - dt); }
        // Таран: ривок паладина-лідера оглушує тих, кого зачепив.
        if ((h.classId || 'knight') === 'knight' && perkHas(h, 'knight.ram') && (h.dashTimeLeft ?? 0) > 0)
            for (const e of this.near(h.x, h.y, q.cfg.leaderRadius + c.ram.dashRadius, 8)) this.ramStun(h, e);
        for (const k of this.knights) {
            const s = this.st(k);
            if (perkHas(k, 'knight.bulwark')) { s.bulwark -= dt; if (s.bulwark <= 0) { s.bulwark = c.bulwark.every; for (const a of this.perks.units) this.shield(a, a.maxHp * perkN(k, 'knight.bulwark') / 100, c.bulwark.time); this.waves.push({x:k.x, y:k.y, r:60, life:.6, max:.6, color:0x8fd1ff}); } }
            if (perkHas(k, 'knight.stance') && now >= s.stanceReady && h.speed <= q.cfg.leaderSpeed * c.stance.speedShare) {
                s.stanceReady = now + c.stance.cooldown;
                for (const a of this.perks.units) this.shield(a, k.maxHp * perkN(k, 'knight.stance') / 100, c.stance.time);
                this.waves.push({x:h.x, y:h.y, r:70, life:.6, max:.6, color:0x8fd1ff});
            }
            if (perkHas(k, 'knight.protect') && isDeployed(k)) this.updateProtect(k, s);
        }
        // Щит і меч: щит зник (розбили або вийшов час) — вибух навколо кота.
        const sword = this.perks.with('knight.shieldsword').sort((a, b) => perkRank(b, 'knight.shieldsword') - perkRank(a, 'knight.shieldsword'))[0];
        for (const u of this.perks.units) {
            const total = this.shieldTotal(u), had = (u.kpShield ?? 0) > 0; u.kpShield = total;
            if (!sword || !had || total > 0) continue;
            const s = this.st(sword); if (now < (s.swordReady[u.id ?? 'leader'] ?? 0)) continue;
            s.swordReady[u.id ?? 'leader'] = now + c.shieldSword.cooldown;
            const dmg = this.aa(sword) * perkN(sword, 'knight.shieldsword') / 100;
            for (const e of this.near(u.x, u.y, (c.shieldSword.radius) * meleeReach(u), 16)) this.abilityHit(sword, e, dmg, c.shieldSword.kick);
            this.waves.push({x:u.x, y:u.y, r:c.shieldSword.radius, life:.5, max:.5, color:0xbfe6ff});
        }
        this.updateSmashes(dt); this.updateAuras(dt);
        for (const w of this.waves) w.life -= dt;
        this.waves = this.waves.filter(w => w.life > 0);
        // Праведний гнів: провокація, поки діє.
        for (const k of this.knights) if ((k.wrathLeft ?? 0) > 0) { k.wrathTaunt = (k.wrathTaunt ?? 0) - dt; if (k.wrathTaunt <= 0) { k.wrathTaunt = KNIGHT_PERKS.wrath.tauntEvery; this.perks.taunt(k, KNIGHT_PERKS.wrath.tauntRadius, KNIGHT_PERKS.wrath.tauntRepeat); } }
    }
    // «Я захищу!»: союзник у Deployment впав нижче 50% — телепорт до нього, блок наступної шкоди обом, +швидкість атаки.
    updateProtect(k, s) {
        const c = KNIGHT_PERKS.protect;
        for (const a of this.perks.units) {
            if (a === k || !isDeployed(a)) continue;
            const low = a.hp < a.maxHp * c.below, key = a.id;
            if (!low) { s.lowAllies.delete(key); continue; }
            if (s.lowAllies.has(key) || this.clock < s.protectReady) continue;
            s.lowAllies.add(key); s.protectReady = this.clock + c.cooldown;
            this.fx(k, 'smoke', k.x, k.y, 14);
            const g = this.squad.groups.find(g => g.units.includes(k)), x = a.x + 10, y = a.y;
            k.x = x; k.y = y; if (g) { g.cx = x; g.cy = y; }
            this.fx(k, 'aegis', a.x, a.y, 18, a.x, a.y, .8);
            const bonus = perkN(k, 'knight.protect') / 100;
            for (const u of [k, a]) { u.protectBlock = true; u.protectLeft = c.time; u.protectRate = bonus; }
            break;
        }
    }
};
