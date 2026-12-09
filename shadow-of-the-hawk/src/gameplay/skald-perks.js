// Бафи скальда (у коді — bard), версія «Сагописець» (docs/SKALD_PERKS.md; поточний набір — docs/SKALD_KIT_CURRENT.md):
// Сага з діянь загону, стилі АА (Плач, Гальдр, Бойовий ріг), прокляття і помста. Дані й тексти — gameplay/perks-data.js
// (PERK_DEFS, id bard.*), числа без карток — SKALD_PERKS. Викликається з PerkSystem (gameplay/perks.js).
// Пасивка (ноти), звичайна АА-нота і F «Хвилі» — без змін; картки лише додаються зверху.
// Не заморожено: панель тюнінгу (gameplay/skill-tuning.js) пише перевизначення прямо сюди.
var SKALD_PERKS = ({
    saga:{max:5, life:20},                                            // Сага: до 5 строф, кожна живе 20 с
    slaughter:{kills:5, window:3},                                    // діяння «Різанина»: 5 вбивств за 3 с
    mighty:{boss:.1},                                                 // діяння «Могутній ворог»: еліта або 10% ХП боса
    note:{speed:145},                                                 // нота стилю Гальдр (як звичайна)
    dirge:{radius:110, stacks:5, near:2.5, far:.5, decay:1,           // Плач: аура r110, Зачарування до 5 стаків; стаків/с — 2.5 біля скальда → 0.5 на краю; поза аурою −1/с
        elite:.5, immune:3},                                          // Танець на еліті — половина часу; після Танцю 3 с без стаків
    galdr:{damage:1},                                                 // Гальдр: 100%, руна на цілі (руни — k, цілі — r картки)
    horn:{range:90, arc:1.57, interval:1.4, waveTime:1.8,            // Бойовий ріг: конус 90 (±45°), крізь усіх, інтервал ×1.4; хвиля доходить до краю за 1.8 с
        push:160, pushNear:.35, pushTime:.4,                          // поштовх хвилею: 160 впритул → ×0.35 на краю, розтягнутий на 0.4 с
        slow:.6, slowTime:2, vuln:1.15, vulnTime:3},                  // після поштовху: швидкість ×0.6 на 2 с, +15% вхідної шкоди на 3 с
    shieldwall:{time:2},                                              // Щитова стіна: щит від автокасту бафа живе 2 с
    endless:{every:8},                                                // Нескінченна сага: ноти раз на 8 с
    oath:{time:10, guard:3, fail:.05},                                // Клятва: 10 с, 3 с без контролю, −5% поточного ХП (переробка — пізніше)
    melody:{quiet:120, delay:2, fx:1.5, cap:.3},                      // Мелодія спокою: нікого ближче 120 до скальда 2 с — загін лікується, але лише до 30% макс. ХП
    barrow:{radius:40},                                               // Курганний спів: вороги в r40 від упалого
    mead:{below:.5, cooldown:25},                                     // Мед поезії
    nith:{every:16, range:100, radius:50, life:8, windup:.2, big:.5,  // Нідстанг: раз на 16 с; замахи на 20% довші, еліта й боси — половина
        cut:.75, slow:.7},                                            // Надріз (як у розбійниці) кожні 0.75 с і сповільнення 30% у зоні
    ragnarok:{time:4, tick:.5, radius:80, extend:.5, extendMax:4},    // Сутінки богів
    feud:{radius:50, time:8, shots:5}                                 // Кровна помста: 5 АА скальда ×k
});
// Діяння саги (порядок — порядок рун над скальдом). skill — союзник активував баф із перезарядкою; fallen — упав кіт (Курганний спів).
var SKALD_DEEDS = Object.freeze(['skill', 'chief', 'slaughter', 'mighty', 'return', 'fallen', 'oath']);
// Скільки живе спалах у fxList, с: не менше за довжину кліпу pixelfx (rendering/perk-effects.js, SKALD_ART).
var SKALD_FX_LIFE = Object.freeze({carve:.93, reap:1.13, galdr_break:.73, horn:.63, oath_kept:1.13, oath_broken:1.13, rowers:.83, norns:1.32, mead:1.32, nith_plant:.93, storm_start:1.13, feud_hit:.53, feud_mark:.53});
// Множник вхідної шкоди для загону від Саги (усі скальди з карткою — береться найкраща).
function skaldSagaGuard(perks) { const k = perks?.skald; return k ? k.sagaGuard() : 0; }
var SkaldPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.deeds = new Map; this.kills = []; this.poles = []; this.storms = []; this.oaths = []; this.pushes = []; this.waves = []; this.charmed = new Set;
        this.meadCd = 0; this.quiet = 0; this.melodyFx = 0;
        this.bus.on('perkCast', e => this.onPerkCast(e));
        this.bus.on('abilityStart', () => this.onLeaderF());
        this.bus.on('unitRevived', e => this.onRevived(e));
        this.bus.on('unitDown', e => this.onDown(e));
        this.bus.on('damage', e => this.onDamage(e));
    }
    get clock() { return this.enemies.clock; }
    get skalds() { return this.perks.units.filter(u => u.classId === 'bard'); }
    st(u) { return u.sf ??= {oath:0, nith:0, feudShots:0, lastStanzas:0}; }
    key(u) { return u.id ?? 'leader'; }
    unitById(id) { return this.perks.units.find(u => this.key(u) === id) ?? null; }
    enemyById(id) { return this.enemies.list.find(e => e.id === id) ?? null; }
    cats() { return [this.squad.leader, ...this.squad.aliveUnits(), ...this.squad.fallen]; }
    clear() { this.fxList.length = 0; this.deeds.clear(); this.kills.length = 0; this.poles.length = 0; this.storms.length = 0; this.oaths.length = 0; this.pushes.length = 0; this.waves.length = 0; this.charmed.clear(); this.meadCd = 0; this.quiet = 0; }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(key, x, y, angle, size, life = .5, extra = {}) { life = Math.max(life, SKALD_FX_LIFE[key] ?? 0); this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }
    attack(u) { return this.perks.aa(u); }
    hit(u, e, amount, kick = 0, source = 'perk') { return this.perks.hit(u, e, amount, kick, source); }
    boss(e) { return !!ENEMY_DEFS[e?.defId]?.bossTier; }
    big(e) { return !!e?.elite || this.boss(e); }
    fLeft(v) { const w = this.sim.warrior; if (w) w.abilityCooldownLeft = Math.max(0, v(w.abilityCooldownLeft)); }
    // ─────────── Сага ───────────
    // Сага загону одна: діяння пишуть усі, строфи бачать скальди з карткою «Сага» або «Віщування норн» (воно росте від строф).
    sagaOwners() { return this.perks.units.filter(u => perkHas(u, 'bard.saga') || perkHas(u, 'bard.norns')); }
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
    // Кожна строфа: −n% вхідної шкоди і +n% швидкості атаки загону.
    sagaPer() { return this.perks.best('bard.saga') / 100; }
    sagaGuard() { const n = this.sagaPer(); return n > 0 ? this.stanzas() * n : 0; }
    sagaRate() { return this.sagaGuard(); }
    // ─────────── події діянь ───────────
    // Баф із перезарядкою спрацював: діяння «Сила» (будь-який кіт загону) і Щитова стіна (лише чисті автокасти).
    onPerkCast(e) {
        const u = this.unitById(e.unitId) ?? this.cats().find(x => x.id === e.unitId) ?? null;
        this.deed('skill', u?.x, u?.y);
        if (e.auto) this.shieldwall();
    }
    onRevived(e) {
        const u = this.unitById(e.unitId); this.deed('return', u?.x, u?.y);
        // Курганний спів: підйом кота — F лідера швидше на k с.
        const k = Math.max(0, ...this.perks.with('bard.barrow').map(v => perkN(v, 'bard.barrow', undefined, 'k')));
        if (k > 0) { this.fLeft(v => v - k); if (u) this.fx('norns', u.x, u.y, 0, 14, 1, {unit:this.key(u)}); }
    }
    onLeaderF() { const h = this.squad.leader; this.deed('chief', h.x, h.y); }
    onDamage(ev) {
        if (ev.kind !== 'enemy') return;
        const e = this.enemyById(ev.enemyId);
        // Могутній ворог: 10% ХП боса за раз або вбивство еліти.
        if (e && this.boss(e)) { e.sagaDmg = (e.sagaDmg ?? 0) + ev.amount; if (e.sagaDmg >= e.maxHp * SKALD_PERKS.mighty.boss) { e.sagaDmg = 0; this.deed('mighty', e.x, e.y); } }
        if (ev.lethal) this.onKill(ev, e);
        else if (e && !e.dead) this.galdrBreak(e, ev.leaderHit ? 'leader' : ev.attackerId);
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
        // Плач — аура замість АА: скальд сам не атакує (updateCharm).
        if (style === 'dirge') { u.atkCd = attack.interval / stats.rate; return true; }
        const range = HERO_CLASSES.bard.attack.range * formationStats(this.squad, u).range;
        {
            // Гальдр: окрема нота в кожну з 1/2/2/3/3 цілей (за рангом стилю).
            const n = perkN(u, 'bard.style.galdr', undefined, 'r') || 1;
            const targets = this.combat.selectTargets(u, range, n);
            if (!targets.length) return true;
            for (const t of targets) this.note(u, Math.atan2(t.y - u.y, t.x - u.x), t, {mult:SKALD_PERKS.galdr.damage, style, color:0xf0a050});
            this.emit(u, Math.atan2(targets[0].y - u.y, targets[0].x - u.x), targets[0]);
        }
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true;
        return true;
    }
    // Влучання ноти скальда (і звичайної з combat-system): Гальдр.
    onNoteHit(u, e, p) {
        const style = p.skald?.style ?? perkStyle(u);
        if (e.dead) return;
        if (style === 'galdr') {
            const max = perkN(u, 'bard.style.galdr', undefined, 'k') || 1, g = e.galdr;
            e.galdr = {owner:this.key(u), n:perkN(u, 'bard.style.galdr'), runes:Math.min(max, (g?.runes ?? 0) + 1)};
        }
    }
    // Плач: аура Зачарування навколо скальда (замість АА). Вороги в ній набирають стаки — що ближче до скальда, то швидше;
    // кожен стак сповільнює (на максимумі — k% картки). 5 стаків — Танець на n с (поки що як оглушення; на еліті — половина,
    // боси не танцюють), потім 3 с стаки не набираються. Поза аурою стаки спадають.
    updateCharm(dt) {
        const c = SKALD_PERKS.dirge, now = this.clock, seen = new Set;
        for (const u of this.skalds) {
            if (perkStyle(u) !== 'dirge' || u.hp <= 0 || u.dead || u.mode === 'down') continue;
            const dance = perkN(u, 'bard.style.dirge'), slow = perkN(u, 'bard.style.dirge', undefined, 'k') / 100;
            for (const e of this.near(u.x, u.y, c.radius, 48)) {
                if (e.dead || seen.has(e)) continue;
                seen.add(e);
                if ((e.danceUntil ?? 0) > now || (e.charmImmune ?? 0) > now) continue;
                const d = Math.min(1, Math.hypot(e.x - u.x, e.y - u.y) / c.radius);
                e.charm = Math.min(c.stacks, (e.charm ?? 0) + (c.near + (c.far - c.near) * d) * dt); e.charmSlow = slow; this.charmed.add(e);
                if (e.charm >= c.stacks && !this.boss(e)) {
                    const t = dance * (e.elite ? c.elite : 1);
                    e.charm = 0; e.danceUntil = now + t; e.charmImmune = now + t + c.immune;
                    this.perks.stun(e, t);
                    this.fx('reap', e.x, e.y, 0, 14, .8);
                }
            }
        }
        for (const e of this.charmed) {
            if (e.dead) { this.charmed.delete(e); continue; }
            if (!seen.has(e)) e.charm = Math.max(0, (e.charm ?? 0) - c.decay * dt);
            if (!(e.charm > 0)) { e.charm = 0; if ((e.danceUntil ?? 0) <= now) this.charmed.delete(e); continue; }
            this.enemies.slow(e, 1 - (e.charmSlow ?? 0) * e.charm / c.stacks, .2);
        }
    }
    // Гальдр: кожен удар союзника (не скальда-власника) ламає одну руну — усі його перезарядки (бафи, здібність; у лідера — F) на n с ближчі.
    galdrBreak(e, attackerId) {
        const g = e.galdr; if (!g || attackerId === undefined || attackerId === null || attackerId === g.owner) return false;
        const a = attackerId === 'leader' ? this.squad.leader : this.unitById(attackerId); if (!a || !a.classId) return false;
        g.runes = (g.runes ?? 1) - 1; if (g.runes <= 0) e.galdr = null;
        cutPerkTimers(a, v => v - g.n);
        a.skillCd = Math.max(0, (a.skillCd ?? 0) - g.n);
        if (a === this.squad.leader) this.fLeft(v => v - g.n);
        this.fx('galdr_break', e.x, e.y, Math.atan2(a.y - e.y, a.x - e.x), 14, .7, {unit:this.key(a)});
        return true;
    }
    // Бойовий ріг: звукова хвиля-конус 90 (±45°) крізь усіх ворогів: n% і м'який поштовх від скальда (сильніший ближче, не на еліті й босах),
    // після нього сповільнення ×0.6 на 2 с і +15% вхідної шкоди на 3 с. Інтервал АА ×1.4.
    // Хвиля котиться від місця пострілу і доходить до краю за waveTime с; ворога зачіпає, коли фронт хвилі до нього дійшов.
    hornBlast(u, attack, stats) {
        const c = SKALD_PERKS.horn, t = this.combat.selectTargets(u, c.range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x);
        this.waves.push({u, x:u.x, y:u.y, a, r:0, dmg:this.attack(u) * perkN(u, 'bard.style.horn') / 100, hit:new Set});
        this.fx('horn', u.x, u.y, a, c.range, c.waveTime, {stretch:true});
        playHeroAttackArt(u, a);
        this.bus.emit('attack', {kind:'melee', classId:'bard', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, moving:heroGaits.get(u)?.moving ?? false, color:HERO_CLASSES.bard.attack.color});
        u.atkCd = attack.interval * c.interval / stats.rate; u.perkSwing = true;
        return true;
    }
    updateWaves(dt) {
        const c = SKALD_PERKS.horn;
        for (const w of this.waves) {
            w.r = Math.min(c.range, w.r + c.range / c.waveTime * dt);
            for (const e of this.near(w.x, w.y, w.r, 32)) {
                if (w.hit.has(e) || e.dead) continue;
                const dist = Math.hypot(e.x - w.x, e.y - w.y), d = Math.abs(wrapAngle(Math.atan2(e.y - w.y, e.x - w.x) - w.a));
                if (d > c.arc / 2 && dist >= 10) continue;
                w.hit.add(e);
                this.hit(w.u, e, w.dmg, 0, 'ranged');
                if (e.dead) continue;
                e.hornVulnUntil = this.clock + c.vulnTime;
                if (this.big(e)) { this.enemies.slow(e, c.slow, c.slowTime); continue; }
                const k = 1 - (1 - c.pushNear) * Math.min(1, dist / c.range), nx = dist > 1 ? (e.x - w.x) / dist : Math.cos(w.a), ny = dist > 1 ? (e.y - w.y) / dist : Math.sin(w.a);
                this.pushes.push({e, nx, ny, power:c.push * k, left:c.pushTime});
            }
        }
        this.waves = this.waves.filter(w => w.r < c.range);
    }
    // Поштовх рогу розтягнутий у часі: швидкість додається рівномірно протягом pushTime, далі звичайне згасання відкидання ворога.
    // Після поштовху — сповільнення.
    updatePushes(dt) {
        const c = SKALD_PERKS.horn;
        for (const p of this.pushes) {
            const e = p.e, step = Math.min(dt, p.left); p.left -= dt;
            if (e.dead) { p.left = 0; continue; }
            const add = p.power * step / c.pushTime * 6;   // ×6 — компенсація згасання kx (exp(−12·dt)) за час поштовху
            e.kx += p.nx * add; e.ky += p.ny * add;
            if (p.left <= 0) this.enemies.slow(e, c.slow, c.slowTime);
        }
        this.pushes = this.pushes.filter(p => p.left > 0);
    }
    // ─────────── шкода по ворогах ───────────
    // Кровна помста: +n% від загону; наступні 5 АА скальда (ноти й ріг) по них ×k. Бойовий ріг: +15% вхідної шкоди.
    enemyDamageMult(e, attacker, source) {
        let m = 1;
        if (attacker?.classId && (e.hornVulnUntil ?? 0) > this.clock) m *= SKALD_PERKS.horn.vuln;
        if (!attacker?.classId || (e.feudUntil ?? 0) <= this.clock) return m;
        m *= 1 + (e.feudBonus ?? 0);
        if (attacker.classId === 'bard' && source === 'ranged') {
            const u = this.unitById(this.key(attacker)), s = u && this.st(u);
            if (s && s.feudShots > 0 && perkHas(u, 'bard.bloodfeud')) { s.feudShots--; m *= perkN(u, 'bard.bloodfeud', undefined, 'k'); this.fx('feud_hit', e.x, e.y - 6, 0, 12, .5); }
        }
        return m;
    }
    // ─────────── шкода по котах ───────────
    // Сага: −n% за строфу.
    incomingMult(u) { void u; return Math.max(.2, 1 - this.sagaGuard()); }
    // Щитова стіна: чи тримає кіт зараз щит від скальда (для малювання).
    wallFor(u) { return (u.skaldShieldUntil ?? 0) > this.clock && (u.fieldShield ?? 0) > 0 ? 1 : 0; }
    // Щитова стіна: автокаст бафа будь-якого кота — усім котам загону щит-абсорб n% макс. ХП на 2 с.
    shieldwall() {
        const n = this.perks.best('bard.shieldwall'); if (!(n > 0)) return false;
        const t = SKALD_PERKS.shieldwall.time;
        for (const a of this.perks.units) {
            a.fieldShield = Math.min((a.fieldShield ?? 0) + a.maxHp * n / 100, Math.max(12, a.maxHp * .5));
            a.fieldShieldTime = Math.max(a.fieldShieldTime ?? 0, t); a.skaldShieldUntil = this.clock + t;
        }
        return true;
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
        if (!this.perks.with('bard.saga').length && !this.poles.length && !this.perks.with('bard.barrow').length) return d;
        return d * this.incomingMult(u) * this.enemyOutMult(ax, ay, source);
    }
    // Хто влучив останнім — для Кровної помсти (afterDamaged бачить джерело).
    afterDamaged(u, dealt, ax, ay, source) { if (dealt > 0) u.lastHurt = {source, x:ax, y:ay}; }
    // ─────────── загибель і повернення ───────────
    onDown(ev) {
        // Курганний спів: падіння союзника — діяння саги «Полеглий».
        if (this.perks.with('bard.barrow').length) this.deed('fallen', ev.x, ev.y);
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
    // Мелодія спокою (id bard.rowers): нікого з ворогів ближче 120 до скальда 2 с — загін лікується на n% макс. ХП щосекунди, але не вище 30% макс. ХП.
    melody(dt) {
        const owners = this.perks.with('bard.rowers'); if (!owners.length) { this.quiet = 0; return false; }
        const c = SKALD_PERKS.melody;
        if (owners.some(u => this.near(u.x, u.y, c.quiet, 1).length)) { this.quiet = 0; return false; }
        this.quiet += dt; if (this.quiet < c.delay) return false;
        const n = this.perks.best('bard.rowers');
        for (const a of this.perks.units) {
            const cap = a.maxHp * c.cap; if (a.hp >= cap) continue;
            const amount = Math.min(a.maxHp * n / 100 * dt, cap - a.hp);
            if (a === this.squad.leader) this.squad.healLeader(amount); else this.squad.healUnit(a, amount);
        }
        this.melodyFx -= dt;
        if (this.melodyFx <= 0) { this.melodyFx = c.fx; for (const u of owners) this.fx('rowers', u.x, u.y, 0, 14, .8, {unit:this.key(u)}); }
        return true;
    }
    // ─────────── автокасти ───────────
    // Клятва: союзник із перезарядкою здібності присягає вбити k ворогів за 10 с. (Переробка — пізніше; зараз здібностей немає.)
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
        this.poles.push({owner:this.key(u), unit:u, x:e.x, y:e.y, n:perkN(u, 'bard.nithstang'), left:c.life, max:c.life, cut:0});
        this.fx('nith_plant', e.x, e.y, 0, c.radius, .9);
        playHeroAttackArt(u, Math.atan2(e.y - u.y, e.x - u.x));
        return true;
    }
    updatePoles(dt) {
        const c = SKALD_PERKS.nith;
        for (const p of this.poles) {
            p.left -= dt; p.cut -= dt;
            const cut = p.cut <= 0; if (cut) p.cut += c.cut;
            for (const e of this.near(p.x, p.y, c.radius, 24)) {
                // Замахи довші на 20% (на еліті й босах — на 10%): таймер замаху йде повільніше.
                if (e.state === 'windup') e.stateTime -= dt * (1 - 1 / (1 + c.windup * (this.big(e) ? c.big : 1)));
                // Стале сповільнення в зоні і Надріз (як у розбійниці) кожні 0.75 с.
                this.enemies.slow(e, c.slow, .2);
                if (cut) this.perks.rogue.addNotch(p.unit, e);
            }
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
        this.updateCharm(dt);
        this.updateWaves(dt);
        this.updatePushes(dt);
        this.updateOaths(dt);
        this.updatePoles(dt);
        this.updateStorms(dt);
        this.mead(dt);
        this.melody(dt);
        for (const u of this.skalds) {
            const s = this.st(u);
            if (perkHas(u, 'bard.oath')) { s.oath -= dt; if (s.oath <= 0) s.oath = this.swear(u) ? perkN(u, 'bard.oath') : .3; }
            if (perkHas(u, 'bard.nithstang')) { s.nith -= dt; if (s.nith <= 0) s.nith = this.nithstang(u) ? SKALD_PERKS.nith.every : .3; }
            if (perkHas(u, 'bard.ragnarok')) this.ragnarok(u);
        }
    }
};
// Пасивні ноти: раз на 8 с з «Нескінченною сагою» (інакше 10).
function skaldNoteEvery(u) { return perkHas(u, 'bard.endless') ? SKALD_PERKS.endless.every : CLASS_PASSIVES.bard.every; }
