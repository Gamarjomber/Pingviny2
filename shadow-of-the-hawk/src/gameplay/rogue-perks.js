// Бафи розбійниці (rogue): стилі АА (Голки лишають Надріз, Смертельна отрута — Отруту), посилення, автокасти, Двійник, бомби.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS, id rogue.*), числа без карток — ROGUE_PERKS. Викликається з PerkSystem.
// Не заморожено: панель тюнінгу (gameplay/skill-tuning.js) пише перевизначення прямо сюди.
var ROGUE_PERKS = ({
    pair:{gap:.12, damage:.6, crit:.25, width:15, pad:6},                       // стандарт: 2 лінійні удари, другий +25% шансу криту
    wedge:{gap:.3, pause:1.6, rate:.2, arc:.55, pad:6, slow:.7, slowTime:3, perRate:.1, third:.05},  // third — +5% третьому удару за кожні perRate ША
    needles:{range:150, speed:280, width:5},
    notch:{delay:3, damage:10, burst:5},                                        // Надріз (від Голок): damage одиниць через delay; шкода по цілі — ×burst одразу
    venom:{arc:1, pad:6},                                                       // Смертельна отрута: широкий удар, arc — півкут, рад
    poison:{tick:.5, time:4, perStack:.2, maxStacks:3},                         // perStack — частка Атаки за секунду на стак
    dope:{stun:2},
    vial:{life:12, radius:12, cut:.12},                                         // cut — частка решти всіх перезарядок загону
    allergy:{debuffs:2},
    weak:{max:3},
    xslash:{size:19.5, life:.3},                                                   // червоний Х на вбивстві: піврозмах, world units; тривалість, с
    hunt:{every:10, time:5, radius:200, gap:.8, show:.35, behind:7, crouch:.6, leap:.35, gone:.12},   // crouch — присід до 1-го стрибка, leap — відрив до зникнення, gone — пауза між зникненням і появою біля цілі, с
    double:{speed:130, sickleEvery:2, sickleTime:.9, sickleReach:90, sickleWidth:15, threadEvery:5, threadRange:260, threadWidth:12, damage:1},
    fan:{knives:10, range:110, speed:240, width:4},
    pickpocket:{goldMin:5, goldMax:15},
    bomb:{range:100, speed:220, fuse:2.5, radius:32, kick:160, hitRadius:8},
    arsenal:{poison:2, stun:2.6},
    surprise:{cooldown:8, damage:200},                                         // damage — % Атаки, якщо нема картки «Бомба»
    swap:{cooldown:8,  radius:100, share:40}                                    // share — % Атаки двійника, якщо нема картки «Двійник»
});
// Перевірка «точка з радіусом у фігурі удару»: лінія від (x,y) під кутом a та сектор.
function roguePerkLine(x, y, a, len, width) {
    const dx = Math.cos(a), dy = Math.sin(a);
    return (px, py, r) => { const ox = px - x, oy = py - y, along = ox * dx + oy * dy; return along >= -4 && along <= len + r && Math.abs(ox * dy - oy * dx) <= width / 2 + r; };
}
function roguePerkArc(x, y, a, range, arc) {
    return (px, py, r) => Math.hypot(px - x, py - y) <= range + r && Math.abs(wrapAngle(Math.atan2(py - y, px - x) - a)) <= arc;
}
var RoguePerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.fxList = []; this.blades = []; this.bombs = []; this.vials = []; this.doubles = []; this.sickles = [];
        this.poisoned = new Set; this.notched = new Set; this.mult = 1; this.shadowSerial = 0;
        this.bus.on('damage', e => this.onDamage(e));
        this.bus.on('dash', () => { for (const u of this.rogues) if (u === this.squad.leader || u.mode === 'chain') this.onMove(u); });
        this.bus.on('abilityStart', e => { if (e.classId === 'rogue') this.onMove(this.squad.leader); });   // Інвіз лідерки
        // Classic: укус розрізає ланцюг — тіні, що йдуть за хвостом, теж лишаються в Deployment.
        this.bus.on('deployBlink', e => { this.fx('smoke', e.x0, e.y0, 0, 22, .4); this.fx('smoke', e.x, e.y, 0, 22, .4); });   // телепорт на точку Deploy
        this.bus.on('split', e => { if (e.placement !== 'command') for (const d of this.doubles) if (d.follow) this.releaseDouble(d); });
    }
    get clock() { return this.enemies.clock; }
    get rogues() { return this.perks.units.filter(u => u.classId === 'rogue'); }
    st(u) { return u.rf ??= {pending:[], wedge:0, wedgeT:0, wedgePause:0, hunt:null, huntCd:0, fan:0, bomb:0, swapReady:0,
        surpriseReady:0, prevMode:u.mode, view:null}; }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(key, x, y, angle, size, life = .4, extra = {}) { size *= meleeReach({classId:'rogue'}); this.fxList.push({key, x, y, angle, size, life, max:life, ...extra}); }   // Віщування норн (скальд): більший розмір
    clear() {
        for (const d of this.doubles) heroAttackArt.delete(d);
        this.fxList.length = 0; this.blades.length = 0; this.bombs.length = 0; this.vials.length = 0; this.doubles.length = 0; this.sickles.length = 0;
        this.poisoned.clear(); this.notched.clear();
    }
    // Атака розбійниці (стат Attack) зі «Спритністю», множниками шкоди кота й поточним множником (стрибок Нічного полювання).
    attack(u) { return (classStats('rogue').attack + perkN(u, 'rogue.agility', undefined, 'k')) * formationStats(this.squad, u).damage * this.mult; }
    boss(e) { return !!ENEMY_DEFS[e.defId]?.bossTier; }
    // Скільки різних типів дебафів на ворогові.
    debuffs(e) {
        const c = this.clock, slowed = (e.slowTime ?? 0) > 0 && (e.slowMult ?? 1) < 1;
        return (slowed && e.slowMult > .05 ? 1 : 0) + (slowed && e.slowMult <= .05 ? 1 : 0) + ((e.burnUntil ?? 0) > c ? 1 : 0) + (e.bleed ? 1 : 0)
            + (e.poison ? 1 : 0) + (e.notch ? 1 : 0) + ((e.hammerUntil ?? 0) > c ? 1 : 0) + ((e.leaderVulnUntil ?? 0) > c ? 1 : 0);
    }
    // Удар розбійниці: свій кидок криту (Алергія), Знавець слабкостей, Кат, Кишеньковий злодій, он-хіт (Дурман, Надріз).
    strike(u, e, base, o = {}) {
        if (!e || e.dead || !(base > 0)) return {dealt:0, crit:false};
        const q = this.squad, s = this.st(u), c = ROGUE_PERKS, debuffs = this.debuffs(e), from = o.from ?? u;
        let amount = base;
        if (perkHas(u, 'rogue.weak')) amount *= 1 + perkN(u, 'rogue.weak') / 100 * Math.min(c.weak.max, debuffs);
        let chance = critChanceOf(u, q) + (o.crit ?? 0);
        if (perkHas(u, 'rogue.allergy') && debuffs >= c.allergy.debuffs) chance += perkN(u, 'rogue.allergy') / 100;
        const crit = this.sim.rng.next() < chance;
        if (crit) amount *= critMultOf(u) * q.modifiers.get('critMult');
        amount *= q.modifiers.get('damage');
        // Анімацію crit і червоні цифри малює вигляд за прапорцем crit у події damage.
        const dealt = this.enemies.hurt(e, amount, from.x, from.y, o.kick ?? 40, o.source ?? 'melee', attackOrigin(u), crit) ?? 0;
        if (!crit && o.aa && dealt > 0) this.fx('hit', e.x, e.y - 4, 0, 20, .3);
        if (o.aa && dealt > 0) this.combat.skills?.innate?.(u, e);
        // Кат: крит добиває ворога з низьким ХП.
        if (crit && !e.dead && perkHas(u, 'rogue.execute') && e.hp / e.maxHp < perkN(u, 'rogue.execute', undefined, this.boss(e) ? 'k' : 'n') / 100) {
            this.enemies.hurt(e, e.hp, from.x, from.y, 80, 'execute', attackOrigin(u)); this.fx('death', e.x, e.y - 4, 0, 30, .5);
        }
        // Кишеньковий злодій: вбивство критом по цілі з дебафом.
        if (crit && e.dead && debuffs > 0 && perkHas(u, 'rogue.pickpocket') && this.sim.rng.next() < perkN(u, 'rogue.pickpocket') / 100) this.gold(e);
        if (o.onhit && dealt > 0 && !e.dead) this.onHit(u, e);
        return {dealt, crit};
    }
    // Он-хіт: Дурман (перший удар по цілі отруює з шансом), Надріз (стиль Голки).
    onHit(u, e) {
        const key = u.id ?? 'leader';
        if (perkHas(u, 'rogue.dope') && !e.dopeBy?.has(key)) {
            (e.dopeBy ??= new Set).add(key);
            if (this.sim.rng.next() < perkN(u, 'rogue.dope') / 100) { this.addPoison(u, e, 1); e.poison.dope = Math.max(e.poison.dope ?? 0, perkN(u, 'rogue.dope', undefined, 'k') / 100); }
        }
        if (perkStyle(u) === 'needles') this.addNotch(u, e);
    }
    gold(e) {
        const ps = this.sim.passives, c = ROGUE_PERKS.pickpocket; if (!ps) return;
        const amount = c.goldMin + Math.floor(this.sim.rng.next() * (c.goldMax - c.goldMin + 1));
        ps.gold += amount; this.bus.emit('goldPickup', {x:e.x, y:e.y, amount, total:ps.gold}); this.fx('xp_pickup', e.x, e.y - 8, 0, 18, .6);
    }
    // ─────────── дебафи: Отрута, Надріз ───────────
    addPoison(u, e, n = 1) {
        if (!e || e.dead) return;
        const c = ROGUE_PERKS.poison, p = e.poison ??= {stacks:0, tick:c.tick, until:0, owner:u};
        p.stacks = Math.min(c.maxStacks, p.stacks + n); p.until = this.clock + c.time; p.owner = u; this.poisoned.add(e);
    }
    updatePoison(dt) {
        const c = ROGUE_PERKS.poison;
        for (const e of this.poisoned) {
            const p = e.poison;
            if (!p || e.dead || this.clock >= p.until) { e.poison = null; this.poisoned.delete(e); continue; }
            // Дурман: отруєний ворог на початку атаки з шансом оглушує себе.
            if (p.dope && e.state === 'windup' && e.poisonState !== 'windup' && this.sim.rng.next() < p.dope) { this.perks.stun(e, ROGUE_PERKS.dope.stun); this.fx('stun', e.x, e.y - 10, 0, 18, .6); }
            e.poisonState = e.state;
            p.tick -= dt; if (p.tick > 0) continue; p.tick += c.tick;
            this.enemies.hurt(e, this.attack(p.owner) * c.perStack * p.stacks * c.tick, e.x, e.y, 0, 'poison', attackOrigin(p.owner));
        }
    }
    // Надріз: один на ціль; через delay — damage одиниць; будь-яка інша шкода по цілі підриває його одразу ×burst.
    addNotch(u, e) {
        if (!e || e.dead || e.notch) return;
        e.notch = {at:this.clock + ROGUE_PERKS.notch.delay, owner:u}; this.notched.add(e);
    }
    popNotch(e, mult) {
        const n = e.notch; if (!n) return;
        e.notch = null; this.notched.delete(e);
        this.enemies.hurt(e, ROGUE_PERKS.notch.damage * mult, e.x, e.y, 0, 'notch', attackOrigin(n.owner));
        this.fx(mult > 1 ? 'crit' : 'exposed', e.x, e.y - 6, 0, mult > 1 ? 30 : 22, .45);
    }
    updateNotch() {
        for (const e of this.notched) { if (!e.notch || e.dead) { e.notch = null; this.notched.delete(e); } else if (this.clock >= e.notch.at) this.popNotch(e, 1); }
    }
    onDamage(ev) {
        if (ev.kind !== 'enemy' || ev.source === 'notch' || !this.notched.size) return;
        for (const e of this.notched) if (e.id === ev.enemyId) { if (!e.dead) this.popNotch(e, ROGUE_PERKS.notch.burst); break; }
    }
    // ─────────── стилі АА ───────────
    basicAttack(u, attack, stats) {
        const s = this.st(u);
        // У Тіні Нічного полювання звичайна АА не йде — б'ють стрибки.
        if (s.hunt) { u.atkCd = .1; return true; }
        const style = perkStyle(u);
        if (style === 'wedge') { u.atkCd = .1; return true; }          // цикл клину — в updateWedge
        const range = style === 'needles' ? ROGUE_PERKS.needles.range * stats.range : attack.range * stats.range + ROGUE_PERKS.pair.pad;
        const hit = this.aim(u, range);
        if (!hit) return true;
        if (style === 'needles') this.needle(u, u.x, u.y, hit.a, range);
        else if (style === 'venom') this.venomSlash(u, u.x, u.y, hit.a, range);
        else { this.pairSlash(u, u.x, u.y, hit.a, range, 0); s.pending.push({left:ROGUE_PERKS.pair.gap, a:hit.a, range}); }
        this.emit(u, hit.t); u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    aim(u, range, x = u.x, y = u.y) {
        const t = x === u.x && y === u.y ? this.combat.selectTargets(u, range, 1)[0] : this.near(x, y, range, 1)[0];
        return t ? {t, a:Math.atan2(t.y - y, t.x - x)} : null;
    }
    emit(u, t) { playHeroAttackArt(u, Math.atan2(t.y - u.y, t.x - u.x)); this.bus.emit('attack', {kind:'melee', classId:'rogue', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xffffff}); }
    // Усі вороги у фігурі удару; бомби в ній вибухають передчасно.
    inShape(x, y, reach, test) {
        for (const b of this.bombs) if (b.landed && test(b.x, b.y, ROGUE_PERKS.bomb.hitRadius)) b.fuse = 0;
        return this.near(x, y, reach + 12, 24).filter(e => test(e.x, e.y, ENEMY_DEFS[e.defId].radius));
    }
    // Парні кинджали (стандарт): лінійний удар; другий — із +25% шансу криту. Перший не відкидає, щоб другий влучив.
    pairSlash(u, x, y, a, range, crit) {
        const c = ROGUE_PERKS.pair, dmg = this.attack(u) * c.damage; let dealt = 0;
        for (const e of this.inShape(x, y, range, roguePerkLine(x, y, a, range, c.width))) dealt += this.strike(u, e, dmg, {aa:true, onhit:true, crit, kick:crit ? 40 : 0, from:{x, y}}).dealt;
        this.combat.skills?.meleeSustain(u, dealt);
        this.fx('dagger', x + Math.cos(a) * range * .55, y + Math.sin(a) * range * .55 - 3, a, range * 1.1, .25, {glow:'line', x0:x, y0:y - 3, x1:x + Math.cos(a) * range, y1:y + Math.sin(a) * range - 3});
    }
    // Клин: три удари сектором, інтервал 0.3 с (скорочує ША), далі пауза 1.6 с; сповільнення; третій удар сильніший від ША.
    rate(u) { return formationStats(this.squad, u).rate * unitStats(u).attackSpeed / 100; }
    wedgeSlash(u, x, y, a, range, step) {
        const c = ROGUE_PERKS.wedge, bonus = step === 2 ? 1 + c.third * Math.max(0, Math.floor((this.rate(u) - 1) / c.perRate + 1e-9)) : 1;
        const dmg = this.attack(u) * perkN(u, 'rogue.style.wedge') / 100 * bonus; let dealt = 0;
        for (const e of this.inShape(x, y, range, roguePerkArc(x, y, a, range, c.arc))) { const r = this.strike(u, e, dmg, {aa:true, onhit:true, from:{x, y}}); dealt += r.dealt; if (r.dealt > 0 && !e.dead) this.enemies.slow(e, c.slow, c.slowTime); }
        this.combat.skills?.meleeSustain(u, dealt);
        this.fx('rogue_flurry', x + Math.cos(a) * range * .45, y + Math.sin(a) * range * .45 - 3, a, range * 1.6, .3, {glow:'arc', cx:x, cy:y - 3, r:range * .8, a0:a - c.arc, a1:a + c.arc, side:step % 2 ? -1 : 1});
    }
    updateWedge(u, dt) {
        const s = this.st(u), c = ROGUE_PERKS.wedge;
        if (s.hunt) return;
        if (s.wedge === 0) {
            s.wedgePause = Math.max(0, s.wedgePause - dt); if (s.wedgePause > 0) return;
        } else { s.wedgeT -= dt; if (s.wedgeT > 0) return; }
        const range = HERO_CLASSES.rogue.attack.range * formationStats(this.squad, u).range + c.pad, hit = this.aim(u, range);
        if (!hit) { if (s.wedge > 0) { s.wedge = 0; s.wedgePause = c.pause; } return; }
        this.wedgeSlash(u, u.x, u.y, hit.a, range, s.wedge);
        this.emit(u, hit.t); u.perkSwing = true;
        s.wedge++;
        if (s.wedge >= 3) { s.wedge = 0; s.wedgePause = c.pause; } else s.wedgeT = c.gap / this.rate(u);
    }
    // Голки: дальня атака, голка пробиває кілька цілей.
    needle(u, x, y, a, range) {
        const c = ROGUE_PERKS.needles;
        this.blades.push({owner:u, kind:'needle', x, y, a, left:range / c.speed, speed:c.speed, width:c.width, pierce:perkN(u, 'rogue.style.needles', undefined, 'k'),
            dmg:this.attack(u) * perkN(u, 'rogue.style.needles') / 100, hit:new Set});
    }
    // Смертельна отрута: широкий удар сектором; кожна вражена ціль з шансом отримує 1 стак Отрути.
    venomSlash(u, x, y, a, range) {
        const c = ROGUE_PERKS.venom, dmg = this.attack(u) * perkN(u, 'rogue.style.venom') / 100, chance = perkN(u, 'rogue.style.venom', undefined, 'k') / 100; let dealt = 0;
        for (const e of this.inShape(x, y, range, roguePerkArc(x, y, a, range, c.arc))) {
            const r = this.strike(u, e, dmg, {aa:true, onhit:true, from:{x, y}}); dealt += r.dealt;
            if (r.dealt > 0 && !e.dead && this.sim.rng.next() < chance) this.addPoison(u, e, 1);
        }
        this.combat.skills?.meleeSustain(u, dealt);
        this.fx('dagger', x + Math.cos(a) * range * .5, y + Math.sin(a) * range * .5 - 3, a, range * 1.2, .3, {glow:'arc', cx:x, cy:y - 3, r:range * .8, a0:a - c.arc, a1:a + c.arc, side:1, color:0x9cff7a});
    }
    // Поточна АА одразу повністю з точки (x,y) по цілі t (стрибок Нічного полювання).
    aaAt(u, x, y, t, mult) {
        const style = perkStyle(u), stats = formationStats(this.squad, u), a = Math.atan2(t.y - y, t.x - x);
        const range = style === 'needles' ? ROGUE_PERKS.needles.range * stats.range : Math.max(Math.hypot(t.x - x, t.y - y), HERO_CLASSES.rogue.attack.range * stats.range) + ROGUE_PERKS.pair.pad;
        this.mult = mult;
        try {
            if (style === 'needles') this.needle(u, x, y, a, range);
            else if (style === 'venom') this.venomSlash(u, x, y, a, range);
            else if (style === 'wedge') for (let i = 0; i < 3; i++) this.wedgeSlash(u, x, y, a, range, i);
            else { this.pairSlash(u, x, y, a, range, 0); this.pairSlash(u, x, y, a, range, ROGUE_PERKS.pair.crit); }
        } finally { this.mult = 1; }
    }
    // Ножі й голки в польоті: голка пробиває pierce цілей, ніж — перша ціль.
    updateBlades(dt) {
        for (const b of this.blades) {
            const step = b.speed * dt; b.x += Math.cos(b.a) * step; b.y += Math.sin(b.a) * step; b.left -= dt;
            for (const bomb of this.bombs) if (bomb.landed && Math.hypot(bomb.x - b.x, bomb.y - b.y) <= ROGUE_PERKS.bomb.hitRadius + b.width) bomb.fuse = 0;
            for (const e of this.near(b.x, b.y, b.width, 8)) {
                if (b.hit.has(e.id) || b.left <= 0) continue; b.hit.add(e.id);
                this.strike(b.owner, e, b.dmg, {aa:b.kind === 'needle', onhit:true, kick:20, from:b, source:b.kind === 'needle' ? 'melee' : 'perk'});
                if (b.kind === 'needle' ? b.pierce-- <= 0 : true) b.left = 0;
            }
            if (!this.enemies.lineClear(b.x - Math.cos(b.a) * step, b.y - Math.sin(b.a) * step, b.x, b.y)) b.left = 0;
        }
        this.blades = this.blades.filter(b => b.left > 0);
    }
    // ─────────── автокасти й атаки ───────────
    // Нічне полювання: у Deployment раз на 10 с — Тінь на 5 с і стрибки до ворогів у радіусі 200 з поточною АА.
    updateHunt(u, dt) {
        const s = this.st(u), c = ROGUE_PERKS.hunt;
        if (s.view) { s.view.left -= dt; if (s.view.left <= 0) s.view = null; }
        if (!s.hunt) {
            s.huntCd = Math.max(0, s.huntCd - dt);
            if (u.mode !== 'hold' || s.huntCd > 0 || !this.near(u.x, u.y, (c.radius) * meleeReach(u), 1).length) return;
            // Прок: розбійниця пригинається (анімація pl_hunt_crouch_rogue); перший стрибок — коли присіла.
            const first = this.near(u.x, u.y, (c.radius) * meleeReach(u), 1)[0];
            s.hunt = {left:c.time, jumps:perkN(u, 'rogue.hunt'), next:c.crouch, hits:new Map, age:0, leap:null, face:first ? Math.atan2(first.y - u.y, first.x - u.x) : u.heading}; s.huntCd = c.every;
            this.fx('smoke', u.x, u.y, 0, 30, .5);
        }
        const h = s.hunt; h.left -= dt; h.next -= dt; h.age = (h.age ?? 0) + dt;
        // Кота підібрали — полювання обривається одразу, він уже в загоні.
        if (u.mode !== 'hold') { s.hunt = null; s.view = null; this.fx('smoke', u.x, u.y, 0, 26, .4); return; }
        const from = this.huntOrigin(u);
        // Стрибок: там, де вона зараз (вдома чи за спиною останньої цілі), грає відрив угору (pl_hunt_leap_rogue),
        // у повітрі — зникає, на землі лишається пил; коротку мить (gone) її ніде нема, потім — поява за спиною
        // наступної цілі й удар, або повернення додому, якщо полювання скінчилось.
        if (h.leap) {
            h.leap.t += dt;
            if (h.leap.t < c.leap) return;
            if (!h.leap.vanished) { h.leap.vanished = true; this.dust(from.x, from.y); }
            if (h.leap.t < c.leap + c.gone) return;
            const home = h.leap.home, old = h.leap.target; h.leap = null;
            const t = home ? null : old && !old.dead && old.hp > 0 ? old : this.huntTarget(from, h);
            if (t) { this.huntStrike(u, h, t, from); return; }
            // Додому: з'являється на своєму місці з димком, полювання скінчено.
            s.hunt = null; s.view = null; this.fx('smoke', u.x, u.y, 0, 26, .4);
            return;
        }
        if (s.view) return;                                   // ще видно удар біля цілі
        const target = h.jumps > 0 && h.left > 0 ? this.huntTarget(from, h) : null;
        if (!target) {
            // Ворогів поруч нема (або стрибки/час скінчились): з чужого місця — стрибок додому; вдома — кінець.
            if (h.perch) { h.leap = {t:0, home:true}; h.face = Math.atan2(u.y - from.y, u.x - from.x); return; }
            if (h.jumps <= 0 || h.left <= 0) { s.hunt = null; this.fx('smoke', u.x, u.y, 0, 26, .4); }
            return;
        }
        if (h.next > 0) return;
        h.leap = {t:0, target}; h.face = Math.atan2(target.y - from.y, target.x - from.x);
    }
    // Де зараз розбійниця під час полювання: за спиною останньої цілі (perch) або на своєму місці.
    huntOrigin(u) { return u.rf?.hunt?.perch ?? u; }
    // Ціль полювання — та, по якій били найменше; потім найближча до місця, де вона зараз.
    huntTarget(from, h) {
        const list = this.near(from.x, from.y, ROGUE_PERKS.hunt.radius, 24); if (!list.length) return null;
        return list.reduce((a, b) => (h.hits.get(b.id) ?? 0) < (h.hits.get(a.id) ?? 0) ? b : a);
    }
    huntStrike(u, h, t, from = u) {
        const c = ROGUE_PERKS.hunt, again = (h.hits.get(t.id) ?? 0) > 0, mult = perkN(u, 'rogue.hunt', undefined, 'k') / 100 * (again ? 1 - perkN(u, 'rogue.hunt', undefined, 'r') / 100 : 1);
        const a = Math.atan2(t.y - from.y, t.x - from.x), r = ENEMY_DEFS[t.defId].radius + c.behind, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r;
        h.hits.set(t.id, (h.hits.get(t.id) ?? 0) + 1); h.jumps--; h.next = c.gap;
        // Лишається там, за спиною цілі: наступний стрибок — звідси.
        h.perch = {x, y, angle:a + Math.PI}; h.face = a + Math.PI;
        this.fx('smoke', x, y, 0, 18, .35);
        this.aaAt(u, x, y, t, mult);
        this.st(u).view = {x, y, angle:a + Math.PI, left:c.show};
    }
    // Швидкий червоний Х на вбитому ворозі (процедурно, rendering/perk-effects.js → drawXSlash).
    xSlash(x, y) { this.fx('xslash', x, y - 5, (this.sim.rng.next() - .5) * .5, ROGUE_PERKS.xslash.size, ROGUE_PERKS.xslash.life); }
    // Невеликий пил із землі на місці відриву (малюється процедурно в rendering/perk-effects.js).
    dust(x, y) { this.fx('dust', x, y + 3, 0, 18, .55, {seed:Math.floor(this.clock * 977) % 97}); }
    /**
     * Що показує розбійниця під час Нічного полювання (лише вигляд): присід після проку, відрив перед стрибком,
     * потім — присід у Тіні між стрибками. null — у стрибку біля цілі (там звичайна поза удару).
     * @returns {{kind:'crouch'|'leap', t:number, aim:number}|null}
     */
    huntPose(u) {
        const s = u.rf, h = s?.hunt; if (!h || s.view) return null;
        if (h.leap) return {kind:'leap', t:h.leap.t, aim:h.face ?? u.heading ?? 0};
        // Вдома після проку — присідає; за спиною цілі — одразу тримає присід.
        return {kind:'crouch', t:h.perch ? 99 : h.age ?? 0, aim:h.face ?? u.heading ?? 0};
    }
    // Віяло ножів: 10 ножів колом.
    fan(u) {
        const c = ROGUE_PERKS.fan, dmg = this.attack(u) * perkN(u, 'rogue.fan') / 100;
        for (let i = 0; i < c.knives; i++) this.blades.push({owner:u, kind:'knife', x:u.x, y:u.y, a:i * TAU / c.knives, left:c.range / c.speed, speed:c.speed, width:c.width, dmg, hit:new Set});
        this.fx('rogue_flurry', u.x, u.y - 3, 0, 46, .35);
    }
    // ─────────── бомби ───────────
    bombType(u) { return perkHas(u, 'rogue.arsenal.poison') ? 'poison' : perkHas(u, 'rogue.arsenal.frag') ? 'frag' : perkHas(u, 'rogue.arsenal.napalm') ? 'napalm' : null; }
    throwBomb(u) {
        const c = ROGUE_PERKS.bomb, t = this.near(u.x, u.y, (c.range) * meleeReach(u), 1)[0]; if (!t) return false;
        const fly = Math.max(.15, Math.hypot(t.x - u.x, t.y - u.y) / c.speed);
        this.bombs.push({owner:u, x:u.x, y:u.y, x0:u.x, y0:u.y, tx:t.x, ty:t.y, t:0, fly, landed:false, fuse:c.fuse, dmg:this.attack(u) * perkN(u, 'rogue.bomb', undefined, 'k') / 100, type:this.bombType(u)});
        return true;
    }
    dropBomb(u, x, y) {
        const pct = perkHas(u, 'rogue.bomb') ? perkN(u, 'rogue.bomb', undefined, 'k') : ROGUE_PERKS.surprise.damage;
        this.bombs.push({owner:u, x, y, x0:x, y0:y, tx:x, ty:y, t:0, fly:0, landed:true, fuse:ROGUE_PERKS.bomb.fuse, dmg:this.attack(u) * pct / 100, type:this.bombType(u)});
    }
    explode(b) {
        const c = ROGUE_PERKS.bomb, a = ROGUE_PERKS.arsenal;
        b.done = true;
        for (const e of this.near(b.x, b.y, c.radius, 32)) {
            const r = this.strike(b.owner, e, b.dmg, {kick:c.kick, source:'perk', from:b});
            if (e.dead || !(r.dealt > 0)) continue;
            if (b.type === 'poison') this.addPoison(b.owner, e, a.poison);
            else if (b.type === 'frag') this.perks.stun(e, a.stun);
            else if (b.type === 'napalm') this.enemies.burn(e);
        }
        this.fx('bomb_blast', b.x, b.y - 4, 0, c.radius * 2.4, 1.26);   // кліп вибуху 1.26 с: спалах, вогонь, хвиля, дим
        if (b.type === 'poison') this.fx('smoke', b.x, b.y, 0, c.radius * 1.6, .7, {tint:0x7fd04a});
    }
    updateBombs(dt) {
        for (const b of this.bombs) {
            if (!b.landed) {
                b.t += dt; const k = Math.min(1, b.t / b.fly);
                b.x = b.x0 + (b.tx - b.x0) * k; b.y = b.y0 + (b.ty - b.y0) * k; b.arc = Math.sin(Math.PI * k) * 18;
                if (k >= 1) { b.landed = true; b.arc = 0; }
                continue;
            }
            b.fuse -= dt; if (b.fuse <= 0) this.explode(b);
        }
        this.bombs = this.bombs.filter(b => !b.done);
    }
    // ─────────── Двійник ───────────
    // Тінь — окремий юніт розбійниці, як ілюзія мага (малює squad-view: її спрайт чорним силуетом). ХП нема: її не б'ють і не вбивають.
    // Замість АА — Серп і Нитка; позу атаки бере з heroAttackArt.
    spawnDouble(u, x, y, time, share, follow) {
        const c = ROGUE_PERKS.double;
        const d = {id:-(950 + (this.shadowSerial++ % 40)), classId:'rogue', rogueShadow:true, owner:u, hairColorId:u.hairColorId, x, y, speed:0,
            left:time, max:time, age:0, share, follow, dest:null, sickle:0, thread:c.threadEvery * .5, side:1, heading:u.heading ?? 0};
        this.doubles.push(d); this.fx('smoke', x, y, 0, 22, .45);
        return d;
    }
    // Команда «Deploy» (Tactical Command): першим іде двійник, що стоїть у загоні на місці розбійниці.
    sendDouble(x, y) {
        const d = this.doubles.find(d => d.follow); if (!d) return false;
        d.follow = false; d.dest = {x, y}; return true;
    }
    // Тінь лишає загін і стоїть там, де її відпустили (Deployment у Classic).
    releaseDouble(d) {
        d.follow = false; d.dest = null; this.fx('smoke', d.x, d.y, 0, 18, .35);
    }
    // Classic: лідер кусає тінь, як кота в ланцюзі, — вона йде в Deployment (спільна перезарядка укусу, потрібен вихід із контакту).
    biteDouble(d) {
        const q = this.squad, h = q.leader, cfg = q.cfg;
        if (q.tactical || !d.follow || h.dead) return false;
        const touching = Math.hypot(h.x - d.x, h.y - d.y) <= cfg.leaderRadius + cfg.unitRadius + 1.5;
        if (!touching) { d.biteArmed = true; return false; }
        if (!d.biteArmed || q.biteCooldownLeft > 0 || q.biteNeedsExit) return false;
        this.releaseDouble(d); q.biteCooldownLeft = cfg.biteCooldown; q.biteNeedsExit = true;
        return true;
    }
    // Точка на сліді лідера для k-ї тіні за хвостом ланцюга (як місце кота в загоні).
    followPoint(k) {
        const q = this.squad, tail = q.chain.at(-1), end = q.route.at(-1);
        if (!end) return tail ?? q.leader;
        const from = Number.isFinite(tail?.routeS) ? tail.routeS : end.s;
        return q.routePoint(Math.max(q.route[0].s, from - q.baseSpacing() * (k + 1)));
    }
    updateDoubles(dt) {
        const c = ROGUE_PERKS.double, q = this.squad; let followIndex = 0;
        for (const d of this.doubles) {
            d.left -= dt; d.age += dt;
            const u = d.owner;
            const pose = heroAttackArt.get(d);
            if (pose) { pose.remaining -= dt; if (pose.remaining <= 0) heroAttackArt.delete(d); }
            // Тінь живе свій час повністю, навіть якщо розбійниця впала (тоді лише Нитки нема).
            if (d.left <= 0) { d.left = 0; heroAttackArt.delete(d); this.fx('smoke', d.x, d.y, 0, 20, .4); continue; }
            const ownerUp = !u.dead && u.hp > 0 && u.mode !== 'down';
            // Рух: у загоні — за хвостом ланцюга; після Deploy — до точки команди.
            let tx = d.x, ty = d.y;
            // У загоні тінь — ще один член ланцюга: стоїть на сліді лідера за хвостом (кожна наступна тінь — ще на крок далі).
            if (d.follow && this.biteDouble(d)) { /* укушена — далі стоїть на місці */ }
            if (d.follow) { const p = this.followPoint(followIndex++); tx = p.x; ty = p.y; }
            else if (d.dest) { tx = d.dest.x; ty = d.dest.y; }
            const dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy), step = d.follow ? Math.max(c.speed, dist * 8) * dt : c.speed * dt;
            if (dist > .01) { const k = Math.min(1, step / dist); d.x += dx * k; d.y += dy * k; d.heading = Math.atan2(dy, dx); d.speed = dt > 0 ? Math.min(step, dist) / dt : 0; } else d.speed = 0;
            if (d.dest && dist <= .5) d.dest = null;
            // Двійник з Deploy під Нічним полюванням: поки полює — без Серпа й Нитки (як і сама розбійниця без АА).
            this.updateDoubleHunt(d, dt);
            if (d.hunt) continue;
            const dmg = this.attack(u) * d.share / 100 * c.damage;
            // Серп: раз на 2 с летить дугою вбік і повертається (найдальша точка петлі — ціль).
            d.sickle -= dt;
            if (d.sickle <= 0) {
                const t = this.near(d.x, d.y, c.sickleReach + 10, 1)[0];
                if (t) { d.sickle = c.sickleEvery; d.side = -d.side; playHeroAttackArt(d, Math.atan2(t.y - d.y, t.x - d.x)); this.sickles.push({d, a:Math.atan2(t.y - d.y, t.x - d.x), reach:Math.min(c.sickleReach, Math.hypot(t.x - d.x, t.y - d.y) + 4), side:d.side, t:0, dmg, hit:new Set, x:d.x, y:d.y}); }
                else d.sickle = .2;
            }
            // Нитка: раз на 5 с лезо натягується до розбійниці й ріже все між ними.
            d.thread -= dt;
            if (d.thread <= 0 && !ownerUp) d.thread = .25;
            else if (d.thread <= 0) {
                const len = Math.hypot(u.x - d.x, u.y - d.y), a = Math.atan2(u.y - d.y, u.x - d.x);
                const list = len <= c.threadRange && len > 4 ? this.inShape(d.x, d.y, len, roguePerkLine(d.x, d.y, a, len, c.threadWidth)) : [];
                if (list.length) {
                    d.thread = c.threadEvery; playHeroAttackArt(d, a);
                    for (const e of list) this.strike(u, e, dmg, {source:'perk', kick:30, from:d});
                    this.fx('thread', d.x, d.y, a, len, .35, {glow:'line', x0:d.x, y0:d.y - 3, x1:u.x, y1:u.y - 3, color:0xc9a0ff});
                } else d.thread = .25;
            }
        }
        this.doubles = this.doubles.filter(d => d.left > 0);
        for (const s of this.sickles) {
            s.t += dt; const k = Math.min(1, s.t / c.sickleTime), along = s.reach * Math.sin(Math.PI * k), side = s.side * s.reach * .35 * Math.sin(TAU * k);
            s.x = s.d.x + Math.cos(s.a) * along - Math.sin(s.a) * side; s.y = s.d.y + Math.sin(s.a) * along + Math.cos(s.a) * side; s.spin = (s.spin ?? 0) + dt * 22;
            for (const e of this.near(s.x, s.y, c.sickleWidth, 8)) if (!s.hit.has(e.id)) { s.hit.add(e.id); this.strike(s.d.owner, e, s.dmg, {source:'perk', kick:30, from:s}); }
        }
        this.sickles = this.sickles.filter(s => s.t < c.sickleTime && this.doubles.includes(s.d));
    }
    /**
     * Нічне полювання двійника — лише того, що з'являється на Deploy розбійниці (d.deployDouble; не Підміна).
     * Ті самі стрибки за спину цілей у радіусі 200 з її поточною АА; шкода — частка двійника (d.share).
     * Тінь без ХП, тож стрибає по-справжньому; коли полювання скінчилось — з димком назад на своє місце.
     */
    updateDoubleHunt(d, dt) {
        const u = d.owner, c = ROGUE_PERKS.hunt;
        if (!d.deployDouble || d.follow || !perkHas(u, 'rogue.hunt') || u.dead || u.hp <= 0) { if (d.hunt) this.endDoubleHunt(d); return; }
        if (!d.hunt) {
            d.huntCd = Math.max(0, (d.huntCd ?? 0) - dt);
            if (d.huntCd > 0 || !this.near(d.x, d.y, c.radius, 1).length) return;
            d.hunt = {left:c.time, jumps:perkN(u, 'rogue.hunt'), next:c.crouch, hits:new Map, home:{x:d.x, y:d.y}}; d.huntCd = c.every;
            this.fx('smoke', d.x, d.y, 0, 30, .5);
            return;
        }
        const h = d.hunt; h.left -= dt; h.next -= dt;
        if (h.next > 0) return;
        const t = h.jumps > 0 && h.left > 0 ? this.huntTarget(d, h) : null;
        if (!t) { this.endDoubleHunt(d); return; }
        const again = (h.hits.get(t.id) ?? 0) > 0;
        const mult = perkN(u, 'rogue.hunt', undefined, 'k') / 100 * (again ? 1 - perkN(u, 'rogue.hunt', undefined, 'r') / 100 : 1) * d.share / 100 * ROGUE_PERKS.double.damage;
        const a = Math.atan2(t.y - d.y, t.x - d.x), r = ENEMY_DEFS[t.defId].radius + c.behind, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r;
        h.hits.set(t.id, (h.hits.get(t.id) ?? 0) + 1); h.jumps--; h.next = c.gap;
        this.dust(d.x, d.y); this.fx('smoke', x, y, 0, 18, .35);
        d.x = x; d.y = y; d.heading = a + Math.PI; d.speed = 0;
        playHeroAttackArt(d, a + Math.PI);
        this.aaAt(u, x, y, t, mult);
    }
    endDoubleHunt(d) {
        const home = d.hunt?.home; d.hunt = null;
        if (!home) return;
        this.fx('smoke', d.x, d.y, 0, 26, .4); d.x = home.x; d.y = home.y; this.fx('smoke', d.x, d.y, 0, 22, .4);
    }
    // Здібність руху (ривок, Реакція, Інвіз): Підміна — двійник поруч, раз на 16 с.
    onMove(u) {
        if (!u || u.classId !== 'rogue' || !perkHas(u, 'rogue.swap')) return;
        const s = this.st(u), c = ROGUE_PERKS.swap; if (this.clock < s.swapReady) return;
        s.swapReady = this.clock + c.cooldown;
        const a = this.sim.rng.next() * TAU, r = c.radius * (.3 + .7 * this.sim.rng.next());
        let x = u.x + Math.cos(a) * r, y = u.y + Math.sin(a) * r;
        if (!this.enemies.lineClear(u.x, u.y, x, y)) { x = u.x; y = u.y; }
        this.spawnDouble(u, x, y, perkN(u, 'rogue.swap'), perkHas(u, 'rogue.double') ? perkN(u, 'rogue.double', undefined, 'k') : c.share, false);
    }
    // Склянка: загін, що пройшов по ній, скорочує свої перезарядки.
    useVial() {
        const cut = 1 - ROGUE_PERKS.vial.cut, q = this.squad, h = q.leader, w = this.sim.warrior;
        for (const u of [h, ...q.aliveUnits()]) if ((u.skillCd ?? 0) > 0) u.skillCd *= cut;
        if ((h.dashCooldownLeft ?? 0) > 0) h.dashCooldownLeft *= cut;
        if ((w?.abilityCooldownLeft ?? 0) > 0) w.abilityCooldownLeft *= cut;
        for (const u of this.rogues) { const s = this.st(u); s.fan *= cut; s.bomb *= cut; s.huntCd *= cut; if (s.swapReady > this.clock) s.swapReady = this.clock + (s.swapReady - this.clock) * cut; }
    }
    updateVials(dt) {
        const q = this.squad, r = ROGUE_PERKS.vial.radius + q.cfg.unitRadius, cats = [q.leader, ...q.aliveUnits()].filter(u => !u.dead && u.hp > 0);
        for (const v of this.vials) {
            v.life -= dt;
            if (cats.some(u => Math.hypot(u.x - v.x, u.y - v.y) <= r)) { v.life = 0; this.useVial(); this.fx('xp_pickup', v.x, v.y - 6, 0, 22, .6); }
        }
        this.vials = this.vials.filter(v => v.life > 0);
    }
    // ─────────── вбивства ───────────
    onEnemyKilled(e) {
        const p = e.poison; if (!p || this.clock >= p.until) return;
        const u = p.owner; if (!perkHas(u, 'rogue.vial') || this.sim.rng.next() >= perkN(u, 'rogue.vial') / 100) return;
        this.vials.push({x:e.x, y:e.y, life:ROGUE_PERKS.vial.life});
    }
    onKill(ev) {
        const u = this.rogues.find(u => (u.id ?? 'leader') === ev.attackerId); if (!u) return;
        const s = this.st(u), c = ROGUE_PERKS, now = this.clock;
        // Червоний Х (два вигнуті надрізи): вбивство під час Нічного полювання, добивання «Катом», вбивство Реакцією.
        const byReaction = (u.rogueGone ?? 0) > 0 && u.rogueStrike?.enemy?.id === ev.enemyId;
        if (s.hunt || ev.source === 'execute' || byReaction) this.xSlash(ev.x, ev.y);
        // Сюрприз: ворог лишає бомбу.
        if (perkHas(u, 'rogue.surprise') && now >= s.surpriseReady && this.sim.rng.next() < perkN(u, 'rogue.surprise') / 100) { s.surpriseReady = now + c.surprise.cooldown; this.dropBomb(u, ev.x, ev.y); }
    }
    // Де малювати розбійницю: у Тіні — напівпрозора, у стрибку — біля цілі.
    viewOverride(u) {
        const s = u.rf, h = s?.hunt; if (!h) return null;
        if (s.view) return {x:s.view.x, y:s.view.y, angle:s.view.angle, alpha:1};
        // Присід після проку й відрив — повністю видимі; зникла в повітрі — невидима; між стрибками — Тінь.
        // Малюється там, де вона зараз: удома або за спиною останньої цілі (h.perch).
        const at = h.perch ?? u, angle = h.face ?? u.heading ?? 0;
        if (h.leap?.vanished) return {x:at.x, y:at.y, angle, alpha:0};
        const solid = !!h.leap || (!h.perch && (h.age ?? 0) < ROGUE_PERKS.hunt.crouch);
        return {x:at.x, y:at.y, angle, alpha:solid ? 1 : .35};
    }
    update(dt) {
        this.updatePoison(dt); this.updateNotch(); this.updateBlades(dt); this.updateBombs(dt); this.updateDoubles(dt); this.updateVials(dt);
        for (const u of this.rogues) {
            const s = this.st(u);
            // Двійник на її місці в загоні — Deploy-скіл розбійниці (gameplay/deploy-skills.js); картка «Двійник» його лише посилює.
            s.prevMode = u.mode;
            // Другий удар парних кинджалів.
            for (const p of s.pending) { p.left -= dt; if (p.left <= 0) this.pairSlash(u, u.x, u.y, p.a, p.range, ROGUE_PERKS.pair.crit); }
            s.pending = s.pending.filter(p => p.left > 0);
            if (perkStyle(u) === 'wedge') this.updateWedge(u, dt);
            if (perkHas(u, 'rogue.hunt')) this.updateHunt(u, dt);
            if (perkHas(u, 'rogue.fan')) { s.fan -= dt; if (s.fan <= 0) { if (this.near(u.x, u.y, (ROGUE_PERKS.fan.range) * meleeReach(u), 1).length) { this.fan(u); s.fan = perkN(u, 'rogue.fan', undefined, 'k'); } else s.fan = 0; } }
            if (perkHas(u, 'rogue.bomb')) { s.bomb -= dt; if (s.bomb <= 0) { if (this.throwBomb(u)) s.bomb = perkN(u, 'rogue.bomb'); else s.bomb = 0; } }
        }
        for (const f of this.fxList) f.life -= dt;
        this.fxList = this.fxList.filter(f => f.life > 0);
    }
};
