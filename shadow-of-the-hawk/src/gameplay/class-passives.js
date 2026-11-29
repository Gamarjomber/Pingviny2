// Пасивки класів: діють завжди, у лідера й у звичайного кота однаково.
// Числа — CLASS_PASSIVES; логіка — ClassPassives (sim.passives, squad.passives, combat.passives, enemies.passives);
// малювання — rendering/class-passives-view.js.
var CLASS_PASSIVES = Object.freeze({
    // Паладин: 5% шанс повністю зняти будь-яку шкоду будь-кому із загону; після спрацювання — 7 с перезарядки.
    knight:    {chance:.05, cd:7},
    // Маг: кожна АА (і ілюзій) — стак; на 50 — серія з 5–10 АА поспіль (rate — у скільки разів швидше).
    mage:      {stacks:50, burstMin:5, burstMax:10, burstRate:6},
    // Воїн: отримана шкода — стак (макс. 10), кожен +3% шансу, що АА стане хвилею крізь ворогів на 200% шкоди.
    // Стаки лишаються (макс. 10). bigScale — розмір хвилі, поки діє здібність лідера-воїна.
    warrior:   {maxStacks:10, perStack:.03, damage:2, range:120, length:34, halfWidth:12, speed:260, bigScale:1.8},
    // Розбійниця: рівно раз на 20 с — невидима (лише візуально) з «Реакцією»; F або ривок знімають її, але цикл не скидають.
    // Реакція: наступна шкода не проходить — вона телепортується до нападника й б'є АА з критом ×2; зникає на gone с.
    rogue:     {every:20, gone:1.7, critMult:2, strikeTime:.3},
    // Жриця: раз на 5 с тонкий промінь з неба на випадкового ворога: 150% атаки (стат attack) +10% за кожен рівень понад перший.
    priest:    {every:5, base:1.5, perLevel:.1},
    // Мушкетерка: червоні мітки на ворогах на екрані; будь-яка шкода по мітці — ще damage. Мітки: 3 + 1 за кожні 2 рівні.
    gunner:    {base:3, perLevels:2, damage:20, every:1},
    // Мисливець: компас до найближчої неперевіреної зони; +7% шансу, що з ворога випаде мішечок золота.
    archer:    {pouch:.07, goldMin:5, goldMax:15, pickup:24, pouchLife:25},
    // Самурай: поруч нікого із загону (radius) — +20% вампіризму, швидкості атаки й атаки.
    swordsman: {radius:30, lifesteal:.2, rate:1.2, damage:1.2},
    // Скальд: раз на 10 с нота над випадковим котом: жовта +15% швидкості атаки 5 с, синя −20% усіх перезарядок,
    // червона +15% атаки 5 с.
    bard:      {every:10, time:5, rate:1.15, damage:1.15, cooldown:.8}
});
var ClassPassives = class {
    /** @type {any} */ sim;
    /** @type {any} */ squad;
    /** @type {any} */ enemies;
    /** @type {any} */ bus;
    /** @type {any} */ rng;
    /** @type {any[]} хвилі воїна */ waves = [];
    /** @type {any[]} промені жриці */ beams = [];
    /** @type {any[]} мішечки золота */ pouches = [];
    /** @type {any[]} ривки розбійниці до нападника */ dashes = [];
    gold = 0;
    markTick = 0;
    constructor(sim) {
        this.sim = sim; this.squad = sim.squad; this.enemies = sim.enemies; this.bus = sim.bus;
        this.rng = new SeededRandom(((sim.arena?.seed ?? 1) * 4099 + 71) >>> 0);
        this.squad.passives = this; this.enemies.passives = this; sim.combat.passives = this;
        // Ривок або F знімають невидимість і «Реакцію» розбійниці.
        // F або ривок лише знімають поточну невидимість; 20-секундний цикл не скидають.
        const cancel = () => { for (const u of this.units) if (u.classId === 'rogue') this.resetRogue(u); };
        this.bus.on('dash', cancel);
        this.bus.on('abilityStart', cancel);
        this.bus.on('enemyDied', e => this.onEnemyDied(e));
        this.bus.on('damage', e => this.onDamage(e));
    }
    get clock() { return this.enemies.clock; }
    get skills() { return this.sim.combat.skills; }
    get leader() { return this.squad.leader; }
    // Усі живі коти загону; лідер без класу — паладин.
    get units() { return [this.leader, ...this.squad.aliveUnits()].filter(u => !u.dead && u.hp > 0 && u.mode !== 'down'); }
    cls(u) { return u === this.leader ? (u.classId || 'knight') : u.classId; }
    level(u) { return u?.perk?.level ?? 1; }
    of(cls) { return this.units.filter(u => this.cls(u) === cls); }
    // Ефект від імені кота; лідер без класу малюється як паладин.
    fx(u, kind, ...rest) { this.skills.fx(u.classId ? u : {classId:this.cls(u) || 'knight', heading:u.heading}, kind, ...rest); }
    clear() { this.waves = []; this.beams = []; this.pouches = []; this.dashes = []; }
    // ─────────── множники для formationStats ───────────
    statMult(u) {
        let damage = 1, rate = 1;
        const c = this.clock;
        if (u.classId === 'mage' && (u.mageBurst ?? 0) > 0) rate *= CLASS_PASSIVES.mage.burstRate;
        if (u.classId === 'swordsman' && this.lone(u)) { damage *= CLASS_PASSIVES.swordsman.damage; rate *= CLASS_PASSIVES.swordsman.rate; }
        if ((u.noteRateUntil ?? 0) > c) rate *= CLASS_PASSIVES.bard.rate;
        if ((u.noteDamageUntil ?? 0) > c) damage *= CLASS_PASSIVES.bard.damage;
        return {damage, rate};
    }
    lone(u) {
        const r = CLASS_PASSIVES.swordsman.radius;
        return !this.units.some(a => a !== u && Math.hypot(a.x - u.x, a.y - u.y) <= r);
    }
    // ─────────── шкода по загону ───────────
    // Повертає шкоду, що лишилась (0 — повністю знято).
    incoming(u, damage, ax, ay) {
        if (damage <= 0) return damage;
        if ((u.rogueGone ?? 0) > 0) return 0;
        if (this.cls(u) === 'rogue' && u.rogueReact) { this.rogueReaction(u, ax, ay); return 0; }
        const d = CLASS_PASSIVES.knight;
        for (const p of this.of('knight')) {
            if ((p.palReady ?? 0) > this.clock) continue;
            if (this.rng.next() >= d.chance) continue;
            p.palReady = this.clock + d.cd;
            this.fx(p, 'aegis', u.x, u.y, 16, u.x, u.y, .6);
            this.bus.emit('blocked', {x:u.x, y:u.y, amount:damage, kind:'paladin', unitId:u.id});
            return 0;
        }
        return damage;
    }
    afterDamaged(u, damage) {
        if (damage > 0 && this.cls(u) === 'warrior') u.warriorStacks = Math.min(CLASS_PASSIVES.warrior.maxStacks, (u.warriorStacks ?? 0) + 1);
    }
    // ─────────── АА ───────────
    // Хвиля воїна має пріоритет над будь-якою АА (і стилями з бафів, і під час здібності лідера).
    basicAttack(u, attack, stats) {
        if (this.cls(u) !== 'warrior') return false;
        return this.warriorWave(u, attack.damage * stats.damage, attack.interval / stats.rate);
    }
    warriorWave(u, baseDamage, interval = 0) {
        const d = CLASS_PASSIVES.warrior, stacks = u.warriorStacks ?? 0;
        if (!stacks || this.rng.next() >= stacks * d.perStack) return false;
        const big = u === this.leader && this.sim.warrior.arts?.cur?.cls === 'warrior' ? d.bigScale : 1;
        const target = this.sim.combat.nearestEnemies(u.x, u.y, d.range * big, 8)[0];
        if (!target) return false;
        const dir = Math.atan2(target.y - u.y, target.x - u.x);
        this.waves.push({owner:u, x:u.x, y:u.y, dir, traveled:0, range:d.range * big, length:d.length * big, halfWidth:d.halfWidth * big, big,
            damage:baseDamage * d.damage, hit:new Set, life:0});
        contactAim(u, dir); playHeroAttackArt(u, dir);
        this.bus.emit('attack', {kind:'melee', classId:'warrior', x:u.x, y:u.y, tx:target.x, ty:target.y, unitId:u.id, color:0xffffff});
        if (interval > 0) u.atkCd = interval;
        return true;
    }
    updateWaves(dt) {
        const d = CLASS_PASSIVES.warrior;
        for (const w of this.waves) {
            const step = d.speed * dt;
            w.x += Math.cos(w.dir) * step; w.y += Math.sin(w.dir) * step; w.traveled += step; w.life += dt;
            if (w.traveled >= w.range || solidContact(this.squad.world.solids, w.x, w.y, 2)) { w.dead = true; continue; }
            for (const e of this.sim.combat.nearestEnemies(w.x, w.y, w.length + w.halfWidth + 12, 32)) {
                if (w.hit.has(e.id) || !waveHitsCircle(w, e.x, e.y, ENEMY_DEFS[e.defId].radius)) continue;
                w.hit.add(e.id);
                this.enemies.hurt(e, rollDamage(w.damage, this.squad, this.sim.rng, w.owner), w.x, w.y, 120, 'sweep', attackOrigin(w.owner));
            }
        }
        this.waves = this.waves.filter(w => !w.dead);
    }
    // Стаки мага: кожна справжня АА (і АА ілюзій — у стаки лідера-мага).
    afterBasic(u) {
        const owner = u.artClone ? this.leader : u;
        if (owner?.classId !== 'mage') return;
        const d = CLASS_PASSIVES.mage;
        if ((owner.mageBurst ?? 0) > 0) { if (u === owner) owner.mageBurst--; return; }
        owner.mageStacks = (owner.mageStacks ?? 0) + 1;
        if (owner.mageStacks >= d.stacks) {
            owner.mageStacks = 0;
            owner.mageBurst = d.burstMin + Math.floor(this.rng.next() * (d.burstMax - d.burstMin + 1));
            this.fx(owner, 'perkRage', owner.x, owner.y - 14, 12, owner.x, owner.y, 1.2);
        }
    }
    suppressBasic(u) { return (u.rogueGone ?? 0) > 0; }
    // ─────────── розбійниця ───────────
    resetRogue(u) { u.rogueStealth = false; u.rogueReact = false; }
    rogueReaction(u, ax, ay) {
        const d = CLASS_PASSIVES.rogue;
        this.resetRogue(u);
        u.rogueGone = d.gone;
        const px = Number.isFinite(ax) ? ax : u.x, py = Number.isFinite(ay) ? ay : u.y;
        const e = this.sim.combat.nearestEnemies(px, py, 40, 4)[0] ?? this.sim.combat.nearestEnemies(u.x, u.y, 40, 4)[0];
        this.fx(u, 'smoke', u.x, u.y, 16);
        if (!e) return;
        const base = HERO_CLASSES.rogue.attack.damage * formationStats(this.squad, u).damage;
        const dmg = base * this.squad.modifiers.get('damage') * Math.max(d.critMult, critMultOf(u)) * this.squad.modifiers.get('critMult');
        this.enemies.hurt(e, dmg, u.x, u.y, 90, 'melee', attackOrigin(u));
        this.dashes.push({x:e.x, y:e.y, fromX:u.x, fromY:u.y, life:d.strikeTime, max:d.strikeTime, classId:'rogue', unit:u});
        this.fx(u, 'shadow', u.x, u.y, 14, e.x, e.y, .35);
        this.fx(u, 'crit', e.x, e.y, 10);
    }
    // Прозорість для малювання: зникла — 0, невидима (візуально) — напівпрозора.
    alpha(u) { return (u.rogueGone ?? 0) > 0 ? 0 : u.rogueStealth ? .35 : 1; }
    // ─────────── вороги ───────────
    afterEnemyHurt(e, source) {
        if (!e.gunMark || source === 'gunMark' || e.dead) return;
        e.gunMark = false;
        this.enemies.hurt(e, CLASS_PASSIVES.gunner.damage, e.x, e.y, 0, 'gunMark', null);
        this.fx({classId:'gunner'}, 'rifleHit', e.x, e.y, 12);
    }
    onEnemyDied(e) {
        const hunters = this.of('archer').length;
        if (!hunters) return;
        const d = CLASS_PASSIVES.archer, chance = 1 - Math.pow(1 - d.pouch, hunters);
        if (this.rng.next() < chance) this.pouches.push({x:e.x, y:e.y, life:d.pouchLife, gold:d.goldMin + Math.floor(this.rng.next() * (d.goldMax - d.goldMin + 1))});
    }
    // Вампіризм самурая на самоті.
    onDamage(e) {
        if (e.kind !== 'enemy' || !(e.amount > 0) || e.attackerId === undefined) return;
        const u = this.units.find(u => u.id === e.attackerId && u.classId === 'swordsman');
        if (!u || !this.lone(u)) return;
        const heal = e.amount * CLASS_PASSIVES.swordsman.lifesteal;
        if (u === this.leader) this.squad.healLeader(heal, u); else this.squad.healUnit(u, heal, u);
    }
    // ─────────── кадр ───────────
    update(dt) {
        if (this.sim.gameOver) return;
        const c = this.clock, units = this.units;
        this.updateWaves(dt);
        for (const b of this.beams) b.life -= dt;
        this.beams = this.beams.filter(b => b.life > 0);
        for (const s of this.dashes) s.life -= dt;
        this.dashes = this.dashes.filter(s => s.life > 0);
        for (const u of [this.leader, ...this.squad.aliveUnits()]) {
            if ((u.rogueGone ?? 0) > 0) { u.rogueGone = Math.max(0, u.rogueGone - dt); if (!u.rogueGone) this.fx(u, 'smoke', u.x, u.y, 14); }
        }
        for (const u of units) {
            const cls = this.cls(u);
            if (cls === 'rogue') {
                u.rogueTimer = (u.rogueTimer ?? CLASS_PASSIVES.rogue.every) - dt;
                // Рівно раз на 20 с, хоч би що відбувалось (удари, ривки, F): наступний відлік стартує одразу.
                if (u.rogueTimer <= 0) { u.rogueTimer += CLASS_PASSIVES.rogue.every; if (!(u.rogueGone > 0)) { u.rogueStealth = true; u.rogueReact = true; this.fx(u, 'smoke', u.x, u.y, 12); } }
            }
            if (cls === 'priest') {
                u.beamTimer = (u.beamTimer ?? CLASS_PASSIVES.priest.every) - dt;
                if (u.beamTimer <= 0 && this.priestBeam(u)) u.beamTimer = CLASS_PASSIVES.priest.every;
                else if (u.beamTimer <= 0) u.beamTimer = .5;
            }
            if (cls === 'bard') {
                u.noteTimer = (u.noteTimer ?? CLASS_PASSIVES.bard.every) - dt;
                if (u.noteTimer <= 0) { u.noteTimer = CLASS_PASSIVES.bard.every; this.skaldNote(u); }
            }
        }
        // Мітки мушкетерки.
        this.markTick -= dt;
        if (this.markTick <= 0) { this.markTick = CLASS_PASSIVES.gunner.every; this.placeMark(); }
        // Мішечки золота: підбирає лідер.
        const h = this.leader, d = CLASS_PASSIVES.archer;
        for (const p of this.pouches) {
            p.life -= dt;
            if (!h.dead && Math.hypot(p.x - h.x, p.y - h.y) <= d.pickup) { p.life = 0; this.gold += p.gold; this.bus.emit('goldPickup', {x:p.x, y:p.y, amount:p.gold, total:this.gold}); this.fx(h, 'perkLevel', p.x, p.y, 10); }
        }
        this.pouches = this.pouches.filter(p => p.life > 0);
    }
    onScreen(e, pad = 0) {
        const v = this.squad.commandViewport;
        if (!v) return Math.hypot(e.x - this.leader.x, e.y - this.leader.y) <= 240;
        return e.x >= v.x - pad && e.x <= v.x + v.w + pad && e.y >= v.y - pad && e.y <= v.y + v.h + pad;
    }
    priestBeam(u) {
        const list = this.enemies.list.filter(e => !e.dead && !(e.dropLeft > 0) && this.onScreen(e));
        if (!list.length) return false;
        const e = list[Math.floor(this.rng.next() * list.length)], d = CLASS_PASSIVES.priest;
        const dmg = unitStats(u).attack * (d.base + d.perLevel * (this.level(u) - 1));
        this.enemies.hurt(e, rollDamage(dmg, this.squad, this.sim.rng, u), e.x, e.y, 0, 'classSkill', attackOrigin(u));
        this.beams.push({x:e.x, y:e.y, life:.45, max:.45});
        this.fx(u, 'holy', e.x, e.y, 12, e.x, e.y, .5);
        return true;
    }
    maxMarks() {
        const d = CLASS_PASSIVES.gunner;
        return this.of('gunner').reduce((n, u) => n + d.base + Math.floor((this.level(u) - 1) / d.perLevels), 0);
    }
    placeMark() {
        const max = this.maxMarks(), live = this.enemies.list.filter(e => e.gunMark && !e.dead).length;
        if (live >= max) { if (!max) for (const e of this.enemies.list) e.gunMark = false; return; }
        const list = this.enemies.list.filter(e => !e.dead && !e.gunMark && !(e.dropLeft > 0) && this.onScreen(e));
        if (list.length) list[Math.floor(this.rng.next() * list.length)].gunMark = true;
    }
    skaldNote(bard) {
        const list = this.units, u = list[Math.floor(this.rng.next() * list.length)];
        if (!u) return;
        const kind = ['yellow', 'blue', 'red'][Math.floor(this.rng.next() * 3)], d = CLASS_PASSIVES.bard, c = this.clock;
        if (kind === 'yellow') u.noteRateUntil = c + d.time;
        if (kind === 'red') u.noteDamageUntil = c + d.time;
        if (kind === 'blue') {
            // Усі перезарядки цього кота — на 20% коротші.
            u.skillCd = (u.skillCd ?? 0) * d.cooldown; u.atkCd = (u.atkCd ?? 0) * d.cooldown;
            if (u === this.leader) {
                const w = this.sim.warrior; w.abilityCooldownLeft *= d.cooldown; u.dashCooldownLeft = (u.dashCooldownLeft ?? 0) * d.cooldown;
                if (this.squad.ringCooldownLeft) this.squad.ringCooldownLeft *= d.cooldown;
            }
        }
        u.note = {kind, until:c + (kind === 'blue' ? 1.2 : d.time), from:c};
        this.fx(bard, 'bardBurst', u.x, u.y - 16, 10, u.x, u.y, .5);
    }
    // Найближча зона, де загін ще не був (для компаса мисливця).
    compassTarget() {
        if (!this.of('archer').length || !this.sim.director) return null;
        const h = this.leader, seen = this.sim.expeditionVisited;
        let best = null, bd = Infinity;
        for (const z of this.squad.world.zones ?? []) {
            if (seen.has(z.id)) continue;
            const d = Math.hypot(z.x - h.x, z.y - h.y);
            if (d < bd) { bd = d; best = z; }
        }
        return best;
    }
};
