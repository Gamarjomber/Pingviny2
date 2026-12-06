// Бафи мушкетерки (gunner): стилі АА (Картеч, Рикошет, Російська рулетка), Розстріл, Ва-банк, Убивчий постріл, Бронебійний патрон,
// Нестабільний порох, Останній аргумент, Військовий арсенал (Аугменти), Джекпот, 追い打ち, Бомба, Поспіх.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS, id gunner.*), числа без карток — GUNNER_PERKS. Викликається з PerkSystem.
// Не заморожено: панель тюнінгу (gameplay/skill-tuning.js) пише перевизначення прямо сюди.
var GUNNER_PERKS = ({
    musket:{speed:400},                                                   // стандарт: поодинокий постріл 100% Атаки (не картка)
    buckshot:{pellets:7, spread:.55, speed:360, rangeMult:.8},            // spread — півкут конуса, рад; дальність — частка дальності АА
    ricochet:{radius:20, speed:420},                                      // відскок до найближчого ворога в радіусі radius
    roulette:{every:6, scale:2.6, color:0xff3a2a},                        // кожен 6-й постріл — k% Атаки: велика червона куля зі шлейфом
    volley:{shots:5, rate:1},                                             // Розстріл: +100% швидкості атаки на 5 АА
    allin:{critMult:4},                                                   // Ва-банк: 400% крит. шкоди для «щасливої» АА
    deadshot:{cooldown:10, stun:2, speed:520, rangeMult:1.3},
    powder:{radius:16, cooldown:7},                                       // Нестабільний порох: вибух на першому контакті АА, не частіше раз на 7 с
    lastword:{trigger:30, range:48, arc:.65, kick:340},                   // Останній аргумент: впритул, конус, сильне відкидання
    incendiary:{damage:400, range:85, width:14},                          // Аугмент «Запальний постріл»: лінія перед собою, гарантоване Горіння
    underbarrel:{damage:200, range:150, radius:20, gap:.5, max:5, speed:230},   // Аугмент «Підстволка»: 1–5 гранат, наступна — з шансом = шанс криту
    machinegun:{shots:10, rate:7, kick:25, move:.7},                      // Аугмент «Кулемет»: 10 АА зі сталою швидкістю атаки 700%, рух −30% під час стрільби
    jackpot:{cooldown:20},
    oiuchi:{kills:5, window:1.5, cooldown:5},
    bomb:{range:70},                                                      // бомба — та сама, що в розбійниці (ROGUE_PERKS.bomb: гніт, радіус, відкидання)
    haste:{cooldown:10},
    sniper:{delay:3, reveal:50, range:100, rate:.25},                    // Снайпер: після 3 с у Deployment — стелс (вороги далі за 50 не бачать), +100 дальності АА, +25% ША
    view:{shotPose:.5, mgScale:.45}                                       // вигляд: скільки грає постріл лежачи (с); розмір куль Кулемета
});
// «Військовий арсенал» (gunner.arsenal) — таймер Аугментів; одразу після нього — вибір 1 з 3 карток Аугментів.
var GUNNER_AUGMENT_CARDS = Object.freeze({incendiary:'gunner.augment.incendiary', underbarrel:'gunner.augment.underbarrel', machinegun:'gunner.augment.machinegun'});
var GunnerPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.grenades = [];
    }
    get clock() { return this.enemies.clock; }
    get gunners() { return this.perks.units.filter(u => u.classId === 'gunner'); }
    st(u) { return u.gf ??= {shots:0, volley:0, volleyCd:0, deadshot:0, lastword:0, arsenal:0, jackpotReady:0, kills:[], oiuchiReady:0,
        bomb:0, hasteReady:0, mg:null, nades:null, powderReady:0, holdT:0, stealth:false}; }
    // Обраний Аугмент (картка арсеналу) або null.
    // Обраний Аугмент (один на забіг, вибір одразу після «Військового арсеналу»).
    augmentsOf(u) { if (!perkHas(u, 'gunner.arsenal')) return []; return Object.keys(GUNNER_AUGMENT_CARDS).filter(k => perkHas(u, GUNNER_AUGMENT_CARDS[k])); }
    pick(list) { return list[Math.floor(this.sim.rng.next() * list.length)]; }
    clear() { this.fxList.length = 0; this.grenades.length = 0; }
    fx(key, x, y, angle, size, life = .4, extra = {}) { this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    // Атака мушкетерки (стат Attack) з множниками шкоди кота.
    attack(u) { return classStats('gunner').attack * formationStats(this.squad, u).damage; }
    range(u) { return HERO_CLASSES.gunner.attack.range * formationStats(this.squad, u).range + (u.gf?.stealth ? GUNNER_PERKS.sniper.range : 0) + DEPLOY_SKILLS.gunner.range * deployStacks(u); }
    // Свій кидок криту: Ва-банк дає шанс, що крит цієї АА буде 400%.
    roll(u, base, aa = false) {
        const q = this.squad, lucky = aa && perkHas(u, 'gunner.allin') && this.sim.rng.next() < perkN(u, 'gunner.allin', undefined, 'k') / 100;
        let amount = base * q.modifiers.get('damage');
        const crit = this.sim.rng.next() < critChanceOf(u, q);
        if (crit) { amount *= (lucky ? GUNNER_PERKS.allin.critMult : critMultOf(u)) * q.modifiers.get('critMult'); this.perks.onCrit(u); }
        return {amount, crit, lucky};
    }
    strike(u, e, base, o = {}) {
        if (!e || e.dead || !(base > 0)) return 0;
        const r = this.roll(u, base, o.aa), from = o.from ?? u;
        if (r.lucky && r.crit) this.fx('crit', e.x, e.y - 6, 0, 30, .45);
        return this.enemies.hurt(e, r.amount, from.x, from.y, o.kick ?? 60, o.source ?? 'perk', attackOrigin(u), r.crit) ?? 0;
    }
    // Попадання по бомбі в польоті кулі — бомба вибухає передчасно.
    poke(x, y, w) { for (const b of this.perks.rogue.bombs) if (b.landed && Math.hypot(b.x - x, b.y - y) <= ROGUE_PERKS.bomb.hitRadius + w) b.fuse = 0; }
    // Куля в combat.projectiles: пробиття (Бронебійний патрон), Нестабільний порох, рикошет — через p.onHit.
    bullet(u, x, y, a, o = {}) {
        const speed = o.speed ?? GUNNER_PERKS.musket.speed, r = o.aa ? this.roll(u, o.damage, true) : {amount:o.damage, crit:!!o.crit};
        if (r.lucky && r.crit) this.fx('crit', x, y - 6, 0, 26, .35);
        const p = {x, y, vx:Math.cos(a) * speed, vy:Math.sin(a) * speed, damage:r.amount, life:(o.range ?? this.range(u)) / speed, radius:o.radius ?? 2,
            pierceLeft:(o.pierce ?? 0) + (o.aa ? perkN(u, 'gunner.pierce') : 0), color:o.color ?? 0xf6d8a5, visual:'bullet', scale:o.shot?.small ? (o.scale ?? 1) * GUNNER_PERKS.view.mgScale : o.scale,
            kick:o.kick ?? o.shot?.kick, crit:r.crit, trail:!!o.trail, infused:false, sourceUnit:u, sourceClass:'gunner', origin:attackOrigin(u), hit:o.hit ?? new Set, dead:false, sustainSpent:!o.aa, gunnerAA:!!o.aa, powder:o.aa && perkHas(u, 'gunner.powder')};
        p.onHit = e => {
            this.poke(p.x, p.y, 3);
            const st = this.st(u);
            if (p.powder && o.shot && !o.shot.powderDone && this.clock >= st.powderReady) { o.shot.powderDone = true; st.powderReady = this.clock + GUNNER_PERKS.powder.cooldown; this.powder(u, e.x, e.y); }
            o.onHit?.(e, p);
        };
        this.combat.projectiles.push(p);
        return p;
    }
    // Спільне для пострілу: анімація, віддача, звук/подія.
    emit(u, a, tx, ty) {
        playHeroAttackArt(u, a); u.recoilLeft = .11; u.recoilAim = a;
        this.bus.emit('attack', {kind:'projectile', classId:'gunner', x:u.x, y:u.y, tx, ty, unitId:u.id, moving:heroGaits.get(u)?.moving ?? false, color:0xf6d8a5});
    }
    powder(u, x, y) {
        const c = GUNNER_PERKS.powder, dmg = this.attack(u) * perkN(u, 'gunner.powder') / 100;
        for (const e of this.near(x, y, c.radius, 12)) this.strike(u, e, dmg, {kick:50, from:{x, y}});
        this.fx('bomb_blast', x, y - 3, 0, c.radius * 2.2, .5);
    }
    // ─────────── стилі АА ───────────
    // Одна АА поточного стилю по цілі t (і з Кулемета). Повертає true, якщо вистрілила.
    shoot(u, t, o = {}) {
        const style = perkStyle(u), s = this.st(u), a = Math.atan2(t.y - u.y, t.x - u.x), base = this.attack(u), shot = {kick:o.kick, small:!!o.small};
        s.shots++; s.shotT = GUNNER_PERKS.view.shotPose; s.shotAim = a;   // для вигляду: постріл лежачи і напрям ствола
        if (style === 'buckshot') {
            const c = GUNNER_PERKS.buckshot, each = base * perkN(u, 'gunner.style.buckshot') / 100;
            for (let i = 0; i < c.pellets; i++) {
                const k = c.pellets > 1 ? i / (c.pellets - 1) * 2 - 1 : 0, da = k * c.spread + (this.sim.rng.next() - .5) * .08;
                this.bullet(u, u.x, u.y, a + da, {aa:true, damage:each, speed:c.speed * (.9 + .2 * this.sim.rng.next()), range:this.range(u) * c.rangeMult, radius:1.5, shot, scale:.6});
            }
        } else if (style === 'ricochet') {
            this.bullet(u, u.x, u.y, a, {aa:true, damage:base * perkN(u, 'gunner.style.ricochet', undefined, 'k') / 100, shot, onHit:this.bouncer(u, perkN(u, 'gunner.style.ricochet'))});
        } else if (style === 'roulette') {
            const sixth = s.shots % GUNNER_PERKS.roulette.every === 0, pct = sixth ? perkN(u, 'gunner.style.roulette', undefined, 'k') : 100;
            const c = GUNNER_PERKS.roulette;
            this.bullet(u, u.x, u.y, a, {aa:true, damage:base * pct / 100, shot, scale:sixth ? c.scale : 1, trail:sixth, color:sixth ? c.color : 0xf6d8a5,
                onHit:sixth ? e => { this.fx('crit', e.x, e.y - 6, 0, 40, .5); this.fx('ring', e.x, e.y, 0, 34, .45, {color:c.color}); } : null});
            // 6-й постріл: великий дуловий спалах, червоне кільце й «БАХ» над мушкетеркою.
            if (sixth) { this.fx('rifleHit', u.x + Math.cos(a) * 12, u.y + Math.sin(a) * 12 - 3, a, 44, .4); this.fx('ring', u.x, u.y - 3, 0, 30, .4, {color:c.color}); this.fx('bang', u.x, u.y - 26, 0, 12, .7); }
        } else this.bullet(u, u.x, u.y, a, {aa:true, damage:base, shot});
        this.emit(u, a, t.x, t.y);
        if (s.volley > 0) s.volley--;
        return true;
    }
    // Рикошет: після влучання куля летить до найближчого іншого ворога в радіусі відскоку (без повторів).
    bouncer(u, bounces) {
        return (e, p) => {
            if (bounces <= 0) return;
            const next = this.near(e.x, e.y, GUNNER_PERKS.ricochet.radius + ENEMY_DEFS[e.defId].radius, 8).find(m => m !== e && !p.hit.has(m.id));
            if (!next) return;
            const a = Math.atan2(next.y - e.y, next.x - e.x), d = Math.hypot(next.x - e.x, next.y - e.y);
            this.bullet(u, e.x, e.y, a, {damage:p.damage, crit:p.crit, range:d + 12, speed:GUNNER_PERKS.ricochet.speed, hit:p.hit, onHit:this.bouncer(u, bounces - 1)});
            this.fx('rifleHit', e.x, e.y - 3, a, 14, .2);
        };
    }
    busy(u) { const s = u.gf; return !!(s?.mg || s?.nades); }
    basicAttack(u, attack, stats) {
        // Під час Кулемета й Підстволки звичайна АА на паузі.
        if (this.busy(u)) { u.atkCd = .1; return true; }
        const t = this.combat.selectTargets(u, this.range(u), 1)[0];
        if (!t) return true;
        const kindle = (u.kindleTime ?? 0) > 0; u.kindleTime = 0;
        this.shoot(u, t);
        if (kindle) { const p = this.combat.projectiles.at(-1); if (p) p.infused = true; }
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true;
        return true;
    }
    // ─────────── бафи з перезарядкою ───────────
    // Кожна «активація бафа» йде через activate: Поспіх із шансом запускає ще один інший випадковий.
    owned(u) {
        const list = [];
        if (perkHas(u, 'gunner.volley')) list.push('volley');
        if (perkHas(u, 'gunner.deadshot')) list.push('deadshot');
        if (perkHas(u, 'gunner.lastword')) list.push('lastword');
        if (perkHas(u, 'gunner.arsenal')) list.push('augment');
        if (perkHas(u, 'gunner.bomb')) list.push('bomb');
        return list;
    }
    activate(u, kind, chained = false) {
        const ok = kind === 'volley' ? this.volley(u) : kind === 'deadshot' ? this.deadshot(u) : kind === 'lastword' ? this.lastword(u, true)
            : kind === 'augment' ? this.augment(u) : kind === 'bomb' ? this.throwBomb(u) : false;
        if (!ok || chained) return ok;
        const s = this.st(u);
        if (perkHas(u, 'gunner.haste') && this.clock >= s.hasteReady && this.sim.rng.next() < perkN(u, 'gunner.haste') / 100) {
            const other = this.owned(u).filter(k => k !== kind);
            if (other.length) { s.hasteReady = this.clock + GUNNER_PERKS.haste.cooldown; this.activate(u, other[Math.floor(this.sim.rng.next() * other.length)], true); this.fx('perkLevel', u.x, u.y - 6, 0, 18, .5); }
        }
        return ok;
    }
    volley(u) {
        if (!this.near(u.x, u.y, this.range(u), 1).length) return false;
        this.st(u).volley = GUNNER_PERKS.volley.shots; u.atkCd = Math.min(u.atkCd ?? 0, .05);
        this.fx('perkLevel', u.x, u.y - 4, 0, 16, .4);
        return true;
    }
    deadshot(u) {
        const c = GUNNER_PERKS.deadshot, list = this.near(u.x, u.y, this.range(u) * c.rangeMult, 24);
        if (!list.length) return false;
        const t = list.reduce((b, e) => e.hp > b.hp ? e : b, list[0]), a = Math.atan2(t.y - u.y, t.x - u.x);
        const r = this.roll(u, this.attack(u) * perkN(u, 'gunner.deadshot') / 100);
        this.bullet(u, u.x, u.y, a, {damage:r.amount, crit:r.crit, speed:c.speed, range:this.range(u) * c.rangeMult + 20, scale:2, color:0xffe27a,
            onHit:(e, p) => { if (e === t) { this.perks.stun(e, c.stun); this.fx('stun', e.x, e.y - 10, 0, 20, .7); } else p.hit.add(e.id); }});
        // Куля летить саме в ціль: інші вороги на лінії її не зупиняють.
        const shot = this.combat.projectiles.at(-1); shot.pierceLeft = Infinity; shot.only = t.id;
        for (const e of this.enemies.list) if (e !== t) shot.hit.add(e.id);
        this.emit(u, a, t.x, t.y); this.fx('rifleHit', u.x + Math.cos(a) * 10, u.y + Math.sin(a) * 10 - 3, a, 30, .35);
        return true;
    }
    lastword(u, forced = false) {
        const c = GUNNER_PERKS.lastword, close = this.near(u.x, u.y, forced ? c.range : c.trigger, 1)[0];
        if (!close) return false;
        const a = Math.atan2(close.y - u.y, close.x - u.x), dmg = this.attack(u) * perkN(u, 'gunner.lastword') / 100;
        for (const e of this.near(u.x, u.y, c.range, 24)) {
            if (Math.abs(wrapAngle(Math.atan2(e.y - u.y, e.x - u.x) - a)) > c.arc && Math.hypot(e.x - u.x, e.y - u.y) > 10) continue;
            this.strike(u, e, dmg, {kick:c.kick});
        }
        this.poke(u.x + Math.cos(a) * c.range * .5, u.y + Math.sin(a) * c.range * .5, c.range * .5);
        this.emit(u, a, close.x, close.y);
        this.fx('blast', u.x + Math.cos(a) * c.range * .45, u.y + Math.sin(a) * c.range * .45 - 3, a, c.range, .35, {cone:true, cx:u.x, cy:u.y - 3, r:c.range, a0:a - c.arc, a1:a + c.arc});
        return true;
    }
    // ─────────── Аугменти (Військовий арсенал, Джекпот, 追い打ち) ───────────
    // Випадковий із взятих Аугментів; Джекпот із шансом одночасно запускає ще один (кожен наступний — знову з шансом, до 3 разом).
    augment(u, chained = false) {
        const own = this.augmentsOf(u);
        if (!own.length || !this.near(u.x, u.y, GUNNER_PERKS.underbarrel.range, 1).length) return false;
        const kind = this.pick(own), done = [kind];
        this.runAugment(u, kind);
        const s = this.st(u);
        if (!chained && perkHas(u, 'gunner.jackpot') && this.clock >= s.jackpotReady) {
            let extra = 0;
            // Спершу — інші взяті Аугменти; якщо взято лише один — він же ще раз.
            while (extra < 2 && this.sim.rng.next() < perkN(u, 'gunner.jackpot') / 100) { const rest = own.filter(k => !done.includes(k)), k = rest.length ? this.pick(rest) : kind; done.push(k); this.runAugment(u, k); extra++; }
            if (extra) { s.jackpotReady = this.clock + GUNNER_PERKS.jackpot.cooldown; this.fx('crit', u.x, u.y - 14, 0, 26, .6); }
        }
        return true;
    }
    runAugment(u, kind) {
        const s = this.st(u);
        this.fx('perkLevel', u.x, u.y - 8, 0, 20, .5, {augment:kind});
        if (kind === 'incendiary') {
            const c = GUNNER_PERKS.incendiary, t = this.near(u.x, u.y, c.range + 40, 1)[0], a = t ? Math.atan2(t.y - u.y, t.x - u.x) : u.heading ?? 0;
            const dx = Math.cos(a), dy = Math.sin(a), dmg = this.attack(u) * c.damage / 100;
            for (const e of this.near(u.x, u.y, c.range + 8, 24)) {
                const ox = e.x - u.x, oy = e.y - u.y, along = ox * dx + oy * dy, rr = ENEMY_DEFS[e.defId].radius;
                if (along < -4 || along > c.range + rr || Math.abs(ox * dy - oy * dx) > c.width / 2 + rr) continue;
                this.strike(u, e, dmg, {kick:70});
                if (!e.dead) this.enemies.burn(e);
            }
            this.poke(u.x + dx * c.range * .5, u.y + dy * c.range * .5, c.range * .5);
            this.emit(u, a, u.x + dx * c.range, u.y + dy * c.range);
            this.fx('fireline', u.x, u.y - 3, a, c.range, .45, {len:c.range, width:c.width});
        } else if (kind === 'underbarrel') {
            // Перша граната гарантована, кожна наступна — з шансом, що дорівнює шансу криту.
            let n = 1; const chance = critChanceOf(u, this.squad);
            while (n < GUNNER_PERKS.underbarrel.max && this.sim.rng.next() < chance) n++;
            if (s.nades) s.nades.left += n; else s.nades = {left:n, t:0};
        } else if (kind === 'machinegun') {
            if (s.mg) s.mg.left += GUNNER_PERKS.machinegun.shots; else s.mg = {left:GUNNER_PERKS.machinegun.shots, t:0};
        }
    }
    throwGrenade(u) {
        const c = GUNNER_PERKS.underbarrel, t = this.near(u.x, u.y, c.range, 1)[0]; if (!t) return false;
        const fly = Math.max(.12, Math.hypot(t.x - u.x, t.y - u.y) / c.speed);
        this.grenades.push({owner:u, x:u.x, y:u.y, x0:u.x, y0:u.y, tx:t.x, ty:t.y, t:0, fly, arc:0, dmg:this.attack(u) * c.damage / 100, trail:[]});
        this.emit(u, Math.atan2(t.y - u.y, t.x - u.x), t.x, t.y);
        return true;
    }
    updateGrenades(dt) {
        const c = GUNNER_PERKS.underbarrel;
        for (const g of this.grenades) {
            g.t += dt; const k = Math.min(1, g.t / g.fly);
            g.x = g.x0 + (g.tx - g.x0) * k; g.y = g.y0 + (g.ty - g.y0) * k; g.arc = Math.sin(Math.PI * k) * 14;
            g.trail.push({x:g.x, y:g.y - 3 - g.arc});   // сірий димний слід; зникає разом із гранатою на вибуху
            if (k < 1) continue;
            g.done = true;
            for (const e of this.near(g.x, g.y, c.radius, 24)) this.strike(g.owner, e, g.dmg, {kick:110, from:g});
            this.poke(g.x, g.y, c.radius);
            this.fx('bomb_blast', g.x, g.y - 3, 0, c.radius * 2.4, .9);
        }
        this.grenades = this.grenades.filter(g => !g.done);
    }
    // Бомба: та сама, що в розбійниці (лежить, вибухає, повторний удар підриває), але кидок до 70 і шкода — від Атаки мушкетерки.
    throwBomb(u) {
        const c = ROGUE_PERKS.bomb, t = this.near(u.x, u.y, GUNNER_PERKS.bomb.range, 1)[0]; if (!t) return false;
        const fly = Math.max(.15, Math.hypot(t.x - u.x, t.y - u.y) / c.speed);
        this.perks.rogue.bombs.push({owner:u, x:u.x, y:u.y, x0:u.x, y0:u.y, tx:t.x, ty:t.y, t:0, fly, landed:false, fuse:c.fuse, dmg:this.attack(u) * perkN(u, 'gunner.bomb', undefined, 'k') / 100, type:null});
        return true;
    }
    // Кулемет: −30% руху, поки стріляє. Лідерка сповільнює весь загін (модифікатор speed), кіт у Deployment — лише себе (moveMult).
    updateMove(u, s) {
        const slow = s.mg && !isDeployed(u) ? GUNNER_PERKS.machinegun.move : 1;   // у Deploy Кулемет не сповільнює
        if (u === this.squad.leader) { if (slow < 1) this.squad.modifiers.set('gunnerMachinegun', 'speed', slow); else this.squad.modifiers.clear('gunnerMachinegun'); }
        else u.moveMult = slow;
    }
    // Снайпер: 3 с у Deployment (mode hold) — стелс; вийшла з Deployment — стелс зникає.
    updateSniper(u, s, dt) {
        if (!perkHas(u, 'gunner.sniper') || !isDeployed(u) || u === this.squad.leader) { s.holdT = 0; s.stealth = false; return; }
        s.holdT += dt;
        if (!s.stealth && s.holdT >= GUNNER_PERKS.sniper.delay) { s.stealth = true; this.fx('ring', u.x, u.y, 0, 22, .5, {color:0x8fb8ff}); }
    }
    // Стелс: вороги далі за reveal не бачать мушкетерку.
    hiddenFrom(u, x, y) { return !!u?.gf?.stealth && Math.hypot(u.x - x, u.y - y) > GUNNER_PERKS.sniper.reveal; }
    viewOverride(u) { return u.gf?.stealth ? {x:u.x, y:u.y, angle:u.heading ?? 0, alpha:.5} : null; }
    // ─────────── вбивства: 追い打ち ───────────
    onKill(ev) {
        const u = this.gunners.find(u => (u.id ?? 'leader') === ev.attackerId); if (!u || !perkHas(u, 'gunner.oiuchi')) return;
        const s = this.st(u), c = GUNNER_PERKS.oiuchi, now = this.clock;
        s.kills = s.kills.filter(t => now - t <= c.window); s.kills.push(now);
        if (s.kills.length >= c.kills && now >= s.oiuchiReady && this.activate(u, 'augment')) { s.oiuchiReady = now + c.cooldown; s.kills.length = 0; }
    }
    // ─────────── щокадрове оновлення ───────────
    update(dt) {
        this.updateGrenades(dt);
        for (const p of this.combat.projectiles) if (p.only !== undefined && !p.dead) for (const e of this.enemies.list) if (e.id !== p.only && !p.hit.has(e.id)) p.hit.add(e.id);
        for (const u of this.gunners) {
            const s = this.st(u);
            if (s.shotT > 0) s.shotT = Math.max(0, s.shotT - dt);
            if (s.mg) {
                s.mg.t -= dt;
                if (s.mg.t <= 0) {
                    const t = this.combat.selectTargets(u, this.range(u), 1)[0];
                    if (t) { this.shoot(u, t, {kick:GUNNER_PERKS.machinegun.kick, small:true}); s.mg.left--; s.mg.aim = s.shotAim; }
                    s.mg.t = HERO_CLASSES.gunner.attack.interval / GUNNER_PERKS.machinegun.rate;
                    if (s.mg.left <= 0 || !t) s.mg = null;
                }
            }
            if (s.nades) {
                s.nades.t -= dt;
                if (s.nades.t <= 0) {
                    const ok = this.throwGrenade(u); s.nades.left--; s.nades.t = GUNNER_PERKS.underbarrel.gap;
                    if (s.nades.left <= 0 || !ok) s.nades = null;
                }
            }
            if (perkHas(u, 'gunner.volley')) { s.volleyCd -= dt; if (s.volleyCd <= 0) { if (this.activate(u, 'volley')) s.volleyCd = perkN(u, 'gunner.volley'); else s.volleyCd = 0; } }
            if (perkHas(u, 'gunner.deadshot')) { s.deadshot -= dt; if (s.deadshot <= 0) { if (this.activate(u, 'deadshot')) s.deadshot = GUNNER_PERKS.deadshot.cooldown; else s.deadshot = 0; } }
            if (perkHas(u, 'gunner.lastword')) { s.lastword = Math.max(0, s.lastword - dt); if (s.lastword <= 0 && this.near(u.x, u.y, GUNNER_PERKS.lastword.trigger, 1).length && this.activate(u, 'lastword')) s.lastword = perkN(u, 'gunner.lastword', undefined, 'k'); }
            if (perkHas(u, 'gunner.arsenal')) { s.arsenal -= dt; if (s.arsenal <= 0) { if (this.activate(u, 'augment')) s.arsenal = perkN(u, 'gunner.arsenal'); else s.arsenal = 0; } }
            this.updateMove(u, s);
            this.updateSniper(u, s, dt);
            if (perkHas(u, 'gunner.bomb')) { s.bomb -= dt; if (s.bomb <= 0) { if (this.activate(u, 'bomb')) s.bomb = perkN(u, 'gunner.bomb'); else s.bomb = 0; } }
        }
        for (const f of this.fxList) f.life -= dt;
        this.fxList = this.fxList.filter(f => f.life > 0);
    }
};
