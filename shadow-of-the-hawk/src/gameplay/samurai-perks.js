// Бафи самурая (у коді — swordsman): стилі АА, Кровотеча, посилення, автокасти, синергії.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS), числа без карток — SAMURAI_PERKS. Викликається з PerkSystem.
// Не заморожено: панель тюнінгу (gameplay/skill-tuning.js) пише перевизначення прямо сюди.
// Лише вигляд Медитації: скільки секунд триває вхід у позу лотоса (10 кадрів × 8 к/с) і у скільки разів швидше встає.
var MEDITATE_RISE = {introSeconds:1.25, speed:2};
var SAMURAI_PERKS = ({
    clan:{gap:.5, damage:.8, crit:.2, arc:1, pad:8, scale:.67},               // стандарт: 2 косі удари, arc — півкут, рад; scale — радіус і розмір (−1/3)
    precise:{reach:1.6, width:14, scale:1.33},                                             // довжина лінії = дальність × reach
    wanderer:{delay:2.5, gap:.12, base:2, perRate:.1, scale:1.33},
    master:{rangeMult:2, speed:260, width:12, slow:.7, slowTime:2, scale:1.33},   // scale нестандартних АА — радіус і розмір (+1/3)
    bleed:{tick:.5, time:4, perStack:.15, maxStacks:10},                       // perStack — частка Атаки за секунду на стак
    sudden:{time:5, maxStacks:5},
    iai:{stun:2},
    mortal:{per:5},
    yokogiri:{every:40, radius:45, critEvery:.9, cut:1, kick:120},
    focus:{every:1, maxStacks:5, meditateMax:8},
    hold:{below:.5, radius:45, kick:220, cooldown:30},
    lightning:{crits:3, window:2, range:150, width:16, fly:.18, returnDelay:1, procs:5, procWindow:10, critDamage:.3},   // fly — політ в один бік, с; не частіше procs разів за procWindow с; critDamage — +30% шкоди криту
    aftertaste:{time:3, cooldown:5},
    wind:{radius:20, rate:.3, time:5},
    charge:{hit:12},                                                // Ривок до позиції: радіус зіткнення (до радіуса ворога)
    ready:{hp:.9},
    laststand:{hp:.05, time:2, cooldown:60},
    meditate:{calm:1, focusEvery:2},
    rampage:{kills:5, window:1.5, crit:.33, cooldown:12}                      // Рампейдж: kills вбивств за window с — +crit шансу криту
});
var SamuraiPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.waves = []; this.bleeding = new Set; this.windHit = null;
        this.bus.on('dash', () => this.onDash());
    }
    get clock() { return this.enemies.clock; }
    get samurai() { return this.perks.units.filter(u => u.classId === 'swordsman'); }
    st(u) { return u.sf ??= {pending:[], focus:0, calm:0, sudden:0, suddenUntil:0, chain:[], yoko:SAMURAI_PERKS.yokogiri.every, yokoCritReady:0, holdReady:0, wasHigh:true,
        lastStandReady:0, kills:[], rampUntil:0, rampReady:0, afterUntil:0, afterReady:0, rushHit:new Set, lastDealt:-9, lastHurt:-9, medFocus:0, charge:SAMURAI_PERKS.wanderer.delay, flurry:0, flurryTick:0, focusMult:1, focusAt:-1}; }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(key, x, y, angle, size, life = .4, extra = {}) { size *= meleeReach({classId:'swordsman'}); this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }   // Віщування норн (скальд): більший розмір
    clear() { this.fxList.length = 0; this.waves.length = 0; }
    // Атака самурая (стат Attack) з «Готовністю» і множниками шкоди кота.
    attack(u) {
        const ready = perkHas(u, 'swordsman.ready') && u.hp >= u.maxHp * SAMURAI_PERKS.ready.hp ? perkN(u, 'swordsman.ready') : 0;
        return (classStats('swordsman').attack + ready) * formationStats(this.squad, u).damage;
    }
    // Концентрація: усі стаки йдуть у наступну шкоду самурая — будь-який удар (АА, автокаст, ривок); одночасні удари
    // (усі цілі одного замаху, один тік) отримують той самий множник.
    focusMult(u) {
        const s = this.st(u);
        if (s.focus > 0) { s.focusMult = 1 + s.focus * perkN(u, 'swordsman.focus') / 100; s.focusAt = this.clock; s.focus = 0; s.calm = 0; }
        return s.focusAt === this.clock ? s.focusMult : 1;
    }
    // Хук EnemySystem.hurt для БУДЬ-ЯКОЇ шкоди самурая: звичайна АА, скіл класу, F, бафи, снаряди.
    // Тут — єдине місце, де витрачається Концентрація й рахується «завдала шкоди» (скидає спокій і медитацію).
    // Кровотеча (тік DoT) Концентрацію не з'їдає — інакше стаки згоряли б на дрібних тіках.
    enemyDamageMult(attacker, source) {
        if (attacker?.classId !== 'swordsman' || source === 'bleed') return 1;
        const u = this.samurai.find(v => (v.id ?? 'leader') === attacker.id); if (!u) return 1;
        this.st(u).lastDealt = this.clock;
        return this.focusMult(u);
    }
    // Дальність АА: «Післясмак» додає дальності наступній атаці.
    reach(u, base) {
        const s = this.st(u); if (this.clock >= s.afterUntil) return base;
        s.afterUntil = 0; return base * (1 + perkN(u, 'swordsman.aftertaste') / 100);
    }
    slowed(e) { return (e.slowTime ?? 0) > 0 && (e.slowMult ?? 1) < 1; }
    // Удар самурая: свій кидок криту (бонуси від цілі), «Несподівана смерть», «Іай», реакції на крит/некрит.
    strike(u, e, base, o = {}) {
        if (!e || e.dead || !(base > 0)) return {dealt:0, crit:false};
        // Концентрацію додає enemies.hurt → enemyDamageMult (спільно для всієї шкоди самурая).
        const q = this.squad, s = this.st(u); let amount = base;
        if (o.aa && perkHas(u, 'swordsman.iai') && !(e.iaiBy?.has(u.id ?? 'leader'))) {
            (e.iaiBy ??= new Set).add(u.id ?? 'leader'); amount *= 1 + perkN(u, 'swordsman.iai') / 100;
            this.perks.stun(e, SAMURAI_PERKS.iai.stun); this.fx('quickdraw', e.x, e.y - 3, 0, 30, .45);
        }
        let chance = critChanceOf(u, q) + (o.crit ?? 0);
        if (perkHas(u, 'swordsman.suki') && this.slowed(e)) chance += perkN(u, 'swordsman.suki') / 100;
        if (this.clock < s.rampUntil) chance += SAMURAI_PERKS.rampage.crit;     // Рампейдж
        const crit = this.sim.rng.next() < chance;
        if (crit) amount *= (critMultOf(u) + (o.critDamage ?? 0)) * q.modifiers.get('critMult') * (1 + (this.clock < s.suddenUntil ? s.sudden * perkN(u, 'swordsman.sudden') / 100 : 0));
        amount *= q.modifiers.get('damage');
        // Анімацію crit і червоні цифри малює вигляд за прапорцем crit у події damage.
        const dealt = this.enemies.hurt(e, amount, u.x, u.y, o.kick ?? 60, o.source ?? 'melee', attackOrigin(u), crit) ?? 0;
        if (dealt > 0) s.lastDealt = this.clock;
        if (!crit && o.aa && dealt > 0) this.fx('hit', e.x, e.y - 4, 0, 22, .3);
        this.onRoll(u, e, crit);
        return {dealt, crit};
    }
    onRoll(u, e, crit) {
        const s = this.st(u), c = SAMURAI_PERKS, now = this.clock;
        if (!crit && perkHas(u, 'swordsman.sudden')) { s.sudden = Math.min(c.sudden.maxStacks, (now < s.suddenUntil ? s.sudden : 0) + 1); s.suddenUntil = now + c.sudden.time; }
        if (crit && perkHas(u, 'swordsman.yokogiri') && now >= s.yokoCritReady) { s.yokoCritReady = now + c.yokogiri.critEvery; s.yoko = Math.max(0, s.yoko - c.yokogiri.cut); }
        // Смертельний поріз: крит по цілі з 5+ стаками Кровотечі.
        if (crit && perkHas(u, 'swordsman.mortal') && !e.dead && (e.bleed?.stacks ?? 0) >= c.mortal.per) {
            const packs = Math.floor(e.bleed.stacks / c.mortal.per); e.bleed = null; this.bleeding.delete(e);
            this.enemies.hurt(e, this.attack(u) * perkN(u, 'swordsman.mortal') / 100 * packs, u.x, u.y, 80, 'perk', attackOrigin(u));
            this.fx('crit', e.x, e.y - 4, 0, 34, .5); this.fx('wound', e.x, e.y - 6, 0, 26, .5);
        }
        // Блискавичний удар: 3 крити поспіль за 2 с.
        if (perkHas(u, 'swordsman.lightning')) {
            if (crit && !s.bolt) { s.chain.push(now); while (s.chain.length && now - s.chain[0] > c.lightning.window) s.chain.shift(); if (s.chain.length >= c.lightning.crits) { s.chain.length = 0; this.tryLightning(u, now); } }
        }
    }
    addBleed(u, e) {
        if (!e || e.dead) return;
        const c = SAMURAI_PERKS.bleed, b = e.bleed ??= {stacks:0, tick:c.tick, until:0, owner:u};
        b.stacks = Math.min(c.maxStacks, b.stacks + 1); b.until = this.clock + c.time; b.owner = u; this.bleeding.add(e);
    }
    updateBleed(dt) {
        const c = SAMURAI_PERKS.bleed;
        for (const e of this.bleeding) {
            const b = e.bleed;
            if (!b || e.dead || this.clock >= b.until) { e.bleed = null; this.bleeding.delete(e); continue; }
            b.tick -= dt; if (b.tick > 0) continue; b.tick += c.tick;
            // Кровотеча від мисливця (його стріли, Яструб) рахується від його Атаки.
            const atk = b.owner?.classId === 'archer' ? this.perks.hunter.attack(b.owner) : this.attack(b.owner);
            this.enemies.hurt(e, atk * c.perStack * b.stacks * c.tick, e.x, e.y, 0, 'bleed', attackOrigin(b.owner));
        }
    }
    // ─────────── стилі АА ───────────
    basicAttack(u, attack, stats) {
        const s = perkStyle(u);
        if (s === 'precise') return this.precise(u, attack, stats);
        if (s === 'wanderer') return this.wanderer(u, attack, stats);
        if (s === 'master') return this.master(u, attack, stats);
        return this.clan(u, attack, stats);
    }
    // Ціль і кут удару; null — нікого в дальності.
    aim(u, range) { const t = this.combat.selectTargets(u, range, 1)[0]; return t ? {t, a:Math.atan2(t.y - u.y, t.x - u.x)} : null; }
    emit(u, t) { playHeroAttackArt(u, Math.atan2(t.y - u.y, t.x - u.x)); this.bus.emit('attack', {kind:'melee', classId:'swordsman', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xffffff}); }
    // Стиль клану: два косі удари з інтервалом 0.5 с по всіх у секторі перед самураєм.
    clan(u, attack, stats) {
        const c = SAMURAI_PERKS.clan, range = (this.reach(u, attack.range * stats.range) + c.pad) * c.scale, hit = this.aim(u, range);
        if (!hit) return true;
        const mult = 1;
        // Старе самолікування від влучань (LEGACY_COMBAT.sustain, у грі вимкнено) — як у звичайної ближньої АА.
        this.combat.skills?.meleeSustain(u, this.clanSlash(u, hit.a, range, mult, 1));
        this.st(u).pending.push({left:c.gap, a:hit.a, range, side:-1});
        this.emit(u, hit.t); u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    clanSlash(u, a, range, mult, side) {
        const c = SAMURAI_PERKS.clan, dmg = this.attack(u) * c.damage * mult;
        let dealt = 0;
        for (const e of this.near(u.x, u.y, range, 16)) if (Math.abs(wrapAngle(Math.atan2(e.y - u.y, e.x - u.x) - a)) <= c.arc) dealt += this.strike(u, e, dmg, {aa:true, crit:c.crit}).dealt;
        this.fx('samurai_arc', u.x + Math.cos(a) * range * .5, u.y + Math.sin(a) * range * .5 - 3, a + side * .45, range * 2.6, .42, {glow:'arc', cx:u.x, cy:u.y - 3, r:range * .85, a0:a - c.arc, a1:a + c.arc, side});
        return dealt;
    }
    // Точний удар: рубаючий удар по лінії, шанс Кровотечі.
    precise(u, attack, stats) {
        const c = SAMURAI_PERKS.precise, len = this.reach(u, attack.range * stats.range) * c.reach * c.scale, hit = this.aim(u, len);
        if (!hit) return true;
        const dmg = this.attack(u) * perkN(u, 'swordsman.style.precise') / 100, chance = perkN(u, 'swordsman.style.precise', undefined, 'k') / 100;
        let dealt = 0;
        for (const e of this.onLine(u.x, u.y, hit.a, len, c.width * c.scale)) { const r = this.strike(u, e, dmg, {aa:true}); dealt += r.dealt; if (r.dealt > 0 && this.sim.rng.next() < chance) { this.addBleed(u, e); this.fx('wound', e.x, e.y - 6, 0, 20, .5); } }
        this.combat.skills?.meleeSustain(u, dealt);
        this.fx('quickdraw', u.x + Math.cos(hit.a) * len * .5, u.y + Math.sin(hit.a) * len * .5 - 3, hit.a, len * 1.7, .42, {glow:'line', x0:u.x, y0:u.y - 3, x1:u.x + Math.cos(hit.a) * len, y1:u.y + Math.sin(hit.a) * len - 3});
        this.emit(u, hit.t); u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    onLine(x, y, a, len, width) {
        const dx = Math.cos(a), dy = Math.sin(a);
        return this.near(x, y, len + 12, 24).filter(e => { const px = e.x - x, py = e.y - y, along = px * dx + py * dy; return along >= -4 && along <= len + ENEMY_DEFS[e.defId].radius && Math.abs(px * dy - py * dx) <= width / 2 + ENEMY_DEFS[e.defId].radius; });
    }
    // Клинок мандрівника: 2.5 с готується, далі серія швидких ударів (2 + 1 за кожні 10% швидкості атаки).
    // Клинок мандрівника: АА лише чекає — заряд і серія ідуть в updateWanderer.
    wanderer(u, attack, stats) { u.atkCd = .1; return true; }
    wandererRange(u) { return (HERO_CLASSES.swordsman.attack.range * formationStats(this.squad, u).range + 6) * SAMURAI_PERKS.wanderer.scale; }
    // Підготовка 2.5 с іде завжди (і без ворогів); готовий удар чекає ворога в дальності, тоді серія.
    updateWanderer(u, dt) {
        const s = this.st(u), c = SAMURAI_PERKS.wanderer;
        if (s.flurry > 0) {
            s.flurryTick -= dt; if (s.flurryTick > 0) return;
            s.flurryTick = c.gap; s.flurry--;
            const hit = this.aim(u, s.range);
            if (hit) {
                this.strike(u, hit.t, this.attack(u) * perkN(u, 'swordsman.style.wanderer') / 100, {aa:true});
                this.fx('quickdraw', hit.t.x, hit.t.y - 3, hit.a + (s.flurry % 2 ? .6 : -.6), 52 * c.scale, .3, {glow:'slash', r:14 * c.scale});
                this.emit(u, hit.t);
            } else s.flurry = 0;
            if (s.flurry <= 0) s.charge = c.delay;
            return;
        }
        if (s.charge > 0) { s.charge = Math.max(0, s.charge - dt); return; }
        // Заряджено: чекаємо ворога в дальності.
        if (!this.aim(u, this.wandererRange(u))) return;
        const rate = formationStats(this.squad, u).rate * unitStats(u).attackSpeed / 100;
        s.range = this.reach(u, this.wandererRange(u));
        s.flurry = c.base + Math.max(0, Math.floor((rate - 1) / c.perRate + 1e-9)); s.flurryTick = 0;
        this.updateWanderer(u, 0);
    }
    // Майстер меча: дальність ×2, ріжуча хвиля крізь ворогів, сповільнення.
    master(u, attack, stats) {
        const c = SAMURAI_PERKS.master, range = (this.reach(u, attack.range * stats.range * c.rangeMult) + 6) * c.scale, hit = this.aim(u, range);
        if (!hit) return true;
        this.waves.push({owner:u, x:u.x, y:u.y, a:hit.a, left:range / c.speed, dmg:this.attack(u) * perkN(u, 'swordsman.style.master') / 100, hit:new Set});
        this.emit(u, hit.t); u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    updateWaves(dt) {
        const c = SAMURAI_PERKS.master;
        for (const w of this.waves) {
            const step = c.speed * dt; w.x += Math.cos(w.a) * step; w.y += Math.sin(w.a) * step; w.left -= dt;
            for (const e of this.near(w.x, w.y, c.width * c.scale, 12)) { if (w.hit.has(e.id)) continue; w.hit.add(e.id); const r = this.strike(w.owner, e, w.dmg, {aa:true, kick:40}); if (r.dealt > 0 && !e.dead) this.enemies.slow(e, c.slow, c.slowTime); }
        }
        this.waves = this.waves.filter(w => w.left > 0);
    }
    // ─────────── автокасти й атаки ───────────
    yokogiri(u) {
        const c = SAMURAI_PERKS.yokogiri, dmg = this.attack(u) * perkN(u, 'swordsman.yokogiri') / 100;
        for (const e of this.near(u.x, u.y, (c.radius) * meleeReach(u), 32)) this.strike(u, e, dmg, {kick:c.kick, source:'perk'});
        this.fx('warrior_spin', u.x, u.y - 4, 0, c.radius * 2.2, .55);
    }
    // Блискавичний удар: самурай стає блискавкою → летить до найдальшого ворога в радіусі 150, б'ючи всіх на шляху →
    // 1 с стоїть там → летить назад (у Deployment лишається на новому місці).
    // Ліміт: не більше procs спрацювань за procWindow секунд.
    tryLightning(u, now) {
        const c = SAMURAI_PERKS.lightning, s = this.st(u), procs = s.boltProcs ??= [];
        while (procs.length && now - procs[0] >= c.procWindow) procs.shift();
        if (procs.length >= c.procs) return false;
        if (!this.lightning(u)) return false;
        procs.push(now); return true;
    }
    lightning(u) {
        const c = SAMURAI_PERKS.lightning, list = this.near(u.x, u.y, (c.range) * meleeReach(u), 24);
        if (!list.length) return false;
        const far = list.reduce((a, b) => Math.hypot(b.x - u.x, b.y - u.y) > Math.hypot(a.x - u.x, a.y - u.y) ? b : a);
        const a = Math.atan2(far.y - u.y, far.x - u.x), back = u.mode !== 'hold';
        this.st(u).bolt = {phase:'go', t:0, x0:u.x, y0:u.y, tx:far.x - Math.cos(a) * 6, ty:far.y - Math.sin(a) * 6, x:u.x, y:u.y, a, back,
            dmg:this.attack(u) * perkN(u, 'swordsman.lightning') / 100, hit:new Set, seed:Math.floor(this.sim.rng.next() * 1000)};
        this.fx('cross', u.x, u.y - 4, a, 34, .3);
        return true;
    }
    updateBolt(u, dt) {
        const s = this.st(u), b = s.bolt, c = SAMURAI_PERKS.lightning; if (!b) return;
        b.t += dt;
        if (b.phase === 'go') {
            const k = Math.min(1, b.t / c.fly), px = b.x, py = b.y;
            b.x = b.x0 + (b.tx - b.x0) * k; b.y = b.y0 + (b.ty - b.y0) * k;
            const len = Math.hypot(b.x - px, b.y - py);
            for (const e of len > 0 ? this.onLine(px, py, Math.atan2(b.y - py, b.x - px), len, c.width) : []) if (!b.hit.has(e.id)) { b.hit.add(e.id); this.strike(u, e, b.dmg, {kick:80, source:'perk', critDamage:c.critDamage}); }
            if (k < 1) return;
            b.phase = 'hold'; b.t = 0; this.fx('cross', b.x, b.y - 4, b.a, 40, .35);
            if (!b.back) { u.x = b.tx; u.y = b.ty; const g = this.squad.groups.find(g => g.units.includes(u)); if (g) { g.cx = b.tx; g.cy = b.ty; } s.bolt = null; }
            return;
        }
        if (b.phase === 'hold') { if (b.t >= c.returnDelay) { b.phase = 'back'; b.t = 0; b.x0 = b.tx; b.y0 = b.ty; b.backHit = new Set; this.fx('cross', b.x, b.y - 4, b.a, 30, .3); } return; }
        // Назад — до того місця, де самурай зараз у загоні, без обмеження дальності; б'є всіх на зворотному шляху.
        const k = Math.min(1, b.t / c.fly), px = b.x, py = b.y;
        b.x = b.x0 + (u.x - b.x0) * k; b.y = b.y0 + (u.y - b.y0) * k;
        const back = Math.hypot(b.x - px, b.y - py);
        for (const e of back > 0 ? this.onLine(px, py, Math.atan2(b.y - py, b.x - px), back, c.width) : []) if (!b.backHit.has(e.id)) { b.backHit.add(e.id); this.strike(u, e, b.dmg, {kick:80, source:'perk', critDamage:c.critDamage}); }
        if (k >= 1) s.bolt = null;
    }
    // «Я їх затримаю»: ХП нижче 50% — вихід із загону, відкидання й шкода довкола.
    hold(u) {
        const c = SAMURAI_PERKS.hold, s = this.st(u);
        s.holdReady = this.clock + c.cooldown;
        if (u !== this.squad.leader && u.mode === 'chain') this.perks.mage.detach(u);
        const dmg = this.attack(u) * perkN(u, 'swordsman.hold') / 100;
        for (const e of this.near(u.x, u.y, (c.radius) * meleeReach(u), 32)) this.strike(u, e, dmg, {kick:c.kick, source:'perk'});
        this.fx('cleave', u.x, u.y - 4, 0, c.radius * 2, .5); this.fx('cross', u.x, u.y - 4, 0, 40, .45);
    }
    // ─────────── шкода по самураю ───────────
    incoming(u, d) {
        if (u.classId !== 'swordsman' || d <= 0) return d;
        const s = this.st(u), c = SAMURAI_PERKS.laststand;
        // Останній бій: ХП нижче 5% — 2 с безсмертя (ХП не падає нижче 1).
        if ((s.immortal ?? 0) > 0) return Math.min(d, Math.max(0, u.hp - 1));
        if (perkHas(u, 'swordsman.laststand') && this.clock >= s.lastStandReady && u.hp - d < u.maxHp * c.hp) {
            s.lastStandReady = this.clock + c.cooldown; s.immortal = c.time; u.lastStandLeft = c.time; u.lastStandBonus = perkN(u, 'swordsman.laststand') / 100;
            this.fx('cross', u.x, u.y - 6, 0, 36, .6);
            return Math.min(d, Math.max(0, u.hp - 1));
        }
        return d;
    }
    afterDamaged(u, dealt) {
        if (u.classId !== 'swordsman' || !(dealt > 0)) return;
        const s = this.st(u); s.lastHurt = this.clock;
        const low = u.hp < u.maxHp * SAMURAI_PERKS.hold.below;
        if (low && s.wasHigh && perkHas(u, 'swordsman.hold') && this.clock >= s.holdReady) this.hold(u);
        s.wasHigh = !low;
    }
    onKill(ev) {
        const u = this.samurai.find(u => (u.id ?? 'leader') === ev.attackerId); if (!u) return;
        const s = this.st(u), now = this.clock;
        // Рампейдж: 5+ вбивств за 1.5 с — +33% шансу криту на {n} с; перезарядка 12 с.
        if (perkHas(u, 'swordsman.rampage')) {
            const r = SAMURAI_PERKS.rampage;
            s.kills.push(now); while (s.kills.length && now - s.kills[0] > r.window) s.kills.shift();
            if (s.kills.length >= r.kills && now >= s.rampReady) { s.rampUntil = now + perkN(u, 'swordsman.rampage'); s.rampReady = now + r.cooldown; s.kills.length = 0; this.fx('crit', u.x, u.y - 12, 0, 30, .6); }
        }
        if (!perkHas(u, 'swordsman.aftertaste')) return;
        const c = SAMURAI_PERKS.aftertaste; if (now < s.afterReady) return;
        s.afterReady = now + c.cooldown; s.afterUntil = now + c.time;
    }
    // Наче вітер: ривок загону — самурай б'є всіх, повз кого проходить лідер, і +30% швидкості атаки.
    onDash() {
        const list = this.perks.with('swordsman.wind'); if (!list.length) return;
        this.windHit = new Set;
        for (const u of list) { u.windLeft = SAMURAI_PERKS.wind.time; u.windRate = SAMURAI_PERKS.wind.rate; }
    }
    updateWind() {
        const h = this.squad.leader; if (!this.windHit) return;
        if (!((h.dashTimeLeft ?? 0) > 0)) { this.windHit = null; return; }
        for (const e of this.near(h.x, h.y, this.squad.cfg.leaderRadius + SAMURAI_PERKS.wind.radius, 16)) {
            if (this.windHit.has(e.id)) continue; this.windHit.add(e.id);
            for (const u of this.perks.with('swordsman.wind')) { this.strike(u, e, this.attack(u) * perkN(u, 'swordsman.wind') / 100, {source:'perk', kick:60}); this.fx('quickdraw', e.x, e.y - 3, Math.atan2(e.y - h.y, e.x - h.x), 30, .3); }
        }
    }
    // Де малювати самурая під час Блискавичного удару із загону.
    // Під час польоту самурай — лише блискавка (спрайт сховано), на місці удару — видно 1 с.
    viewOverride(u) { const b = u.sf?.bolt; if (!b) return null; return {x:b.x, y:b.y, angle:b.a, alpha:b.phase === 'hold' ? 1 : 0}; }
    update(dt) {
        const now = this.clock, c = SAMURAI_PERKS;
        this.updateBleed(dt); this.updateWaves(dt); this.updateWind();
        for (const u of this.perks.units) {
            u.windLeft = Math.max(0, (u.windLeft ?? 0) - dt); u.lastStandLeft = Math.max(0, (u.lastStandLeft ?? 0) - dt);
        }
        for (const u of this.samurai) {
            const s = this.st(u);
            s.immortal = Math.max(0, (s.immortal ?? 0) - dt);
            this.updateBolt(u, dt);
            // Другий удар стилю клану.
            for (const p of s.pending) { p.left -= dt; if (p.left <= 0) this.clanSlash(u, p.a, p.range, 1, p.side); }
            s.pending = s.pending.filter(p => p.left > 0);
            if (perkStyle(u) === 'wanderer') this.updateWanderer(u, dt);
            // Йокогірі.
            if (perkHas(u, 'swordsman.yokogiri')) { s.yoko -= dt; if (s.yoko <= 0 && this.near(u.x, u.y, (c.yokogiri.radius) * meleeReach(u), 1).length) { s.yoko = c.yokogiri.every; this.yokogiri(u); } else if (s.yoko <= 0) s.yoko = 0; }
            // Концентрація: кожна секунда без шкоди — стак.
            const max = perkHas(u, 'swordsman.meditate') ? c.focus.meditateMax : c.focus.maxStacks;
            if (perkHas(u, 'swordsman.focus')) {
                if (now - s.lastDealt < dt * 1.5) s.calm = 0; else { s.calm += dt * (u.ds?.on && u.ds.calm ? DEPLOY_SKILLS.swordsman.focusMult : 1); if (s.calm >= c.focus.every) { s.calm -= c.focus.every; s.focus = Math.min(max, s.focus + 1); } }
            }
            // Медитація: поза загоном, без шкоди в обидва боки.
            const calm = isDeployed(u) && now - s.lastDealt >= c.meditate.calm && now - s.lastHurt >= c.meditate.calm;
            if (perkHas(u, 'swordsman.meditate') && calm) {
                if (u.hp < u.maxHp) { if (u === this.squad.leader) this.squad.healLeader(u.maxHp * perkN(u, 'swordsman.meditate') / 100 * dt, u); else this.squad.healUnit(u, u.maxHp * perkN(u, 'swordsman.meditate') / 100 * dt, u); }
                s.medFocus += dt; if (s.medFocus >= c.meditate.focusEvery) { s.medFocus -= c.meditate.focusEvery; s.focus = Math.min(max, s.focus + 1); this.fx('xp_pickup', u.x, u.y - 12, 0, 18, .6); }
                s.meditating = true;
                // Час у медитації: рендер грає вхід у позу лотоса, далі — цикл флейти.
                s.medTime = (s.medTime ?? 0) + dt;
            } else {
                // Встає: зворотний вхід із того кадру, на якому перервали (лише вигляд).
                if (s.meditating) s.medRise = Math.min(s.medTime ?? 0, MEDITATE_RISE.introSeconds);
                s.medFocus = 0; s.meditating = false; s.medTime = 0;
            }
            s.medRise = Math.max(0, (s.medRise ?? 0) - dt * MEDITATE_RISE.speed);
            // Ривок до позиції: поки біжить до точки Deploy — швидше (deployRush читає squad) і б'є всіх, на кого налітає (раз на ворога за ривок).
            const rushing = perkHas(u, 'swordsman.charge') && (u.mode === 'travel' || (u.mode === 'hold' && !u.deployArrived));
            u.deployRush = rushing ? 1 + perkN(u, 'swordsman.charge') / 100 : 1;
            if (!rushing) s.rushHit.clear();
            else for (const e of this.near(u.x, u.y, (c.charge.hit + 16) * meleeReach(u), 12)) {
                if (s.rushHit.has(e.id) || Math.hypot(e.x - u.x, e.y - u.y) > c.charge.hit + (ENEMY_DEFS[e.defId]?.radius ?? 6)) continue;
                s.rushHit.add(e.id);
                this.strike(u, e, this.attack(u) * perkN(u, 'swordsman.charge', undefined, 'k') / 100, {source:'perk', kick:90});
                this.fx('cross', e.x, e.y - 3, 0, 22, .3);
            }
        }
        for (const f of this.fxList) f.life -= dt;
        this.fxList = this.fxList.filter(f => f.life > 0);
    }
};
