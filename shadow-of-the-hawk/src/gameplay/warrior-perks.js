// Бафи воїна: стилі АА (Вихор, Розлом, Шаленство), лють, автокасти й синергії.
// Ядро класу — лють (пасивка, gameplay/class-passives.js): отриманий удар = стак, стаки дають шанс хвилі крізь ворогів.
// Бафи воїна або качають лють, або витрачають її, або б'ють сильніше, коли воїну погано.
// Дані й тексти — gameplay/perks-data.js (PERK_DEFS), числа без карток — WARRIOR_PERKS. Викликається з PerkSystem (gameplay/perks.js).
// Стилі АА діють на воїна поза роллю лідера: лідер-воїн б'є власним широким замахом (gameplay/warrior-system.js).
// Арт бафів воїна (pixelfx, assets/vfx/pixelfx_hawk): розмір у пікселях кадру того, що має збігтися з ігровим
// розміром — радіус кільця (whirl, warcry, leap, slam, taunt, bladestorm), довжина тріщини (rupture); інші — масштаб
// (світових одиниць на піксель): rage над головою, undying навколо тіла, axe у польоті.
var WARRIOR_ART = Object.freeze({whirl:56, rupture:132, warcry:78, leap:50, slam:74, taunt:60, bladestorm:48, rage:.7, undying:.95, axe:.6});
var WARRIOR_PERKS = Object.freeze({
    whirl:{reach:1.25, kick:90},                                     // радіус = дальність АА × reach
    rupture:{length:90, width:15, rate:.2, kick:60},                 // rate — швидкість атаки −20%
    frenzy:{damage:.8, maxStacks:5, window:2},                       // window — стаки згорають, якщо window с без влучань
    finisher:{below:.3},
    berserk:{step:.1},                                               // бонус за кожні 10% втраченого ХП
    warcry:{radius:60, slow:.6, slowTime:4, exposed:.15, exposedTime:4, rage:3},
    leap:{range:120, radius:45, stun:1, kick:120},
    bladestorm:{time:3, tick:.3, radius:45, kick:50},
    axe:{range:150, speed:220, radius:4, stun:.8},
    slam:{every:15, radius:68, kick:180},
    wrathwave:{length:.5},
    banner:{rage:5, time:6},
    guardian:{every:8, radius:50, time:4},
    undying:{time:3, cooldown:90}
});
// Межа стаків люті: 10 + «Невгамовний».
function warriorRageMax(u) { return CLASS_PASSIVES.warrior.maxStacks + perkN(u, 'warrior.relentless'); }
// Берсерк: за кожні 10% втраченого ХП — +n% шкоди й швидкості атаки (perkMasteryBonus).
function warriorBerserk(u) {
    if (!perkHas(u, 'warrior.berserk') || !(u.maxHp > 0)) return 0;
    return Math.floor((1 - u.hp / u.maxHp) / WARRIOR_PERKS.berserk.step + 1e-9) * perkN(u, 'warrior.berserk') / 100;
}
// Шаленство: швидкість атаки за стаки (стаки гасить WarriorPerks.update).
function warriorFrenzyRate(u) { return u?.classId === 'warrior' && perkStyle(u) === 'frenzy' ? (u.wf?.frenzy ?? 0) * perkN(u, 'warrior.style.frenzy') / 100 : 0; }
// Джерела шкоди, що рахуються як АА воїна (удар, замах лідера, хвиля люті).
var WARRIOR_AA_SOURCES = new Set(['melee', 'sweep']);
var WarriorPerks = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat; this.bus = perks.bus;
        this.waves = []; this.storms = [];
        this.bus.on('abilityStart', () => this.onLeaderF());
        this.bus.on('damage', e => this.onDamage(e));
    }
    get clock() { return this.enemies.clock; }
    get warriors() { return this.perks.units.filter(u => u.classId === 'warrior'); }
    st(u) { return u.wf ??= {frenzy:0, frenzyAt:-9, warcry:0, leap:0, axe:0, slam:WARRIOR_PERKS.slam.every, guardian:0, undyingReady:0, storm:0, stormTick:0}; }
    aa(u) { return this.perks.aa(u); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    fx(u, kind, x, y, r, tx = x, ty = y, life = .5) { this.perks.fx(u, kind, x, y, r * meleeReach(u), tx, ty, life); }   // Віщування норн (скальд): більший розмір
    clear() { this.waves.length = 0; this.storms.length = 0; }
    // Арт-ефект воїна (pixelfx, ключі hawk_*; лише малювання): кадри за фазою 1 − life/max, тривалість — довжина кліпу.
    // scale — світових одиниць на піксель кадру; anchor — ground (ноги), weapon (висота зброї), head (над головою);
    // unit — id кота, за яким іде ефект. r/len/dx/dy — для процедурної заміни, якщо текстури не завантажились.
    art(key, x, y, scale, extra = {}) {
        const ms = (typeof VFX_CLIPS !== 'undefined' && VFX_CLIPS[key]?.ms) || 600, life = ms / 1000;
        scale *= meleeReach({classId:'warrior'});   // Віщування норн (скальд): більший розмір
        this.waves.push({kind:'art', key, x, y, scale, angle:0, anchor:'ground', life, max:life, color:0xff5040, ...extra});
    }
    byId(id) { return this.warriors.find(u => (u.id ?? 'leader') === id); }
    // Лють: додати стаки (до межі) і відкласти згоряння.
    addRage(u, n) {
        if (!(n > 0)) return;
        u.warriorStacks = Math.min(warriorRageMax(u), (u.warriorStacks ?? 0) + n); u.warriorHurtAt = this.clock;
    }
    // ─────────── стилі АА ───────────
    basicAttack(u, attack, stats) {
        const s = perkStyle(u);
        if (s === 'whirl') return this.whirlAttack(u, attack, stats);
        if (s === 'rupture') return this.ruptureAttack(u, attack, stats);
        if (s === 'frenzy') return this.frenzyAttack(u, attack, stats);
        return false;
    }
    // Вихор: удар навколо себе по всіх у радіусі.
    whirlAttack(u, attack, stats) {
        const c = WARRIOR_PERKS.whirl, r = attack.range * stats.range * c.reach, list = this.near(u.x, u.y, r, 16);
        if (!list.length) return true;
        const a = Math.atan2(list[0].y - u.y, list[0].x - u.x); playHeroAttackArt(u, a);
        const dmg = this.aa(u) * perkN(u, 'warrior.style.whirl') / 100; let dealt = 0;
        for (const e of list) dealt += this.perks.hit(u, e, dmg, c.kick, 'melee');
        this.combat.skills.meleeSustain(u, dealt);
        this.art('hawk_whirl', u.x, u.y, r / WARRIOR_ART.whirl, {anchor:'weapon', unit:u.id ?? 'leader', r});
        this.bus.emit('attack', {kind:'melee', classId:'warrior', style:'whirl', x:u.x, y:u.y, tx:list[0].x, ty:list[0].y, unitId:u.id, color:0xffffff});
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    // Розлом: удар у землю, тріщина вперед — б'є всіх на лінії.
    ruptureAttack(u, attack, stats) {
        const c = WARRIOR_PERKS.rupture, t = this.combat.selectTargets(u, attack.range * stats.range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x), dx = Math.cos(a), dy = Math.sin(a); playHeroAttackArt(u, a);
        const dmg = this.aa(u) * perkN(u, 'warrior.style.rupture') / 100; let dealt = 0;
        for (const e of this.near(u.x + dx * c.length / 2, u.y + dy * c.length / 2, c.length / 2 + c.width, 16)) {
            const px = e.x - u.x, py = e.y - u.y, along = px * dx + py * dy, side = Math.abs(px * dy - py * dx), er = ENEMY_DEFS[e.defId].radius;
            if (along < -er || along > c.length + er || side > c.width + er) continue;
            dealt += this.perks.hit(u, e, dmg, c.kick, 'melee');
        }
        this.combat.skills.meleeSustain(u, dealt);
        this.art('hawk_rupture', u.x, u.y, c.length / WARRIOR_ART.rupture, {angle:a, dx, dy, len:c.length, width:c.width, color:0xc94d55});
        this.bus.emit('attack', {kind:'melee', classId:'warrior', style:'rupture', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xffffff});
        u.atkCd = attack.interval / stats.rate; u.perkSwing = true; return true;
    }
    // Шаленство: 80% удару, кожне влучання підряд — +швидкість атаки (стаки згорають без влучань).
    frenzyAttack(u, attack, stats) {
        const c = WARRIOR_PERKS.frenzy, t = this.combat.selectTargets(u, attack.range * stats.range, 1)[0];
        if (!t) return true;
        const a = Math.atan2(t.y - u.y, t.x - u.x); playHeroAttackArt(u, a);
        const dealt = this.perks.hit(u, t, this.aa(u) * c.damage, 140, 'melee');
        this.combat.skills.meleeSustain(u, dealt);
        const s = this.st(u); s.frenzy = Math.min(c.maxStacks, (this.clock - s.frenzyAt <= c.window ? s.frenzy : 0) + 1); s.frenzyAt = this.clock;
        this.bus.emit('attack', {kind:'melee', classId:'warrior', style:'frenzy', x:u.x, y:u.y, tx:t.x, ty:t.y, unitId:u.id, color:0xffffff});
        u.atkCd = attack.interval / formationStats(this.squad, u).rate; u.perkSwing = true; return true;
    }
    // ─────────── шкода по ворогах ───────────
    enemyDamageMult(e, attacker, source) {
        let m = (e.warcryUntil ?? 0) > this.clock ? 1 + WARRIOR_PERKS.warcry.exposed : 1;     // Бойовий клич: ворог вразливий для всіх
        if (attacker?.classId === 'warrior' && WARRIOR_AA_SOURCES.has(source) && e.hp < e.maxHp * WARRIOR_PERKS.finisher.below) {
            const u = this.byId(attacker.id); if (u && perkHas(u, 'warrior.finisher')) m *= 1 + perkN(u, 'warrior.finisher') / 100;
        }
        return m;
    }
    onDamage(ev) {
        if (ev.kind !== 'enemy' || ev.classId !== 'warrior' || !(ev.amount > 0)) return;
        const u = this.byId(ev.attackerId); if (!u) return;
        // Кровожерливість: АА лікує воїна.
        if (WARRIOR_AA_SOURCES.has(ev.source) && perkHas(u, 'warrior.bloodthirst')) this.squad.healUnit(u, ev.amount * perkN(u, 'warrior.bloodthirst') / 100);
        // Різанина: вбивство — шанс +1 стак люті.
        if (ev.lethal && perkHas(u, 'warrior.carnage') && this.sim.rng.next() < perkN(u, 'warrior.carnage') / 100) { this.addRage(u, 1); this.rageArt(u); }
    }
    onProjectileHit(p, e) {
        if (p.visual !== 'axe' || e.dead) return;
        this.perks.stun(e, WARRIOR_PERKS.axe.stun); this.fx(p.sourceUnit, 'perkStun', e.x, e.y - 6, 10, e.x, e.y, .5);
    }
    // ─────────── шкода по воїну ───────────
    incoming(u, d) {
        if (u.classId !== 'warrior' || d <= 0) return d;
        // Загартування: кожен стак люті — менше вхідної шкоди.
        if (perkHas(u, 'warrior.harden')) d *= this.hardenMult(u);
        // Невмирущий: смертельний удар лишає 1 ХП; ще кілька секунд ХП не падає нижче 1, потім лікування.
        if (perkHas(u, 'warrior.undying')) {
            const s = this.st(u);
            if ((u.undyingLeft ?? 0) <= 0 && d >= u.hp && this.clock >= s.undyingReady) {
                s.undyingReady = this.clock + WARRIOR_PERKS.undying.cooldown; u.undyingLeft = WARRIOR_PERKS.undying.time;
                this.rageArt(u); this.art('hawk_warcry', u.x, u.y, 28 / WARRIOR_ART.warcry, {unit:u.id ?? 'leader', r:28, color:0xff5040});
            }
            if ((u.undyingLeft ?? 0) > 0) d = Math.min(d, Math.max(0, u.hp - 1));
        }
        return d;
    }
    hardenMult(u) { return perkHas(u, 'warrior.harden') ? Math.max(.2, 1 - (u.warriorStacks ?? 0) * perkN(u, 'warrior.harden') / 100) : 1; }
    // ─────────── F лідера ───────────
    // Під знаменом: лідер використав F — кожен воїн отримує лють і шкоду.
    onLeaderF() {
        const c = WARRIOR_PERKS.banner;
        for (const u of this.warriors) {
            if (!perkHas(u, 'warrior.banner')) continue;
            this.addRage(u, c.rage); u.bannerLeft = c.time; u.bannerDamage = perkN(u, 'warrior.banner') / 100;
            this.rageArt(u);
        }
    }
    // Стак люті: полум'я над головою з двома шевронами (hawk_rage), іде за котом.
    rageArt(u) { this.art('hawk_rage', u.x, u.y, WARRIOR_ART.rage, {anchor:'head', unit:u.id ?? 'leader'}); }
    // ─────────── щокадрове оновлення ───────────
    update(dt) {
        const now = this.clock, c = WARRIOR_PERKS;
        for (const u of this.perks.units) {
            u.bannerLeft = Math.max(0, (u.bannerLeft ?? 0) - dt);
            if ((u.undyingLeft ?? 0) > 0) { u.undyingLeft -= dt; if (u.undyingLeft <= 0) this.squad.healUnit(u, u.maxHp * perkN(u, 'warrior.undying') / 100); }
        }
        for (const u of this.warriors) {
            const s = this.st(u);
            if (s.frenzy > 0 && now - s.frenzyAt > c.frenzy.window) s.frenzy = 0;
            if (perkHas(u, 'warrior.warcry')) { s.warcry -= dt; if (s.warcry <= 0 && this.near(u.x, u.y, (c.warcry.radius) * meleeReach(u), 1).length) this.warcry(u, s); }
            if (perkHas(u, 'warrior.leap')) { s.leap -= dt; if (s.leap <= 0 && isDeployed(u)) this.leap(u, s); }
            if (perkHas(u, 'warrior.axe')) { s.axe -= dt; if (s.axe <= 0) this.throwAxe(u, s); }
            if (perkHas(u, 'warrior.slam')) { s.slam -= dt; if (s.slam <= 0 && this.near(u.x, u.y, (c.slam.radius) * meleeReach(u), 1).length) this.slam(u, s); }
            if (perkHas(u, 'warrior.guardian') && u !== this.squad.leader) { s.guardian -= dt; if (s.guardian <= 0 && this.near(u.x, u.y, (c.guardian.radius) * meleeReach(u), 1).length) this.guard(u, s); }
            // Буря клинків: лють на максимумі — витратити всю й кружляти.
            if (perkHas(u, 'warrior.bladestorm') && s.storm <= 0 && (u.warriorStacks ?? 0) >= warriorRageMax(u)) { u.warriorStacks = 0; s.storm = c.bladestorm.time; s.stormTick = 0; s.stormHits = Math.round(c.bladestorm.time / c.bladestorm.tick); }
            if (s.storm > 0) {
                s.storm -= dt; s.stormTick -= dt;
                if (s.stormTick <= 0 && s.stormHits > 0) {
                    s.stormTick = c.bladestorm.tick; s.stormHits--;
                    const dmg = this.aa(u) * perkN(u, 'warrior.bladestorm') / 100;
                    for (const e of this.near(u.x, u.y, (c.bladestorm.radius) * meleeReach(u), 16)) this.perks.hit(u, e, dmg, c.bladestorm.kick, 'perk');
                }
            }
        }
        for (const w of this.waves) w.life -= dt;
        this.waves = this.waves.filter(w => w.life > 0);
    }
    // Бойовий клич: сповільнення, вразливість, лють.
    warcry(u, s) {
        const c = WARRIOR_PERKS.warcry; s.warcry = perkN(u, 'warrior.warcry');
        for (const e of this.near(u.x, u.y, (c.radius) * meleeReach(u), 24)) { this.enemies.slow(e, c.slow, c.slowTime); e.warcryUntil = this.clock + c.exposedTime; }
        this.addRage(u, c.rage);
        this.art('hawk_warcry', u.x, u.y, c.radius / WARRIOR_ART.warcry, {unit:u.id ?? 'leader', r:c.radius, color:0xff6a50});
    }
    // Стрибок (лише в Deployment): до найдальшого ворога в радіусі, удар по площі з оглушенням; воїн лишається там.
    leap(u, s) {
        const c = WARRIOR_PERKS.leap, list = this.near(u.x, u.y, (c.range) * meleeReach(u), 24);
        if (!list.length) return;
        const t = list.reduce((a, b) => Math.hypot(b.x - u.x, b.y - u.y) > Math.hypot(a.x - u.x, a.y - u.y) ? b : a);
        s.leap = perkN(u, 'warrior.leap');
        this.fx(u, 'smoke', u.x, u.y, 14);
        const a = Math.atan2(t.y - u.y, t.x - u.x), x = t.x - Math.cos(a) * 10, y = t.y - Math.sin(a) * 10;
        const g = this.squad.groups?.find(g => g.units.includes(u));
        u.x = x; u.y = y; if (g) { g.cx = x; g.cy = y; }
        const dmg = this.aa(u) * perkN(u, 'warrior.leap', undefined, 'k') / 100;
        for (const e of this.near(x, y, c.radius, 16)) { this.perks.hit(u, e, dmg, c.kick, 'perk'); this.perks.stun(e, c.stun); }
        this.art('hawk_leap', x, y, c.radius / WARRIOR_ART.leap, {r:c.radius, color:0xffb070});
    }
    // Метальна сокира: у найдальшого ворога в радіусі 150, оглушення при влучанні.
    throwAxe(u, s) {
        const c = WARRIOR_PERKS.axe, list = this.near(u.x, u.y, (c.range) * meleeReach(u), 24);
        if (!list.length) return;
        const t = list.reduce((a, b) => Math.hypot(b.x - u.x, b.y - u.y) > Math.hypot(a.x - u.x, a.y - u.y) ? b : a);
        s.axe = perkN(u, 'warrior.axe');
        const a = Math.atan2(t.y - u.y, t.x - u.x);
        this.combat.projectiles.push({x:u.x, y:u.y, vx:Math.cos(a) * c.speed, vy:Math.sin(a) * c.speed, damage:rollDamage(this.aa(u) * perkN(u, 'warrior.axe', undefined, 'k') / 100, this.squad, this.sim.rng, u),
            life:(c.range + 20) / c.speed, radius:c.radius, pierceLeft:0, color:0xc94d55, visual:'axe', sourceUnit:u, sourceClass:'warrior', origin:attackOrigin(u), hit:new Set, dead:false, sustainSpent:true});
    }
    // Удар об землю: ударна хвиля навколо з відкиданням.
    slam(u, s) {
        const c = WARRIOR_PERKS.slam; s.slam = c.every;
        const dmg = this.aa(u) * perkN(u, 'warrior.slam') / 100;
        for (const e of this.near(u.x, u.y, (c.radius) * meleeReach(u), 24)) this.perks.hit(u, e, dmg, c.kick, 'perk');
        this.art('hawk_slam', u.x, u.y, c.radius / WARRIOR_ART.slam, {r:c.radius, color:0xd08050});
    }
    // Заступник: провокує ворогів поруч і отримує щит.
    guard(u, s) {
        const c = WARRIOR_PERKS.guardian; s.guardian = c.every;
        this.perks.taunt(u, c.radius, 1);
        u.fieldShield = (u.fieldShield ?? 0) + u.maxHp * perkN(u, 'warrior.guardian') / 100; u.fieldShieldTime = Math.max(u.fieldShieldTime ?? 0, c.time);
        this.art('hawk_taunt', u.x, u.y, c.radius / WARRIOR_ART.taunt, {unit:u.id ?? 'leader', r:16, color:0xe0b040});
    }
};
