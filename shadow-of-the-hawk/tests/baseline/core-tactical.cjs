var FIXED_DT = 1 / 120;
var SeededRandom = class {
    s;
    constructor(e) {
        this.s = e >>> 0;
    }
    next() {
        this.s = this.s + 1831565813 >>> 0;
        let e = this.s;
        return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
    }
    range(e, t) {
        return e + (t - e) * this.next();
    }
    sign() {
        return this.next() < .5 ? -1 : 1;
    }
};
var HERO_CLASSES = {
    knight: {
        id: `knight`, sprite: `knight`, name: `Лицар`, color: 0x4785d8, role: `melee`, maxHp: 160, attack: {
            kind: `melee`, range: 20, damage: 10, interval: .8, maxTargets: 1
        }
    }, swordsman: {
        id: `swordsman`, sprite: `swordsman`, name: `Самурай`, color: 0x48a6a5, role: `melee`, maxHp: 110, attack: {
            kind: `melee`, range: 24, damage: 9, interval: .45, maxTargets: 3
        }
    }, rogue: {
        id: `rogue`, sprite: `rogue`, name: `Злодій`, color: 0xa16ac8, role: `melee`, maxHp: 75, attack: {
            kind: `melee`, range: 22, damage: 7, interval: .3, maxTargets: 1
        }
    }, archer: {
        id: `archer`, sprite: `archer`, name: `Мисливиця`, color: 0x7eab4f, role: `ranged`, maxHp: 70, attack: {
            kind: `projectile`, range: 140, damage: 8, interval: .8, projectileSpeed: 260, pierce: 0, color: 0xd8bc79, visual: `arrow`
        }
    }, mage: {
        id: `mage`, sprite: `mage`, name: `Чарівниця`, color: 0xf1843e, role: `mystic`, maxHp: 60, attack: {
            kind: `projectile`, range: 120, damage: 16, interval: 1.5, projectileSpeed: 150, pierce: 1, color: 0xff813e, visual: `fire`
        }
    }, priest: {
        id: `priest`, sprite: `priest`, name: `Жриця`, color: 0xf1e9d9, role: `mystic`, maxHp: 80, attack: {
            kind: `heal`, range: 70, damage: 0, interval: 1.5, healAmount: 8
        }, offense: {
            kind: `projectile`, range: 115, damage: 5, interval: 1.4, projectileSpeed: 165, pierce: 0, color: 0xffedb0, visual: `holy`
        }
    }, warrior: {
        id: `warrior`, sprite: `warrior`, name: `Воїн`, color: 0xc94d55, role: `melee`, maxHp: 125, attack: {
            kind: `melee`, range: 24, damage: 12, interval: .7, maxTargets: 2
        }
    }, gunner: {
        id: `gunner`, sprite: `gunner`, name: `Стрілець`, color: 0x606870, role: `ranged`, maxHp: 70, attack: {
            kind: `projectile`, range: 175, damage: 14, interval: 1.1, projectileSpeed: 400, pierce: 0, color: 0xf6d8a5, visual: `bullet`
        }
    }, bard: {
        id: `bard`, sprite: `bard`, name: `Скальд`, color: 0xe58b81, role: `ranged`, maxHp: 85, attack: {
            kind: `projectile`, range: 125, damage: 6, interval: .85, projectileSpeed: 145, pierce: 0, color: 0xffa7b9, visual: `note`
        }
    }
};
var FixedStepper = class {
    step;
    maxStepsPerFrame;
    acc = 0;
    constructor(e, t = 8) {
        this.step = e;
        this.maxStepsPerFrame = t;
    }
    advance(e, t) {
        if (!Number.isFinite(e) || e <= 0) return;
        this.acc += Math.min(e, .25);
        let n = 0;
        for (; this.acc >= this.step && n < this.maxStepsPerFrame;)
            t(this.step), this.acc -= this.step, n++;
        n === this.maxStepsPerFrame && (this.acc = 0);
    }
};
var ENEMY_DEFS = { rat: {
        id: `rat`, sprite: `mouse`, name: `Чумна щур`, maxHp: 14, speed: 30, radius: 6, contactDamage: 6, hitInterval: .6, selfKnockback: 70, headBias: .67, spawnWeight: 1, unlockTime: 0
    }, wolf: {
        id: `wolf`, sprite: `eagle`, name: `Вовкулак`, maxHp: 32, speed: 38, radius: 7, contactDamage: 14, hitInterval: .8, selfKnockback: 60, headBias: .34, lunge: {
            triggerRange: 105, windup: .48, speedMult: 3.4, duration: .9, recover: .85, windupRetreat: .08
        }, spawnWeight: .22, unlockTime: 20
    } };
var alphaProfile = `tactical`;
var spawnConfig = { baseRate: 1.6, rateGrowthPerSec: 0.028, maxEnemies: 160, ringMargin: 40 };
var enemyBehavior = {
    separationPush: 8, separationDistMult: 1.6, knockbackDecay: 9, retargetMin: .4, retargetSpread: .3
};
var TAU = Math.PI * 2;
var clamp = (e, t, n) => Math.min(n, Math.max(t, e));
function wrapAngle(e) {
    let t = (e + Math.PI) % TAU;
    return t < 0 && (t += TAU), t - Math.PI;
}
var SpatialGrid = class {
    cell;
    cells = new Map;
    constructor(e = 32) {
        this.cell = e;
    }
    clear() {
        this.cells.clear();
    }
    key(e, t) {
        return (e + 32768) * 65536 + (t + 32768);
    }
    insert(e, t, n) {
        let r = this.key(Math.floor(t / this.cell), Math.floor(n / this.cell)), i = this.cells.get(r);
        i ? i.push(e) : this.cells.set(r, [e]);
    }
    query(e, t, n, r) {
        let i = this.cell, a = Math.floor((e - n) / i), o = Math.floor((e + n) / i), s = Math.floor((t - n) / i), c = Math.floor((t + n) / i);
        for (let e = a; e <= o; e++)
            for (let t = s; t <= c; t++) {
                let n = this.cells.get(this.key(e, t));
                if (n)
                    for (let e = 0; e < n.length; e++)
                        r(n[e]);
            }
    }
};
function circleRectContact(e, t, n, r) {
    let i = clamp(t, e.x, e.x + e.w), a = clamp(n, e.y, e.y + e.h), o = t - i, s = n - a, c = o * o + s * s;
    if (c > 1e-9) {
        if (c >= r * r)
            return null;
        let e = Math.sqrt(c);
        return { nx: o / e, ny: s / e, depth: r - e };
    }
    let l = t - e.x, u = e.x + e.w - t, d = n - e.y, f = e.y + e.h - n, p = Math.min(l, u, d, f);
    return p === l ? { nx: -1, ny: 0, depth: l + r } : p === u ? { nx: 1, ny: 0, depth: u + r } : p === d ? { nx: 0, ny: -1, depth: d + r } : { nx: 0, ny: 1, depth: f + r };
}
function circleCircleContact(e, t, n, r) {
    let i = t - e.x, a = n - e.y, o = Math.hypot(i, a), s = e.r + r;
    return o >= s ? null : o < 1e-6 ? { nx: 1, ny: 0, depth: s } : { nx: i / o, ny: a / o, depth: s - o };
}
function solidContact(e, t, n, r) {
    let i = null;
    for (let a of e) {
        let e = a.kind === `rect` ? circleRectContact(a, t, n, r) : circleCircleContact(a, t, n, r);
        e && (!i || e.depth > i.depth) && (i = e);
    }
    return i;
}
var EnemySystem = class {
    squad;
    world;
    bus;
    rng;
    list = [];
    grid = new SpatialGrid(32);
    nextId = 1;
    alive = [];
    constructor(e, t, n, r) {
        this.squad = e;
        this.world = t;
        this.bus = n;
        this.rng = r;
    }
    spawn(e, t, n) {
        let r = ENEMY_DEFS[e];
        if (!r)
            return null;
        let i = {
            id: this.nextId++, defId: e, x: t, y: n, kx: 0, ky: 0, hp: r.maxHp, maxHp: r.maxHp, state: `chase`, stateTime: 0, mode: this.rng.next() < r.headBias ? `head` : `rear`, targetUnitId: null, retarget: this.rng.range(0, .4), hitCd: 0, dirx: 1, diry: 0, flash: 0, slowTime: 0, slowMult: 1, faceX: 1, anim: this.rng.next() * 10, dead: !1
        };
        return this.list.push(i), i;
    }
    clear() {
        this.list = [];
    }
    slow(e, t, n) {
        (e.slowTime <= 0 || t < e.slowMult) && (e.slowMult = t);
        e.slowTime = Math.max(e.slowTime, n);
    }
    hurt(e, t, n, r, i, source = `other`) {
        if (e.dead || !Number.isFinite(t) || t <= 0)
            return;
        t = Math.min(e.hp, t);
        e.hp -= t;
        e.flash = .1;
        let a = e.x - n, o = e.y - r, s = Math.hypot(a, o) || 1;
        e.kx += a / s * i;
        e.ky += o / s * i;
        this.bus.emit(`damage`, {
            x: e.x, y: e.y, amount: t, kind: `enemy`, source
        });
        e.hp <= 0 && (e.dead = !0, this.bus.emit(`enemyDied`, { x: e.x, y: e.y, defId: e.defId }));
    }
    rebuildGrid() {
        this.grid.clear();
        for (let i = 0; i < this.list.length; i++) {
            const m = this.list[i];
            if (!m.dead)
                this.grid.insert(i, m.x, m.y);
        }
    }
    update(dt) {
        if (this.list.some(m => m.dead))
            this.list = this.list.filter(m => !m.dead);
        this.alive = this.squad.aliveUnits();
        this.rebuildGrid();
        for (let i = 0; i < this.list.length; i++)
            this.step(i, dt);
        this.rebuildGrid();
        this.contacts();
        this.rebuildGrid();
    }
    pickTarget(e) {
        if (e.targetUnitId = null, e.mode === `head`)
            return;
        let t = null, n = 1 / 0;
        for (let r of this.alive) {
            if (r.hp <= 0 || r.mode === `down`)
                continue;
            let i = (r.x - e.x) ** 2 + (r.y - e.y) ** 2;
            i < n && (n = i, t = r);
        }
        e.targetUnitId = t ? t.id : null;
    }
    targetPos(e) {
        if (e.targetUnitId !== null) {
            let t = this.alive.find(t => t.id === e.targetUnitId);
            if (t && t.hp > 0 && t.mode !== `down`)
                return t;
            if (this.pickTarget(e), e.targetUnitId !== null) {
                let t = this.alive.find(t => t.id === e.targetUnitId);
                if (t)
                    return t;
            }
        }
        return this.squad.leader;
    }
    step(e, t) {
        let n = this.list[e];
        if (n.dead)
            return;
        let r = ENEMY_DEFS[n.defId];
        n.hitCd = Math.max(0, n.hitCd - t);
        n.flash = Math.max(0, n.flash - t);
        n.slowTime = Math.max(0, n.slowTime - t);
        let i = n.slowTime > 0 ? n.slowMult : 1;
        n.anim += t;
        n.retarget -= t;
        n.retarget <= 0 && (n.retarget = enemyBehavior.retargetMin + this.rng.next() * enemyBehavior.retargetSpread, this.pickTarget(n));
        let a = this.targetPos(n), o = a.x - n.x, s = a.y - n.y, c = Math.hypot(o, s) || 1;
        o /= c;
        s /= c;
        // Normal pursuit never exceeds the party's unboosted cruise, even with
        // user-defined enemy speeds. Lunges are a separate telegraphed attack.
        const cruise = Math.max(1, this.squad.cfg.leaderSpeed * (this.squad.leader.speedMult ?? 1));
        const chaseSpeed = Math.min(r.speed, cruise * (r.lunge ? .68 : .58));
        let l = 0, u = 0, finishLunge = false;
        switch ((n.stateTime += t, n.state)) {
            case `chase`: {
                const waypoint = this.chaseWaypoint(n, a, r.radius, t);
                const wx = waypoint.x - n.x, wy = waypoint.y - n.y, wd = Math.hypot(wx, wy) || 1;
                l = wx / wd * chaseSpeed; u = wy / wd * chaseSpeed;
                n.faceX = o >= 0 ? 1 : -1;
                const range = r.lunge ? Math.min(r.lunge.triggerRange, chaseSpeed * r.lunge.speedMult * r.lunge.duration + 8) : 0;
                if (r.lunge && n.hitCd <= 0 && c <= range && this.lineClear(n.x, n.y, a.x, a.y)) {
                    n.state = `windup`; n.stateTime = 0; n.dirx = o; n.diry = s;
                    l = 0; u = 0;
                }
                break;
            }
            case `windup`:
                l = -n.dirx * chaseSpeed * r.lunge.windupRetreat; u = -n.diry * chaseSpeed * r.lunge.windupRetreat;
                n.faceX = n.dirx >= 0 ? 1 : -1;
                if (n.stateTime >= r.lunge.windup) { n.state = `lunge`; n.stateTime = 0; l = 0; u = 0; }
                break;
            case `lunge`:
                l = n.dirx * chaseSpeed * r.lunge.speedMult; u = n.diry * chaseSpeed * r.lunge.speedMult;
                finishLunge = n.stateTime >= r.lunge.duration;
                break;
            case `recoil`:
                if (n.stateTime >= n.recoilDuration) {
                    n.state = `chase`;
                    n.stateTime = 0;
                }
                break;
            case `recover`: n.stateTime >= (r.lunge?.recover ?? .5) && (n.state = `chase`, n.stateTime = 0);
        }
        let d = 0, f = 0;
        this.grid.query(n.x, n.y, r.radius * 2, t => {
            if (t === e)
                return;
            let i = this.list[t], a = n.x - i.x, o = n.y - i.y, s = a * a + o * o, c = r.radius * enemyBehavior.separationDistMult;
            if (s > 0 && s < c * c) {
                let e = Math.sqrt(s);
                d += a / e * (c - e);
                f += o / e * (c - e);
            }
        });
        // Crowd avoidance may steer pursuit but cannot act as a forward speed boost.
        // Keep the dash direction fixed after its telegraph.
        const isLunge = n.state === `lunge`;
        let sx = l * i + (isLunge ? 0 : d * enemyBehavior.separationPush), sy = u * i + (isLunge ? 0 : f * enemyBehavior.separationPush);
        const cap = isLunge ? Math.hypot(l,u) * i : n.state === `chase` ? chaseSpeed * i : Math.max(Math.hypot(l,u) * i, chaseSpeed * .18);
        const motion = Math.hypot(sx, sy);
        if (motion > cap && motion > 0) { sx *= cap / motion; sy *= cap / motion; }
        const vx = sx + n.kx, vy = sy + n.ky;
        const steps = Math.max(1, Math.ceil(Math.hypot(vx, vy) * t / Math.max(1, r.radius * .4)));
        for (let j = 0; j < steps; j++) {
            n.x += vx * t / steps;
            n.y += vy * t / steps;
            this.wallResolve(n, r.radius);
            const oldState = n.state;
            this.heroContacts(n, (l * l + u * u) > 1e-6, { x: l, y: u });
            if (oldState !== `recoil` && n.state === `recoil`)
                break;
        }
        if (finishLunge && n.state === `lunge`) { n.state = `recover`; n.stateTime = 0; }
        let p = Math.exp(-(n.state === `recoil` ? 6 : enemyBehavior.knockbackDecay) * t);
        n.kx *= p;
        n.ky *= p;
    }
    chaseWaypoint(m, target, radius, dt) {
        const solids = this.world.solids;
        if (!solids.length) return target;
        m.navWait = Math.max(0, (m.navWait ?? 0) - dt);
        const clear = (a, b) => {
            const d = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(d / Math.max(1, radius * .45)));
            for (let i = 1; i <= steps; i++) {
                const f = i / steps;
                if (solidContact(solids, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, radius + .15)) return false;
            }
            return true;
        };
        if (m.navPoint && Math.hypot(m.navPoint.x - m.x, m.navPoint.y - m.y) < 2) { m.navPoint = null; m.navWait = 0; }
        if (m.navWait > 0) return m.navPoint ?? target;
        m.navWait = .38 + (m.id % 7) * .025;
        // Probe a short corridor rather than scanning the full world at 120 Hz.
        const distance = Math.hypot(target.x - m.x, target.y - m.y);
        const f = Math.min(1, 95 / Math.max(1, distance));
        const probe = { x: m.x + (target.x - m.x) * f, y: m.y + (target.y - m.y) * f };
        if (clear(m, probe)) { m.navPoint = null; return target; }
        // Find the first obstacle along the chase vector and choose a reachable flank.
        let obstacle = null;
        const steps = Math.max(1, Math.ceil(Math.hypot(probe.x - m.x, probe.y - m.y) / 2));
        for (let i = 1; i <= steps && !obstacle; i++) {
            const k = i / steps, x = m.x + (probe.x - m.x) * k, y = m.y + (probe.y - m.y) * k;
            obstacle = solids.find(w => solidContact([w], x, y, radius + .15));
        }
        if (!obstacle) return m.navPoint ?? target;
        const pad = radius + 3;
        const candidates = obstacle.kind === `rect` ? [
            {x:obstacle.x-pad,y:obstacle.y-pad}, {x:obstacle.x+obstacle.w+pad,y:obstacle.y-pad},
            {x:obstacle.x-pad,y:obstacle.y+obstacle.h+pad}, {x:obstacle.x+obstacle.w+pad,y:obstacle.y+obstacle.h+pad}
        ] : Array.from({length:12}, (_,i)=>({x:obstacle.x+Math.cos(i*Math.PI/6)*(obstacle.r+pad*1.5),y:obstacle.y+Math.sin(i*Math.PI/6)*(obstacle.r+pad*1.5)}));
        let best = null, score = Infinity;
        for (const p of candidates) {
            if (Math.hypot(p.x-m.x,p.y-m.y) < 2 || !clear(m,p)) continue;
            const cost = Math.hypot(p.x-m.x,p.y-m.y) + Math.hypot(p.x-target.x,p.y-target.y)
                + (m.navPoint && Math.hypot(m.navPoint.x-p.x,m.navPoint.y-p.y)>3 ? 12 : 0);
            if (cost < score) { best=p; score=cost; }
        }
        m.navPoint = best;
        return best ?? target;
    }
    wallResolve(m, r) {
        for (let i = 0; i < 4; i++) {
            let w = solidContact(this.world.solids, m.x, m.y, r);
            if (!w)
                break;
            m.x += w.nx * (w.depth + .015);
            m.y += w.ny * (w.depth + .015);
            let k = m.kx * w.nx + m.ky * w.ny;
            if (k < 0) {
                m.kx -= k * w.nx;
                m.ky -= k * w.ny;
            }
        }
    }
    lineClear(x, y, tx, ty) {
        const d = Math.hypot(tx - x, ty - y), steps = Math.max(1, Math.ceil(d / 1));
        for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            if (solidContact(this.world.solids, x + (tx - x) * f, y + (ty - y) * f, .05))
                return false;
        }
        return true;
    }
    heroContacts(m, attack, drive) {
        if (m.dead)
            return;
        const squad = this.squad, def = ENEMY_DEFS[m.defId], h = squad.leader, heroes = [h, ...this.alive];
        // Snapshot real overlaps BEFORE any body separation can move the mob.
        const contact = (u) => {
            if (u.dead || u.mode === `down` || u.hp <= 0)
                return null;
            const min = def.radius + (u === h ? squad.cfg.leaderRadius : squad.cfg.unitRadius), dx = m.x - u.x, dy = m.y - u.y, d = Math.hypot(dx, dy);
            if (d > min + .035 || !this.lineClear(m.x, m.y, u.x, u.y))
                return null;
            return {
                u, min, d, dx: d > 1e-6 ? dx / d : -Math.cos(u.heading ?? 0), dy: d > 1e-6 ? dy / d : -Math.sin(u.heading ?? 0)
            };
        };
        if (attack && m.hitCd <= 0 && (m.state === `chase` || m.state === `lunge`)) {
            const hits = heroes.map(contact).filter(c => c && (!drive || c.d < 1e-6 || drive.x * (-c.dx) + drive.y * (-c.dy) > 0)).sort((a, b) => a.d / a.min - b.d / b.min);
            const c = hits[0];
            if (c) {
                if (c.u === h)
                    squad.damageLeader(def.contactDamage, m.x, m.y);
                else
                    squad.damageUnit(c.u, def.contactDamage, `enemy:${m.id}`);
                this.afterHit(m, def.hitInterval, def.selfKnockback, c.u.x, c.u.y, c.dx, c.dy);
            }
        }
        for (const u of heroes) {
            const c = contact(u);
            if (c && c.d < c.min) {
                const push = c.min - c.d + .035;
                m.x += c.dx * push;
                m.y += c.dy * push;
                this.wallResolve(m, def.radius);
            }
        }
    }
    contacts() {
        for (let k = 0; k < 5; k++) {
            this.rebuildGrid();
            for (let i = 0; i < this.list.length; i++) {
                const a = this.list[i];
                if (a.dead)
                    continue;
                const ar = ENEMY_DEFS[a.defId].radius;
                this.grid.query(a.x, a.y, ar + 12, j => {
                    if (j <= i)
                        return;
                    const b = this.list[j];
                    if (b.dead)
                        return;
                    const br = ENEMY_DEFS[b.defId].radius, min = ar + br;
                    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
                    if (d >= min - .02)
                        return;
                    if (d < 1e-6) {
                        const angle = (a.id * 2.399963 + b.id * .618) % (Math.PI * 2);
                        dx = Math.cos(angle);
                        dy = Math.sin(angle);
                        d = 0;
                    }
                    else {
                        dx /= d;
                        dy /= d;
                    }
                    const p = (min - d + .025) * .5;
                    a.x -= dx * p;
                    a.y -= dy * p;
                    b.x += dx * p;
                    b.y += dy * p;
                    this.wallResolve(a, ar);
                    this.wallResolve(b, br);
                });
            }
            for (const m of this.list)
                this.heroContacts(m, false);
        }
    }
    arrivalPulse(x,y) {
        for (const m of this.list) {
            if (m.dead) continue;
            const def=ENEMY_DEFS[m.defId], dx=m.x-x,dy=m.y-y,d=Math.hypot(dx,dy),reach=this.squad.cfg.unitRadius+def.radius+9;
            if (d>reach || !this.lineClear(x,y,m.x,m.y)) continue;
            const angle=d>1e-6?Math.atan2(dy,dx):m.id*2.399963;
            const nx=Math.cos(angle),ny=Math.sin(angle);
            // Recoil is non-damaging and cannot immediately trigger a bite.
            m.state=`recoil`;m.stateTime=0;m.recoilDuration=Math.max(.45,m.recoilDuration??0);m.hitCd=Math.max(m.hitCd,.5);
            const power=110+45*(1-d/reach);
            m.kx=nx*power;m.ky=ny*power;
        }
    }
    afterHit(m, interval, power, x, y, dx, dy) {
        m.hitCd = Math.max(.7, interval);
        m.state = `recoil`;
        m.stateTime = 0;
        m.recoilDuration = Math.max(.55, Math.min(1.1, interval + .1));
        if (dx === undefined) {
            let a = m.x - x, b = m.y - y, d = Math.hypot(a, b) || 1;
            dx = a / d;
            dy = b / d;
        }
        const impulse = Math.max(120, power * 2.1, ENEMY_DEFS[m.defId].speed * 3.2);
        m.kx = dx * impulse;
        m.ky = dy * impulse;
        m.faceX = dx >= 0 ? -1 : 1;
    }
};
var damageConfig = { critChance: .1, critMult: 1.5 };
function rollDamage(e, t, n) {
    let r = e * t.modifiers.get(`damage`);
    return n.next() < damageConfig.critChance && (r *= damageConfig.critMult * t.modifiers.get(`critMult`)), r;
}
var WARRIOR_ID = `warrior`;
var WAVE_ARC = 70 * Math.PI / 180;
function wavePoints(e, t = 8) {
    let n = Math.cos(e.dir), r = Math.sin(e.dir), i = e.length, a = [];
    for (let o = 0; o <= t; o++) {
        let s = -WAVE_ARC + 2 * WAVE_ARC * o / t, c = i * Math.cos(s) - i, l = i * Math.sin(s);
        a.push({ x: e.x + c * n - l * r, y: e.y + c * r + l * n });
    }
    return a;
}
function waveHitsCircle(e, t, n, r) {
    let i = wavePoints(e), a = r + e.halfWidth;
    for (let e = 1; e < i.length; e++) {
        let r = i[e - 1], o = i[e], s = o.x - r.x, c = o.y - r.y, l = Math.max(0, Math.min(1, ((t - r.x) * s + (n - r.y) * c) / (s * s + c * c || 1)));
        if (Math.hypot(t - (r.x + s * l), n - (r.y + c * l)) <= a)
            return !0;
    }
    return !1;
}
var WarriorSystem = class {
    squad;
    enemies;
    bus;
    rng;
    id = `warrior`;
    enabled = !0;
    abilityTimeLeft = 0;
    abilityCooldownLeft = 0;
    ringCooldownLeft = 0;
    ringShieldLeft = 0;
    slashCd = 0;
    auraPulseLeft = 0;
    sweeps = [];
    waves = [];
    constructor(e, t, n, r) {
        this.squad = e;
        this.enemies = t;
        this.bus = n;
        this.rng = r;
    }
    get abilityActive() {
        return this.enabled && this.abilityTimeLeft > 0;
    }
    setEnabled(e) {
        e !== this.enabled && (this.enabled = e, e || this.clearEffects());
    }
    update(e, t) {
        for (const fx of this.sweeps) fx.life -= e;
        this.sweeps = this.sweeps.filter(fx=>fx.life>0);
        this.enabled && !this.squad.leader.dead && (this.slashCd -= e, this.abilityCooldownLeft = Math.max(0, this.abilityCooldownLeft - e), this.ringCooldownLeft = Math.max(0, this.ringCooldownLeft - e), this.updateAbility(e, t), this.updateSlash(e), this.updateRing(e));
    }
    updateAbility(e, t) {
        let { squad: n } = this, r = n.cfg, i = n.leader;
        if (t.ability && this.abilityCooldownLeft <= 0 && this.abilityTimeLeft <= 0 && (this.abilityTimeLeft = r.warriorAbilityDuration, this.auraPulseLeft = 0, this.abilityCooldownLeft = r.warriorAbilityCooldown, this.bus.emit(`abilityStart`, { x: i.x, y: i.y })), this.abilityTimeLeft <= 0)
            return;
        if (this.abilityTimeLeft -= e, this.abilityTimeLeft <= 0) {
            this.abilityTimeLeft = 0;
            this.clearAbilityEffects();
            this.bus.emit(`abilityEnd`, { x: i.x, y: i.y });
            return;
        }
        n.abilitySpeed = 100;
        n.modifiers.set(WARRIOR_ID, `damage`, r.warriorTeamDamageMult);
        n.modifiers.set(WARRIOR_ID, `critMult`, r.warriorTeamCritMult);
        n.frontGuardHalfArc = r.warriorShieldHalfArcDeg * Math.PI / 180;
        this.auraPulseLeft -= e;
        if (this.auraPulseLeft > 1e-9) return;
        this.auraPulseLeft = .1;
        let a = this.enemies.list, o = r.warriorSlowRadius, affected = 0;
        this.enemies.grid.query(i.x, i.y, o + 12, index => {
            const enemy = a[index];
            if (!enemy || enemy.dead || Math.hypot(enemy.x-i.x,enemy.y-i.y)>o+ENEMY_DEFS[enemy.defId].radius || !this.enemies.lineClear(i.x,i.y,enemy.x,enemy.y)) return;
            this.enemies.slow(enemy,r.warriorSlowMult,.16);
            affected++;
        });
        if (affected) this.bus.emit(`abilityUseful`, {count:affected,x:i.x,y:i.y});
    }
    clearAbilityEffects() {
        this.squad.abilitySpeed = 0;
        this.squad.modifiers.clear(WARRIOR_ID);
        this.squad.frontGuardHalfArc = 0;
    }
    waveScale() {
        return this.abilityTimeLeft > 0 ? this.squad.cfg.warriorWaveSizeMult : 1;
    }
    updateSlash(e) {
        this.waves = [];
        if (this.slashCd > 0) return;
        const {squad:q}=this, cfg=q.cfg, hero=q.leader;
        const range=Math.min(cfg.warriorWaveRange,Math.max(26,cfg.warriorWaveLength)) * this.waveScale();
        if (this.sweep(hero,range,cfg.warriorWaveDamage,cfg.warriorWaveKnockback,5)) this.slashCd=cfg.warriorWaveInterval;
    }
    sweep(hero, range, damage, knockback, maxTargets) {
        if (hero !== this.squad.leader) return false;
        const list=this.enemies.list, candidates=[];
        this.enemies.grid.query(hero.x,hero.y,range+12,index=>{
            const m=list[index]; if(!m||m.dead)return;
            const d=Math.hypot(m.x-hero.x,m.y-hero.y);
            if(d<=range+ENEMY_DEFS[m.defId].radius && this.enemies.lineClear(hero.x,hero.y,m.x,m.y)) candidates.push({m,d});
        });
        candidates.sort((a,b)=>a.d-b.d || a.m.id-b.m.id);
        if(!candidates.length)return false;
        const angle=Math.atan2(candidates[0].m.y-hero.y,candidates[0].m.x-hero.x);
        let hits=0;
        for(const {m,d} of candidates){
            const offset=Math.abs(wrapAngle(Math.atan2(m.y-hero.y,m.x-hero.x)-angle));
            if(offset>WAVE_ARC+Math.asin(Math.min(1,ENEMY_DEFS[m.defId].radius/Math.max(d,.001))))continue;
            this.enemies.hurt(m,rollDamage(damage,this.squad,this.rng),hero.x,hero.y,knockback,`sweep`);
            if(++hits>=maxTargets)break;
        }
        this.sweeps.push({x:hero.x,y:hero.y,dir:angle,range,life:.24});
        this.bus.emit(`sweepHit`,{count:hits,x:hero.x,y:hero.y});
        return true;
    }
    moveWaves(e) {
        let { squad: t } = this, n = t.cfg, r = this.enemies.list;
        for (let i of this.waves) {
            let a = n.warriorWaveSpeed * e;
            if (i.x += Math.cos(i.dir) * a, i.y += Math.sin(i.dir) * a, i.traveled += a, i.traveled >= i.range || solidContact(t.world.solids, i.x, i.y, 2)) {
                i.dead = !0;
                continue;
            }
            let o = i.x - Math.cos(i.dir) * i.length, s = i.y - Math.sin(i.dir) * i.length;
            this.enemies.grid.query(o, s, i.length + i.halfWidth + 12, e => {
                let a = r[e];
                a.dead || i.hit.has(a.id) || waveHitsCircle(i, a.x, a.y, ENEMY_DEFS[a.defId].radius) && (i.hit.add(a.id), this.enemies.hurt(a, rollDamage(i.damage, t, this.rng), i.x, i.y, n.warriorWaveKnockback));
            });
        }
        this.waves.some(e => e.dead) && (this.waves = this.waves.filter(e => !e.dead));
    }
    updateRing(e) {
        let { squad: t } = this, n = t.cfg, r = t.leader;
        this.ringShieldLeft > 0 && (this.ringShieldLeft -= e, this.ringShieldLeft <= 0 && (this.ringShieldLeft = 0, this.clearShields()));
        let i = t.chain.length;
        if (!this.abilityActive || this.ringCooldownLeft > 0 || t.hasRingGroup() || i < Math.round(n.warriorRingMinUnits))
            return;
        let a = t.chain[i - 1];
        if (!(Math.hypot(a.x - r.x, a.y - r.y) >= n.leaderRadius + n.unitRadius + n.warriorRingTouchPad)) {
            t.startRingGroup(n.warriorRingSpacingMult, n.warriorRingShieldDuration);
            for (let e of (t.ringGroupOfLeader()?.units ?? []))
                e.shield = e.maxHp * n.warriorRingShieldFraction;
            r.shield = r.maxHp * n.warriorRingShieldFraction;
            this.ringShieldLeft = n.warriorRingShieldDuration;
            this.ringCooldownLeft = n.warriorRingCooldown;
            this.bus.emit(`ringClosed`, { x: r.x, y: r.y, count: i });
        }
    }
    clearShields() {
        let { squad: e } = this;
        e.leader.shield = 0;
        for (let t of e.aliveUnits())
            t.shield = 0;
        for (let t of e.fallen)
            t.shield = 0;
    }
    clearEffects() {
        let e = this.abilityTimeLeft > 0;
        this.abilityTimeLeft = 0;
        this.clearAbilityEffects();
        this.ringShieldLeft = 0;
        this.clearShields();
        this.squad.dismissRingGroups();
        this.waves = [];
        this.sweeps = [];
        e && this.bus.emit(`abilityEnd`, { x: this.squad.leader.x, y: this.squad.leader.y });
    }
};
var DEFAULT_SQUAD_CONFIG = {
    leaderSpeed: 63, turnRateDeg: 220, leaderRadius: 7, leaderMaxHp: 200, turnSpeedLoss: .8, speedAcceleration: 220, speedDeceleration: 350, speedResponseTime: .12, veloMinSpeed: 12, veloFlowBonus: 22, veloCounterTurn: 3.2, veloCounterRadius: .32, veloGuardShare: 0, unitRadius: 6, unitSpacing: 19.5, lazyBaseRadius: 4, lazyPerUnitRadius: .35, lazyMaxTurnFraction: .6, lazySmoothing: 22, trailResampleStep: 2, minTurnRadiusBase: 8, minTurnRadiusPerUnit: 0, spiralGrowth: 0, spiralDecay: 1.5, dashDuration: .4, dashCooldown: 3, dashSpeedMult: 2.3, brakeSpeedMult: .45, bounceMinAngleDeg: 45, bounceSpeedMult: 1.25, naturalMode: 0, naturalSway: 2.2, naturalBob: 1.2, splitFirstDetachableIndex: 2, splitLinkHitRadius: 3, splitThrowDistance: 60, biteCooldown: .6, holdDuration: 30, holdMoveSpeed: 90, holdSpacingMult: 1.5, rejoinPad: 2, catchUpSpeedMult: 2, reviveHpFraction: .15, warriorWaveRange: 90, warriorWaveLength: 58, warriorWaveWidth: 16, warriorSlashTravel: 42, warriorWaveSpeed: 240, warriorWaveDamage: 16, warriorWaveInterval: .7, warriorWaveKnockback: 140, warriorAbilityDuration: 6, warriorAbilityCooldown: 18, warriorSlowMult: .5, warriorSlowRadius: 110, warriorShieldHalfArcDeg: 75, warriorWaveSizeMult: 1.6, warriorTeamDamageMult: 1.25, warriorTeamCritMult: 1.5, warriorRingMinUnits: 8, warriorRingTouchPad: 3, warriorRingSpacingMult: 2.4, warriorRingShieldFraction: .5, warriorRingShieldDuration: 10, warriorRingCooldown: 90
};
var DOWN_TIMERS = [10, 7, 5, 3];
var movementControls = [
    {group: `Відкус`, key: `biteCooldown`, label: `КД відкусу, с`, min: .3, max: 1.2, step: .05},
    {
        group: `Голова`, key: `leaderSpeed`, label: `Швидкість`, min: 40, max: 300, step: 1
    },
    {
        group: `Енергія (Velo)`, key: `turnSpeedLoss`, label: `Гальмування на крутому повороті`, min: 0, max: .9, step: .05
    },
    {
        group: `Енергія (Velo)`, key: `speedAcceleration`, label: `Розгін, px/с²`, min: 20, max: 300, step: 5
    },
    {
        group: `Енергія (Velo)`, key: `speedDeceleration`, label: `Гальмування, px/с²`, min: 20, max: 400, step: 5
    },
    {
        group: `Енергія (Velo)`, key: `speedResponseTime`, label: `Згладження, с`, min: .06, max: .6, step: .02
    },
    {
        group: `Енергія (Velo)`, key: `veloFlowBonus`, label: `Бонус «танцівниці»`, min: 0, max: 60, step: 1
    },
    {
        group: `Енергія (Velo)`, key: `veloCounterTurn`, label: `Контр-руль ×`, min: 1, max: 5, step: .1
    },
    {
        group: `Енергія (Velo)`, key: `veloCounterRadius`, label: `Контр-руль, радіус ×`, min: .15, max: 1, step: .01
    },
    {
        group: `Енергія (Velo)`, key: `veloGuardShare`, label: `Частка урону на кота №1`, min: 0, max: .5, step: .01
    },
    {
        group: `Голова`, key: `turnRateDeg`, label: `Стеля повороту, °/с`, min: 60, max: 1400, step: 5
    },
    {
        group: `Голова`, key: `leaderRadius`, label: `Радіус голови`, min: 3, max: 14, step: .5
    },
    {
        group: `Коти`, key: `unitRadius`, label: `Радіус кота`, min: 3, max: 12, step: .5
    },
    {
        group: `Хвіст: верьовка`, key: `unitSpacing`, label: `SPACING, крок котів`, min: 6, max: 30, step: .5
    },
    {
        group: `Хвіст: верьовка`, key: `lazyBaseRadius`, label: `BASE_RADIUS`, min: 0, max: 30, step: .5
    },
    {
        group: `Хвіст: верьовка`, key: `lazyPerUnitRadius`, label: `PER_UNIT_RADIUS`, min: 0, max: 2, step: .05
    },
    {
        group: `Хвіст: верьовка`, key: `lazyMaxTurnFraction`, label: `Макс. частка радіуса розв.`, min: .2, max: 1, step: .05
    },
    {
        group: `Хвіст: верьовка`, key: `lazySmoothing`, label: `SMOOTHING, 1/с`, min: 2, max: 80, step: 1
    },
    {
        group: `Хвіст: верьовка`, key: `trailResampleStep`, label: `RESAMPLE_STEP, px`, min: .5, max: 8, step: .5
    },
    {
        group: `Розворот голови`, key: `minTurnRadiusBase`, label: `Мін. радіус, база`, min: 2, max: 60, step: .5
    },
    {
        group: `Розворот голови`, key: `minTurnRadiusPerUnit`, label: `Мін. радіус, на кота`, min: 0, max: 3, step: .05
    },
    {
        group: `Розворот голови`, key: `spiralGrowth`, label: `Ріст спіралі на коло`, min: 0, max: 1.5, step: .05
    },
    {
        group: `Розворот голови`, key: `spiralDecay`, label: `Забування повороту, 1/с`, min: .1, max: 6, step: .1
    },
    {
        group: `Рух`, key: `dashDuration`, label: `Рывок, тривалість`, min: .1, max: 1, step: .05
    },
    {
        group: `Рух`, key: `dashCooldown`, label: `Рывок, перезарядка`, min: .5, max: 8, step: .1
    },
    {
        group: `Рух`, key: `dashSpeedMult`, label: `Рывок, множник`, min: 1, max: 5, step: .1
    },
    {
        group: `Рух`, key: `brakeSpeedMult`, label: `Гальмо (Shift)`, min: .1, max: 1, step: .05
    },
    {
        group: `Рикошет`, key: `bounceMinAngleDeg`, label: `Минимальный угол к стене, °`, min: 15, max: 85, step: 1
    },
    {
        group: `Рикошет`, key: `bounceSpeedMult`, label: `Прирост скорости ×`, min: 1, max: 1.6, step: .05
    },
    {
        group: `Натуральність`, key: `naturalMode`, label: `Натуральний стрій (0/1)`, min: 0, max: 1, step: 1
    },
    {
        group: `Натуральність`, key: `naturalSway`, label: `Коридор: бічний розкид`, min: 0, max: 3.8, step: .1
    },
    {
        group: `Натуральність`, key: `naturalBob`, label: `Підстрибування, px`, min: 0, max: 4, step: .1
    },
    {
        group: `Відкус`, key: `splitFirstDetachableIndex`, label: `Перший відчіпний кіт`, min: 2, max: 12, step: 1
    },
    {
        group: `Відкус`, key: `splitLinkHitRadius`, label: `Товщина ланки`, min: .5, max: 8, step: .5
    },
    {
        group: `Утримання`, key: `holdDuration`, label: `Макс. час окремого кота, с`, min: 5, max: 60, step: 1
    },
    {
        group: `Утримання`, key: `holdMoveSpeed`, label: `Швидкість у фігуру`, min: 20, max: 300, step: 5
    },
    {
        group: `Утримання`, key: `splitThrowDistance`, label: `Дальність розсіювання (без Shift)`, min: 0, max: 120, step: 2
    }, {
        group: `Утримання`, key: `holdSpacingMult`, label: `Розмах фігури`, min: .8, max: 3, step: .1
    },
    {
        group: `Утримання`, key: `catchUpSpeedMult`, label: `Відновлення звичайного строю`, min: 1, max: 4, step: .1
    },
    {
        group: `Воїн: атака`, key: `warriorWaveRange`, label: `Дальність хвилі`, min: 20, max: 200, step: 5
    },
    {
        group: `Воїн: атака`, key: `warriorWaveLength`, label: `Радіус дуги слеша`, min: 8, max: 100, step: 1
    },
    {
        group: `Воїн: атака`, key: `warriorSlashTravel`, label: `Політ слеша`, min: 10, max: 150, step: 1
    },
    {
        group: `Воїн: атака`, key: `warriorWaveWidth`, label: `Товщина слеша`, min: 4, max: 60, step: 1
    },
    {
        group: `Воїн: атака`, key: `warriorWaveSpeed`, label: `Швидкість хвилі`, min: 60, max: 600, step: 10
    },
    {
        group: `Воїн: атака`, key: `warriorWaveDamage`, label: `Урон`, min: 1, max: 80, step: 1
    },
    {
        group: `Воїн: атака`, key: `warriorWaveInterval`, label: `Інтервал, с`, min: .15, max: 3, step: .05
    },
    {
        group: `Воїн: активка (F)`, key: `warriorAbilityDuration`, label: `Тривалість, с`, min: 1, max: 20, step: .5
    },
    {
        group: `Воїн: активка (F)`, key: `warriorAbilityCooldown`, label: `Перезарядка, с`, min: 2, max: 90, step: 1
    },
    {
        group: `Воїн: активка (F)`, key: `warriorSlowMult`, label: `Сповільнення (множник)`, min: .1, max: 1, step: .05
    },
    {
        group: `Воїн: активка (F)`, key: `warriorSlowRadius`, label: `Радіус сповільнення`, min: 30, max: 300, step: 5
    },
    {
        group: `Воїн: активка (F)`, key: `warriorShieldHalfArcDeg`, label: `Півкут щита, °`, min: 20, max: 180, step: 5
    },
    {
        group: `Воїн: активка (F)`, key: `warriorWaveSizeMult`, label: `Розмір хвилі ×`, min: 1, max: 3, step: .05
    },
    {
        group: `Воїн: активка (F)`, key: `warriorTeamDamageMult`, label: `Бафф урону ×`, min: 1, max: 3, step: .05
    },
    {
        group: `Воїн: активка (F)`, key: `warriorTeamCritMult`, label: `Бафф крит-урону ×`, min: 1, max: 3, step: .05
    },
    {
        group: `Воїн: кільце`, key: `warriorRingMinUnits`, label: `Мін. котів`, min: 3, max: 30, step: 1
    },
    {
        group: `Воїн: кільце`, key: `warriorRingTouchPad`, label: `Запас дотику, px`, min: 0, max: 12, step: .5
    },
    {
        group: `Воїн: кільце`, key: `warriorRingSpacingMult`, label: `Відстань у колі ×`, min: 1, max: 5, step: .1
    },
    {
        group: `Воїн: кільце`, key: `warriorRingShieldFraction`, label: `Щит, частка max HP`, min: .1, max: 2, step: .05
    },
    {
        group: `Воїн: кільце`, key: `warriorRingShieldDuration`, label: `Щит, с`, min: 2, max: 30, step: 1
    },
    {
        group: `Воїн: кільце`, key: `warriorRingCooldown`, label: `Перезарядка, с`, min: 5, max: 300, step: 5
    },
    {
        group: `Бій`, key: `reviveHpFraction`, label: `HP після підйому`, min: .05, max: .6, step: .01
    }
];
var CASTLE_BASE_WIDTH = 2760;
var CASTLE_BASE_HEIGHT = 1440;
var castleSolids = [
    {
        kind: `rect`, x: 0, y: 0, w: 2760, h: 120
    },
    {
        kind: `rect`, x: 1380, y: 120, w: 1380, h: 40
    },
    {
        kind: `rect`, x: 680, y: 120, w: 220, h: 260
    },
    {
        kind: `rect`, x: 1380, y: 160, w: 260, h: 220
    },
    {
        kind: `rect`, x: 0, y: 120, w: 160, h: 280
    },
    {
        kind: `rect`, x: 680, y: 380, w: 420, h: 20
    },
    {
        kind: `rect`, x: 2180, y: 160, w: 580, h: 300
    },
    {
        kind: `rect`, x: 1220, y: 380, w: 420, h: 80
    },
    {
        kind: `rect`, x: 460, y: 400, w: 640, h: 80
    },
    {
        kind: `rect`, x: 1220, y: 460, w: 180, h: 20
    },
    {
        kind: `rect`, x: 2180, y: 460, w: 220, h: 20
    },
    {
        kind: `rect`, x: 0, y: 400, w: 340, h: 100
    },
    {
        kind: `rect`, x: 460, y: 480, w: 380, h: 20
    },
    {
        kind: `rect`, x: 1660, y: 560, w: 200, h: 20
    },
    {
        kind: `rect`, x: 1980, y: 560, w: 180, h: 20
    },
    {
        kind: `rect`, x: 580, y: 500, w: 260, h: 160
    },
    {
        kind: `rect`, x: 1420, y: 580, w: 440, h: 180
    },
    {
        kind: `rect`, x: 1980, y: 580, w: 420, h: 180
    },
    {
        kind: `rect`, x: 1420, y: 760, w: 220, h: 40
    },
    {
        kind: `rect`, x: 0, y: 500, w: 100, h: 420
    },
    {
        kind: `rect`, x: 580, y: 760, w: 260, h: 160
    },
    {
        kind: `rect`, x: 2180, y: 760, w: 220, h: 160
    },
    {
        kind: `rect`, x: 1420, y: 900, w: 220, h: 20
    },
    {
        kind: `rect`, x: 2700, y: 460, w: 60, h: 580
    },
    {
        kind: `rect`, x: 0, y: 920, w: 1020, h: 160
    },
    {
        kind: `rect`, x: 1140, y: 920, w: 500, h: 160
    },
    {
        kind: `rect`, x: 1220, y: 1080, w: 420, h: 100
    },
    {
        kind: `rect`, x: 2180, y: 1040, w: 580, h: 160
    },
    {
        kind: `rect`, x: 1660, y: 1200, w: 1100, h: 80
    },
    {
        kind: `rect`, x: 0, y: 1080, w: 740, h: 280
    },
    {
        kind: `rect`, x: 1220, y: 1280, w: 1540, h: 80
    },
    {
        kind: `rect`, x: 0, y: 1360, w: 2760, h: 80
    },
    {
        kind: `circle`, x: 220, y: 640, r: 24
    },
    {
        kind: `circle`, x: 460, y: 830, r: 24
    },
    {
        kind: `circle`, x: 1010, y: 610, r: 29
    },
    {
        kind: `circle`, x: 1250, y: 800, r: 29
    },
    {
        kind: `circle`, x: 1760, y: 330, r: 28
    },
    {
        kind: `circle`, x: 2030, y: 460, r: 28
    },
    {
        kind: `circle`, x: 1760, y: 920, r: 26
    },
    {
        kind: `circle`, x: 2050, y: 1110, r: 28
    },
    {
        kind: `circle`, x: 1050, y: 1220, r: 22
    },
    {
        kind: `circle`, x: 2570, y: 750, r: 31
    }
];
var CASTLE_WIDTH = Math.round(2400 * Math.sqrt(10));
var CASTLE_HEIGHT = Math.round(1200 * Math.sqrt(10));
function createCastleArena() {
    let e = CASTLE_WIDTH / CASTLE_BASE_WIDTH, t = CASTLE_HEIGHT / CASTLE_BASE_HEIGHT, n = (e + t) / 2, r = castleSolids.map(r => r.kind === `rect` ? {
        kind: `rect`, x: Math.round(r.x * e), y: Math.round(r.y * t), w: Math.round(r.w * e), h: Math.round(r.h * t)
    } : {
        kind: `circle`, x: Math.round(r.x * e), y: Math.round(r.y * t), r: Math.round(r.r * n)
    }), i = { x: Math.round(290 * e), y: Math.round(720 * t), heading: 0 }, a = new SeededRandom(77);
    for (let e = 165; e < CASTLE_HEIGHT; e += 330)
        for (let t = 165; t < CASTLE_WIDTH; t += 330) {
            let n = Math.round(t + a.range(-70, 70)), o = Math.round(e + a.range(-70, 70));
            Math.hypot(n - i.x, o - i.y) < 420 || a.next() < .45 || solidContact(r, n, o, 206) || r.push({
                kind: `circle`, x: n, y: o, r: Math.round(a.range(26, 38))
            });
        }
    return {
        width: CASTLE_WIDTH, height: CASTLE_HEIGHT, solids: r, spawn: i, decor: `castle`, decorScale: { x: e, y: t }
    };
}
var EventBus = class {
    handlers = new Map;
    on(e, t) {
        let n = this.handlers.get(e);
        return n || (n = new Set, this.handlers.set(e, n)), n.add(t), () => n.delete(t);
    }
    emit(e, t) {
        this.handlers.get(e)?.forEach(e => e(t));
    }
};
var CombatSystem = class {
    squad;
    enemies;
    world;
    bus;
    rng;
    projectiles = [];
    warrior = null;
    constructor(e, t, n, r, i) {
        this.squad = e;
        this.enemies = t;
        this.world = n;
        this.bus = r;
        this.rng = i;
    }
    clear() {
        this.projectiles = [];
    }
    update(e) {
        for (let t of this.squad.aliveUnits())
            this.updateUnit(t, e);
        this.updateProjectiles(e);
    }
    updateUnit(e, t) {
        let n = HERO_CLASSES[e.classId];
        if (!n)
            return;
        let r = n.attack;
        if (e.atkCd -= t, e.atkCd > 0 || r.kind === `none`)
            return;
        if (r.kind === `heal`) {
            if (this.tryHeal(e, r.range, r.healAmount ?? 0)) {
                e.atkCd = r.interval;
                return;
            }
            if (!n.offense)
                return;
            r = n.offense;
        }
        let i = this.nearestEnemies(e.x, e.y, r.range, r.kind === `melee` && e.classId !== `warrior` ? r.maxTargets ?? 1 : 1);
        if (i.length !== 0) {
            if (r.kind === `melee`) {
                for (let t of i)
                    this.enemies.hurt(t, rollDamage(r.damage, this.squad, this.rng), e.x, e.y, 140, `melee`);
                this.bus.emit(`attack`, {
                    kind: `melee`, x: e.x, y: e.y, tx: i[0].x, ty: i[0].y, color: 16777215
                });
            }
            else {
                let t = i[0], n = t.x - e.x, a = t.y - e.y, o = Math.hypot(n, a) || 1, s = r.projectileSpeed ?? 200;
                this.projectiles.push({
                    x: e.x, y: e.y, vx: n / o * s, vy: a / o * s, damage: rollDamage(r.damage, this.squad, this.rng), life: r.range * 1.4 / s, radius: 2, pierceLeft: r.pierce ?? 0, color: r.color ?? 16777215, visual: r.visual ?? `fire`, sourceClass: e.classId, hit: new Set, dead: !1
                });
                this.bus.emit(`attack`, {
                    kind: `projectile`, x: e.x, y: e.y, tx: t.x, ty: t.y, color: r.color ?? 16777215
                });
            }
            e.atkCd = r.interval;
        }
    }
    nearestEnemies(e, t, n, r) {
        let i = [], a = this.enemies.list;
        return this.enemies.grid.query(e, t, n + 12, r => {
            let o = a[r];
            if (!o || o.dead)
                return;
            let s = Math.hypot(o.x - e, o.y - t);
            s <= n + ENEMY_DEFS[o.defId].radius && this.enemies.lineClear(e, t, o.x, o.y) && i.push({ e: o, d: s });
        }), i.sort((e, t) => e.d - t.d), i.slice(0, r).map(e => e.e);
    }
    tryHeal(e, t, n) {
        let r = null, i = 1;
        for (let n of this.squad.aliveUnits()) {
            if (n.hp <= 0 || n.mode === `down` || Math.hypot(n.x - e.x, n.y - e.y) > t || !this.enemies.lineClear(e.x, e.y, n.x, n.y))
                continue;
            let a = n.hp / n.maxHp;
            a < i && (i = a, r = n);
        }
        let a = this.squad.leader, o = a.hp / a.maxHp;
        return !a.dead && a.hp > 0 && Math.hypot(a.x - e.x, a.y - e.y) <= t && o < i && this.enemies.lineClear(e.x, e.y, a.x, a.y) ? (this.squad.healLeader(n), this.bus.emit(`attack`, {
            kind: `heal`, x: e.x, y: e.y, tx: a.x, ty: a.y, color: 8257456
        }), !0) : r ? (this.squad.healUnit(r, n), this.bus.emit(`attack`, {
            kind: `heal`, x: e.x, y: e.y, tx: r.x, ty: r.y, color: 8257456
        }), !0) : !1;
    }
    updateProjectiles(dt) {
        if (!Number.isFinite(dt) || dt <= 0)
            return;
        const list = this.enemies.list;
        for (const p of this.projectiles) {
            if (p.dead)
                continue;
            const elapsed = Math.min(dt, p.life);
            if (elapsed <= 0) {
                p.dead = true;
                continue;
            }
            const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * elapsed / Math.max(.5, p.radius * .5)));
            for (let j = 0; j < steps && !p.dead; j++) {
                const ox = p.x, oy = p.y;
                p.x += p.vx * elapsed / steps;
                p.y += p.vy * elapsed / steps;
                if (solidContact(this.world.solids, p.x, p.y, p.radius)) {
                    p.dead = true;
                    break;
                }
                this.enemies.grid.query(p.x, p.y, p.radius + 12, k => {
                    if (p.dead)
                        return;
                    const m = list[k];
                    if (!m || m.dead || p.hit.has(m.id) || Math.hypot(m.x - p.x, m.y - p.y) >= p.radius + ENEMY_DEFS[m.defId].radius || !this.enemies.lineClear(p.x, p.y, m.x, m.y))
                        return;
                    p.hit.add(m.id);
                    this.enemies.hurt(m, p.damage, ox, oy, 90, `ranged`);
                    if (p.pierceLeft-- <= 0)
                        p.dead = true;
                });
            }
            p.life -= dt;
            if (p.life <= 0)
                p.dead = true;
        }
        this.projectiles = this.projectiles.filter(p => !p.dead);
    }
};
var Modifiers = class {
    bySource = new Map;
    set(e, t, n) {
        let r = this.bySource.get(e);
        r || (r = new Map, this.bySource.set(e, r));
        r.set(t, n);
    }
    clear(e) {
        this.bySource.delete(e);
    }
    get(e) {
        let t = 1;
        for (let n of this.bySource.values())
            t *= n.get(e) ?? 1;
        return t;
    }
};
function formationSlots(e, t) {
    if (e <= 0)
        return [];
    if (e === 1)
        return [{ x: 0, y: 0 }];
    if (e === 2)
        return [{ x: -t / 2, y: 0 }, { x: t / 2, y: 0 }];
    let n = t / (2 * Math.sin(Math.PI / e)), r = [];
    for (let t = 0; t < e; t++) {
        let i = -Math.PI / 2 + 2 * Math.PI * t / e;
        r.push({ x: Math.cos(i) * n, y: Math.sin(i) * n });
    }
    return r;
}
function assignSlots(e, t, n, r) {
    let i = e.length, a = 1 / 0, o = e.map((e, t) => t);
    for (let s of [1, -1])
        for (let c = 0; c < i; c++) {
            let l = 0;
            for (let a = 0; a < i; a++) {
                let o = t[((c + s * a) % i + i) % i], u = e[a].x - (n + o.x), d = e[a].y - (r + o.y);
                l += u * u + d * d;
            }
            l < a && (a = l, o = e.map((e, t) => ((c + s * t) % i + i) % i));
        }
    return o;
}
var Trail = class {
    xs = [];
    ys = [];
    seedStraight(e, t, n, r, i) {
        this.xs.length = 0;
        this.ys.length = 0;
        let a = Math.cos(n), o = Math.sin(n);
        for (let n = Math.ceil(r / i) * i; n > 0; n -= i)
            this.xs.push(e - a * n), this.ys.push(t - o * n);
        this.xs.push(e);
        this.ys.push(t);
    }
    setPen(e, t, n) {
        let r = this.xs.length;
        r >= 2 && Math.hypot(e - this.xs[r - 2], t - this.ys[r - 2]) < n ? (this.xs[r - 1] = e, this.ys[r - 1] = t) : (this.xs.push(e), this.ys.push(t));
    }
    points() {
        return { xs: this.xs, ys: this.ys };
    }
    place(e, t, n, r, i, a, o) {
        if (i.length = n, a.length = n, o.length = n, this.xs.length === 0) {
            for (let r = 0; r < n; r++)
                i[r] = e, a[r] = t, o[r] = 0;
            return;
        }
        let s = this.xs.length - 1, c = e, l = t, u = this.xs[s], d = this.ys[s];
        for (let e = 0; e < n; e++) {
            let t = r;
            for (;;) {
                let n = u - c, r = d - l, f = Math.hypot(n, r);
                if (f >= t && f > 1e-9) {
                    c += n / f * t;
                    l += r / f * t;
                    i[e] = c;
                    a[e] = l;
                    o[e] = Math.atan2(-r, -n);
                    break;
                }
                t -= f;
                c = u;
                l = d;
                s--;
                s < 0 && (this.extendBack(200), s += 200);
                u = this.xs[s];
                d = this.ys[s];
            }
        }
    }
    trimTo(e) {
        let t = 0;
        for (let n = this.xs.length - 1; n > 0; n--)
            if (t += Math.hypot(this.xs[n] - this.xs[n - 1], this.ys[n] - this.ys[n - 1]), t >= e) {
                n - 1 > 0 && (this.xs.splice(0, n - 1), this.ys.splice(0, n - 1));
                return;
            }
    }
    extendBack(e) {
        let t = this.xs[0] - (this.xs[1] ?? this.xs[0] + 1), n = this.ys[0] - (this.ys[1] ?? this.ys[0]), r = Math.hypot(t, n) || 1;
        t /= r;
        n /= r;
        let i = [], a = [];
        for (let r = e; r >= 1; r--)
            i.push(this.xs[0] + t * r * 2), a.push(this.ys[0] + n * r * 2);
        this.xs.unshift(...i);
        this.ys.unshift(...a);
    }
};
var DEGREES_PER_RADIAN = 180 / Math.PI;
var RADIANS_PER_DEGREE = Math.PI / 180;
var DriveModel = class e {
    dir = 0;
    arc = 0;
    arcTime = 0;
    idle = 0;
    counterT = 0;
    counterDir = 0;
    counterArc = 0;
    counterBonus = 1;
    counterLock = 0;
    flow = 0;
    waves = 0;
    lastWave = 99;
    turnArcSign = 0;
    turnArc = 0;
    longAcc = 0;
    bank = 0;
    realTurnRate = 0;
    slRate = 0;
    phase = ``;
    rhythm = ``;
    reset() {
        Object.assign(this, new e);
    }
    cap(e, abilitySpeed = 0) {
        return abilitySpeed || e.leaderSpeed + e.veloFlowBonus * this.flow;
    }
    loseRhythm(e) {
        (this.flow > 0 || this.waves > 0) && (this.flow = 0, this.waves = 0, this.lastWave = 99);
        this.rhythm = e ?? `Ритм зірвано`;
    }
    begin(e, t, n, r) {
        let i = t.targetAngle === null ? Number(t.turnAxis || 0) : wrapAngle(t.targetAngle - n.heading), a = Math.abs(i) < .013 ? 0 : Math.sign(i), o = !!t.brake, s = n.dashing, c = n.bounceLeft > 0;
        if (this.counterLock = Math.max(0, this.counterLock - e), this.lastWave += e, (o || s || c) && this.loseRhythm(s ? `Ривок · S-ритм скинуто` : o ? `Гальмо · S-ритм скинуто` : `Рикошет · S-ритм скинуто`), a && this.dir && a !== this.dir && !c && !s) {
            let e = this.arc * DEGREES_PER_RADIAN, t = this.arcTime, n = this.idle <= .12, r = n && !o && e >= 27 && e <= 126 && t >= .17 && t <= .65, i = n && !o && e >= 5 && e <= 40 && t >= .024 && t <= .53 && this.counterLock <= 0;
            r ? (this.waves = Math.min(3, this.waves + 1), this.flow = this.waves / 3, this.lastWave = 0, this.rhythm = this.waves === 3 ? `ТАНЦІВНИЦЯ · ритм тримається` : `S-перекладки ${this.waves}/3`) : this.loseRhythm(`Не потрапив у дугу · стеля знову cruise`);
            i ? (this.counterT = .82, this.counterDir = a, this.counterArc = 0, this.counterLock = .93, this.phase = a < 0 ? `ГОСТРИЙ ЛІВОРУЧ` : `ГОСТРИЙ ПРАВОРУЧ`) : this.counterT = 0;
            this.dir = a;
            this.arc = 0;
            this.arcTime = 0;
            this.idle = 0;
        }
        a && !this.dir && (this.dir = a, this.arc = 0, this.arcTime = 0, this.idle = 0);
        a ? this.idle = 0 : (this.idle += e, this.idle > .12 && (this.loseRhythm(`Перестав вести S-дуги · стеля cruise`), this.dir = 0, this.arc = 0, this.arcTime = 0));
        (this.arcTime > .69 || this.arc * DEGREES_PER_RADIAN > 130) && this.loseRhythm(`Занадто довга дуга · стеля cruise`);
        this.counterT > 0 && (a !== this.counterDir || o || s || c) && (this.counterT = 0);
        let l = this.counterT > 0 && a === this.counterDir;
        this.counterBonus = l ? r.veloCounterTurn : 1;
        // Speed follows the present steering demand, never the accumulated turn arc.
        const cruise = this.cap(r, n.abilitySpeed) * n.speedMult;
        const demand = t.targetAngle === null ? Math.abs(clamp(t.turnAxis, -1, 1)) * Math.PI : Math.abs(wrapAngle(t.targetAngle - n.heading));
        const sharpness = clamp((demand - 15 * RADIANS_PER_DEGREE) / (135 * RADIANS_PER_DEGREE), 0, 1);
        this.bank = sharpness * sharpness * (3 - 2 * sharpness);
        const loss = clamp(r.turnSpeedLoss, 0, .95);
        const floor = Math.min(cruise, r.veloMinSpeed);
        const target = n.dashing ? cruise * r.dashSpeedMult : Math.max(floor, cruise * (1 - loss * this.bank)) * (o ? r.brakeSpeedMult : 1);
        const speed = Math.max(0, n.speed);
        // Independent response to braking/acceleration; no lingering negative acceleration.
        const response = target >= speed ? Math.max(.035, r.speedResponseTime) : .065;
        const rate = (target >= speed ? r.speedAcceleration : r.speedDeceleration) * Math.max(1, cruise / 63);
        const change = clamp((target - speed) * (1 - Math.exp(-e / response)), -rate * e, rate * e);
        // Dash is a velocity override, not an acceleration ramp. Ordinary steering keeps its response curve.
        const next = c && !o ? Math.max(speed, n.dashing ? target : 0) : n.dashing ? target : Math.max(0, speed + change);
        this.longAcc = (next - speed) / Math.max(e, 1e-6);
        const turnCap = r.turnRateDeg * RADIANS_PER_DEGREE * (l ? r.veloCounterTurn : 1);
        // At running speed the minimum turn radius is larger. Braking unlocks tight turns.
        const ratio = clamp(next / Math.max(cruise, 1e-6), 0, 1.5);
        const radius = n.minRadius * (l ? r.veloCounterRadius : 1) * (1 + 1.5 * ratio * ratio);
        const maxTurn = Math.min(turnCap, next / Math.max(1e-6, radius)) * n.turnMult * e;
        const steering = c && !o ? clamp(1 - n.bounceLeft / .18, 0, 1) : 1;
        const delta = (t.targetAngle === null ? clamp(t.turnAxis, -1, 1) * maxTurn : clamp(wrapAngle(t.targetAngle - n.heading), -maxTurn, maxTurn)) * steering;
        this.slRate = Math.abs(delta) / Math.max(e, 1e-6);
        return { delta, speed: next, maxTurn };
    }
    end(e, t, n) {
        let r = t.dashing, i = t.bounceLeft > 0, a = t.speed;
        let s = Math.max(0, this.slRate * e);
        if (this.realTurnRate = this.slRate * DEGREES_PER_RADIAN, i || r)
            return this.loseRhythm(i ? `Рикошет · стеля cruise` : `Ривок · стеля cruise`), this.dir = 0, this.arc = 0, this.arcTime = 0, this.idle = 0, this.counterT = 0, this.counterBonus = 1, i && (this.phase = `РИКОШЕТ · БЕЗ ВТРАТИ ШВИДКОСТІ`), a;
        if (this.dir && s > 1e-5) {
            if (this.arc = Math.min(Math.PI * 1.5, this.arc + s), this.arcTime += e, this.counterT > 0 && this.counterBonus > 1)
                this.counterArc += s, this.counterArc >= 300 * RADIANS_PER_DEGREE && (this.counterT = 0);
            else if (this.counterT <= 0) {
                let e = Math.round(this.arc * DEGREES_PER_RADIAN);
                this.phase = e <= 30 ? `УВІД ${e}° · ПЕРЕКЛАДИ РУЛЬ` : `ДУГА ${e}°`;
            }
            (this.arcTime > .69 || this.arc * DEGREES_PER_RADIAN > 130) && this.loseRhythm(`Дуга затягнута · ритм скинуто`);
        }
        return this.counterT = Math.max(0, this.counterT - e), a;
    }
};
var Squad = class {
    cfg;
    world;
    bus;
    rng;
    leader;
    chain = [];
    groups = [];
    /** @type {any[]} */
    transferEffects = [];
    transferSerial = 0;
    fallen = [];
    modifiers = new Modifiers;
    trail = new Trail;
    godMode = !1;
    chainMode = `trail`;
    frontGuardHalfArc = 0;
    nextUnitId = 1;
    nextGroupId = 1;
    /** @type {Set<number>} */
    cutContactLocks = new Set();
    biteCooldownLeft = 0;
    biteNeedsExit = false;
    pinX = [];
    pinY = [];
    pinH = [];
    pen = { x: 0, y: 0 };
    headPath = [];
    railWallPushes = 0;
    penGuardHits = 0;
    drive = new DriveModel;
    bounceLeft = 0;
    abilitySpeed = 0;
    prevHead = { x: 0, y: 0 };
    prevChain = [];
    turnAccum = 0;
    turnSign = 0;
    reverseBite = null;
    reverseArmed = true;
    route = [];
    motionOrigins = new Map;
    motionLimit = 0;
    constructor(e, t, n, r, i) {
        this.cfg = e;
        this.world = t;
        this.bus = n;
        this.rng = r;
        this.leader = {
            x: i.x, y: i.y, heading: i.heading, speed: e.leaderSpeed, hp: e.leaderMaxHp, maxHp: e.leaderMaxHp, dead: !1, dashTimeLeft: 0, dashCooldownLeft: 0, shield: 0
        };
        this.prevHead = { x: i.x, y: i.y };
        this.pen.x = i.x;
        this.pen.y = i.y;
        this.trail.seedStraight(i.x, i.y, i.heading, 800, e.trailResampleStep);
        for (let j = 0; j < this.trail.xs.length; j++)
            this.recordRoute(this.trail.xs[j], this.trail.ys[j]);
    }
    get invulnerable() {
        return this.leader.dashTimeLeft > 0;
    }
    aliveUnits() {
        let e = this.chain.slice();
        for (let t of this.groups)
            for (let n of t.units)
                e.push(n);
        return e;
    }
    addUnit(e, t) {
        if (this.trackedUnitCount() >= 9)
            return null;
        let n = t ?? HERO_CLASSES[e]?.maxHp ?? 100, r = {
            id: this.nextUnitId++, classId: e, x: this.leader.x, y: this.leader.y, heading: this.leader.heading, hp: n, maxHp: n, mode: `chain`, groupId: null, slot: 0, downs: 0, downTimeLeft: 0, atkCd: this.rng.range(0, .5), shield: 0, unsettled: !1
        };
        this.chain.push(r);
        this.placeChain();
        let i = this.chain.length - 1;
        const candidate = { x: this.pinX[i], y: this.pinY[i] };
        if (solidContact(this.world.solids, candidate.x, candidate.y, this.cfg.unitRadius) || this.route.at(-1).s > 801) {
            const tail = this.chain[i - 1] ?? this.leader;
            r.x = tail.x;
            r.y = tail.y;
            this.markRejoined([r]);
        }
        else {
            r.x = candidate.x;
            r.y = candidate.y;
            r.heading = this.pinH[i];
            r.routeS = this.route[this.route.length - 1].s - (i + 1) * this.baseSpacing();
        }
        return r;
    }
    removeLastUnit() {
        const unit = this.chain.pop();
        if (unit) this.cutContactLocks.delete(unit.id);
        return unit;
    }
    damageUnit(e, t, source = `direct`) {
        if (!this.godMode && !(e.mode === `down` || e.hp <= 0 || t <= 0 || !Number.isFinite(t) || (e.hurtGrace ?? 0) > 0)) {
            if (e.shield > 0) {
                let n = Math.min(e.shield, t);
                if (e.shield -= n, t -= n, this.bus.emit(`blocked`, {
                    x: e.x, y: e.y, amount: n, kind: `absorb`
                }), t <= 0)
                    return true;
            }
            e.hurtGrace = .65;
            e.hitFlash = .12;
            t = Math.min(t, e.hp);
            e.hp = Math.max(0, e.hp - t);
            this.bus.emit(`damage`, {
                x: e.x, y: e.y, amount: t, kind: `unit`, unitId: e.id, source
            });
            e.hp <= 0 && this.knockDown(e);
            return true;
        }
        return false;
    }
    damageLeader(e, t, n) {
        let r = this.leader;
        if (r.dead || this.godMode || this.invulnerable || e <= 0 || !Number.isFinite(e) || (r.hurtGrace ?? 0) > 0)
            return !1;
        if (this.frontGuardHalfArc > 0 && t !== void 0 && n !== void 0 && Math.abs(wrapAngle(Math.atan2(n - r.y, t - r.x) - r.heading)) <= this.frontGuardHalfArc)
            return this.bus.emit(`blocked`, {
                x: r.x, y: r.y, amount: e, kind: `front`
            }), !0;
        if (r.shield > 0) {
            let t = Math.min(r.shield, e);
            if (r.shield -= t, e -= t, this.bus.emit(`blocked`, {
                x: r.x, y: r.y, amount: t, kind: `absorb`
            }), e <= 0)
                return !0;
        }
        let i = this.chain[0];
        if (i && !i.unsettled && i.mode !== `down` && this.cfg.veloGuardShare > 0) {
            let t = e * this.cfg.veloGuardShare;
            if (this.damageUnit(i, t, `guard-share`))
                e -= t;
        }
        if (e <= 0)
            return true;
        r.hurtGrace = .65;
        r.hitFlash = .12;
        e = Math.min(e, r.hp);
        return r.hp = Math.max(0, r.hp - e), this.bus.emit(`damage`, {
            x: r.x, y: r.y, amount: e, kind: `leader`
        }), r.hp <= 0 && (r.dead = !0, this.bus.emit(`gameOver`, { x: r.x, y: r.y })), !0;
    }
    healUnit(e, t) {
        if (e.mode === `down` || e.hp <= 0 || !Number.isFinite(t) || t <= 0)
            return;
        let n = e.hp;
        e.hp = Math.min(e.maxHp, e.hp + t);
        e.hp > n && this.bus.emit(`heal`, { x: e.x, y: e.y, amount: e.hp - n });
    }
    healLeader(e) {
        let t = this.leader, n = t.hp;
        if (t.dead || !Number.isFinite(e) || e <= 0)
            return;
        t.hp = Math.min(t.maxHp, t.hp + e);
        t.hp > n && this.bus.emit(`heal`, { x: t.x, y: t.y, amount: t.hp - n });
    }
    knockDown(e) {
        this.cutContactLocks.delete(e.id);
        let t = this.chain.indexOf(e);
        if (t >= 0)
            this.chain.splice(t, 1);
        else
            for (let t = 0; t < this.groups.length; t++) {
                let n = this.groups[t], r = n.units.indexOf(e);
                if (r >= 0) {
                    n.units.splice(r, 1);
                    n.units.length === 0 && this.groups.splice(t, 1);
                    break;
                }
            }
        e.groupId = null;
        e.downs++;
        let n = DOWN_TIMERS[e.downs - 1];
        n === void 0 ? this.bus.emit(`unitDied`, {
            unitId: e.id, classId: e.classId, x: e.x, y: e.y
        }) : (e.mode = `down`, e.downTimeLeft = n, this.fallen.push(e), this.bus.emit(`unitDown`, {
            unitId: e.id, classId: e.classId, x: e.x, y: e.y, timer: n
        }));
    }
    updateFallen(e) {
        let t = this.leader, n = this.cfg.leaderRadius + this.cfg.unitRadius + this.cfg.rejoinPad;
        for (let r = this.fallen.length - 1; r >= 0; r--) {
            let i = this.fallen[r];
            i.downTimeLeft -= e;
            i.downTimeLeft <= 0 ? (this.fallen.splice(r, 1), this.bus.emit(`unitDied`, {
                unitId: i.id, classId: i.classId, x: i.x, y: i.y
            })) : Math.hypot(i.x - t.x, i.y - t.y) < n && this.segmentClear(t.x, t.y, i.x, i.y) && (this.fallen.splice(r, 1), i.mode = `chain`, i.hp = Math.max(1, Math.round(i.maxHp * this.cfg.reviveHpFraction)), this.chain.push(i), i.collectShieldCooldown = 0, this.markRejoined([i]), this.bus.emit(`unitRevived`, { unitId: i.id, classId: i.classId, hp: i.hp }));
        }
    }
    update(e, t) {
        for (const fx of this.transferEffects) fx.age += e;
        this.transferEffects = this.transferEffects.filter(fx => fx.age < fx.duration);
        for (const u of [this.leader, ...this.aliveUnits()]) {
            u.hurtGrace = Math.max(0, (u.hurtGrace ?? 0) - e);
            u.hitFlash = Math.max(0, (u.hitFlash ?? 0) - e);
            if (u !== this.leader) u.collectShieldCooldown = Math.max(0, (u.collectShieldCooldown ?? 0) - e);
        }
        this.bounceLeft = Math.max(0, this.bounceLeft - e);
        this.biteCooldownLeft = Math.max(0, this.biteCooldownLeft - e);
        this.markSplitSnapshot();
        this.motionOrigins = new Map(this.aliveUnits().map(u => [u, { x: u.x, y: u.y }]));
        let n = this.ringGroupOfLeader();
        n && t.dash && n.age > .5 && this.dismissRingGroups();
        this.updateAbilities(e, t);
        this.headBlockedThisTick = false;
        this.moveLeader(e, t);
        this.headBlockedTime = this.headBlockedThisTick ? (this.headBlockedTime ?? 0) + e : 0;
        this.prepareFollow(e);
        this.updatePen(e);
        this.followChain(e);
        this.updateGroups(e);
        this.updateFallen(e);
        this.resolveCatSpacing(e);
        this.checkRejoin(false);
    }
    markSplitSnapshot() {
        this.prevHead = { x: this.leader.x, y: this.leader.y };
        this.prevChain = this.chain.map(e => ({ x: e.x, y: e.y }));
    }
    updateAbilities(e, t) {
        let n = this.leader;
        n.dashTimeLeft = Math.max(0, n.dashTimeLeft - e);
        n.dashCooldownLeft = Math.max(0, n.dashCooldownLeft - e);
        t.dash && n.dashCooldownLeft <= 0 && n.dashTimeLeft <= 0 && (n.dashTimeLeft = this.cfg.dashDuration, n.dashCooldownLeft = this.cfg.dashCooldown, this.bus.emit(`dash`, { x: n.x, y: n.y }));
    }
    minTurnRadius() {
        let e = this.cfg, t = Math.min(this.chain.length, 3), n = Math.max(0, Math.min(this.turnAccum - TAU, TAU * 7)) / TAU;
        return (e.minTurnRadiusBase + e.minTurnRadiusPerUnit * t) * (1 + e.spiralGrowth * n);
    }
    lazyRadius() {
        let e = this.cfg, t = e.lazyBaseRadius + e.lazyPerUnitRadius * this.chain.length;
        return Math.min(t, e.lazyMaxTurnFraction * this.minTurnRadius());
    }
    holdLeaderInRing(e, t, n) {
        let r = this.leader, i = this.cfg, a = 6 * t;
        r.heading = n.targetAngle === null ? wrapAngle(r.heading + clamp(n.turnAxis, -1, 1) * a) : wrapAngle(r.heading + clamp(wrapAngle(n.targetAngle - r.heading), -a, a));
        let o = e.slots[e.leaderSlot];
        const target = this.safeHoldSlot(e.cx + o.x, e.cy + o.y, r, i.leaderRadius);
        this.walkToward(r, target.x, target.y, i.holdMoveSpeed * t, i.leaderRadius);
        this.recordRoute(r.x, r.y);
        this.trail.setPen(r.x, r.y, i.trailResampleStep);
        r.speed = 0;
        this.recordHeadPath();
        this.detectCollectEntry(this.prevHead, r);
    }
    moveLeader(e, t) {
        let n = this.leader, r = this.cfg, i = this.ringGroupOfLeader();
        if (i) {
            this.holdLeaderInRing(i, e, t);
            return;
        }
        let a = n.dashTimeLeft > 0, o = this.drive.begin(e, t, {
            heading: n.heading, speed: n.speed, dashing: a, bounceLeft: this.bounceLeft, abilitySpeed: this.abilitySpeed, minRadius: this.minTurnRadius(), speedMult: this.modifiers.get(`speed`), turnMult: this.modifiers.get(`turn`)
        }, r);
        n.speed = o.speed;
        let aim = t.targetAngle, back = aim === null ? 0 : wrapAngle(aim - n.heading);
        if (!this.reverseBite && Math.abs(back) < Math.PI * .60)
            this.reverseArmed = true;
        if (this.reverseBite && (aim === null || a || this.chain.length < 2 || Math.abs(wrapAngle(aim - this.reverseBite.aim)) > Math.PI * .44 || this.reverseBite.left <= 0))
            this.reverseBite = null;
        if (!this.reverseBite && this.reverseArmed && this.biteCooldownLeft <= 0 && !this.biteNeedsExit && aim !== null && Math.abs(back) > Math.PI * .92 && !a && this.chain.length >= 2 && !this.chain[1].unsettled) {
            this.reverseArmed = false;
            this.reverseBite = { aim, sign: Math.sign(back) || 1, left: r.unitSpacing * 3 };
        }
        if (this.reverseBite) {
            let b = this.reverseBite, rad = Math.max((r.leaderRadius + r.unitRadius) * .53, r.unitSpacing * .36);
            o.delta = b.sign * Math.min(n.speed / rad, r.turnRateDeg * RADIANS_PER_DEGREE) * e;
            o.maxTurn = Math.abs(o.delta);
            b.left -= n.speed * e;
        }
        this.accumulateSpiral(o.delta, o.maxTurn, e);
        let s = n.speed * e, c = Math.max(1, Math.ceil(s / Math.min(r.leaderRadius * .5, 2)));
        for (let e = 0; e < c; e++) {
            let old = { x: n.x, y: n.y };
            n.heading = wrapAngle(n.heading + (this.bounceLeft > .17 ? 0 : o.delta / c));
            n.x += Math.cos(n.heading) * s / c;
            n.y += Math.sin(n.heading) * s / c;
            this.resolveLeaderCollisions();
            this.checkSplit(old, n, true, t.brake);
            this.resolveCatHead(old);
            this.detectCollectEntry(old, n);
            this.recordRoute(n.x, n.y);
            this.trail.setPen(n.x, n.y, r.trailResampleStep);
        }
        n.speed = this.drive.end(e, { dashing: a, bounceLeft: this.bounceLeft, speed: n.speed }, r);
        this.recordHeadPath();
    }
    accumulateSpiral(e, t, n) {
        if (t > 1e-9 && Math.abs(e) >= .9 * t) {
            let t = Math.sign(e);
            t !== this.turnSign && (this.turnSign = t, this.turnAccum = 0);
            this.turnAccum += Math.abs(e);
        }
        else
            this.turnAccum *= Math.exp(-this.cfg.spiralDecay * n);
    }
    recordHeadPath() {
        let e = this.leader, t = this.headPath[this.headPath.length - 1];
        (!t || Math.hypot(e.x - t.x, e.y - t.y) >= 2) && (this.headPath.push({ x: e.x, y: e.y }), this.headPath.length > 600 && this.headPath.shift());
    }
    resolveLeaderCollisions() {
        let e = this.leader;
        for (let t = 0; t < 4; t++) {
            let t = solidContact(this.world.solids, e.x, e.y, this.cfg.leaderRadius);
            if (!t)
                return;
            e.x += t.nx * (t.depth + .01);
            e.y += t.ny * (t.depth + .01);
            const vx = Math.cos(e.heading), vy = Math.sin(e.heading);
            const inward = -(vx * t.nx + vy * t.ny);
            if (inward <= 1e-8) continue;
            if (inward >= Math.sin(this.cfg.bounceMinAngleDeg * Math.PI / 180) - 1e-8) {
                const impactSpeed = e.speed, fresh = this.bounceLeft <= 0;
                e.heading = Math.atan2(vy + 2 * inward * t.ny, vx + 2 * inward * t.nx);
                // One boost per contact window: prevent infinite speed farming at corners.
                if (fresh) e.speed = Math.min(impactSpeed * this.cfg.bounceSpeedMult, Math.max(impactSpeed, this.cfg.leaderSpeed * this.cfg.dashSpeedMult * this.cfg.bounceSpeedMult, this.abilitySpeed * this.cfg.dashSpeedMult * this.cfg.bounceSpeedMult));
                this.bounceLeft = .18;
                this.reverseBite = null;
                this.bus.emit(`bounce`, {x:e.x,y:e.y,nx:t.nx,ny:t.ny,angle:e.heading,impactSpeed,speed:e.speed,fresh,incidence:Math.asin(clamp(inward,0,1))*180/Math.PI});
            } else {
                // Remove only the component into the wall, preserve the tangential motion.
                e.heading = Math.atan2(vy + inward*t.ny, vx + inward*t.nx);
            }
        }
    }
    trackedUnitCount() {
        let e = this.chain.length + this.fallen.length;
        for (let t of this.groups)
            e += t.units.length;
        return e;
    }
    updatePen(e) {
        let t = this.leader;
        this.pen.x = t.x;
        this.pen.y = t.y;
        this.recordRoute(t.x, t.y);
        this.trail.setPen(t.x, t.y, this.cfg.trailResampleStep);
        this.trail.trimTo(Math.max(800, (this.trackedUnitCount() + 8) * this.cfg.unitSpacing * 1.6));
    }
    segmentClear(e, t, n, r) {
        let i = this.cfg.unitRadius, a = Math.hypot(n - e, r - t), o = Math.max(1, Math.ceil(a / (i * .5)));
        for (let a = 0; a <= o; a++) {
            let s = a / o;
            if (solidContact(this.world.solids, e + (n - e) * s, t + (r - t) * s, i))
                return !1;
        }
        return !0;
    }
    baseSpacing() {
        return Math.max(this.cfg.unitSpacing, this.cfg.unitRadius * 2 + .5, this.cfg.leaderRadius + this.cfg.unitRadius + .5);
    }
    prepareFollow(dt) {
        const c = this.cfg;
        const regular = Math.max(c.leaderSpeed + c.veloFlowBonus, this.abilitySpeed) * this.modifiers.get(`speed`);
        this.regularFollowCap = regular;
        const actual = Math.hypot(this.leader.x - this.prevHead.x, this.leader.y - this.prevHead.y) / Math.max(dt, .001);
        // A bounded running reserve closes the gap even at full cruise. Not distance-scaled.
        this.catchCap = regular * 1.32;
        this.joinCap = regular * clamp(1.48 + ((c.catchUpSpeedMult ?? 2) - 2) * .12, 1.36, 1.72);
        this.followCap = Math.max(this.catchCap, Math.min(actual, regular * Math.max(1, c.dashSpeedMult)));
        this.motionLimit = this.followCap * dt;
        this.unitBudgets = new Map;
    }
    recordRoute(x, y) {
        const a = this.route, p = a[a.length - 1];
        if (!p) {
            a.push({ x, y, s: 0 });
            return;
        }
        const d = Math.hypot(x - p.x, y - p.y);
        if (d > 1e-6)
            a.push({ x, y, s: p.s + d });
    }
    routeIndex(v) {
        let a = this.route, l = 0, r = a.length - 1;
        while (l < r) {
            let m = (l + r) >> 1;
            if (a[m].s < v)
                l = m + 1;
            else
                r = m;
        }
        return l;
    }
    routePoint(v) {
        const a = this.route, i = this.routeIndex(v), b = a[i], p = a[Math.max(0, i - 1)];
        if (i === 0 || b.s === p.s)
            return b;
        const f = clamp((v - p.s) / (b.s - p.s), 0, 1);
        return { x: p.x + (b.x - p.x) * f, y: p.y + (b.y - p.y) * f, s: v };
    }
    trimRoute() {
        const a = this.route;
        if (a.length < 3)
            return;
        let lo = a[a.length - 1].s - 1000;
        for (const u of this.chain)
            if (Number.isFinite(u.routeS))
                lo = Math.min(lo, u.routeS - 60);
        for (const u of this.chain)
            if (u.recoverPath)
                lo = Math.min(lo, u.recoverS - 60);
        const j = this.routeIndex(lo) - 1;
        if (j > 0)
            a.splice(0, j);
    }
    placeChain() {
        let e = this.leader;
        this.trail.place(e.x, e.y, this.chain.length, this.baseSpacing(), this.pinX, this.pinY, this.pinH);
    }
    pushChainOutOfSolids() {
        for (let e of this.chain) {
            let t = solidContact(this.world.solids, e.x, e.y, this.cfg.unitRadius);
            t && (this.railWallPushes++, e.x += t.nx * t.depth, e.y += t.ny * t.depth);
        }
    }
    startRingGroup(e, t) {
        this.cutContactLocks.clear();
        let n = this.chain.splice(0);
        if (n.length === 0)
            return;
        let r = this.leader, i = [...n, r], a = 0, o = 0;
        for (let e of i)
            a += e.x, o += e.y;
        a /= i.length;
        o /= i.length;
        let s = formationSlots(i.length, this.cfg.unitSpacing * e), c = assignSlots(i, s, a, o), l = {
            id: this.nextGroupId++, units: n, cx: a, cy: o, slots: s, timeLeft: t, age: 0, ring: !0, leaderSlot: c[n.length]
        };
        n.forEach((e, t) => {
            e.mode = `hold`;
            e.groupId = l.id;
            e.slot = c[t];
        });
        this.groups.push(l);
    }
    ringGroupOfLeader() {
        return this.groups.find(e => e.ring && e.leaderSlot !== void 0);
    }
    dismissRingGroups() {
        for (let e = this.groups.length - 1; e >= 0; e--) {
            let t = this.groups[e];
            t.ring && (this.groups.splice(e, 1), this.returnToChain(t));
        }
    }
    markRejoined(e) {
        for (let t of e) {
            this.cutContactLocks.delete(t.id);
            t.headPass = false;
            t.unsettled = !0;
            // A new collection grants brief protection, but repeated cuts cannot refresh it indefinitely.
            if ((t.collectShieldCooldown ?? 0) <= 0) {
                t.hurtGrace = Math.max(t.hurtGrace ?? 0, 1.1);
                t.collectShieldCooldown = 6;
            }
            t.fvx = 0;
            t.fvy = 0;
            t.followSpeed = 0;
            t.routeS = undefined;
            t.recoverPath = null;
            t.recovering = false;
            t.recoverWait = 0;
            t.stuckTime = 0;
            t.joinS = undefined;
            t.sideStartS = undefined;
            t.targetX = undefined;
            t.targetY = undefined;
            t.tvx = 0;
            t.tvy = 0;
        }
    }
    hasRingGroup() {
        return this.groups.some(e => e.ring);
    }
    returnToChain(e) {
        let n = e.units.slice();
        for (let e of n)
            e.mode = `chain`, e.groupId = null, this.chain.push(e);
        this.markRejoined(n);
        this.bus.emit(`rejoin`, { groupId: e.id, count: e.units.length });
    }
    corridorPoint(u, v, scale = 1) {
        const p = this.routePoint(v), cfg = this.cfg;
        if (cfg.naturalMode < .5 || !cfg.naturalMode)
            return p;
        const a = this.routePoint(v - 10), b = this.routePoint(v + 10), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < .01)
            return p;
        // Distance-driven drift: each cat has an independent wavelength and phase.
        // No side assignment, no drift in place, no screen-space wobble.
        const id = u.id ?? 1, amp = Math.min(cfg.naturalSway ?? 2.2, this.baseSpacing() * .18, 3.8);
        // Slow spatial drift; approximately 8–13 seconds between side changes at cruise.
        const wave = 1050 + (id * 137 % 550), phase = id * 1.754877666;
        if (!Number.isFinite(u.sideStartS))
            u.sideStartS = Number.isFinite(u.routeS) ? u.routeS : v;
        const f = clamp((v - u.sideStartS) / 110, 0, 1), ramp = f * f * (3 - 2 * f);
        const side = amp * ramp * (.85 * Math.sin(v * 2 * Math.PI / wave + phase) + .15 * Math.sin(v * 2 * Math.PI / (wave * 1.73) + phase * .81));
        const d1 = Math.hypot(p.x - a.x, p.y - a.y), d2 = Math.hypot(b.x - p.x, b.y - p.y);
        const bend = d1 * d2 > 1e-6 ? clamp(((p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)) / (d1 * d2), 0, 1) : 1;
        const off = side * scale * (.35 + .65 * bend);
        return { x: p.x - dy / d * off, y: p.y + dx / d * off, s: v };
    }
    followChain(dt) {
        const cfg = this.cfg, base = this.baseSpacing(), a = this.route;
        if (!a.length)
            return;
        const headS = a[a.length - 1].s;
        let prevS = headS;
        const headV = Math.min(this.followCap, Math.hypot(this.leader.x - this.prevHead.x, this.leader.y - this.prevHead.y) / Math.max(dt, .001));
        for (let i = 0; i < this.chain.length; i++) {
            const u = this.chain[i], ox = u.x, oy = u.y, nominal = Math.max(a[0].s, headS - (i + 1) * base), goal = u.unsettled ? nominal : Math.max(a[0].s, Math.min(nominal, prevS - base));
            const known = Number.isFinite(u.routeS), lag = known ? Math.max(0, goal - u.routeS) : base;
            // Ordinary running speed, no distance multiplier. Smooth catch-up response.
            const catching = u.unsettled || lag > base * .4;
            const reserve = this.catchCap - this.regularFollowCap;
            const cap = u.unsettled ? Math.max(this.joinCap, this.followCap) : this.followCap;
            const cruise = Math.min(cap, Math.max(headV, catching ? this.catchCap : Math.min(this.catchCap, headV + Math.min(reserve, lag * 2)), u.unsettled ? this.joinCap : 0));
            u.followSpeed = (u.followSpeed ?? headV) + (cruise - (u.followSpeed ?? headV)) * (1 - Math.exp(-dt / .32));
            const speed = Math.min(cap, Math.max(u.followSpeed, headV, (!known || lag > .3) ? Math.min(this.regularFollowCap * .35, cruise) : 0));
            let left = speed * dt;
            this.unitBudgets.set(u, left);
            const advance = (p) => {
                const dx = p.x - u.x, dy = p.y - u.y, d = Math.hypot(dx, dy);
                if (d < .00001)
                    return true;
                const m = Math.min(left, d), q = { x: u.x + dx * m / d, y: u.y + dy * m / d };
                if (m <= 0 || !this.followClear(u, u.x, u.y, q.x, q.y))
                    return false;
                u.x = q.x;
                u.y = q.y;
                left -= m;
                return d - m < .00001;
            };
            const choose = (v) => {
                // Prefer the natural lane, reduce only near solid walls. Soft crowd penalty
                // is a preference, never a hard block that can freeze the entire column.
                let best = null, score = Infinity;
                for (const scale of [1, .75, .5, .25, 0]) {
                    const p = this.corridorPoint(u, v, scale);
                    if (!this.followClear(u, u.x, u.y, p.x, p.y))
                        continue;
                    let cost = Math.abs(1 - scale) * 2; // Do not jump between lanes due to neighboring cats.
                    if (cost < score) {
                        score = cost;
                        best = p;
                    }
                }
                return best;
            };
            u.recoverWait = Math.max(0, (u.recoverWait || 0) - dt);
            if (u.unsettled && u.recoverPath && !Number.isFinite(u.routeS) && u.recoverWait <= 0 && goal - u.recoverS > base * .65 && Math.hypot(u.x - u.recoverPath[0].x, u.y - u.recoverPath[0].y) < base * .55) {
                const p = choose(goal);
                if (p) {
                    u.recoverPath = [p];
                    u.recoverS = goal;
                    u.recoverWait = .25;
                }
            }
            if (u.recoverPath) {
                while (left > 1e-6 && u.recoverPath.length) {
                    if (!advance(u.recoverPath[0]))
                        break;
                    u.recoverPath.shift();
                }
                if (!u.recoverPath.length) {
                    u.routeS = u.recoverS;
                    u.recoverPath = null;
                    u.recovering = false;
                    u.stuckTime = 0;
                }
                else if (Math.hypot(u.x - ox, u.y - oy) < .0001) {
                    u.recoverPath = null;
                    u.recovering = false;
                    u.recoverWait = .25;
                }
            }
            if (!u.recoverPath && Number.isFinite(u.routeS)) {
                u.recovering = false;
                let guard = 0;
                while (left > 1e-6 && u.routeS < goal - 1e-6 && guard++ < 200) {
                    const j = this.routeIndex(u.routeS + 1e-5), next = Math.min(goal, u.routeS + Math.min(1, left), a[j].s);
                    if (next <= u.routeS + 1e-7)
                        break;
                    const p = choose(next);
                    if (!p || !advance(p))
                        break;
                    u.routeS = next;
                }
            }
            const needs = !Number.isFinite(u.routeS) || u.routeS < goal - .5;
            const moved = Math.hypot(u.x - ox, u.y - oy);
            u.stuckTime = needs && moved < .001 ? (u.stuckTime || 0) + dt : 0;
            // Rejoin by walking to a nearby ordered stretch behind the current tail.
            // For settled cats, only recover around an actual static obstruction, locally.
            if (!u.recoverPath && needs && u.recoverWait <= 0 && (!Number.isFinite(u.routeS) || u.stuckTime > .8)) {
                const attached = Number.isFinite(u.routeS), targets = [];
                if (attached) {
                    for (let v = u.routeS + Math.min(1, goal - u.routeS); v <= Math.min(goal, u.routeS + base * 1.3) + .001; v += 2)
                        targets.push(v);
                }
                else {
                    // Join the column near the tail's actual position, never at the leader.
                    // Sample the current and recent trail; prefer newer points unless an older one is clearly closer.
                    for (let v = goal; v >= Math.max(a[0].s, goal - base * 8); v -= Math.max(3, base * .35))
                        targets.push(v);
                    // Targets stay near the moving slot; older trail is a fallback only.
                    targets.sort((v, w) => w - v);
                }
                let best = null;
                for (const v of targets) {
                    const p = choose(v);
                    if (p) {
                        best = { v, path: [p] };
                        break;
                    }
                }
                if (!best)
                    for (const v of targets.slice(0, 5)) {
                        const p = this.routePoint(v), path = this.followPath(u, p);
                        if (path) {
                            best = { v, path };
                            break;
                        }
                    }
                if (best) {
                    u.recoverS = best.v;
                    u.recoverPath = best.path;
                    u.recovering = true;
                }
                else {
                    u.recovering = false;
                }
                u.recoverWait = .35;
            }
            if (u.unsettled && !u.recoverPath && Number.isFinite(u.routeS) && Math.abs(u.routeS - goal) <= 2.5 && (i === 0 || !this.chain[i - 1].unsettled)) {
                const clear = [this.leader, ...this.chain].every(v => v === u || Math.hypot(v.x - u.x, v.y - u.y) >= cfg.unitRadius + (v === this.leader ? cfg.leaderRadius : cfg.unitRadius) - .25);
                if (clear)
                    u.unsettled = false;
            }
            prevS = Number.isFinite(u.routeS) ? u.routeS : goal;
            const mx = u.x - ox, my = u.y - oy;
            if (Math.hypot(mx, my) > .025)
                u.heading = wrapAngle(u.heading + clamp(wrapAngle(Math.atan2(my, mx) - u.heading), -dt * 12, dt * 12));
        }
        this.trimRoute();
    }
    catGhost(u) {
        return u === this.leader ? !!this.ringGroupOfLeader() : u.mode === `hold` || !!u.unsettled || this.groups.some(g => g.units.includes(u));
    }
    followClear(u, x, y, n, r) {
        const cfg = this.cfg, rad = cfg.unitRadius, d = Math.hypot(n - x, r - y), steps = Math.max(1, Math.ceil(d / Math.max(.5, rad * .35)));
        const startWall = solidContact(this.world.solids, x, y, rad)?.depth ?? 0;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps, px = x + (n - x) * t, py = y + (r - y) * t, w = solidContact(this.world.solids, px, py, rad);
            if (w && (!startWall || w.depth >= startWall - 1e-6))
                return false;
        }
        return true;
    }
    followPath(u, target) {
        // Bounded local A*; all legs are collision-checked again when actually walking.
        const rad = this.cfg.unitRadius, sx = u.x, sy = u.y, dist = Math.hypot(sx - target.x, sy - target.y), step = Math.max(3, rad * .8, dist / 100), margin = Math.max(baseMargin(this.baseSpacing()), Math.min(160, dist * .35));
        const x0 = Math.min(sx, target.x) - margin, y0 = Math.min(sy, target.y) - margin;
        const nx = Math.ceil((Math.abs(sx - target.x) + 2 * margin) / step) + 1, ny = Math.ceil((Math.abs(sy - target.y) + 2 * margin) / step) + 1;
        if (nx * ny > 45000)
            return null;
        const ix = Math.round((sx - x0) / step), iy = Math.round((sy - y0) / step), start = iy * nx + ix;
        const point = k => k === start ? { x: sx, y: sy } : { x: x0 + (k % nx) * step, y: y0 + Math.floor(k / nx) * step };
        const near = p => Math.hypot(p.x - target.x, p.y - target.y), open = [{ k: start, g: 0, f: near(u) }], cost = new Map([[start, 0]]), parent = new Map, closed = new Set;
        let end = -1, iter = 0;
        while (open.length && iter++ < 6500) {
            let m = 0;
            for (let j = 1; j < open.length; j++)
                if (open[j].f < open[m].f)
                    m = j;
            const cur = open.splice(m, 1)[0], k = cur.k;
            if (closed.has(k))
                continue;
            closed.add(k);
            const p = point(k);
            if (near(p) < step * 2.5 && this.followClear(u, p.x, p.y, target.x, target.y)) {
                end = k;
                break;
            }
            const cx = k % nx, cy = Math.floor(k / nx);
            for (const [dx, dy] of [
                [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]
            ]) {
                const xx = cx + dx, yy = cy + dy;
                if (xx < 0 || yy < 0 || xx >= nx || yy >= ny)
                    continue;
                const j = yy * nx + xx;
                if (closed.has(j))
                    continue;
                const q = point(j), g = cur.g + Math.hypot(q.x - p.x, q.y - p.y);
                if (g >= (cost.get(j) ?? Infinity) || !this.followClear(u, p.x, p.y, q.x, q.y))
                    continue;
                cost.set(j, g);
                parent.set(j, k);
                open.push({ k: j, g, f: g + near(q) * 1.1 });
            }
        }
        if (end < 0)
            return null;
        const path = [target];
        for (let k = end; k !== start; k = parent.get(k))
            path.unshift(point(k));
        return path;
        function baseMargin(base) {
            return Math.max(35, base * 3);
        }
    }
    walkToward(u, x, y, budget, radius = this.cfg.unitRadius) {
        let dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy);
        if (d < 1e-8 || budget <= 0)
            return;
        let step = Math.min(d, budget), n = Math.max(1, Math.ceil(step / Math.max(1, radius * .35)));
        for (let i = 0; i < n; i++) {
            let sx = dx / d * step / n, sy = dy / d * step / n;
            if (!solidContact(this.world.solids, u.x + sx, u.y + sy, radius)) {
                u.x += sx;
                u.y += sy;
            }
            else if (!solidContact(this.world.solids, u.x + sx, u.y, radius)) {
                u.x += sx;
            }
            else if (!solidContact(this.world.solids, u.x, u.y + sy, radius)) {
                u.y += sy;
            }
            else
                break;
        }
    }
    moveToward(e, t, n, r) {
        let i = t - e.x, a = n - e.y, o = Math.hypot(i, a);
        o <= r ? (e.x = t, e.y = n) : (e.x += i / o * r, e.y += a / o * r);
    }
    biteLinkDistance(p, a, b) {
        let x = b.x - a.x, y = b.y - a.y, d = x * x + y * y, t = d > 1e-8 ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / d)) : 0;
        return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
    }
    checkSplit(from = this.prevHead, to = this.leader, movingOnly = false, compact = false) {
        if (movingOnly && Math.hypot(to.x - from.x, to.y - from.y) < 1e-5)
            return false;
        if (this.chain.length < 2 || this.ringGroupOfLeader())
            return false;
        const cfg = this.cfg, first = Math.max(1, Math.round(cfg.splitFirstDetachableIndex) - 1), bodyR = cfg.leaderRadius + cfg.unitRadius, linkR = Math.max(bodyR + .15, cfg.leaderRadius + cfg.splitLinkHitRadius);
        const touching = p => this.chain.slice(first).some((b, j) => {
            const a = this.chain[first + j - 1];
            return !b.unsettled && (Math.hypot(p.x - b.x, p.y - b.y) <= bodyR + 1.5 || this.biteLinkDistance(p, a, b) <= linkR + 1.5);
        });
        // Cooldown is independent of movement. A contact held during recovery cannot trigger a cut.
        if (this.biteCooldownLeft > 0 || this.biteNeedsExit) {
            this.biteNeedsExit = touching(to);
            return false;
        }
        for (let i = first; i < this.chain.length; i++) {
            const a = this.chain[i - 1], b = this.chain[i];
            if (Math.hypot(from.x - b.x, from.y - b.y) > bodyR + 1.5 && this.biteLinkDistance(from, a, b) > linkR + 1.5)
                this.cutContactLocks.delete(b.id);
        }
        const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 1));
        for (let j = 0; j <= steps; j++) {
            const u = j / steps, p = { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u };
            let best = -1, bd = Infinity;
            for (let i = first; i < this.chain.length; i++) {
                const a = this.chain[i - 1], b = this.chain[i];
                if (b.unsettled || a.unsettled || this.cutContactLocks.has(b.id))
                    continue;
                const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy, f = len > 1e-8 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len, 0, 1) : 1;
                const d = Math.hypot(p.x - b.x, p.y - b.y), l = Math.hypot(p.x - a.x - f * dx, p.y - a.y - f * dy); /* The whole link, including the final link and end cap, is cuttable. The guard's own end stays protected. */
                const safe = i !== first || Math.hypot(p.x - a.x, p.y - a.y) > bodyR || f > .55;
                const hit = safe && f > .001 && l <= linkR && Math.sqrt(len) <= this.baseSpacing() * 1.8 && this.segmentClear(a.x, a.y, b.x, b.y) && this.segmentClear(p.x, p.y, a.x + f * dx, a.y + f * dy);
                if ((d <= bodyR && this.segmentClear(p.x, p.y, b.x, b.y)) || hit) {
                    const score = Math.min(d, hit ? l : Infinity);
                    if (movingOnly && !this.reverseBite) {
                        const before = Math.min(Math.hypot(from.x - b.x, from.y - b.y), hit ? this.biteLinkDistance(from, a, b) : Infinity);
                        if (score >= before - 1e-5)
                            continue;
                    }
                    if (score < bd - 1e-5 || (Math.abs(score - bd) < 1e-5 && i > best && f > .001)) {
                        bd = score;
                        best = i;
                    }
                }
            }
            if (best >= first) {
                if (!this.splitAt(best, compact)) return false;
                for (let k = first; k < best; k++) {
                    const a = this.chain[k - 1], b = this.chain[k];
                    if (Math.hypot(p.x - b.x, p.y - b.y) <= bodyR + 1.5 || this.biteLinkDistance(p, a, b) <= linkR + 1.5)
                        this.cutContactLocks.add(b.id);
                }
                this.biteCooldownLeft = cfg.biteCooldown;
                this.biteNeedsExit = true;
                this.reverseBite = null;
                this.turnAccum = 0;
                return true;
            }
        }
        return false;
    }
    resolveCatHead(old) {
        const h = this.leader, c = this.cfg, r = c.leaderRadius + c.unitRadius;
        if (this.ringGroupOfLeader())
            return;
        const dx = h.x - old.x, dy = h.y - old.y, step = Math.hypot(dx, dy);
        if (step < 1e-8)
            return;
        const cats = this.chain.filter(u => !this.catGhost(u) && !(this.reverseBite && u === this.chain[0]));
        for (const u of cats)
            if (u.headPass && Math.hypot(old.x - u.x, old.y - u.y) > r + 2)
                u.headPass = false;
        const overlaps = (x, y, u) => Math.hypot(x - u.x, y - u.y);
        const valid = (x, y, ignorePass = false) => {
            const d = Math.hypot(x - old.x, y - old.y), n = Math.max(1, Math.ceil(d / .45));
            for (let i = 1; i <= n; i++) {
                let px = old.x + (x - old.x) * i / n, py = old.y + (y - old.y) * i / n;
                if (solidContact(this.world.solids, px, py, c.leaderRadius))
                    return false;
                for (const u of cats) {
                    if (ignorePass && u.headPass)
                        continue;
                    const before = overlaps(old.x, old.y, u), after = overlaps(px, py, u);
                    if (after < r - .001 && after < before - 1e-5)
                        return false;
                }
            }
            return true;
        };
        if (valid(h.x, h.y, true)) {
            if (!cats.some(u => overlaps(h.x, h.y, u) < r + 2))
                this.headSlideSign = 0;
            return;
        }
        this.headBlockedThisTick = true;
        const a = Math.atan2(dy, dx);
        let best = null, bestScore = -Infinity;
        // Test tangential movement within the original distance budget; prefer a stable side.
        for (const scale of [1, .75, .5, .25])
            for (let deg = 0; deg <= 165; deg += 5)
                for (const sign of (deg ? [1, -1] : [1])) {
                    const theta = a + sign * deg * Math.PI / 180, x = old.x + Math.cos(theta) * step * scale, y = old.y + Math.sin(theta) * step * scale;
                    if (!valid(x, y, true))
                        continue;
                    const score = scale * (.65 + .35 * Math.cos(deg * Math.PI / 180)) + (sign === this.headSlideSign ? .06 : 0);
                    if (score > bestScore) {
                        best = { x, y, sign };
                        bestScore = score;
                    }
                }
        if (best) {
            h.x = best.x;
            h.y = best.y;
            this.headSlideSign = best.sign;
            return;
        }
        // If no physical tangent exists in a genuine pinch, yield the ally contact only.
        // Never disable the wall or move farther than the original step.
        const nearWall = !!solidContact(this.world.solids, old.x, old.y, c.leaderRadius + r + 2);
        if (nearWall && (this.headBlockedTime ?? 0) > .12) {
            for (const u of cats)
                if (overlaps(h.x, h.y, u) < r && overlaps(h.x, h.y, u) < overlaps(old.x, old.y, u))
                    u.headPass = true;
            if (valid(h.x, h.y, true))
                return;
        }
        h.x = old.x;
        h.y = old.y;
    }
    resolveCatSpacing(dt) {
        const cfg = this.cfg, h = this.leader, r = cfg.unitRadius, all = [h, ...this.chain].filter(u => !this.catGhost(u));
        const tryMove = (u, dx, dy) => {
            if (u === h || u.mode === `chain` && Number.isFinite(u.routeS))
                return false;
            let o = this.motionOrigins.get(u);
            if (!o)
                return false;
            let nx = u.x + dx, ny = u.y + dy, lim = u.mode === `chain` ? (this.unitBudgets?.get(u) ?? this.motionLimit) : Math.max(cfg.holdMoveSpeed * dt, this.unitBudgets?.get(u) ?? 0);
            let ox = nx - o.x, oy = ny - o.y, d = Math.hypot(ox, oy);
            if (d > lim) {
                nx = o.x + ox / d * lim;
                ny = o.y + oy / d * lim;
            }
            if (solidContact(this.world.solids, nx, ny, r))
                return false;
            if (Math.hypot(nx - u.x, ny - u.y) < 1e-7)
                return false;
            u.x = nx;
            u.y = ny;
            return true;
        };
        for (let k = 0; k < 18; k++) {
            let max = 0;
            for (let i = 0; i < all.length; i++)
                for (let j = i + 1; j < all.length; j++) {
                    const a = all[i], b = all[j];
                    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a === h ? cfg.leaderRadius : r) + r;
                    if (d >= min - .025)
                        continue;
                    max = Math.max(max, min - d);
                    if (d < 1e-6) {
                        const angle = (b.heading ?? h.heading) + Math.PI;
                        dx = Math.cos(angle);
                        dy = Math.sin(angle);
                    }
                    else {
                        dx /= d;
                        dy /= d;
                    }
                    const push = min - d + .025;
                    const wa = a === h ? 0 : .5, wb = 1 - wa;
                    let okA = wa && tryMove(a, -dx * push * wa, -dy * push * wa), okB = tryMove(b, dx * push * (okA ? wb : 1), dy * push * (okA ? wb : 1));
                    if (!okB && a !== h)
                        tryMove(a, -dx * push * (okA ? .5 : 1), -dy * push * (okA ? .5 : 1));
                }
            if (max < .05)
                break;
        }
    }
    // A relocation is an explicit game action, not a correction of ordinary movement.
    transferUnit(u, x, y, kind) {
        const serial = ++this.transferSerial;
        this.transferEffects.push({ id: serial, unitId: u.id, classId: u.classId, kind,
            fromX: u.x, fromY: u.y, x, y, age: 0, duration: .46 });
        u.x = x; u.y = y;
        u.transferSerial = serial;
        this.motionOrigins.set(u, { x, y });
        this.bus.emit(`transfer`, { unitId: u.id, classId: u.classId, x, y, kind });
    }
    safeTransferPoint(x, y, radius) {
        return x >= radius && y >= radius && x <= this.world.width - radius && y <= this.world.height - radius && !solidContact(this.world.solids, x, y, radius);
    }
    // Stratified scatter: irregular, repeatable locations, with increasing area as
    // more cats are lost. Reserve every destination before modifying the chain.
    findScatterPlacement(units, kept, compact = false) {
        const cfg=this.cfg, h=this.leader, r=cfg.unitRadius, n=units.length;
        const cx=units.reduce((sum,u)=>sum+u.x,0)/n, cy=units.reduce((sum,u)=>sum+u.y,0)/n;
        const away=Math.hypot(cx-h.x,cy-h.y)>.01?Math.atan2(cy-h.y,cx-h.x):h.heading+Math.PI/2;
        const radius=Math.max(17,r+5), clearance=radius+cfg.leaderRadius+3;
        const allies=[h,...kept,...this.groups.flatMap(g=>g.units)];
        const existing=this.groups.filter(g=>!g.ring);
        const extra=Math.max(0,cfg.splitThrowDistance);
        const spread=[0,0,30,60,90,110,130,150,180][Math.min(n,8)]*Math.PI/180;
        const minRange=Math.max(clearance,extra*(1+Math.max(0,n-3)*.1));
        const maxRange=Math.max(minRange,extra*(1+Math.max(0,n-1)*.285));
        const compactScale=compact?.62:1;
        const near=Math.max(clearance,minRange*compactScale), far=Math.max(near,maxRange*compactScale);
        const width=compact?spread*.8:spread;
        // Stable, bounded jitter, not a change to the global combat RNG.
        const hash=(id,salt)=>{const x=Math.sin(id*127.1+salt*311.7+this.nextGroupId*19.19)*43758.5453;return x-Math.floor(x);};
        const targets=units.map((u,i)=>({u,angle:away+(n===1?0:((i/(n-1)-.5)+(hash(u.id,1)-.5)*.16/n)*width),distance:near+(far-near)*(.23+.7*hash(u.id,2))}));
        // In cramped geometry broaden the cone and reduce pickup spacing, never
        // overlap physical bodies, teleport through walls, or strand half a cut.
        for(const stage of [0,1,2]) {
            const result=[];
            const separation=stage<2?(radius+cfg.leaderRadius)*2+2:Math.max(r*2+2,radius+4);
            const limit=stage===0?Math.max(width/2,Math.PI/12):stage===1?Math.max(width/2,Math.PI/3):Math.PI;
            const radialMax=stage===0?far:stage===1?far+35:Math.max(far+75,near+separation*n);
            for(const target of targets) {
                let best=null, bestCost=Infinity;
                const distances=[target.distance,near,far];
                for(let d=clearance;d<=radialMax+.001;d+=5) distances.push(d);
                const angleSteps=[target.angle];
                for(let k=0;k<=Math.ceil(limit/(Math.PI/36));k++) for(const sign of [1,-1]) angleSteps.push(away+sign*Math.min(limit,k*Math.PI/36));
                for(const dist of distances) {
                    if(dist<clearance||dist>radialMax+.001||(stage===0&&dist<near-.001))continue;
                    for(const angle of angleSteps) {
                        const delta=Math.atan2(Math.sin(angle-away),Math.cos(angle-away));
                        if(Math.abs(delta)>limit+1e-6)continue;
                        const x=h.x+Math.cos(angle)*dist,y=h.y+Math.sin(angle)*dist;
                        const cost=Math.abs(dist-target.distance)+Math.abs(Math.atan2(Math.sin(angle-target.angle),Math.cos(angle-target.angle)))*Math.max(20,dist)*.75;
                        if(cost>=bestCost||!this.safeTransferPoint(x,y,r)||!this.segmentClear(h.x,h.y,x,y))continue;
                        if(allies.some(u=>Math.hypot(x-u.x,y-u.y)<(u===h?cfg.leaderRadius:r)+r+2))continue;
                        if(kept.some(u=>Math.hypot(x-u.x,y-u.y)<radius+r+2))continue;
                        if(result.some(p=>Math.hypot(x-p.x,y-p.y)<separation))continue;
                        if(existing.some(g=>Math.hypot(x-g.cx,y-g.cy)<(stage===0?radius+this.groupRadius(g)+2:r+this.groupRadius(g)+1)))continue;
                        best={x,y,radius};bestCost=cost;
                    }
                }
                if(!best)break;
                result.push(best);
            }
            if(result.length===n)return result;
        }
        return null;
    }
    splitAt(index, compact = false) {
        if (index < 1 || index >= this.chain.length) return false;
        const units=this.chain.slice(index), places=this.findScatterPlacement(units,this.chain.slice(0,index),compact);
        if (!places) return false;
        this.chain.splice(index);
        const groupIds=[];
        units.forEach((u,i)=>{
            const p=places[i],g={id:this.nextGroupId++,units:[u],cx:p.x,cy:p.y,slots:[{x:0,y:0}],radius:p.radius,timeLeft:this.cfg.holdDuration,age:0,leftContact:true,pendingJoin:false};
            groupIds.push(g.id);this.groups.push(g);
            this.cutContactLocks.delete(u.id);
            u.unsettled=false;u.recoverPath=null;u.recovering=false;u.stuckTime=0;
            u.mode=`hold`;u.groupId=g.id;u.slot=0;
            this.transferUnit(u,p.x,p.y,`split`);
        });
        this.bus.emit(`split`,{groupId:groupIds[0],groupIds,count:units.length,x:places[0].x,y:places[0].y,placement:compact?`compact`:`scatter`});
        return true;
    }
    groupRadius(g) {
        return g.radius ?? Math.max(17,...g.slots.map(p=>Math.hypot(p.x,p.y)+this.cfg.unitRadius+5));
    }
    safeHoldSlot(x, y, u, rad = this.cfg.unitRadius) {
        for (let j = 0; j < 6; j++) {
            const w = solidContact(this.world.solids, x, y, rad);
            if (!w)
                return { x, y };
            x += w.nx * (w.depth + .08);
            y += w.ny * (w.depth + .08);
        }
        return { x: u.x, y: u.y };
    }
    updateGroups(e) {
        let t = this.cfg;
        for (let n = this.groups.length - 1; n >= 0; n--) {
            let r = this.groups[n];
            if (r.age += e, r.timeLeft -= r.pendingJoin ? 0 : e, r.timeLeft <= 0 && r.ring)
                this.groups.splice(n, 1), this.returnToChain(r);
            else if (r.timeLeft <= 0) {
                this.groups.splice(n, 1);
                for (let e of r.units)
                    this.bus.emit(`unitDied`, {
                        unitId: e.id, classId: e.classId, x: e.x, y: e.y
                    });
                this.bus.emit(`holdExpired`, {
                    groupId: r.id, count: r.units.length, x: r.cx, y: r.cy
                });
            }
            else
                for (let n of r.units) {
                    let i = r.slots[n.slot];
                    if (!i)
                        continue;
                    let target = this.safeHoldSlot(r.cx + i.x, r.cy + i.y, n), a = target.x - n.x, o = target.y - n.y, s = Math.hypot(a, o);
                    if (s > .5) {
                        let budget = Math.min(s, t.holdMoveSpeed * e), ox = n.x, oy = n.y;
                        this.walkToward(n, target.x, target.y, budget);
                        if (Math.hypot(n.x - ox, n.y - oy) > .001)
                            n.heading = Math.atan2(n.y - oy, n.x - ox);
                    }
                }
        }
    }
    joinSlots(group) {
        const base=this.baseSpacing(), headS=this.route.at(-1).s, cfg=this.cfg;
        const points=[this.leader,...this.chain,...this.groups.filter(g=>g!==group).flatMap(g=>g.units)];
        const tail=this.chain.at(-1);
        // Never insert ahead of an unsettled tail or inside another body.
        if (tail && (!Number.isFinite(tail.routeS) || tail.unsettled)) return [];
        let s=Math.min(headS-this.chain.length*base,tail?.routeS ?? headS);
        const slots=[];
        for (let i=0;i<group.units.length;i++) {
            s-=base;
            if (s<this.route[0].s) break;
            const p=this.routePoint(s), prev=this.routePoint(s-1), next=this.routePoint(s+1);
            if (!this.safeTransferPoint(p.x,p.y,cfg.unitRadius) || points.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<cfg.unitRadius+(q===this.leader?cfg.leaderRadius:cfg.unitRadius)+.25)) break;
            slots.push({x:p.x,y:p.y,s,heading:Math.atan2(next.y-prev.y,next.x-prev.x)});
            points.push(p);
        }
        // Slots are a reservation for the entire group. No partial transfer is allowed.
        return slots;
    }
    joinCapacity(group) { return this.joinSlots(group).length; }
    canAcceptGroup(group) { return this.joinCapacity(group)===group.units.length; }
    // Collect on the actual collision-resolved movement segment, not its frame endpoint.
    detectCollectEntry(from, to) {
        for (const g of this.groups) {
            if (g.ring || g.pendingJoin) continue;
            const radius=this.groupRadius(g)+this.cfg.leaderRadius;
            const ax=from.x-g.cx, ay=from.y-g.cy, dx=to.x-from.x, dy=to.y-from.y;
            const a=dx*dx+dy*dy, b=ax*dx+ay*dy, c=ax*ax+ay*ay-radius*radius;
            const outside=c>0, endOutside=Math.hypot(to.x-g.cx,to.y-g.cy)>radius;
            if (outside) g.leftContact=true;
            if (a>1e-12) {
                const disc=b*b-a*c;
                if (disc>=0) {
                    const root=Math.sqrt(disc), enter=Math.max(0,(-b-root)/a), exit=Math.min(1,(-b+root)/a);
                    if (enter<=exit) {
                        // A blocked entry may become visible while traversing the same circle.
                        const armed=g.leftContact && (outside || g.entryPending);
                        if (armed) {
                            g.entryPending=true;
                            const steps=Math.max(1,Math.ceil((exit-enter)*Math.sqrt(a)/2));
                            for (let j=0;j<=steps;j++) {
                                const f=enter+(exit-enter)*j/steps;
                                const x=from.x+dx*f,y=from.y+dy*f;
                                if (!this.segmentClear(x,y,g.cx,g.cy)) continue;
                                g.pendingJoin=true;g.entryPending=false;
                                g.joinRequestedAt=this.joinSerial=(this.joinSerial??0)+1;
                                this.bus.emit(`collectRequested`,{groupId:g.id,count:g.units.length});
                                break;
                            }
                        }
                    }
                }
            }
            if (endOutside) {g.leftContact=true;g.entryPending=false;}
            else if (!g.entryPending && !g.pendingJoin) g.leftContact=false;
        }
    }
    checkRejoin(detect=true) {
        // Direct calls (diagnostics/tests) use the same swept detector. Normal ticks
        // already recorded every substep, including wall slides and bounces.
        if (detect) this.detectCollectEntry(this.prevHead,this.leader);
        const waiting=this.groups.filter(g=>g.pendingJoin&&!g.ring).sort((a,b)=>(a.joinRequestedAt??0)-(b.joinRequestedAt??0));
        for (const g of waiting) {
            // A blocked large group must not prevent collecting another eligible group.
            const slots=this.joinSlots(g);
            if (!g.units.length || slots.length !== g.units.length) continue;
            const ordered=g.units.splice(0);
            this.groups.splice(this.groups.indexOf(g),1);
            this.markRejoined(ordered);
            ordered.forEach((u,i)=>{
                const p=slots[i];
                u.mode=`chain`;u.groupId=null;u.unsettled=false;u.routeS=p.s;u.sideStartS=p.s;u.heading=p.heading;
                this.transferUnit(u,p.x,p.y,`rejoin`);
                this.chain.push(u);
            });
            this.bus.emit(`rejoin`,{groupId:g.id,count:ordered.length,remaining:g.units.length});
        }
    }
};
var TRANCE_RANKS = [
    {name:`D`,min:0,mult:1,color:`#b2aab8`}, {name:`C`,min:12,mult:1.25,color:`#b8c6b4`},
    {name:`B`,min:28,mult:1.5,color:`#8bc6cf`}, {name:`A`,min:45,mult:2,color:`#83aff2`},
    {name:`S`,min:63,mult:2.5,color:`#e4ba62`}, {name:`SS`,min:80,mult:3,color:`#ff9558`},
    {name:`SSS`,min:94,mult:4,color:`#ff6f65`}
];
var BattleTrance = class {
    sim; value=0; score=0; peak=0; lastUseful=-100; lastAction=``; recent=[]; lastByKind=new Map; wasFlow=false;
    constructor(sim){
        this.sim=sim; const bus=sim.bus;
        bus.on(`damage`,e=>{
            if(e.kind===`enemy` && e.amount>0){this.points(e.amount); this.action(e.source===`ranged`?`ranged`:e.source===`sweep`?`sweep`:`melee`,2,1.2,false);}
            else if(e.kind!==`enemy` && e.amount>0){this.value=Math.max(0,this.value-(e.kind===`leader`?13:5));}
        });
        bus.on(`enemyDied`,e=>{this.points(e.defId===`wolf`?160:100);this.action(`kill`,5,.65,false);});
        bus.on(`heal`,e=>{if(e.amount>0 && this.threat(e.x,e.y,90))this.action(`heal`,5,2,false);});
        bus.on(`blocked`,e=>{if(e.kind===`front` && e.amount>0)this.action(`block`,8,1.5,true);});
        bus.on(`sweepHit`,e=>{if(e.count>=3)this.action(`multi`,8,1.2,false);});
        bus.on(`split`,e=>{if(this.threat(e.x,e.y,100)||this.threat(sim.squad.leader.x,sim.squad.leader.y,85))this.action(`split`,12,3,true);});
        bus.on(`rejoin`,()=>{const h=sim.squad.leader;if(this.threat(h.x,h.y,90))this.action(`collect`,10,3,true);});
        bus.on(`dash`,e=>{if(this.threat(e.x,e.y,55))this.action(`dash`,8,3,true);});
        // Reward a genuine ricochet, never wall sliding or repeated corner contacts.
        bus.on(`bounce`,e=>{
            if(!e.fresh || !Number.isFinite(e.impactSpeed) || e.impactSpeed<=0) return;
            const now=sim.time, previous=this.lastByKind.get(`bounce`)??-100;
            if(now-previous<2) return;
            const same=this.recent.filter(a=>a.kind===`bounce`&&now-a.time<12).length;
            this.action(`bounce`,8,2,true);
            this.points(50*Math.max(.12,1/(1+same*1.8)));
        });
        bus.on(`abilityUseful`,e=>{if(e.count>0)this.action(`ability`,13,Math.max(2,sim.cfg.warriorAbilityCooldown-1),true);});
        bus.on(`unitRevived`,()=>this.action(`revive`,15,6,true));
    }
    threat(x,y,r){return this.sim.enemies.list.some(m=>!m.dead&&Math.hypot(m.x-x,m.y-y)<=r);}
    get rank(){for(let i=TRANCE_RANKS.length-1;i>=0;i--)if(this.value>=TRANCE_RANKS[i].min)return TRANCE_RANKS[i];return TRANCE_RANKS[0];}
    points(base){if(Number.isFinite(base)&&base>0)this.score+=Math.round(base*this.rank.mult);}
    action(kind,amount,cooldown,manual){
        const now=this.sim.time, prev=this.lastByKind.get(kind)??-100;
        if(now-prev<cooldown)return false;
        this.lastByKind.set(kind,now);
        const same=this.recent.filter(a=>a.kind===kind&&now-a.time<12).length;
        const diversity=Math.max(.12,1/(1+same*1.8));
        const limit=manual?100:44;
        const gain=Math.max(0,Math.min(limit-this.value,amount*diversity));
        if(gain<=.1)return false;
        this.value+=gain;this.peak=Math.max(this.peak,this.value);this.lastUseful=now;this.lastAction=kind;
        this.recent.push({kind,time:now});
        this.recent=this.recent.filter(a=>now-a.time<12).slice(-24);
        return true;
    }
    update(dt){
        const h=this.sim.squad.leader, flow=this.sim.squad.drive.flow>=.99;
        if(flow&&!this.wasFlow&&this.threat(h.x,h.y,110))this.action(`dance`,15,5,true);
        this.wasFlow=flow;
        if(this.sim.time-this.lastUseful>2)this.value=Math.max(0,this.value-dt*(this.value>=63?6:3));
    }
    snapshot(){return {value:this.value,score:this.score,rank:this.rank.name,multiplier:this.rank.mult,peak:this.peak,lastAction:this.lastAction};}
};
var Simulation = class {
    cfg;
    arena;
    bus = new EventBus;
    rng;
    squad;
    enemies;
    combat;
    warrior;
    trance;
    time = 0;
    gameOver = !1;
    autoSpawn = !0;
    viewRadius = 260;
    spawnAcc = 0;
    constructor(e, t, n) {
        this.cfg = e;
        this.arena = t;
        this.rng = new SeededRandom(n);
        this.squad = new Squad(e, t, this.bus, this.rng, t.spawn);
        this.enemies = new EnemySystem(this.squad, t, this.bus, this.rng);
        this.combat = new CombatSystem(this.squad, this.enemies, t, this.bus, this.rng);
        this.warrior = new WarriorSystem(this.squad, this.enemies, this.bus, this.rng);
        this.combat.warrior = this.warrior;
        this.trance = new BattleTrance(this);
        this.bus.on(`transfer`, ({x,y})=>this.enemies.arrivalPulse(x,y));
        this.bus.on(`gameOver`, () => this.gameOver = !0);
        this.alphaEvents = [];
        for (const event of [
            `damage`, `blocked`, `split`, `rejoin`, `unitDown`, `unitRevived`, `unitDied`, `holdExpired`, `collectRequested`, `transfer`, `bounce`, `gameOver`
        ])
            this.bus.on(event, data => {
                this.alphaEvents.push({ time: +this.time.toFixed(3), event, ...data });
                if (this.alphaEvents.length > 500)
                    this.alphaEvents.shift();
            });
    }
    update(dt, input) {
        if (this.gameOver || !Number.isFinite(dt) || dt <= 0) return;
        this.time += dt;
        this.squad.update(dt, input);
        this.enemies.update(dt);
        if (this.gameOver) return;
        this.combat.update(dt);
        this.warrior.update(dt, input);
        this.trance.update(dt);
        if (this.autoSpawn) this.updateSpawner(dt);
    }
    setViewport(v) {
        if (v && v.width > 20 && v.height > 20 && Number.isFinite(v.width) && Number.isFinite(v.height) && Number.isFinite(v.x) && Number.isFinite(v.y)) {
            this.spawnViewport = {
                x: v.x, y: v.y, w: v.width, h: v.height
            };
            this.viewRadius = Math.hypot(v.width, v.height) / 2;
        }
    }
    spawnRect() {
        const h = this.squad.leader;
        return this.spawnViewport ?? {
            x: h.x - 240, y: h.y - 135, w: 480, h: 270
        };
    }
    updateSpawner(dt) {
        const rate = Math.max(0, spawnConfig.baseRate + spawnConfig.rateGrowthPerSec * this.time);
        this.spawnAcc = Math.min(16, this.spawnAcc + rate * dt);
        this.waveClock = (this.waveClock ?? 0) + dt;
        if (this.waveClock < .65)
            return;
        this.waveClock = 0;
        const v = this.spawnRect(), far = Math.max(v.w, v.h) * 1.7;
        const allies = [this.squad.leader, ...this.squad.aliveUnits()];
        this.enemies.list = this.enemies.list.filter(m => !m.dead && (!(m.x < v.x - far || m.x > v.x + v.w + far || m.y < v.y - far || m.y > v.y + v.h + far) || allies.some(u => Math.hypot(u.x - m.x, u.y - m.y) < 160)));
        let count = Math.min(Math.floor(this.spawnAcc), Math.max(0, spawnConfig.maxEnemies - this.enemies.list.length), 10);
        this.spawnAcc -= count;
        if (this.enemies.list.length >= spawnConfig.maxEnemies)
            this.spawnAcc = Math.min(this.spawnAcc, 1);
        while (count > 0) {
            const group = Math.min(count, 2 + Math.floor(this.rng.next() * 3)), side = Math.floor(this.rng.next() * 4), along = this.rng.next();
            for (let j = 0; j < group; j++)
                if (!this.spawnRandom(undefined, { side, along }))
                    this.spawnAcc = Math.min(4, this.spawnAcc + 1);
            count -= group;
        }
        this.enemies.rebuildGrid();
    }
    spawnRandom(id, cluster) {
        if (this.enemies.list.length >= spawnConfig.maxEnemies)
            return null;
        const type = id ?? this.pickDef(), def = ENEMY_DEFS[type];
        if (!def)
            return null;
        const v = this.spawnRect(), h = this.squad.leader, heroes = [h, ...this.squad.aliveUnits()], margin = Math.max(18, spawnConfig.ringMargin * .6) + def.radius;
        for (let k = 0; k < 48; k++) {
            const side = k < 12 && cluster ? cluster.side : Math.floor(this.rng.next() * 4), a = k < 12 && cluster ? clamp(cluster.along + this.rng.range(-.13, .13), 0, 1) : this.rng.next(), off = margin + this.rng.range(0, 38);
            let x, y;
            if (side === 0 || side === 2) {
                x = v.x + a * v.w;
                y = side === 0 ? v.y - off : v.y + v.h + off;
            }
            else {
                x = side === 1 ? v.x + v.w + off : v.x - off;
                y = v.y + a * v.h;
            }
            if (x < def.radius + 2 || x > this.arena.width - def.radius - 2 || y < def.radius + 2 || y > this.arena.height - def.radius - 2)
                continue;
            if (!(x + def.radius < v.x || x - def.radius > v.x + v.w || y + def.radius < v.y || y - def.radius > v.y + v.h))
                continue;
            if (solidContact(this.arena.solids, x, y, def.radius))
                continue;
            if (heroes.some(u => Math.hypot(u.x - x, u.y - y) < def.radius + this.cfg.leaderRadius + 24))
                continue;
            if (this.enemies.list.some(m => !m.dead && Math.hypot(m.x - x, m.y - y) < def.radius + ENEMY_DEFS[m.defId].radius + 2))
                continue;
            return this.enemies.spawn(type, x, y);
        }
        return null;
    }
    pickDef() {
        const eligible = Object.values(ENEMY_DEFS).filter(def => this.time >= def.unlockTime && Number.isFinite(def.spawnWeight) && def.spawnWeight > 0);
        if (!eligible.length) return null;
        const totalWeight = eligible.reduce((total, def) => total + def.spawnWeight, 0);
        let roll = this.rng.next() * totalWeight;
        for (const def of eligible) {
            roll -= def.spawnWeight;
            if (roll <= 0) return def.id;
        }
        return eligible[eligible.length - 1].id;
    }
};
var PRESET_DEFAULTS = {
    leaderRadius: 7, unitRadius: 6, dashDuration: .4, dashCooldown: 3, dashSpeedMult: 2.3, brakeSpeedMult: .45, bounceMinAngleDeg: 45, bounceSpeedMult: 1.25, splitFirstDetachableIndex: 2, splitLinkHitRadius: 3, lazyBaseRadius: 12, lazyPerUnitRadius: .5, trailResampleStep: 2, spiralGrowth: .3, spiralDecay: 5.8
};
var makePreset = (e, t, n, r, i = !1) => ({
    id: e, name: t, note: n, recommended: i, values: { ...PRESET_DEFAULTS, ...r }
});
var GOLDEN_RATIO = 1.618034;
var roundTo = (e, t) => Math.round(e / t) * t;
var makeGoldenPreset = (e, t, n, r, i, a, o, s = {}, c = !1) => {
    let l = r / i;
    return makePreset(e, t, n, {
        leaderSpeed: r, speedAcceleration: roundTo(l, 5), speedDeceleration: Math.min(400, roundTo(l * GOLDEN_RATIO * GOLDEN_RATIO, 5)), speedResponseTime: Math.min(.6, Math.max(.06, roundTo(i / (GOLDEN_RATIO * GOLDEN_RATIO * GOLDEN_RATIO), .02))), turnSpeedLoss: roundTo(a, .01), turnRateDeg: roundTo(r / o * 180 / Math.PI, 5), minTurnRadiusBase: Math.max(2, roundTo(o * (1 - a), .5)), minTurnRadiusPerUnit: 0, spiralGrowth: 0, veloFlowBonus: Math.round(r / (GOLDEN_RATIO * GOLDEN_RATIO * GOLDEN_RATIO)), veloMinSpeed: Math.round(r * (1 - a)), unitSpacing: 19.5, ...s
    }, c);
};
function goldenPresets() {
    let e = 1 / (GOLDEN_RATIO * GOLDEN_RATIO), t = 1 / GOLDEN_RATIO, n = 1 - 1 / (GOLDEN_RATIO * GOLDEN_RATIO * GOLDEN_RATIO);
    return [
        makeGoldenPreset(`phi`, `Φ · Золотий (ідеал)`, `Гладкий руль і читабельний маневр: 90° → ~69% швидкості, 180° → 38%. Розгін до cruise за 0.9 с, гальмо в φ² сильніше.`, 63, .9, t, 8, {}, !0), makeGoldenPreset(`phi-foot`, `Φ1 · Піхота`, `Повільна колона, дуже читабельні повороти, легкий розгін.`, 48, .8, e, 6), makeGoldenPreset(`phi-bike`, `Φ2 · Велосипед`, `Помірний штраф на повороті, S-дуги розганяють. Плавно.`, 56, .85, .5, 7), makeGoldenPreset(`phi-moto`, `Φ3 · Мото`, `Швидше за золотий, ширші дуги, штраф як у золотого.`, 70, .8, t, 9), makeGoldenPreset(`phi-car`, `Φ4 · Спорткар`, `Швидко і різко: сильний штраф на крутих, тугий мін. радіус.`, 78, .75, .66, 11), makeGoldenPreset(`phi-cessna`, `Φ5 · Кукурузник`, `Широкі дуги, швидкість майже не втрачається, розгін ліниво (1.1 с).`, 63, 1.1, e, 14), makeGoldenPreset(`phi-glider`, `Φ6 · Планер`, `Дуже плавний і прощаючий: величезні дуги, мало втрат, повільний розгін.`, 56, 1.4, .3, 18), makeGoldenPreset(`phi-jet`, `Φ7 · Винищувач`, `Дуже швидкий і чуйний: різкий розгін, дуги середні, штраф помірний.`, 90, .6, .5, 12), makeGoldenPreset(`phi-tank`, `Φ8 · Танк`, `Повільний, але розвертається на місці: найтугіші розвороти, великий штраф швидкості.`, 42, .6, n, 5), makeGoldenPreset(`phi-skate`, `Φ9 · Ковзаняр`, `Слалом: довгий розгін, бонус танцівниці помітний, легкі дуги.`, 66, 1, .44, 9.5, { veloFlowBonus: 22 })
    ];
}
var movementPresets = [
    ...goldenPresets(), makePreset(`v13`, `RC16 · Вальс (точний стрій)`, `Швидкий вихід з віражу, гальмування тільки за поточним кутом.`, {
        leaderSpeed: 63, turnRateDeg: 440, unitSpacing: 19.5, minTurnRadiusBase: 3.4, minTurnRadiusPerUnit: 0, spiralGrowth: 0, turnSpeedLoss: .8, speedAcceleration: 220, speedDeceleration: 350, speedResponseTime: .12, veloMinSpeed: 12, veloFlowBonus: 22
    }), makePreset(`natural`, `RC16 · Вальс (натуральний стрій)`, `Швидкий вихід з віражу + живий стрій: індивідуальні плавні відхилення в межах вузької смуги, без лагу, Y-сортування. Відкус з 3-го кота.`, {
        leaderSpeed: 63, turnRateDeg: 440, unitSpacing: 20.5, minTurnRadiusBase: 3.4, minTurnRadiusPerUnit: 0, spiralGrowth: 0, turnSpeedLoss: .8, speedAcceleration: 220, speedDeceleration: 350, speedResponseTime: .12, veloMinSpeed: 12, veloFlowBonus: 22, naturalMode: 1, naturalSway: 2.2, naturalBob: .6
    }), makePreset(`velo`, `Велосипед (V12)`, `Енергія 63→85 S-дугами, контр-руль, рикошет 75°, хвіст по точному сліду. Фізика з прототипу.`, {
        leaderSpeed: 63, turnRateDeg: 220, unitSpacing: 19.5, minTurnRadiusBase: 8, minTurnRadiusPerUnit: 0, spiralGrowth: 0, turnSpeedLoss: .6, speedAcceleration: 80, speedDeceleration: 150, speedResponseTime: .24
    }), makePreset(`agile`, `Юркий`, `Бодрий, хвіст гладкий, верьовка гасить сіпання вдвічі. З нього й починай.`, {
        leaderSpeed: 75, turnRateDeg: 430, unitSpacing: 12, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 10, minTurnRadiusPerUnit: .2
    }), makePreset(`fast`, `Швидкісний`, `Найшвидший і найплавніший хвіст, драйв.`, {
        leaderSpeed: 90, turnRateDeg: 430, unitSpacing: 14, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 12, minTurnRadiusPerUnit: .2
    }), makePreset(`classic`, `Класика`, `Швидкість як зараз, але з помітною верьовкою.`, {
        leaderSpeed: 63, turnRateDeg: 365, unitSpacing: 14, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 10, minTurnRadiusPerUnit: .3
    }), makePreset(`wide`, `Широкий стрій`, `Між котами проміжки, кожного видно, розворот ширший.`, {
        leaderSpeed: 63, turnRateDeg: 305, unitSpacing: 16, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 12, minTurnRadiusPerUnit: .3
    }), makePreset(`heavy`, `Важкий`, `Повільний, в'язкий загін, кінець хвоста сильно захльостує.`, {
        leaderSpeed: 55, turnRateDeg: 265, unitSpacing: 16, lazyMaxTurnFraction: 1, lazySmoothing: 22, minTurnRadiusBase: 12, minTurnRadiusPerUnit: .3
    }), makePreset(`dense`, `Щільний`, `Найближчий до теперішнього, верьовка помірна.`, {
        leaderSpeed: 63, turnRateDeg: 455, unitSpacing: 12, lazyMaxTurnFraction: .8, lazySmoothing: 22, minTurnRadiusBase: 8, minTurnRadiusPerUnit: .2
    })
];
var getPreset = e => movementPresets.find(t => t.id === e);
var MOVEMENT_SAVE_KEY = `shadow.alpha.rc15.squad.` + alphaProfile;
function loadMovementSettings() {
    const config = { ...DEFAULT_SQUAD_CONFIG, ...getPreset('natural')?.values };
    try {
        const current = localStorage.getItem(MOVEMENT_SAVE_KEY);
        const previous = localStorage.getItem(`shadow.alpha.rc13.squad.` + alphaProfile) ?? localStorage.getItem(`shadow.alpha.rc12.squad.` + alphaProfile) ?? localStorage.getItem(`shadow.alpha.rc11.squad.` + alphaProfile);
        const raw = current ?? previous ?? localStorage.getItem(`shadow.alpha.rc9.squad.` + alphaProfile) ?? localStorage.getItem(`shadow.alpha.rc7.squad.` + alphaProfile);
        if (raw) {
            const stored = JSON.parse(raw);
            if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
                if (!current && !previous && stored.splitThrowDistance === 30) stored.splitThrowDistance = 60;
                if (!current && !previous && [17.5, 18.5].includes(stored.unitSpacing)) stored.unitSpacing += 2;
                if (!current) {
                    if (stored.veloFlowBonus === 17) stored.veloFlowBonus = 22;
                    if (stored.warriorWaveLength === 26) stored.warriorWaveLength = 58;
                    if (stored.warriorWaveRange === 66) stored.warriorWaveRange = 90;
                    if (stored.warriorWaveWidth === 10) stored.warriorWaveWidth = 16;
                }
                const defaults = { ...config };
                const internalBounds = {
                    leaderMaxHp: [1, 10000], veloMinSpeed: [0, 300],
                    rejoinPad: [0, 20], warriorWaveKnockback: [0, 1000]
                };
                for (const key of Object.keys(defaults)) {
                    if (!Number.isFinite(stored[key]))
                        continue;
                    const control = movementControls.find(item => item.key === key);
                    const bounds = control ? [control.min, control.max] : internalBounds[key];
                    if (bounds) {
                        defaults[key] = clamp(stored[key], bounds[0], bounds[1]);
                    }
                }
                Object.assign(config, defaults);
            }
        }
    }
    catch {
        // Storage unavailable or malformed: preserve the default natural preset.
    }
    if ([1.6, 3, 3.2, 3.8, 5.5].includes(config.naturalSway))
        config.naturalSway = 2.2;
    config.naturalMode = config.naturalMode >= .5 ? 1 : 0;
    config.splitFirstDetachableIndex = 2;
    if (config.veloGuardShare === .15)
        config.veloGuardShare = 0;
    return config;
}
var SANDBOX_BORDER = 64;
function createSandboxArena() {
    let e = 1400;
    return {
        width: e, height: 800, solids: [
            {
                kind: `rect`, x: -64, y: -64, w: 1528, h: SANDBOX_BORDER
            },
            {
                kind: `rect`, x: -64, y: 800, w: 1528, h: SANDBOX_BORDER
            },
            {
                kind: `rect`, x: -64, y: 0, w: SANDBOX_BORDER, h: 800
            },
            {
                kind: `rect`, x: e, y: 0, w: SANDBOX_BORDER, h: 800
            },
            {
                kind: `circle`, x: 360, y: 220, r: 26
            },
            {
                kind: `circle`, x: 520, y: 560, r: 34
            },
            {
                kind: `circle`, x: 900, y: 180, r: 30
            },
            {
                kind: `circle`, x: 1100, y: 600, r: 40
            },
            {
                kind: `rect`, x: 640, y: 300, w: 24, h: 120
            },
            {
                kind: `rect`, x: 760, y: 300, w: 24, h: 120
            },
            {
                kind: `rect`, x: 640, y: 290, w: 144, h: 18
            },
            {
                kind: `rect`, x: 220, y: 460, w: 120, h: 20
            },
            {
                kind: `rect`, x: 1e3, y: 380, w: 20, h: 140
            }
        ], spawn: { x: 220, y: 400, heading: 0 }
    };
}
module.exports={Pn:Squad,Fn:Simulation,en:DEFAULT_SQUAD_CONFIG,Sn:EventBus,ye:SeededRandom,Vt:solidContact,mn:createCastleArena,yr:createSandboxArena,Xn:loadMovementSettings,bt:ENEMY_DEFS,oe:FIXED_DT,Xe:HERO_CLASSES,xt:spawnConfig,vt:FixedStepper};