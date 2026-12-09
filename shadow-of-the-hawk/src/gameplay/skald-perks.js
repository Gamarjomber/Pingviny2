// Бафи скальда (у коді — bard), версія «Сагописець» (docs/SKALD_PERKS_DESIGN_V2.md, опис — docs/SKALD_PERKS.md):
// Сага з діянь загону, стилі АА (Плач, Гальдр, Бойовий ріг), клятви, прокляття і помста. Дані й тексти — gameplay/perks-data.js
// (PERK_DEFS, id bard.*), числа без карток — SKALD_PERKS. Викликається з PerkSystem (gameplay/perks.js).
// Пасивка (ноти), звичайна АА-нота, «Бойовий гімн» і F «Хвилі» — без змін; картки лише додаються зверху.
// Не заморожено: панель тюнінгу (gameplay/skill-tuning.js) пише перевизначення прямо сюди.
var SKALD_PERKS = ({
    saga:{max:5, life:20},                                            // Сага: до 5 строф, кожна живе 20 с
    slaughter:{kills:5, window:3},                                    // діяння «Різанина»: 5 вбивств за 3 с
    mighty:{boss:.1},                                                 // діяння «Могутній ворог»: еліта або 10% ХП боса
    note:{speed:145},                                                 // нота стилів Плач і Гальдр (як звичайна)
    dirge:{damage:.8, stacks:3, life:8, elite:.5},                    // Плач: 80%, Приреченість до 3 стаків, поріг на еліті ×0.5
    galdr:{damage:1},                                                 // Гальдр: 100%, руна на цілі
    horn:{range:60, arc:1.05, kick:150, rate:.1, rateTime:2, interval:1.4},   // Бойовий ріг: конус 60 (±30°), +10% ША позаду на 2 с, інтервал ×1.4
    shieldwall:{radius:60, crowd:24, need:2},                         // Щитова стіна: у r60 від скальда, ще двоє котів у r24
    endless:{every:8},                                                // Нескінченна сага: ноти раз на 8 с
    oath:{time:10, guard:3, fail:.05},                                // Клятва: 10 с, 3 с без контролю, −5% поточного ХП
    rowers:{every:8},                                                 // Пісня гребців: раз на 8 с для кожного кота
    norns:{cap:35},                                                   // Віщування норн: разом до −35% КД F
    barrow:{radius:40},                                               // Курганний спів: вороги в r40 від упалого
    mead:{below:.5, cooldown:25},                                     // Мед поезії
    nith:{every:16, range:100, radius:50, life:8, windup:.2, big:.5}, // Нідстанг: замахи на 20% довші, еліта й боси — половина
    ragnarok:{time:4, tick:.5, radius:80, extend:.5, extendMax:4},    // Сутінки богів
    feud:{radius:50, time:8, shots:5}                                 // Кровна помста: 5 АА скальда ×k
});
// Діяння саги (порядок — порядок рун над скальдом).
var SKALD_DEEDS = Object.freeze(['skill', 'chief', 'slaughter', 'mighty', 'return', 'oath']);
// Скільки живе спалах у fxList, с: не менше за довжину кліпу pixelfx (rendering/perk-effects.js, SKALD_ART).
var SKALD_FX_LIFE = Object.freeze({carve:.93, reap:1.13, galdr_break:.73, horn:.63, oath_kept:1.13, oath_broken:1.13, rowers:.83, norns:1.32, mead:1.32, nith_plant:.93, storm_start:1.13, feud_hit:.53, feud_mark:.53});
// Множник вхідної шкоди для загону від Саги (усі скальди з карткою — береться найкраща).
function skaldSagaGuard(perks) { const k = perks?.skald; return k ? k.sagaGuard() : 0; }
var SkaldPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.deeds = new Map; this.kills = []; this.poles = []; this.storms = []; this.oaths = [];
        this.meadCd = 0;
        this.bus.on('classSkill', e => this.onClassSkill(e));
        this.bus.on('abilityStart', () => this.onLeaderF());
        this.bus.on('unitRevived', e => this.onRevived(e));
        this.bus.on('unitDown', e => this.onDown(e));
        this.bus.on('rejoin', e => this.onRejoin(e));
        this.bus.on('damage', e => this.onDamage(e));
    }
    get clock() { return this.enemies.clock; }
    get skalds() { return this.perks.units.filter(u => u.classId === 'bard'); }
    st(u) { return u.sf ??= {oath:0, nith:0, feudShots:0, lastStanzas:0}; }
    key(u) { return u.id ?? 'leader'; }
    unitById(id) { return this.perks.units.find(u => this.key(u) === id) ?? null; }
    enemyById(id) { return this.enemies.list.find(e => e.id === id) ?? null; }
    cats() { return [this.squad.leader, ...this.squad.aliveUnits(), ...this.squad.fallen]; }
    clear() { this.fxList.length = 0; this.deeds.clear(); this.kills.length = 0; this.poles.length = 0; this.storms.length = 0; this.oaths.length = 0; this.meadCd = 0; }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(key, x, y, angle, size, life = .5, extra = {}) { life = Math.max(life, SKALD_FX_LIFE[key] ?? 0); this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }
    attack(u) { return this.perks.aa(u); }
    hit(u, e, amount, kick = 0, source = 'perk') { return this.perks.hit(u, e, amount, kick, source); }
    boss(e) { return !!ENEMY_DEFS[e?.defId]?.bossTier; }
    big(e) { return !!e?.elite || this.boss(e); }
    fLeft(v) { const w = this.sim.warrior; if (w) w.abilityCooldownLeft = Math.max(0, v(w.abilityCooldownLeft)); }
    // ─────────── Сага ───────────
    // Сага загону одна: діяння пишуть усі, строфи бачать скальди з карткою «Сага».
    sagaOwners() { return this.perks.with('bard.saga'); }
    stanzaLife() { return SKALD_PERKS.saga.life + this.perks.best('bard.endless'); }
    stanzas() { let n = 0; for (const until of this.deeds.values()) if (until > this.clock) n++; return Math.min(SKALD_PERKS.saga.max, n); }
    activeDeeds() { return SKALD_DEEDS.filter(k => (this.deeds.get(k) ?? 0) > this.clock).slice(0, SKALD_PERKS.saga.max); }
    // Нова строфа лише від нового виду діяння (однакові не оновлюють і не додають).
    deed(kind, x, y) {
        if (!this.sagaOwners().length) return false;
        if ((this.deeds.get(kind) ?? 0) > this.clock || this.stanzas() >= SKALD_PERKS.saga.max) return false;
        this.deeds.set(kind, this.clock + this.stanzaLife());
        for (const u of this.sagaOwners()) this.fx('carve', u.x, u.y, 0, 12, .9, {unit:this.key(u), slot:this.stanzas() - 1});
        void x; void y;
        return true;
    }
    sagaGuard() { const n = this.perks.best('bard.saga'); return n > 0 ? this.stanzas() * n / 100 : 0; }
    // ─────────── події діянь ───────────
    onClassSkill(e) { const u = this.unitById(e.unitId); if (u) this.deed('skill', u.x, u.y); }
    onRevived(e) {
        const u = this.unitById(e.unitId); this.deed('return', u?.x, u?.y);
        // Курганний спів: підйом кота — F лідера швидше на k с.
        const k = Math.max(0, ...this.perks.with('bard.barrow').map(v => perkN(v, 'bard.barrow', undefined, 'k')));
        if (k > 0) { this.fLeft(v => v - k); if (u) this.fx('norns', u.x, u.y, 0, 14, 1, {unit:this.key(u)}); }
    }
    onLeaderF() {
        const h = this.squad.leader; this.deed('chief', h.x, h.y);
        // Віщування норн: кожна строфа −n% перезарядки F (разом до 35%).
        let n = 0; for (const u of this.perks.with('bard.norns')) n = Math.max(n, perkN(u, 'bard.norns'));
        const cut = Math.min(SKALD_PERKS.norns.cap, n * this.stanzas());
        if (cut > 0) { this.fLeft(v => v * (1 - cut / 100)); this.fx('norns', h.x, h.y, 0, 18, 1.3, {unit:'leader'}); }
    }
    onDamage(ev) {
        if (ev.kind !== 'enemy') return;
        const e = this.enemyById(ev.enemyId);
        // Могутній ворог: 10% ХП боса за раз або вбивство еліти.
        if (e && this.boss(e)) { e.sagaDmg = (e.sagaDmg ?? 0) + ev.amount; if (e.sagaDmg >= e.maxHp * SKALD_PERKS.mighty.boss) { e.sagaDmg = 0; this.deed('mighty', e.x, e.y); } }
        if (ev.lethal) this.onKill(ev, e);
        else if (e && !e.dead) {
            this.galdrBreak(e, ev.attackerId);
            this.dirgeCheck(e);
        }
    }
    onKill(ev, e) {
        const now = this.clock, c = SKALD_PERKS.slaughter;
        this.kills.push(now); while (this.kills.length && this.kills[0] < now - c.window) this.kills.shift();
        if (this.kills.length >= c.kills) { this.kills.length = 0; this.deed('slaughter', ev.x, ev.y); }
        if (e?.elite) this.deed('mighty', ev.x, ev.y);
        // Клятва: вбивства того, хто присягнув.
        for (const o of this.oaths) if (o.unit === ev.attackerId) o.kills++;
        // Сутінки богів: вбивство в бурі подовжує її.
        for (const s of this.storms) {
            const u = s.owner; if (Math.hypot(ev.x - u.x, ev.y - u.y) > SKALD_PERKS.ragnarok.radius || s.extended >= SKALD_PERKS.ragnarok.extendMax) continue;
            const add = Math.min(SKALD_PERKS.ragnarok.extend, SKALD_PERKS.ragnarok.extendMax - s.extended); s.extended += add; s.left += add; s.max += add;
        }
    }
    // ─────────── стилі АА ───────────
    note(u, a, t, o = {}) {
        const speed = SKALD_PERKS.note.speed, range = HERO_CLASSES.bard.attack.range * formationStats(this.squad, u).range;
        const p = {x:u.x, y:u.y, vx:Math.cos(a) * speed, vy:Math.sin(a) * speed, damage:rollDamage(this.attack(u) * (o.mult ?? 1), this.squad, this.sim.rng, u), life:range * 1.4 / speed, radius:2,
            pierceLeft:0, color:o.color ?? HERO_CLASSES.bard.attack.color, visual:'note', infused:false, sourceUnit:u, sourceClass:'bard', origin:attackOrigin(u),
            hit:new Set, dead:false, sustainSpent:false, skald:{style:o.style}};
        this.combat.projectiles.push(p);
        void t;
        return p;
    }
    emit(u, a, t) {
        playHeroAttackArt(u, a);
        this.bus.emit('attack', {kind:'projectile', classId:'bard', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, moving:heroGaits.get(u)?.moving ?? false, color:HERO_CLASSES.bard.attack.color});
    }
    // Стандартна нота без стилю лишається в звичайному циклі (combat-system).
    basicAttack(u, attack, stats) {
        const style = perkStyle(u);
        if (style !== 'dirge' && style !== 'galdr' && style !== 'horn') return false;
        if (style === 'horn') return this.hornBlast(u, attack, stats);
        const range = HERO_CLASSES.bard.attack.range * formationStats(this.squad, u).range;
        const t = this.combat.selectTargets(u, range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x);
        if (style === 'dirge') this.note(u, a, t, {mult:SKALD_PERKS.dirge.damage, style, color:0x8a7a86});
        else this.note(u, a, t, {mult:SKALD_PERKS.galdr.damage, style, color:0xf0a050});
        this.emit(u, a, t);
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true;
        return true;
    }
    // Влучання ноти скальда (і звичайної з combat-system): Плач, Гальдр, Кровна помста.
    onNoteHit(u, e, p) {
        const style = p.skald?.style ?? perkStyle(u);
        if (e.dead) return;
        if (style === 'dirge') this.doom(u, e);
        if (style === 'galdr' && !e.galdr) { e.galdr = {owner:this.key(u), n:perkN(u, 'bard.style.galdr')}; }
        this.dirgeCheck(e);
    }
    // Плач: стак Приреченості (до 3), на босів не діє.
    doom(u, e) {
        if (this.boss(e)) return;
        const c = SKALD_PERKS.dirge, live = (e.doomUntil ?? 0) > this.clock;
        e.doom = Math.min(c.stacks, (live ? e.doom ?? 0 : 0) + 1); e.doomUntil = this.clock + c.life;
        e.doomThr = Math.max(live ? e.doomThr ?? 0 : 0, perkN(u, 'bard.style.dirge') / 100 * (e.elite ? c.elite : 1)); e.doomBy = this.key(u);
    }
    // Ворог із 3 стаками гине від будь-якого удару, щойно ХП нижче порогу.
    dirgeCheck(e) {
        if (!e || e.dead || e.reaping || (e.doom ?? 0) < SKALD_PERKS.dirge.stacks || (e.doomUntil ?? 0) <= this.clock || this.boss(e)) return false;
        if (e.hp > e.maxHp * (e.doomThr ?? 0)) return false;
        const u = this.unitById(e.doomBy) ?? this.skalds[0] ?? null;
        e.reaping = true; e.doom = 0;
        const x = e.x, y = e.y;
        this.enemies.hurt(e, e.maxHp * 4, u?.x ?? x, u?.y ?? y, 40, 'perk', u, false);
        e.reaping = false;
        this.fx('reap', x, y, 0, 16, 1.1);
        return true;
    }
    // Гальдр: перший союзник (не скальд-власник), що вдарив ціль, ламає руну — його класова здібність на n с ближча.
    galdrBreak(e, attackerId) {
        const g = e.galdr; if (!g || !attackerId || attackerId === g.owner) return false;
        const a = this.unitById(attackerId); if (!a || a === this.squad.leader) return false;
        e.galdr = null;
        a.skillCd = Math.max(0, (a.skillCd ?? 0) - g.n);
        this.fx('galdr_break', e.x, e.y, Math.atan2(a.y - e.y, a.x - e.x), 14, .7, {unit:this.key(a)});
        return true;
    }
    // Бойовий ріг: конус 60 перед скальдом, n% і відкидання; союзникам позаду в ланцюгу +10% ША на 2 с. Інтервал ×1.4.
    hornBlast(u, attack, stats) {
        const c = SKALD_PERKS.horn, t = this.combat.selectTargets(u, c.range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x), dmg = this.attack(u) * perkN(u, 'bard.style.horn') / 100;
        for (const e of this.near(u.x, u.y, c.range, 24)) {
            const d = Math.abs(wrapAngle(Math.atan2(e.y - u.y, e.x - u.x) - a));
            if (d <= c.arc / 2 || Math.hypot(e.x - u.x, e.y - u.y) < 10) this.hit(u, e, dmg, c.kick, 'ranged');
        }
        const chain = this.squad.chain, i = u === this.squad.leader ? -1 : chain.indexOf(u);
        if (u === this.squad.leader || i >= 0) for (const b of chain.slice(i + 1)) if (b !== u && !b.dead) b.skaldHornLeft = c.rateTime;
        this.fx('horn', u.x, u.y, a, c.range, .6, {unit:this.key(u)});
        playHeroAttackArt(u, a);
        this.bus.emit('attack', {kind:'melee', classId:'bard', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, moving:heroGaits.get(u)?.moving ?? false, color:HERO_CLASSES.bard.attack.color});
        u.atkCd = attack.interval * c.interval / stats.rate; u.perkSwing = true;
        return true;
    }
    // ─────────── шкода по ворогах ───────────
    // Кровна помста: +n% від загону; наступні 5 АА скальда (ноти й ріг) по них ×k.
    enemyDamageMult(e, attacker, source) {
        if (!attacker?.classId || (e.feudUntil ?? 0) <= this.clock) return 1;
        let m = 1 + (e.feudBonus ?? 0);
        if (attacker.classId === 'bard' && source === 'ranged') {
            const u = this.unitById(this.key(attacker)), s = u && this.st(u);
            if (s && s.feudShots > 0 && perkHas(u, 'bard.bloodfeud')) { s.feudShots--; m *= perkN(u, 'bard.bloodfeud', undefined, 'k'); this.fx('feud_hit', e.x, e.y - 6, 0, 12, .5); }
        }
        return m;
    }
    // ─────────── шкода по котах ───────────
    // Сага (−n% за строфу) і Щитова стіна (−n%, коли поруч ще двоє котів).
    incomingMult(u) {
        let m = 1 - this.sagaGuard();
        const wall = this.wallFor(u); if (wall > 0) m *= 1 - wall / 100;
        return Math.max(.2, m);
    }
    wallFor(u) {
        const c = SKALD_PERKS.shieldwall; let best = 0;
        for (const b of this.perks.with('bard.shieldwall')) {
            if (Math.hypot(u.x - b.x, u.y - b.y) > c.radius) continue;
            const n = this.perks.units.filter(a => a !== u && Math.hypot(a.x - u.x, a.y - u.y) <= c.crowd).length;
            if (n >= c.need) best = Math.max(best, perkN(b, 'bard.shieldwall'));
        }
        return best;
    }
    // Шкода від ворога слабшає біля жердини Нідстангу й над упалим котом (Курганний спів). ax/ay — де стоїть нападник.
    enemyOutMult(ax, ay, source) {
        if (!Number.isFinite(ax) || !Number.isFinite(ay)) return 1;
        const id = typeof source === 'string' && source.startsWith('enemy:') ? Number(source.slice(6)) : null;
        const e = id !== null ? this.enemyById(id) : null, half = e && this.big(e) ? SKALD_PERKS.nith.big : 1;
        let m = 1;
        for (const p of this.poles) if (Math.hypot(ax - p.x, ay - p.y) <= SKALD_PERKS.nith.radius) { m *= 1 - p.n / 100 * half; break; }
        const barrow = this.perks.best('bard.barrow');
        if (barrow > 0 && this.squad.fallen.some(f => Math.hypot(ax - f.x, ay - f.y) <= SKALD_PERKS.barrow.radius)) m *= 1 - barrow / 100;
        return m;
    }
    incoming(u, d, ax, ay, source) {
        if (!this.perks.with('bard.saga').length && !this.perks.with('bard.shieldwall').length && !this.poles.length && !this.perks.with('bard.barrow').length) return d;
        return d * this.incomingMult(u) * this.enemyOutMult(ax, ay, source);
    }
    // Хто влучив останнім — для Кровної помсти (afterDamaged бачить джерело).
    afterDamaged(u, dealt, ax, ay, source) { if (dealt > 0) u.lastHurt = {source, x:ax, y:ay}; }
    // ─────────── загибель і повернення ───────────
    onDown(ev) {
        const feuders = this.perks.with('bard.bloodfeud'); if (!feuders.length) return;
        const v = this.cats().find(x => x.id === ev.unitId), h = v?.lastHurt;
        const id = typeof h?.source === 'string' && h.source.startsWith('enemy:') ? Number(h.source.slice(6)) : null;
        let killer = id !== null ? this.enemyById(id) : null;
        if (!killer && h && Number.isFinite(h.x)) killer = this.near(h.x, h.y, 30, 1)[0] ?? null;
        if (!killer) killer = this.near(ev.x, ev.y, 60, 1)[0] ?? null;
        if (!killer) return;
        const c = SKALD_PERKS.feud, n = Math.max(...feuders.map(u => perkN(u, 'bard.bloodfeud')));
        for (const e of [killer, ...this.near(killer.x, killer.y, c.radius, 16)]) {
            if (e.dead) continue;
            e.feudUntil = this.clock + c.time; e.feudBonus = n / 100;
        }
        for (const u of feuders) this.st(u).feudShots = c.shots;
        this.fx('feud_mark', killer.x, killer.y, 0, c.radius, .7);
    }
    // Пісня гребців: кіт, підібраний у ланцюг, — −n% поточної перезарядки здібності (раз на 8 с для кота).
    onRejoin(ev) {
        const n = this.perks.best('bard.rowers'); if (!(n > 0)) return;
        for (const id of ev.unitIds ?? []) {
            const a = this.cats().find(x => x.id === id); if (!a || (a.rowersReady ?? 0) > this.clock) continue;
            a.rowersReady = this.clock + SKALD_PERKS.rowers.every;
            if ((a.skillCd ?? 0) > 0) a.skillCd *= 1 - n / 100;
            this.fx('rowers', a.x, a.y, 0, 14, .8, {unit:this.key(a)});
        }
    }
    // ─────────── автокасти ───────────
    // Клятва: союзник із перезарядкою здібності присягає вбити k ворогів за 10 с.
    swear(u) {
        if (!this.near(u.x, u.y, 160, 1).length) return false;
        const taken = new Set(this.oaths.map(o => o.unit));
        const list = this.perks.units.filter(a => a !== u && a !== this.squad.leader && (a.skillCd ?? 0) > 0 && !taken.has(this.key(a)));
        if (!list.length) return false;
        const a = list.reduce((b, x) => (x.skillCd ?? 0) > (b.skillCd ?? 0) ? x : b, list[0]);
        this.oaths.push({unit:this.key(a), owner:this.key(u), need:perkN(u, 'bard.oath', undefined, 'k'), kills:0, left:SKALD_PERKS.oath.time, max:SKALD_PERKS.oath.time});
        return true;
    }
    updateOaths(dt) {
        for (const o of this.oaths) {
            o.left -= dt;
            const a = this.unitById(o.unit);
            if (!a) { o.left = 0; continue; }
            if (o.kills >= o.need) {
                o.left = 0; a.skillCd = 0; a.oathGuardUntil = this.clock + SKALD_PERKS.oath.guard;
                this.deed('oath', a.x, a.y); this.fx('oath_kept', a.x, a.y, 0, 14, 1.1, {unit:o.unit});
            } else if (o.left <= 0) {
                a.hp = Math.max(1, a.hp - a.hp * SKALD_PERKS.oath.fail);
                this.fx('oath_broken', a.x, a.y, 0, 14, 1.1, {unit:o.unit});
            }
        }
        this.oaths = this.oaths.filter(o => o.left > 0);
    }
    // Мед поезії: середнє ХП загону нижче 50% — усі лікуються на n% макс. ХП. Раз на 25 с (на весь загін).
    mead(dt) {
        this.meadCd = Math.max(0, this.meadCd - dt);
        const n = this.perks.best('bard.mead'); if (!(n > 0) || this.meadCd > 0) return false;
        const list = this.perks.units; if (!list.length) return false;
        const avg = list.reduce((s, a) => s + a.hp / Math.max(1, a.maxHp), 0) / list.length;
        if (avg >= SKALD_PERKS.mead.below) return false;
        this.meadCd = SKALD_PERKS.mead.cooldown;
        for (const a of list) {
            const amount = a.maxHp * n / 100;
            if (a === this.squad.leader) this.squad.healLeader(amount); else this.squad.healUnit(a, amount);
            a.slowTime = 0;
            this.fx('mead', a.x, a.y, 0, 14, 1.3, {unit:this.key(a)});
        }
        return true;
    }
    densest(u, range, r) {
        const list = this.near(u.x, u.y, range, 32); let best = null, n = 0;
        for (const e of list) { const k = this.near(e.x, e.y, r, 16).length; if (k > n) { n = k; best = e; } }
        return best;
    }
    // Нідстанг: проклята жердина в найщільнішу групу (до 100) на 8 с.
    nithstang(u) {
        const c = SKALD_PERKS.nith, e = this.densest(u, c.range, c.radius); if (!e) return false;
        if (this.poles.length >= 6) this.poles.shift();
        this.poles.push({owner:this.key(u), x:e.x, y:e.y, n:perkN(u, 'bard.nithstang'), left:c.life, max:c.life});
        this.fx('nith_plant', e.x, e.y, 0, c.radius, .9);
        playHeroAttackArt(u, Math.atan2(e.y - u.y, e.x - u.x));
        return true;
    }
    updatePoles(dt) {
        const c = SKALD_PERKS.nith;
        for (const p of this.poles) {
            p.left -= dt;
            // Замахи довші на 20% (на еліті й босах — на 10%): таймер замаху йде повільніше.
            for (const e of this.near(p.x, p.y, c.radius, 24)) if (e.state === 'windup') e.stateTime -= dt * (1 - 1 / (1 + c.windup * (this.big(e) ? c.big : 1)));
        }
        this.poles = this.poles.filter(p => p.left > 0);
    }
    // Сутінки богів: повна сага витрачається на 4 с попелястої бурі навколо скальда.
    ragnarok(u) {
        if (this.stanzas() < SKALD_PERKS.saga.max || this.storms.some(s => s.owner === u)) return false;
        this.deeds.clear();
        const c = SKALD_PERKS.ragnarok;
        this.storms.push({owner:u, left:c.time, max:c.time, tick:c.tick / 2, extended:0, n:perkN(u, 'bard.ragnarok')});
        this.fx('storm_start', u.x, u.y, 0, c.radius, 1.1, {unit:this.key(u)});
        return true;
    }
    updateStorms(dt) {
        const c = SKALD_PERKS.ragnarok;
        for (const s of this.storms) {
            const u = s.owner; s.left -= dt; s.tick -= dt;
            if (!this.perks.units.includes(u)) { s.left = 0; continue; }
            if (s.tick > 0) continue;
            s.tick += c.tick;
            const dmg = this.attack(u) * s.n / 100;
            for (const e of this.near(u.x, u.y, c.radius, 32)) this.hit(u, e, dmg, 30);
        }
        this.storms = this.storms.filter(s => s.left > 0);
    }
    // ─────────── щокадрове оновлення ───────────
    update(dt) {
        for (const f of this.fxList) f.life -= dt;
        this.fxList = this.fxList.filter(f => f.life > 0);
        for (const [k, until] of this.deeds) if (until <= this.clock) this.deeds.delete(k);
        for (const a of this.perks.units) a.skaldHornLeft = Math.max(0, (a.skaldHornLeft ?? 0) - dt);
        this.updateOaths(dt);
        this.updatePoles(dt);
        this.updateStorms(dt);
        this.mead(dt);
        for (const u of this.skalds) {
            const s = this.st(u);
            const cd = (k, id, f) => { if (!perkHas(u, id)) return; s[k] -= dt; if (s[k] > 0) return; s[k] = f(u) ? perkN(u, id) : .3; };
            cd('oath', 'bard.oath', v => this.swear(v));
            cd('nith', 'bard.nithstang', v => this.nithstang(v));
            if (perkHas(u, 'bard.ragnarok')) this.ragnarok(u);
        }
    }
};
// Пасивні ноти: раз на 8 с з «Нескінченною сагою» (інакше 10).
function skaldNoteEvery(u) { return perkHas(u, 'bard.endless') ? SKALD_PERKS.endless.every : CLASS_PASSIVES.bard.every; }
