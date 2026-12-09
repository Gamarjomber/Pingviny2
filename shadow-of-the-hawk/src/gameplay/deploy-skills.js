// Deploy-скіли: у кожного кота від початку, як автокаст класу. Вмикаються, коли кіт прибув на точку Deploy
// (або стоїть у Формації паладина — кільце теж вважається Deploy). Опис і числа — docs/DEPLOY_SKILLS.md.
// «Позиція»: кожна секунда на місці — стак (до 5); повернувся в загін — стаки згоряють. Кожен клас підсилює стаками свій скіл.
var DEPLOY_SKILLS = Object.freeze({
    position:{every:1, max:5},
    // Маг «Вогнище»: радіус 30 + 8 за стак; 25% Атаки на секунду (тік 0.5 с), підпал раз на 2 с на ворога.
    // Снаряди союзників крізь вогнище — запальні. Мага підбирають — вибух 100% + 30% за стак.
    mage:{radius:30, perStack:8, dps:.25, tick:.5, burnEvery:2, burst:1, burstPerStack:.3},
    // Паладин «Ковадло»: провокація в радіусі 80 раз на 4 с; спровоковані 4 с отримують +15% шкоди від загону.
    // Кожен удар по паладину — заряд Резонансу; на 10 — удар щитом об землю: 100% Атаки й оглушення 2 с у радіусі 40.
    knight:{radius:80, tauntEvery:4, mark:4, bonus:.15, resonance:10, slamRadius:40, stun:2, slam:1},
    // Самурай «Коло іайдо»: радіус 45; ворог, що вперше перетинає коло, — удар з піхв 120% з +20% шансу криту.
    // Поки в колі нема ворогів, Концентрація накопичується вдвічі швидше.
    swordsman:{radius:45, damage:1.2, crit:.2, focusMult:2},
    // Розбійниця: телепортується на точку Deploy (не йде); поруч із нею (offset од.) з'являється двійник із 30% Атаки й стоїть, поки вона в Deploy.
    rogue:{blink:.12, share:30, offset:20},
    // Жриця «Світлова мережа»: промінь до кожного кота в Deploy у радіусі 220; лікує на 2% макс. HP/с;
    // ворог, що перетинає промінь, — 40% Атаки й мітка Злодія (не частіше раз на 3 с).
    priest:{range:220, tick:.5, heal:.02, damage:.4, width:8, markEvery:3},
    // Мушкетерка «Приціл»: +8% шкоди й +10 дальності за стак (Снайпер у стелсі — +1 до максимуму стаків);
    // на максимумі — мітка на найсильнішого ворога: усі коти в Deploy б'ють його на +20%; постріл по ворогу під контролем — +40%.
    gunner:{damage:.08, range:10, stealthMax:1, focus:.2, control:.4}
});
/** Кіт у Deploy: висаджений (hold) або в Формації паладина. */
function isDeployed(u) { return !!u && (u.mode === 'hold' || !!u.inRing); }
/** Кіт уже на точці Deploy (скіли й «Позиція» працюють лише тоді). */
function deployArrived(u) { return isDeployed(u) && (!!u.inRing || !!u.deployArrived); }
/** Стаки «Позиції» кота (0, якщо не в Deploy). */
function deployStacks(u) { return u?.ds?.on ? u.ds.stacks : 0; }
var DeploySkills = class {
    constructor(perks) {
        this.perks = perks; this.sim = perks.sim; this.squad = perks.squad; this.enemies = perks.enemies; this.combat = perks.combat;
        this.bonfires = []; this.circles = []; this.links = []; this.slams = [];
    }
    get clock() { return this.enemies.clock; }
    clear() { this.bonfires.length = 0; this.circles.length = 0; this.links.length = 0; this.slams.length = 0; }
    key(u) { return u.id ?? 'leader'; }
    maxStacks(u) { return DEPLOY_SKILLS.position.max + (u.classId === 'gunner' && u.gf?.stealth ? DEPLOY_SKILLS.gunner.stealthMax : 0); }
    near(x, y, r, n = 24) { return this.perks.near(x, y, r, n); }
    update(dt) {
        const units = this.perks.units;
        for (const u of units) {
            if (!isDeployed(u)) u.deployArrived = false;
            const ds = u.ds ??= {on:false, t:0, stacks:0};
            if (!deployArrived(u)) { if (ds.on) this.leave(u, ds); ds.on = false; ds.t = 0; ds.stacks = 0; continue; }
            if (!ds.on) { ds.on = true; ds.t = 0; ds.stacks = 0; this.enter(u, ds); }
            ds.t += dt; ds.stacks = Math.min(this.maxStacks(u), Math.floor(ds.t / DEPLOY_SKILLS.position.every));
            if (u.classId === 'mage') this.updateBonfire(u, ds, dt);
            else if (u.classId === 'knight') this.updateAnvil(u, ds, dt);
            else if (u.classId === 'swordsman') this.updateCircle(u, ds);
            else if (u.classId === 'gunner') this.updateAim(u, ds);
        }
        // Мережа — після всіх, щоб бачити котів, що прибули в цьому ж тіку.
        for (const u of units) if (u.classId === 'priest' && u.ds?.on) this.updateNet(u, u.ds, dt);
        // Кіт загинув або зник — його вогнище гасне без вибуху.
        this.bonfires = this.bonfires.filter(b => units.includes(b.owner) && b.owner.ds?.on);
        this.circles = units.filter(u => u.classId === 'swordsman' && u.ds?.on).map(u => ({x:u.x, y:u.y, r:DEPLOY_SKILLS.swordsman.radius, calm:!!u.ds.calm}));
        this.links = [];
        for (const u of units) if (u.classId === 'priest' && u.ds?.on) for (const a of this.partners(u)) this.links.push({x0:u.x, y0:u.y, x1:a.x, y1:a.y});
        for (const s of this.slams) s.life -= dt;
        this.slams = this.slams.filter(s => s.life > 0);
    }
    enter(u, ds) {
        if (u.classId === 'mage') this.bonfires.push({owner:u, x:u.x, y:u.y, r:DEPLOY_SKILLS.mage.radius, tick:0, burned:new Map});
        else if (u.classId === 'knight') { ds.taunt = 0; ds.res = 0; }
        else if (u.classId === 'swordsman') ds.cut = new Set;
        else if (u.classId === 'priest') ds.tick = 0;
        else if (u.classId === 'rogue') {
            // Двійник з'являється поруч із точкою Deploy (збоку від неї) і стоїть, поки вона в Deploy. «Двійник» (картка) — сильніший і лишається ще n с після повернення.
            const c = DEPLOY_SKILLS.rogue, share = perkHas(u, 'rogue.double') ? perkN(u, 'rogue.double', undefined, 'k') : c.share;
            const a = (u.heading ?? 0) + Math.PI / 2;
            let x = u.x + Math.cos(a) * c.offset, y = u.y + Math.sin(a) * c.offset;
            if (!this.enemies.lineClear(u.x, u.y, x, y)) { x = u.x - Math.cos(a) * c.offset; y = u.y - Math.sin(a) * c.offset; }
            if (!this.enemies.lineClear(u.x, u.y, x, y)) { x = u.x; y = u.y; }
            ds.double = this.perks.rogue.spawnDouble(u, x, y, Infinity, share, false);
            ds.double.deployDouble = true;            // лише цей двійник отримує Нічне полювання (rogue-perks.js → updateDoubleHunt)
        }
    }
    leave(u, ds) {
        if (u.classId === 'mage') {
            const b = this.bonfires.find(b => b.owner === u); if (!b) return;
            const c = DEPLOY_SKILLS.mage, dmg = this.perks.aa(u) * (c.burst + c.burstPerStack * ds.stacks);
            for (const e of this.near(b.x, b.y, b.r, 32)) this.perks.hit(u, e, dmg, 70);
            this.perks.fx(u, 'fire', b.x, b.y, b.r, b.x, b.y, .5);
            this.bonfires = this.bonfires.filter(x => x !== b);
        } else if (u.classId === 'rogue' && ds.double) {
            const d = ds.double; ds.double = null;
            if (this.perks.rogue.doubles.includes(d)) { const left = perkHas(u, 'rogue.double') ? perkN(u, 'rogue.double') : 0; d.left = left; d.max = Math.max(left, .01); }
        } else if (u.classId === 'gunner') ds.focus = null;
    }
    // ─── Маг: Вогнище ───
    updateBonfire(u, ds, dt) {
        const c = DEPLOY_SKILLS.mage, b = this.bonfires.find(b => b.owner === u); if (!b) return;
        b.x = u.x; b.y = u.y; b.r = c.radius + c.perStack * ds.stacks; b.tick -= dt;
        if (b.tick > 0) return;
        b.tick = c.tick;
        const now = this.clock;
        for (const e of this.near(b.x, b.y, b.r, 24)) {
            this.perks.hit(u, e, this.perks.aa(u) * c.dps * c.tick, 0, 'perk');
            if (!e.dead && now - (b.burned.get(e.id) ?? -99) >= c.burnEvery) { b.burned.set(e.id, now); this.enemies.burn(e); }
        }
    }
    // Снаряд союзника перетинає вогнище (відрізок x0→p) — стає запальним.
    infuse(p, x0, y0) {
        if (p.bonfire || !p.sourceUnit) return;
        for (const b of this.bonfires) {
            const dx = p.x - x0, dy = p.y - y0, k = clamp(((b.x - x0) * dx + (b.y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
            if (Math.hypot(x0 + k * dx - b.x, y0 + k * dy - b.y) <= b.r) { p.bonfire = true; return; }
        }
    }
    onProjectileHit(p, e) { if (p.bonfire && !e.dead) this.enemies.burn(e); }
    // ─── Паладин: Ковадло ───
    updateAnvil(u, ds, dt) {
        const c = DEPLOY_SKILLS.knight;
        ds.taunt -= dt;
        if (ds.taunt > 0) return;
        ds.taunt = c.tauntEvery;
        const list = this.near(u.x, u.y, c.radius, 32);
        if (!list.length) { ds.taunt = .3; return; }
        for (const e of list) { if (!ENEMY_DEFS[e.defId]?.bossTier && u !== this.squad.leader) e.targetUnitId = u.id; e.anvilUntil = this.clock + c.mark; }
        this.perks.fx(u, 'perkWave', u.x, u.y, c.radius, u.x, u.y, .45);
    }
    afterDamaged(u) {
        if (u.classId !== 'knight' || !u.ds?.on) return;
        const c = DEPLOY_SKILLS.knight, ds = u.ds;
        ds.res = (ds.res ?? 0) + 1;
        if (ds.res < c.resonance) return;
        ds.res = 0;
        const dmg = this.perks.aa(u) * c.slam;
        for (const e of this.near(u.x, u.y, c.slamRadius, 24)) { this.perks.knight.stun(e, c.stun, u); this.perks.hit(u, e, dmg, 90); }
        this.slams.push({x:u.x, y:u.y, r:c.slamRadius, life:.45, max:.45});
    }
    // ─── Самурай: Коло іайдо ───
    updateCircle(u, ds) {
        const c = DEPLOY_SKILLS.swordsman, sm = this.perks.samurai, inside = this.near(u.x, u.y, c.radius, 24);
        ds.calm = !inside.length;
        for (const e of inside) {
            if (ds.cut.has(e.id)) continue;
            ds.cut.add(e.id);
            sm.strike(u, e, sm.attack(u) * c.damage, {crit:c.crit, source:'perk', kick:50});
            sm.fx('quickdraw', e.x, e.y - 3, 0, 26, .35);
        }
    }
    // ─── Жриця: Світлова мережа ───
    partners(u) { const c = DEPLOY_SKILLS.priest; return this.perks.units.filter(a => a !== u && a.ds?.on && Math.hypot(a.x - u.x, a.y - u.y) <= c.range); }
    updateNet(u, ds, dt) {
        const c = DEPLOY_SKILLS.priest;
        ds.tick -= dt;
        if (ds.tick > 0) return;
        ds.tick = c.tick;
        const now = this.clock, dmg = this.perks.priest.attack(u) * c.damage;
        for (const a of this.partners(u)) {
            this.perks.priest.heal(u, a, a.maxHp * c.heal * c.tick);
            const len = Math.hypot(a.x - u.x, a.y - u.y), mx = (u.x + a.x) / 2, my = (u.y + a.y) / 2;
            for (const e of this.near(mx, my, len / 2 + 12, 24)) {
                if ((e.netReady ?? 0) > now) continue;
                const dx = a.x - u.x, dy = a.y - u.y, k = clamp(((e.x - u.x) * dx + (e.y - u.y) * dy) / (len * len || 1), 0, 1);
                if (Math.hypot(u.x + k * dx - e.x, u.y + k * dy - e.y) > c.width + (ENEMY_DEFS[e.defId]?.radius ?? 6)) continue;
                e.netReady = now + c.markEvery;
                this.perks.hit(u, e, dmg, 20);
                this.perks.priest.mark(e);
            }
        }
    }
    // ─── Мушкетерка: Приціл ───
    updateAim(u, ds) {
        const c = DEPLOY_SKILLS.gunner;
        if (ds.stacks < this.maxStacks(u)) { ds.focus = null; return; }
        if (!ds.focus || ds.focus.dead || Math.hypot(ds.focus.x - u.x, ds.focus.y - u.y) > this.perks.gunner.range(u) + 20) {
            let best = null;
            for (const e of this.near(u.x, u.y, this.perks.gunner.range(u), 32)) if (!best || e.maxHp > best.maxHp) best = e;
            ds.focus = best;
        }
        if (ds.focus) ds.focus.focusUntil = this.clock + .3;
    }
    controlled(e) { return (e.slowTime > 0 && e.slowMult <= .06) || (e.anvilUntil ?? 0) > this.clock; }
    unitOf(attacker) { if (!attacker) return null; return this.perks.units.find(a => this.key(a) === attacker.id) ?? null; }
    // Множник шкоди по ворогу: Ковадло, мітка Прицілу, контроль для мушкетерки в Deploy.
    enemyDamageMult(e, attacker) {
        let m = 1;
        if ((e.anvilUntil ?? 0) > this.clock && attacker) m *= 1 + DEPLOY_SKILLS.knight.bonus;
        const u = this.unitOf(attacker);
        if (!u?.ds?.on) return m;
        if ((e.focusUntil ?? 0) > this.clock) m *= 1 + DEPLOY_SKILLS.gunner.focus;
        if (u.classId === 'gunner' && this.controlled(e)) m *= 1 + DEPLOY_SKILLS.gunner.control;
        return m;
    }
};
