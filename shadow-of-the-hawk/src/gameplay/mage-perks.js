// Бафи мага: стилі АА (стовп вогню, вогнемет, вогняні сфери), горіння, автокасти, синергії.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS, MAGE_FIRE). Викликається з PerkSystem (gameplay/perks.js).
// Скільки живе кожен візуальний слід (с) — тривалість його кліпу pyre_* (pixelfx/src/fx/pyre/*).
var MAGE_FX_LIFE = Object.freeze({pillar:.825, orb:.495, ignite:.528, pressure:.429, charm:.429, spread:.627, ring:.792, phoenix:.891, phoenixBurst:.726, burst:.792, meteor:.924, jump:.363});
var MagePerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.pillars = []; this.shots = []; this.pentagrams = []; this.vortices = []; this.meteors = []; this.sparks = []; this.blasts = [];
        this.killTimes = []; this.fervorCd = 0; this.detachQueue = [];
        this.bus.on('abilityStart', () => this.onLeaderAbility());
        this.bus.on('damage', e => { if (e.kind === 'enemy') this.onEnemyDamage(e); });
    }
    get mages() { return this.perks.units.filter(u => u.classId === 'mage'); }
    // Ілюзії мага (ЗЛ): копіюють лише АА — і стилі з бафів теж (сфери, вогнемет, стовпи).
    get clones() { return (this.sim.warrior?.arts?.clones ?? []).filter(c => !c.dead && c.hp > 0); }
    // Чи може власник ще бити: кіт загону або жива ілюзія.
    owns(u) { return this.perks.units.includes(u) || (!!u?.artClone && !u.dead && u.hp > 0); }
    st(u) { return u.mf ??= {energy:MAGE_FIRE.flame.energy, firing:false, flameTick:0, flameAngle:0, orbs:0, orbSpawn:MAGE_FIRE.orbs.spawn, orbShot:0, casts:{}, pressReady:0, phoenixReady:0, phoenix:null, sal:null}; }
    aa(u) { return this.perks.aa(u); }
    hit(u, e, amount, kick = 0, source = 'perk') { return this.perks.hit(u, e, amount, kick, source); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(u, kind, x, y, r, tx = x, ty = y, life = .5) { this.perks.fx(u, kind, x, y, r, tx, ty, life); }
    // Візуальний слід (вибух, спалах): живе стільки, скільки кліп pyre_* (MAGE_FX_LIFE); на шкоду не впливає.
    blast(kind, x, y, r, extra = {}) { const life = MAGE_FX_LIFE[kind] ?? .5; this.blasts.push({kind, x, y, r, life, max:life, ...extra}); }
    clear() { for (const k of ['pillars', 'shots', 'pentagrams', 'vortices', 'meteors', 'sparks', 'blasts']) this[k].length = 0; }

    // ─────────── стилі АА ───────────
    // Вогнемет і сфери працюють у update(): звичайний цикл АА лише чекає.
    basicAttack(u, attack, stats) {
        // Під час дару фенікса маг нічого не робить, лише пульсує вогнем (updatePhoenix).
        if (u.mf?.phoenix) { u.atkCd = .1; return true; }
        const s = perkStyle(u);
        if (s === 'pillar') return this.pillarAttack(u, attack, stats);
        if (s === 'flame' || s === 'orbs') { u.atkCd = .1; return true; }
        return false;
    }
    pillarAttack(u, attack, stats) {
        const c = MAGE_FIRE.pillar, count = perkN(u, 'mage.style.pillar') || 2;
        const targets = this.combat.selectTargets(u, c.range, count);
        if (!targets.length) return true;
        playHeroAttackArt(u, Math.atan2(targets[0].y - u.y, targets[0].x - u.x));
        const dmg = this.aa(u) * c.damage;
        for (const t of targets) this.pillars.push({owner:u, target:t, x:t.x, y:t.y, left:c.telegraph, max:c.telegraph, dmg});
        this.bus.emit('attack', {kind:'cast', classId:'mage', x:u.x, y:u.y, tx:targets[0].x, ty:targets[0].y, unitId:u.id, color:0xff813e});
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    updatePillars(dt) {
        const c = MAGE_FIRE.pillar, pending = this.pillars; this.pillars = [];
        for (const p of pending) {
            // Стовп іде за ціллю до моменту удару (з-під ніг).
            if (p.target && !p.target.dead) { p.x = p.target.x; p.y = p.target.y; }
            p.left -= dt; if (p.left > 0) { this.pillars.push(p); continue; }
            if (!this.owns(p.owner)) continue;
            for (const e of this.near(p.x, p.y, c.radius, 6)) { this.hit(p.owner, e, p.dmg, 30, 'ranged'); this.onAAHit(p.owner, e); }
            // Життя збігається з кліпом pyre_pillar (MAGE_FX_LIFE); на шкоду не впливає.
            this.blast('pillar', p.x, p.y, c.radius + 4);
        }
    }
    // Вогнемет: енергія 6 позначок, −1 за секунду вогню; поповнюється в спокої.
    // Скільки позначок-зарядів у вогнемета на цьому рівні.
    flameMax(u) { return perkN(u, 'mage.style.flame') || 2; }
    // Пасивка мага (CLASS_PASSIVES.mage): під час серії (mageBurst) стилі АА б'ють у burstRate разів частіше.
    // Звичайна АА і стовпи отримують це через formationStats; вогнемет і сфери мають власний темп — множник тут.
    burstRate(u) { return (u.mageBurst ?? 0) > 0 ? CLASS_PASSIVES.mage.burstRate : 1; }
    updateFlame(u, dt) {
        const c = MAGE_FIRE.flame, f = this.st(u), max = this.flameMax(u);
        f.energy = Math.min(max, f.energy);
        if (!f.firing) {
            f.energy = Math.min(max, f.energy + dt / c.regen);
            // Ілюзія вмикає вогнемет разом із лідером-магом, якщо ворог у межах струї.
            const lead = u.artClone && this.squad.leader.mf?.firing;
            const close = this.near(u.x, u.y, lead ? c.range : c.trigger, 1)[0];
            // Заряди вистріляв — чекаєш, поки набереться половина шкали.
            // Серія пасивки запускає струмінь і з неповною шкалою.
            if (close && (f.energy >= max * c.start - 1e-9 || this.burstRate(u) > 1)) { f.firing = true; f.flameTick = 0; f.flameAngle = Math.atan2(close.y - u.y, close.x - u.x); }
            return;
        }
        const aim = this.near(u.x, u.y, c.range, 1)[0];
        if (aim) { const want = Math.atan2(aim.y - u.y, aim.x - u.x); f.flameAngle += wrapAngle(want - f.flameAngle) * Math.min(1, dt * 8); }
        // Під час серії пасивки заряди не витрачаються, а тіки йдуть у burstRate разів частіше.
        const burst = this.burstRate(u);
        if (burst === 1) f.energy = Math.max(0, f.energy - dt);
        if (burst > 1) f.flameTick = Math.min(f.flameTick, c.tick / burst);
        f.flameTick -= dt;
        // Кінець серії перевіряємо до тіку: 1 позначка = тіки на 0 і 0.5 с.
        if ((f.energy <= 1e-6 && burst === 1) || !aim) { f.firing = false; return; }
        if (f.flameTick <= 0) {
            // Швидкість атаки стала: тік раз на 0.5 с незалежно від бафів швидкості.
            // heading не міняємо: у лідера-мага він веде весь загін. Лише поворот пози атаки.
            f.flameTick += c.tick / burst; playHeroAttackArt(u, f.flameAngle);
            const list = this.near(u.x, u.y, c.range, 24).filter(e => Math.abs(wrapAngle(Math.atan2(e.y - u.y, e.x - u.x) - f.flameAngle)) <= c.halfAngle);
            const dmg = this.aa(u) * c.damage;
            list.forEach((e, i) => { this.hit(u, e, dmg, 25, 'ranged'); this.onAAHit(u, e, i === 0); });
            if (list.length) this.sim.passives?.afterBasic(u);
        }
    }
    // Сфери: накопичуються навколо мага, стріляють по одній із інтервалом рангу.
    // Швидкість атаки = бафи загону × стат Atk speed кота.
    orbSpawnTime(u) { const c = MAGE_FIRE.orbs, rate = formationStats(this.squad, u).rate * unitStats(u).attackSpeed / 100; return Math.max(c.spawnMin, c.spawn - Math.max(0, rate - 1) * c.spawnPerRate); }
    updateOrbs(u, dt) {
        const c = MAGE_FIRE.orbs, f = this.st(u), max = perkN(u, 'mage.style.orbs') || 2, every = perkN(u, 'mage.style.orbs', undefined, 'k') || 2;
        if (f.orbs < max) { f.orbSpawn -= dt; if (f.orbSpawn <= 0) { f.orbs++; f.orbSpawn = this.orbSpawnTime(u); } }
        else f.orbSpawn = Math.min(f.orbSpawn, this.orbSpawnTime(u));
        // Серія пасивки: постріл кожні every/burstRate с, сфера з'являється одразу (запас не витрачається).
        const burst = this.burstRate(u);
        if (burst > 1) f.orbShot = Math.min(f.orbShot, every / burst);
        f.orbShot -= dt;
        if ((f.orbs > 0 || burst > 1) && f.orbShot <= 0) {
            const t = this.combat.selectTargets(u, c.range, 1)[0];
            if (!t) { f.orbShot = 0; return; }
            const a = Math.atan2(t.y - u.y, t.x - u.x);
            this.shots.push({owner:u, target:t, x:u.x, y:u.y - 6, vx:Math.cos(a) * c.speed, vy:Math.sin(a) * c.speed, life:c.life});
            if (burst === 1) f.orbs--;
            f.orbShot = every / burst; playHeroAttackArt(u, a);
            this.bus.emit('attack', {kind:'projectile', classId:'mage', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xff813e});
            this.sim.passives?.afterBasic(u);
        }
    }
    updateShots(dt) {
        const c = MAGE_FIRE.orbs;
        for (const s of this.shots) {
            s.life -= dt;
            if (!s.target || s.target.dead) s.target = this.near(s.x, s.y, 200, 1)[0] ?? null;
            if (s.target) {
                // Самонавідна: поворот швидкості до цілі.
                const want = Math.atan2(s.target.y - s.y, s.target.x - s.x), cur = Math.atan2(s.vy, s.vx), a = cur + wrapAngle(want - cur) * Math.min(1, dt * c.turn);
                s.vx = Math.cos(a) * c.speed; s.vy = Math.sin(a) * c.speed;
            }
            s.x += s.vx * dt; s.y += s.vy * dt;
            const touch = this.near(s.x, s.y, 4, 1)[0];
            if (touch || s.life <= 0) {
                s.dead = true; if (!touch) continue;
                const dmg = this.aa(s.owner) * c.damage;
                this.near(s.x, s.y, c.radius, 12).forEach((e, i) => { this.hit(s.owner, e, dmg, 60, 'ranged'); this.onAAHit(s.owner, e, i === 0); });
                this.blast('orb', s.x, s.y, c.radius);
            }
        }
        this.shots = this.shots.filter(s => !s.dead);
    }

    // ─────────── влучання ───────────
    // Влучання АА (куля, стовп, вогнемет, сфера): тліюча земля і хаос.
    onAAHit(u, e, primary = true) {
        if (perkHas(u, 'mage.smolder') && primary) { const c = MAGE_FIRE.smolder; this.perks.ground(u, e.x, e.y, c.radius, c.life, this.aa(u) * perkN(u, 'mage.smolder') / 100); }
        this.chaos(u, e);
    }
    chaos(u, e) {
        if (e.dead || !perkHas(u, 'mage.chaos') || this.sim.rng.next() >= perkN(u, 'mage.chaos') / 100) return;
        // Спалах підпалу — лише коли ворог ще не горів (інакше хаос лише продовжує горіння).
        if ((e.burnUntil ?? 0) <= this.enemies.clock) this.blast('ignite', e.x, e.y, 8, {enemy:e});
        this.enemies.burn(e);
    }
    onCrit(u) {
        if (u?.classId !== 'mage' || !perkHas(u, 'mage.pressure')) return;
        const f = this.st(u), now = this.enemies.clock, c = MAGE_FIRE.pressure;
        if (now < f.pressReady) return;
        f.pressReady = now + c.every;
        this.blast('pressure', u.x, u.y, 12, {unit:u});
        const w = this.sim.warrior; if (w) w.abilityCooldownLeft = Math.max(0, (w.abilityCooldownLeft ?? 0) - c.cut);
        for (const k of Object.keys(f.casts)) f.casts[k] = Math.max(0, f.casts[k] - c.cut);
    }
    enemyDamageMult(e, attacker) {
        if (attacker?.classId && (e.burnUntil ?? 0) > this.enemies.clock) { const h = this.perks.best('mage.hellmark'); if (h) return 1 + h / 100; }
        return 1;
    }
    // Вогняне зачарування: після F лідера наступний удар кожного кота — ще n% Атаки мага.
    onLeaderAbility() {
        const m = this.perks.with('mage.charm').sort((a, b) => perkRank(b, 'mage.charm') - perkRank(a, 'mage.charm'))[0];
        if (!m) return;
        const value = this.aa(m) * perkN(m, 'mage.charm') / 100;
        for (const u of this.perks.units) u.fireCharm = Math.max(u.fireCharm ?? 0, value);
    }
    onEnemyDamage(ev) {
        if (ev.source === 'charm' || ev.source === 'fieldCombo' || ev.attackerId == null) return;
        const u = this.perks.units.find(u => (u.id ?? 'leader') === ev.attackerId);
        if (!u || !(u.fireCharm > 0)) return;
        const e = this.enemies.list.find(e => e.id === ev.enemyId);
        if (!e || e.dead) return;
        const amount = u.fireCharm; u.fireCharm = 0;
        this.enemies.hurt(e, rollDamage(amount, this.squad, this.sim.rng, u), u.x, u.y, 0, 'charm', attackOrigin(u), LAST_DAMAGE_ROLL_CRIT);
        this.blast('charm', e.x, e.y, 10);
    }
    onEnemyKilled(e) {
        // Живий вогонь перестрибує з мертвої цілі.
        for (const s of this.sparks) if (s.target === e) this.jumpSpark(s, e);
        if ((e.burnUntil ?? 0) <= this.enemies.clock) return;
        const u = this.perks.with('mage.spread').sort((a, b) => perkRank(b, 'mage.spread') - perkRank(a, 'mage.spread'))[0]; if (!u) return;
        const r = perkN(u, 'mage.spread', undefined, 'r'), dmg = this.aa(u) * perkN(u, 'mage.spread') / 100;
        for (const m of this.near(e.x, e.y, r, 8)) if (m !== e && !m.dead) { this.enemies.burn(m); this.hit(u, m, dmg, 40); }
        this.blast('spread', e.x, e.y, r);
    }
    onKill(e) {
        const now = this.enemies.clock, c = MAGE_FIRE.fervor;
        this.killTimes.push(now); while (this.killTimes.length && now - this.killTimes[0] > c.window) this.killTimes.shift();
        if (this.fervorCd > 0) return;
        const m = this.perks.with('mage.fervor').sort((a, b) => perkRank(b, 'mage.fervor') - perkRank(a, 'mage.fervor'))[0];
        if (!m || this.killTimes.length < perkN(m, 'mage.fervor', undefined, 'k')) return;
        this.fervorCd = c.cooldown; this.killTimes.length = 0;
        const h = this.squad.leader, dmg = this.aa(m) * perkN(m, 'mage.fervor') / 100;
        for (const x of this.near(h.x, h.y, c.radius, 40)) this.hit(m, x, dmg, 120);
        this.blast('ring', h.x, h.y, c.radius);
    }

    // ─────────── шкода по магу: щити й дар фенікса ───────────
    incoming(u, d) {
        if (u.classId !== 'mage') return d;
        const f = this.st(u);
        if (f.sal && d > 0) { const n = Math.min(f.sal.amount, d); f.sal.amount -= n; d -= n; if (n > 0) this.bus.emit('blocked', {x:u.x, y:u.y, amount:n, kind:'absorb'}); if (f.sal.amount <= 1e-6) this.salamanderBurst(u); }
        const p = f.phoenix;
        if (p && p.shield > 0 && d > 0) { const n = Math.min(p.shield, d); p.shield -= n; d -= n; if (n > 0) this.bus.emit('blocked', {x:u.x, y:u.y, amount:n, kind:'absorb'}); if (p.shield <= 1e-6) this.phoenixBurst(u); }
        // Дар фенікса: ХП падають до 1% — маг не гине, а відлітає із загону зі щитом.
        const floor = u.maxHp * MAGE_FIRE.phoenix.hp;
        if (d > 0 && !p && perkHas(u, 'mage.phoenix') && this.enemies.clock >= f.phoenixReady && u.hp - d <= floor) {
            d = Math.max(0, u.hp - floor); this.startPhoenix(u);
        }
        return d;
    }
    startPhoenix(u) {
        const c = MAGE_FIRE.phoenix, f = this.st(u);
        f.phoenix = {left:c.time, shield:u.maxHp * c.shield, pulse:1, max:u.maxHp * c.shield};
        f.phoenixReady = this.enemies.clock + c.cooldown;
        if (u !== this.squad.leader) this.detachQueue.push(u);
        this.blast('phoenix', u.x, u.y, 30, {unit:u});
    }
    phoenixBurst(u) {
        const c = MAGE_FIRE.phoenix, f = u.mf; if (!f.phoenix) return; f.phoenix.shield = 0;
        for (const e of this.near(u.x, u.y, c.burstRadius, 40)) { this.hit(u, e, this.aa(u) * c.burst, 220); this.chaos(u, e); }
        this.blast('phoenixBurst', u.x, u.y, c.burstRadius);
    }
    salamanderBurst(u) {
        const c = MAGE_FIRE.salamander; u.mf.sal = null;
        for (const e of this.near(u.x, u.y, c.radius, 40)) { this.hit(u, e, this.aa(u) * c.burst, c.kick); this.chaos(u, e); }
        this.blast('burst', u.x, u.y, c.radius);
    }
    // Маг сам виходить із ланцюга й стоїть на місці (як Deployment); лідер може підібрати його назад.
    detach(u) {
        const q = this.squad, i = q.chain.indexOf(u); if (i < 0) return false;
        q.chain.splice(i, 1); q.cutContactLocks?.delete(u.id);
        const g = {id:q.nextGroupId++, units:[u], cx:u.x, cy:u.y, slots:[{x:0, y:0}], radius:q.cfg.unitRadius + 3, timeLeft:q.tactical ? null : q.cfg.holdDuration, permanent:!!q.tactical, age:0, leftContact:false, pendingJoin:false};
        u.mode = 'hold'; u.groupId = g.id; u.cutSlot = i + 1; u.slot = 0; u.unsettled = false; u.recoverPath = null; u.recovering = false; u.stuckTime = 0;
        q.groups.push(g);
        this.bus.emit('split', {groupId:g.id, groupIds:[g.id], unitIds:[u.id], eligibleUnitIds:[], count:1, x:u.x, y:u.y, placement:'phoenix', rewardCount:0});
        return true;
    }
    updatePhoenix(u, dt) {
        const c = MAGE_FIRE.phoenix, p = u.mf?.phoenix; if (!p) return;
        if (u.mode === 'down' || u.dead || u.hp <= 0) { u.mf.phoenix = null; return; }
        p.left -= dt; p.pulse -= dt;
        if (p.pulse <= 0) { p.pulse += 1; for (const e of this.near(u.x, u.y, c.pulseRadius, 16)) { this.hit(u, e, this.aa(u) * c.pulse, 40); this.chaos(u, e); } this.fx(u, 'fire', u.x, u.y, c.pulseRadius, u.x, u.y, .6); }
        // Підібрали назад — дар закінчився; вистояв 5 с поза загоном — Deployment із 50% ХП.
        if (u !== this.squad.leader && u.mode === 'chain' && !this.detachQueue.includes(u)) { u.mf.phoenix = null; return; }
        if (p.left <= 0) { if (u.mode === 'hold') u.hp = Math.max(u.hp, u.maxHp * c.deployHp); u.mf.phoenix = null; }
    }

    // ─────────── автокасти ───────────
    // Ціль автокасту — ворог із найбільшою кількістю сусідів у радіусі r.
    cluster(u, r) {
        const list = this.near(u.x, u.y, MAGE_FIRE.castRange, 24); let best = null, score = -1;
        for (const e of list) { const n = list.filter(o => Math.hypot(o.x - e.x, o.y - e.y) <= r).length; if (n > score) { score = n; best = e; } }
        return best;
    }
    cast(u, id, cd, dt, fire) {
        if (!perkHas(u, id)) return;
        const f = this.st(u); f.casts[id] ??= cd;
        f.casts[id] -= dt; if (f.casts[id] > 0) return;
        if (fire()) f.casts[id] = cd; else f.casts[id] = .25;
    }
    updateCasts(u, dt) {
        this.cast(u, 'mage.ritual', perkN(u, 'mage.ritual'), dt, () => {
            const t = this.cluster(u, MAGE_FIRE.ritual.radius); if (!t) return false;
            this.pentagrams.push({owner:u, x:t.x, y:t.y, r:MAGE_FIRE.ritual.radius, life:MAGE_FIRE.ritual.life, max:MAGE_FIRE.ritual.life, tick:0}); return true;
        });
        this.cast(u, 'mage.vortex', perkN(u, 'mage.vortex'), dt, () => {
            const t = this.near(u.x, u.y, MAGE_FIRE.castRange, 1)[0]; if (!t) return false;
            this.vortices.push({owner:u, x:u.x, y:u.y, target:t, age:0, left:MAGE_FIRE.vortex.time, tick:0, spin:0, dwell:0, wx:0, wy:0, orbit:this.sim.rng.next() * TAU}); return true;
        });
        this.cast(u, 'mage.meteor', perkN(u, 'mage.meteor', undefined, 'k'), dt, () => {
            const t = this.cluster(u, MAGE_FIRE.meteor.radius); if (!t) return false;
            this.meteors.push({owner:u, x:t.x, y:t.y, left:MAGE_FIRE.meteor.fall, max:MAGE_FIRE.meteor.fall, pct:perkN(u, 'mage.meteor') / 100}); return true;
        });
        this.cast(u, 'mage.salamander', MAGE_FIRE.salamander.every, dt, () => {
            u.mf.sal = {amount:u.maxHp * perkN(u, 'mage.salamander') / 100, max:u.maxHp * perkN(u, 'mage.salamander') / 100, left:MAGE_FIRE.salamander.time}; return true;
        });
        this.cast(u, 'mage.livefire', MAGE_FIRE.livefire.every, dt, () => {
            const list = this.near(u.x, u.y, MAGE_FIRE.castRange, 24); if (!list.length) return false;
            const t = list[Math.floor(this.sim.rng.next() * list.length)];
            this.sparks.push({owner:u, target:t, x:t.x, y:t.y, left:perkN(u, 'mage.livefire'), tick:MAGE_FIRE.livefire.tick, jumps:0}); return true;
        });
        const s = u.mf?.sal; if (s) { s.left -= dt; if (s.left <= 0) u.mf.sal = null; }
    }
    updateWorld(dt) {
        const alive = u => this.owns(u);
        // Пентаграма: посилене горіння й сповільнення всім усередині.
        for (const p of this.pentagrams) {
            p.life -= dt; p.tick -= dt; if (p.tick > 0) continue; p.tick = MAGE_FIRE.ritual.tick;
            for (const e of this.near(p.x, p.y, p.r, 24)) { this.enemies.burn(e, true); }
        }
        this.pentagrams = this.pentagrams.filter(p => p.life > 0);
        // Вихор: мандрує від ворога до ворога, сповільнюється на 10 щосекунди; 200% раз на секунду.
        const v = MAGE_FIRE.vortex;
        for (const x of this.vortices) {
            x.age += dt; x.left -= dt; x.spin += dt * 9;
            // Побув на ворозі dwell секунд — шукає наступного (якщо інших нема, лишається на цьому).
            if (!x.target || x.target.dead || x.dwell >= v.dwell) { const prev = x.target; x.target = this.near(x.x, x.y, 200, 6).find(e => e !== prev) ?? (prev && !prev.dead ? prev : null); x.dwell = 0; }
            // Хаос, як у справжнього торнадо: точка тяжіння блукає випадково й кружляє навколо ворога з плаваючим радіусом.
            const rng = () => this.sim.rng.next() - .5;
            x.wx = clamp(x.wx + rng() * dt * v.jitter, -v.wander, v.wander); x.wy = clamp(x.wy + rng() * dt * v.jitter, -v.wander, v.wander);
            x.orbit += dt * (v.orbitSpeed + 1.6 * Math.sin(x.age * 1.3) + rng() * 2);
            const speed = Math.max(v.minSpeed, v.speed - v.slowdown * x.age);
            if (x.target) {
                const or = v.orbit * (1 + .5 * Math.sin(x.age * 2.1)), ax = x.target.x + x.wx + Math.cos(x.orbit) * or, ay = x.target.y + x.wy + Math.sin(x.orbit) * or * .6;
                const dx = ax - x.x, dy = ay - x.y, d = Math.hypot(dx, dy) || 1, step = Math.min(d, speed * dt); x.x += dx / d * step; x.y += dy / d * step;
                if (Math.hypot(x.target.x - x.x, x.target.y - x.y) <= v.radius + v.wander) x.dwell += dt;
            }
            x.tick -= dt;
            if (x.tick <= 0 && alive(x.owner)) { x.tick += v.every; for (const e of this.near(x.x, x.y, v.radius, 12)) { this.hit(x.owner, e, this.aa(x.owner) * v.damage, 30); this.chaos(x.owner, e); } }
        }
        this.vortices = this.vortices.filter(x => x.left > 0);
        // Метеор: падає з неба й б'є по площі.
        const mc = MAGE_FIRE.meteor;
        for (const m of this.meteors) {
            m.left -= dt; if (m.left > 0) continue;
            if (alive(m.owner)) for (const e of this.near(m.x, m.y, mc.radius, 40)) { this.hit(m.owner, e, this.aa(m.owner) * m.pct, mc.kick); this.chaos(m.owner, e); }
            // Вибух малює кліп pyre_meteor_impact у perk-effects.js.
            this.blast('meteor', m.x, m.y, mc.radius);
        }
        this.meteors = this.meteors.filter(m => m.left > 0);
        // Живий вогонь: тікає по цілі; після смерті цілі — стрибок (onEnemyKilled).
        const lc = MAGE_FIRE.livefire;
        for (const s of this.sparks) {
            if (!s.target || s.target.dead) { if (s.target) this.jumpSpark(s, s.target); if (!s.target || s.target.dead) { s.left = 0; continue; } }
            s.x = s.target.x; s.y = s.target.y; s.left -= dt; s.tick -= dt;
            if (s.tick <= 0 && alive(s.owner)) { s.tick += lc.tick; this.hit(s.owner, s.target, this.aa(s.owner) * lc.damage, 0); this.chaos(s.owner, s.target); }
        }
        this.sparks = this.sparks.filter(s => s.left > 0);
        for (const b of this.blasts) b.life -= dt;
        this.blasts = this.blasts.filter(b => b.life > 0);
    }
    jumpSpark(s, from) {
        if (s.jumps >= MAGE_FIRE.livefire.jumps) { s.target = null; s.left = 0; return; }
        const next = this.near(from.x, from.y, MAGE_FIRE.livefire.jump, 8).find(e => e !== from && !e.dead);
        if (!next) { s.target = null; s.left = 0; return; }
        s.jumps++; s.target = next; s.x = next.x; s.y = next.y;
        this.blast('jump', from.x, from.y, 6, {tx:next.x, ty:next.y});
    }
    update(dt) {
        this.fervorCd = Math.max(0, this.fervorCd - dt);
        // Дар фенікса: вихід із загону — поза кроком шкоди, щоб не міняти ланцюг посеред удару.
        for (const u of this.detachQueue.splice(0)) if (u.mode === 'chain' && u.hp > 0) this.detach(u);
        for (const u of this.mages) {
            if (u.mf?.phoenix) { u.mf.firing = false; this.updatePhoenix(u, dt); continue; }
            const s = perkStyle(u);
            if (s === 'flame') this.updateFlame(u, dt); else if (u.mf) u.mf.firing = false;
            if (s === 'orbs') this.updateOrbs(u, dt);
            this.updateCasts(u, dt); this.updatePhoenix(u, dt);
        }
        for (const c of this.clones) { const s = perkStyle(c); if (s === 'flame') this.updateFlame(c, dt); if (s === 'orbs') this.updateOrbs(c, dt); }
        // Маг упав або вибув — його стан бою гасне.
        for (const u of this.squad.fallen ?? []) if (u.mf) { u.mf.firing = false; u.mf.phoenix = null; u.mf.sal = null; }
        this.updatePillars(dt); this.updateShots(dt); this.updateWorld(dt);
    }
};
