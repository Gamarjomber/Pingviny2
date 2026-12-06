// Бафи мисливця (у коді — archer): стилі АА (Зазубрені стріли, Віяло, Сигнальна стріла), Сагайдак і наконечники,
// чистий DD, підтримка, Яструб і картки за роллю лідера. Дані й тексти — gameplay/perks-data.js (PERK_DEFS, id archer.*),
// числа без карток — HUNTER_PERKS. Викликається з PerkSystem (gameplay/perks.js). Опис — docs/HUNTER_PERKS.md.
// Своїх дебафів мисливець не має: накладає Кровотечу самурая, Горіння мага й Надріз розбійниці (їхні ж правила),
// тож картки інших класів, зав'язані на ці дебафи, працюють і від його стріл.
// Не заморожено: панель тюнінгу (gameplay/skill-tuning.js) пише перевизначення прямо сюди.
var HUNTER_PERKS = ({
    hunting:{speed:260},                                              // стандарт: одна стріла 100% (не картка)
    fan:{arrows:3, spread:.2618, rangeMult:.8},                       // віяло 30°: крайні стріли на ±15°
    signal:{damage:.7, time:3},                                       // Сигнальна стріла: слабкий постріл, мітка на 3 с
    dynamite:{damage:.4, radius:20, burn:.5},                         // наконечник Динаміт: вибух 40% Атаки, Горіння з шансом 50%
    tar:{radius:20, cooldown:3},                                      // Вибух смоли: КД на ціль 3 с
    thrill:{radius:60, max:8},                                        // Мисливський азарт: вороги в радіусі 60, не більше 8
    freshblood:{time:5, max:5},
    prepared:{every:2},                                               // Заготовлені стріли: 1 за 2 с у загоні
    herbs:{rate:.15, time:3},
    net:{radius:30, range:160, fly:.3},                               // fly — політ сітки до групи (лише вигляд, ефект одразу)
    trap:{range:120, radius:8, stun:1.5, slowRadius:25, slow:.4, slowTime:2, life:10},
    hawk:{range:170, fly:.28, back:.45, perch:14},                   // fly — пікірування до цілі, back — повернення, с
    claws:{hits:3, damage:.6, gap:.12},                               // Вишкіл «Кігті»: 3 удари по 60% замість одного
    sentinel:{every:4, radius:70, orbit:26, orbitSpeed:1.6},          // Вишкіл «Вартовий»: перехоплює ворожий снаряд біля загону
    scout:{bonus:.15, time:3},                                        // Вишкіл «Розвідник»
    horn:{rate:.15, time:4},                                          // Мисливський ріг
    rain:{slow:.3, slowTime:2},                                       // Злива стріл (картка лідера)
    tower:{quiver:.3, ring:26},                                       // Мисливська вишка: +30% шансу Сагайдака в Deploy; капкани на колі
    ambush:{range:.5, trigger:40, stun:1, every:6}                    // Засідка (Deploy-скіл): +50% дальності АА, капкан біля схованки
});
// Картки з вибором типу: наконечник Сагайдака, тип Окутих кігтів, Вишкіл яструба.
var HUNTER_TIP_CARDS = Object.freeze({jagged:'archer.tip.jagged', dynamite:'archer.tip.dynamite', blade:'archer.tip.blade'});
var HUNTER_CLAW_CARDS = Object.freeze({jagged:'archer.claw.jagged', tar:'archer.claw.tar', blade:'archer.claw.blade'});
var HUNTER_TRAINING_CARDS = Object.freeze({claws:'archer.training.claws', sentinel:'archer.training.sentinel', scout:'archer.training.scout'});
function hunterChoice(u, cards) { for (const [k, id] of Object.entries(cards)) if (perkHas(u, id)) return k; return null; }
// Мисливський азарт: +n% швидкості атаки за кожного ворога в радіусі 60 (рахує HunterPerks.update).
function hunterThrillRate(u) { return u?.classId === 'archer' && perkHas(u, 'archer.thrill') ? Math.min(HUNTER_PERKS.thrill.max, u.hf?.crowd ?? 0) * perkN(u, 'archer.thrill') / 100 : 0; }
// Свіжа кров: +n% шкоди за стак (до 5), стаки живуть 5 с від останнього.
function hunterFreshBlood(u) { const s = u?.hf; return s && (s.bloodUntil ?? 0) > (s.now ?? 0) ? s.blood * perkN(u, 'archer.freshblood') / 100 : 0; }
// Скільки живе спалах у fxList, с: не менше за довжину кліпу pixelfx (rendering/perk-effects.js, HUNTER_ART).
var HUNTER_FX_LIFE = Object.freeze({bleed:.64, notch:.5, dynamite:1.6, tar:1.7, prepared:.64, gift:.64, gift_hit:.72, blood:.64, herbs:1.12, horn:1.02, trap_set:.82, trap_snap:.82, claws:.5, intercept:.72, hide_in:.82});
var HunterPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.traps = []; this.nets = []; this.hawks = new Map;
        this.bus.on('abilityStart', () => this.onLeaderF());
        this.bus.on('damage', e => this.onDamage(e));
    }
    get clock() { return this.enemies.clock; }
    get hunters() { return this.perks.units.filter(u => u.classId === 'archer'); }
    st(u) { return u.hf ??= {blood:0, bloodUntil:0, stock:0, stockT:0, share:0, herbs:0, net:0, trap:0, hawk:0, sentinel:0, crowd:0, signal:null, ambush:0, now:0}; }
    key(u) { return u.id ?? 'leader'; }
    byId(id) { return this.hunters.find(u => this.key(u) === id); }
    clear() { this.fxList.length = 0; this.traps.length = 0; this.nets.length = 0; this.hawks.clear(); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    // Ефект для малювання (rendering/perk-effects.js, drawHunterPerks): key — кліп pixelfx або процедурний вигляд.
    fx(key, x, y, angle, size, life = .5, extra = {}) { life = Math.max(life, HUNTER_FX_LIFE[key] ?? 0); this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }
    // Атака мисливця = шкода стандартної стріли (як була до карток), з множниками кота.
    attack(u) { return this.perks.aa(u); }
    range(u) { return HERO_CLASSES.archer.attack.range * formationStats(this.squad, u).range * (deployArrived(u) && u.ds?.on ? 1 + HUNTER_PERKS.ambush.range : 1); }
    hit(u, e, amount, kick = 0, source = 'perk') { return this.perks.hit(u, e, amount, kick, source); }
    heal(a, amount) { if (a === this.squad.leader) this.squad.healLeader(amount); else this.squad.healUnit(a, amount); }
    // ─────────── дебафи (чужі) ───────────
    // Позначка «на ворогові дебаф мисливця» — для Свіжої крові.
    tag(u, e) { (e.huntBy ??= new Set).add(this.key(u)); }
    bleed(u, e) { if (!e || e.dead) return; this.perks.samurai.addBleed(u, e); this.tag(u, e); this.fx('bleed', e.x, e.y - 6, 0, 14, .35); }
    burn(u, e) { if (!e || e.dead) return; this.enemies.burn(e); this.tag(u, e); }
    notch(u, e) { if (!e || e.dead || e.notch) return; this.perks.rogue.addNotch(u, e); this.tag(u, e); this.fx('notch', e.x, e.y - 6, 0, 16, .35); }
    // Наконечник Сагайдака (owner — чий Сагайдак; Динаміт вибухає і в руках союзника). Без Сагайдака — Надріз.
    tip(owner, e, type = hunterChoice(owner, HUNTER_TIP_CARDS)) {
        if (!e || e.dead) return;
        if (type === 'jagged') this.bleed(owner, e);
        else if (type === 'dynamite') this.dynamite(owner, e.x, e.y);
        else this.notch(owner, e);
    }
    dynamite(u, x, y) {
        const c = HUNTER_PERKS.dynamite, dmg = this.attack(u) * c.damage, fire = this.sim.rng.next() < c.burn;
        for (const e of this.near(x, y, c.radius, 16)) { this.hit(u, e, dmg, 60); if (fire) this.burn(u, e); else this.tag(u, e); }
        this.fx('dynamite', x, y, 0, c.radius, .55);
    }
    // Шанс наконечника: ранг Сагайдака (+30% у Deploy з Мисливською вишкою).
    quiverChance(u) {
        if (!perkHas(u, 'archer.quiver')) return 0;
        return perkN(u, 'archer.quiver') / 100 + (perkHas(u, 'archer.tower') && deployArrived(u) && u.ds?.on ? HUNTER_PERKS.tower.quiver : 0);
    }
    // ─────────── стріли ───────────
    // Стріла в combat.projectiles; влучання — onArrowHit (через PerkSystem.onProjectileHit). o.mult — множник шкоди,
    // o.tip — гарантований наконечник, o.signal — стріла-мітка.
    arrow(u, a, o = {}) {
        const speed = o.speed ?? HUNTER_PERKS.hunting.speed, range = o.range ?? this.range(u), base = this.attack(u) * (o.mult ?? 1);
        const p = {x:u.x, y:u.y, vx:Math.cos(a) * speed, vy:Math.sin(a) * speed, damage:rollDamage(base, this.squad, this.sim.rng, u), life:range * 1.4 / speed, radius:2,
            pierceLeft:0, color:o.color ?? HERO_CLASSES.archer.attack.color, visual:'arrow', infused:!!o.infused, sourceUnit:u, sourceClass:'archer', origin:attackOrigin(u),
            hit:new Set, dead:false, sustainSpent:!!o.secondary, hunt:{style:o.style ?? perkStyle(u), tip:!!o.tip, signal:!!o.signal, aa:o.aa !== false}};
        this.combat.projectiles.push(p);
        return p;
    }
    emit(u, a, t) {
        playHeroAttackArt(u, a);
        this.bus.emit('attack', {kind:'projectile', classId:'archer', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, moving:heroGaits.get(u)?.moving ?? false, color:HERO_CLASSES.archer.attack.color});
    }
    // ─────────── стилі АА ───────────
    // Стандартна стріла без карток лишається в звичайному циклі (combat-system); тут — стилі, Засідка й Заготовлені стріли.
    basicAttack(u, attack, stats) {
        const style = perkStyle(u), s = this.st(u), deployed = deployArrived(u) && u.ds?.on;
        const stocked = deployed && s.stock > 0;
        if (style === 'hunting' && !deployed) return false;
        const t = this.combat.selectTargets(u, this.range(u), 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x), kindle = (u.kindleTime ?? 0) > 0; u.kindleTime = 0;
        // Заготовлена стріла: гарантований наконечник і +k% шкоди (одна на АА; на Віяло — на всі три).
        let mult = 1, tip = false;
        if (stocked) { s.stock--; mult += perkN(u, 'archer.prepared', undefined, 'k') / 100; tip = true; this.fx('prepared', u.x, u.y - 14, a, 14, .35); }
        if (style === 'jagged') this.arrow(u, a, {mult:mult * perkN(u, 'archer.style.jagged') / 100, tip, infused:kindle, style, color:0xd06a5a});
        else if (style === 'fan') {
            const c = HUNTER_PERKS.fan, each = perkN(u, 'archer.style.fan') / 100;
            for (let i = 0; i < c.arrows; i++) { const k = c.arrows > 1 ? i / (c.arrows - 1) * 2 - 1 : 0; this.arrow(u, a + k * c.spread, {mult:mult * each, tip, infused:kindle && i === 1, style, range:this.range(u) * c.rangeMult, secondary:i !== 1}); }
        } else if (style === 'signal') this.arrow(u, a, {mult:mult * HUNTER_PERKS.signal.damage, tip, infused:kindle, style, signal:true, color:0xffd36a});
        else this.arrow(u, a, {mult, tip, infused:kindle, style});
        this.emit(u, a, t);
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true;
        return true;
    }
    // Влучання будь-якої стріли мисливця (і стандартної з combat-system): стилі, Вибух смоли, Сагайдак.
    onArrowHit(u, e, p) {
        const h = p.hunt ?? {style:perkStyle(u), aa:true};
        if (e.dead && !h.tip) return;
        if (h.style === 'jagged' && !e.dead && this.sim.rng.next() < perkN(u, 'archer.style.jagged', undefined, 'k') / 100) this.bleed(u, e);
        if (h.signal && !e.dead) this.mark(u, e);
        this.tarBurst(u, e);
        if (h.tip || (h.aa !== false && this.sim.rng.next() < this.quiverChance(u))) this.tip(u, e);
    }
    // Сигнальна стріла: ціль 3 с отримує від загону +n% (від кожного мисливця — лише одна ціль одночасно).
    mark(u, e) {
        const s = this.st(u), old = s.signal;
        if (old && old !== e && old.signalOwner === this.key(u)) { old.signalUntil = 0; }
        e.signalUntil = this.clock + HUNTER_PERKS.signal.time; e.signalBonus = perkN(u, 'archer.style.signal') / 100; e.signalOwner = this.key(u);
        s.signal = e; this.tag(u, e);
    }
    // Вибух смоли: стріла в палаючого ворога підриває горіння (n% у радіусі 20), горіння знімається; КД на ціль 3 с.
    tarBurst(u, e) {
        if (!perkHas(u, 'archer.tar') || (e.burnUntil ?? 0) <= this.clock || (e.tarReady ?? 0) > this.clock) return false;
        const c = HUNTER_PERKS.tar, dmg = this.attack(u) * perkN(u, 'archer.tar') / 100;
        e.burnUntil = 0; e.burnStrongUntil = 0; e.tarReady = this.clock + c.cooldown;
        for (const m of this.near(e.x, e.y, c.radius, 16)) this.hit(u, m, dmg, 70);
        this.fx('tar', e.x, e.y, 0, c.radius, .6);
        return true;
    }
    // ─────────── шкода по ворогах ───────────
    enemyDamageMult(e, attacker, source) {
        if (!attacker?.classId) return 1;
        const now = this.clock;
        let m = 1;
        if ((e.signalUntil ?? 0) > now) m *= 1 + (e.signalBonus ?? 0);                       // Сигнальна стріла
        if ((e.scoutUntil ?? 0) > now) m *= 1 + HUNTER_PERKS.scout.bonus;                    // Розвідник (Вишкіл яструба)
        const weak = this.perks.best('archer.weakspot');                                    // Слабке місце: ≥2 типи дебафів
        if (weak > 0 && this.perks.rogue.debuffs(e) >= 2) m *= 1 + weak / 100;
        // Розрив: АА мисливця по цілі з Кровотечею — +n% за кожен стак (чий завгодно).
        if (attacker.classId === 'archer' && source === 'ranged' && e.bleed?.stacks) {
            const u = this.byId(attacker.id); if (u && perkHas(u, 'archer.rend')) m *= 1 + e.bleed.stacks * perkN(u, 'archer.rend') / 100;
        }
        return m;
    }
    // Свіжа кров: вбивство ворога з дебафом мисливця — стак тому мисливцю.
    onEnemyKilled(e) {
        if (!e.huntBy) return;
        for (const id of e.huntBy) {
            const u = this.byId(id); if (!u || !perkHas(u, 'archer.freshblood')) continue;
            const s = this.st(u), c = HUNTER_PERKS.freshblood;
            s.blood = Math.min(c.max, (s.bloodUntil > this.clock ? s.blood : 0) + 1); s.bloodUntil = this.clock + c.time;
            this.fx('blood', u.x, u.y - 16, 0, 10, .45, {unit:id});
        }
    }
    // Роздача стріл: наступна АА союзника (ближній бій, стріла, куля, замах) накладає наконечник Сагайдака мисливця.
    onDamage(ev) {
        if (ev.kind !== 'enemy' || !ev.attackerId || !['melee', 'ranged', 'sweep'].includes(ev.source)) return;
        const a = this.perks.units.find(v => (v.id ?? 'leader') === ev.attackerId);
        if (!a?.huntGift) return;
        const owner = this.byId(a.huntGift); a.huntGift = null;
        const e = this.enemies.list.find(m => m.id === ev.enemyId);
        if (owner && e) { this.tip(owner, e, hunterChoice(owner, HUNTER_TIP_CARDS) ?? 'blade'); this.fx('gift_hit', e.x, e.y - 4, 0, 12, .35); }
    }
    // ─────────── Злива (F мисливця) і Мисливський ріг ───────────
    rainBonus(h) { return h?.classId === 'archer' ? perkN(h, 'archer.rain') : 0; }
    onRainHit(h, e) {
        if (!e || h?.classId !== 'archer') return;
        if (perkHas(h, 'archer.rain') && !e.dead) this.enemies.slow(e, 1 - HUNTER_PERKS.rain.slow, HUNTER_PERKS.rain.slowTime);
        if (perkHas(h, 'archer.rain') && this.sim.rng.next() < this.quiverChance(h)) this.tip(h, e);
    }
    // Ріг: коли лідер (будь-хто) використовує F — загону −n% поточних перезарядок і +15% швидкості атаки на 4 с.
    onLeaderF() {
        const n = this.perks.best('archer.horn'); if (!(n > 0)) return;
        const cut = 1 - n / 100;
        for (const a of this.perks.units) {
            if (a.skillCd > 0) a.skillCd *= cut;
            if (a.atkCd > 0) a.atkCd *= cut;
            for (const s of [a.hf, a.wf, a.gf]) if (s) for (const k of ['warcry', 'leap', 'axe', 'guardian', 'deadshot', 'bomb', 'share', 'herbs', 'net', 'trap', 'hawk']) if (s[k] > 0) s[k] *= cut;
            a.hornLeft = HUNTER_PERKS.horn.time;
        }
        const src = this.hunters.find(u => perkHas(u, 'archer.horn')) ?? this.squad.leader;
        this.fx('horn', src.x, src.y, 0, 60, .9, {unit:this.key(src)});
    }
    // ─────────── підтримка: автокасти ───────────
    // Центр найщільнішої групи в радіусі range від мисливця (ворог з найбільшою кількістю сусідів у r).
    densest(u, range, r) {
        const list = this.near(u.x, u.y, range, 32); let best = null, n = 0;
        for (const e of list) { const k = this.near(e.x, e.y, r, 16).length; if (k > n) { n = k; best = e; } }
        return best;
    }
    share(u) {
        const allies = this.perks.units.filter(a => a !== u);
        if (!allies.length || !this.near(u.x, u.y, 220, 1).length) return false;
        for (const a of allies) { a.huntGift = this.key(u); this.fx('gift', a.x, a.y - 18, Math.atan2(a.y - u.y, a.x - u.x), 12, .6, {unit:a.id ?? 'leader', fromX:u.x, fromY:u.y}); }
        return true;
    }
    herbs(u) {
        const list = this.perks.units.filter(a => a.hp < a.maxHp); if (!list.length) return false;
        const a = list.reduce((b, x) => x.hp / x.maxHp < b.hp / b.maxHp ? x : b, list[0]);
        this.heal(a, a.maxHp * perkN(u, 'archer.herbs', undefined, 'k') / 100);
        a.herbsLeft = HUNTER_PERKS.herbs.time;
        this.fx('herbs', a.x, a.y, 0, 20, 1, {unit:a.id ?? 'leader'});
        return true;
    }
    net(u) {
        const c = HUNTER_PERKS.net, e0 = this.densest(u, c.range, c.radius); if (!e0) return false;
        const t = perkN(u, 'archer.net', undefined, 'k');
        for (const e of this.near(e0.x, e0.y, c.radius, 24)) { this.perks.stun(e, t); this.tag(u, e); }
        this.nets.push({x:e0.x, y:e0.y, fromX:u.x, fromY:u.y, r:c.radius, life:t + c.fly, max:t + c.fly, fly:c.fly});
        playHeroAttackArt(u, Math.atan2(e0.y - u.y, e0.x - u.x));
        return true;
    }
    trapAt(u, x, y, o = {}) {
        if (this.traps.length >= 24) this.traps.shift();
        this.traps.push({owner:u, x, y, life:o.life ?? HUNTER_PERKS.trap.life, max:o.life ?? HUNTER_PERKS.trap.life, damage:o.damage ?? 0, stun:o.stun ?? HUNTER_PERKS.trap.stun, slow:o.slow !== false, armed:true, ambush:!!o.ambush});
        this.fx('trap_set', x, y, 0, 12, .35);
    }
    trap(u) {
        const c = HUNTER_PERKS.trap, e = this.densest(u, c.range, c.slowRadius); if (!e) return false;
        this.trapAt(u, e.x, e.y, {damage:this.attack(u) * perkN(u, 'archer.trap', undefined, 'k') / 100});
        return true;
    }
    updateTraps(dt) {
        const c = HUNTER_PERKS.trap;
        for (const t of this.traps) {
            t.life -= dt;
            if (!t.armed || t.life <= 0) continue;
            const e = this.near(t.x, t.y, c.radius, 4).find(m => !m.dead && !(m.dropLeft > 0));
            if (!e) continue;
            t.armed = false; t.life = Math.min(t.life, .5);
            const u = t.owner;
            if (t.damage > 0) this.hit(u, e, t.damage, 0);
            this.perks.stun(e, t.stun); this.tag(u, e);
            if (t.slow) for (const m of this.near(t.x, t.y, c.slowRadius, 16)) if (m !== e) this.enemies.slow(m, 1 - c.slow, c.slowTime);
            this.fx('trap_snap', t.x, t.y, 0, c.slowRadius, .55);
        }
        this.traps = this.traps.filter(t => t.life > 0);
    }
    // ─────────── Яструб ───────────
    hawkOf(u) {
        let h = this.hawks.get(this.key(u));
        if (!h) { h = {owner:this.key(u), x:u.x, y:u.y - HUNTER_PERKS.hawk.perch, state:'perch', t:0, angle:0, hits:0}; this.hawks.set(this.key(u), h); }
        return h;
    }
    // Ціль: ворог, що замахується на союзника; інакше найближчий.
    hawkTarget(u) {
        const c = HUNTER_PERKS.hawk;
        const swing = this.near(u.x, u.y, c.range, 32).find(e => e.state === 'windup' || e.state === 'lunge');
        return swing ?? this.near(u.x, u.y, c.range, 1)[0] ?? null;
    }
    hawk(u) {
        const e = this.hawkTarget(u); if (!e) return false;
        const h = this.hawkOf(u); h.state = 'dive'; h.t = 0; h.fromX = h.x; h.fromY = h.y; h.target = e; h.hits = 0; h.next = 0;
        return true;
    }
    hawkStrike(u, h, e) {
        const train = hunterChoice(u, HUNTER_TRAINING_CARDS), c = HUNTER_PERKS;
        const dmg = this.attack(u) * perkN(u, 'archer.hawk', undefined, 'k') / 100 * (1 + perkN(u, 'archer.claws') / 100) * (train === 'claws' ? c.claws.damage : 1);
        this.hit(u, e, dmg, 50, 'perk');
        if (!e.dead && (e.state === 'windup' || e.state === 'lunge')) { e.state = 'recover'; e.stateTime = 0; e.hitCd = Math.max(e.hitCd ?? 0, .35); }
        if (perkHas(u, 'archer.claws')) { const k = hunterChoice(u, HUNTER_CLAW_CARDS); if (k === 'jagged') this.bleed(u, e); else if (k === 'tar') this.burn(u, e); else if (k === 'blade') this.notch(u, e); }
        if (train === 'scout') e.scoutUntil = this.clock + c.scout.time;
        this.fx('claws', e.x, e.y - 4, h.angle, 18, .3);
    }
    updateHawk(u, s, dt) {
        const c = HUNTER_PERKS, h = this.hawkOf(u), train = hunterChoice(u, HUNTER_TRAINING_CARDS);
        h.t += dt;
        if (h.state === 'dive') {
            const e = h.target;
            if (!e || e.dead) { h.state = 'back'; h.t = 0; h.fromX = h.x; h.fromY = h.y; return; }
            const k = clamp(h.t / c.hawk.fly, 0, 1), px = h.x, py = h.y;
            h.x = h.fromX + (e.x - h.fromX) * k; h.y = h.fromY + (e.y - 6 - h.fromY) * k; h.angle = Math.atan2(h.y - py, h.x - px) || h.angle;
            if (k < 1) return;
            const hits = train === 'claws' ? c.claws.hits : 1;
            if (h.t - c.hawk.fly >= h.next && h.hits < hits) { this.hawkStrike(u, h, e); h.hits++; h.next += c.claws.gap; }
            if (h.hits >= hits) { h.state = 'back'; h.t = 0; h.fromX = h.x; h.fromY = h.y; }
            return;
        }
        // Вартовий кружляє над загоном (навколо лідера); інакше — сидить над мисливцем.
        const home = train === 'sentinel'
            ? {x:this.squad.leader.x + Math.cos(this.clock * c.sentinel.orbitSpeed) * c.sentinel.orbit, y:this.squad.leader.y - 20 + Math.sin(this.clock * c.sentinel.orbitSpeed) * c.sentinel.orbit * .5}
            : {x:u.x + 4, y:u.y - c.hawk.perch};
        if (h.state === 'back') {
            const k = clamp(h.t / c.hawk.back, 0, 1), px = h.x, py = h.y;
            h.x = h.fromX + (home.x - h.fromX) * (k * k * (3 - 2 * k)); h.y = h.fromY + (home.y - h.fromY) * (k * k * (3 - 2 * k)); h.angle = Math.atan2(h.y - py, h.x - px) || h.angle;
            if (k >= 1) { h.state = train === 'sentinel' ? 'circle' : 'perch'; h.t = 0; }
            return;
        }
        const px = h.x; h.x = home.x; h.y = home.y; h.state = train === 'sentinel' ? 'circle' : 'perch';
        if (train === 'sentinel') h.angle = this.clock * c.sentinel.orbitSpeed + Math.PI / 2; else h.angle = u.heading ?? 0;
        // Вартовий: раз на 4 с перехоплює ворожий снаряд поруч із загоном.
        if (train === 'sentinel') {
            s.sentinel -= dt;
            if (s.sentinel <= 0) {
                const m = this.enemies.missiles.find(m => m.life > 0 && this.perks.units.some(a => Math.hypot(a.x - m.x, a.y - m.y) <= c.sentinel.radius));
                if (m) { m.life = 0; s.sentinel = c.sentinel.every; this.fx('intercept', m.x, m.y, Math.atan2(m.vy, m.vx), 14, .4); }
                else s.sentinel = .2;
            }
        }
        void px;
    }
    // ─────────── Засідка (Deploy-скіл) і Мисливська вишка ───────────
    onDeploy(u) {
        this.fx('hide_in', u.x, u.y, 0, 20, .5, {unit:this.key(u)});
        if (!perkHas(u, 'archer.tower')) return;
        const n = perkN(u, 'archer.tower'), r = HUNTER_PERKS.tower.ring;
        for (let i = 0; i < n; i++) {
            const a = (u.heading ?? 0) + i / n * Math.PI * 2, x = u.x + Math.cos(a) * r, y = u.y + Math.sin(a) * r;
            if (this.enemies.lineClear(u.x, u.y, x, y)) this.trapAt(u, x, y, {damage:0, stun:HUNTER_PERKS.ambush.stun, slow:false, life:Infinity, ambush:true});
        }
    }
    onUndeploy(u) { this.traps = this.traps.filter(t => !(t.ambush && t.owner === u)); }
    updateAmbush(u, s, dt) {
        const c = HUNTER_PERKS.ambush;
        s.ambush -= dt;
        if (s.ambush > 0) return;
        const e = this.near(u.x, u.y, c.trigger, 1)[0];
        if (!e) return;
        s.ambush = c.every;
        this.perks.stun(e, c.stun); this.tag(u, e);
        this.fx('trap_snap', e.x, e.y, 0, 16, .55);
    }
    // ─────────── щокадрове оновлення ───────────
    update(dt) {
        this.updateTraps(dt);
        for (const n of this.nets) n.life -= dt;
        this.nets = this.nets.filter(n => n.life > 0);
        for (const f of this.fxList) f.life -= dt;
        this.fxList = this.fxList.filter(f => f.life > 0);
        for (const a of this.perks.units) { a.herbsLeft = Math.max(0, (a.herbsLeft ?? 0) - dt); a.hornLeft = Math.max(0, (a.hornLeft ?? 0) - dt); }
        const live = new Set;
        for (const u of this.hunters) {
            const s = this.st(u), now = this.clock; s.now = now;
            live.add(this.key(u));
            if (s.bloodUntil <= now) s.blood = 0;
            s.crowd = perkHas(u, 'archer.thrill') ? this.near(u.x, u.y, HUNTER_PERKS.thrill.radius, HUNTER_PERKS.thrill.max).length : 0;
            // Заготовлені стріли: копляться в загоні, витрачаються в Deploy.
            if (perkHas(u, 'archer.prepared') && !isDeployed(u)) {
                s.stockT += dt;
                while (s.stockT >= HUNTER_PERKS.prepared.every) { s.stockT -= HUNTER_PERKS.prepared.every; s.stock = Math.min(perkN(u, 'archer.prepared'), s.stock + 1); }
            }
            const deployed = deployArrived(u) && u.ds?.on;
            if (deployed && !s.wasDeployed) this.onDeploy(u);
            if (!deployed && s.wasDeployed) this.onUndeploy(u);
            s.wasDeployed = deployed;
            if (deployed) this.updateAmbush(u, s, dt);
            const cd = (k, id, f, field = 'n') => { if (!perkHas(u, id)) return; s[k] -= dt; if (s[k] > 0) return; s[k] = f(u) ? perkN(u, id, undefined, field) : .3; };
            cd('share', 'archer.share', v => this.share(v));
            cd('herbs', 'archer.herbs', v => this.herbs(v));
            cd('net', 'archer.net', v => this.net(v));
            cd('trap', 'archer.trap', v => this.trap(v));
            if (perkHas(u, 'archer.hawk')) {
                const h = this.hawkOf(u);
                if (h.state !== 'dive' && h.state !== 'back') cd('hawk', 'archer.hawk', v => this.hawk(v));
                this.updateHawk(u, s, dt);
            }
        }
        for (const id of [...this.hawks.keys()]) if (!live.has(id)) this.hawks.delete(id);
    }
};
