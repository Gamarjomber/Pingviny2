// Малювання лідерських здібностей (F): стіна паладина, купол жриці, приціл мушкетерки,
// злива стріл мисливця, хвилі скальда, удари самурая. Арт — наявні VFX; де нема — проста графіка.
function drawLeaderArts(g, warrior, pool) {
    if (!warrior) return;
    const h = warrior.squad.leader, arts = warrior.arts, now = pool?.scene.time.now ?? 0;
    // Паладин: магічна стіна-півмісяць перед собою, поки діє щит.
    if (warrior.abilityTimeLeft > 0 && (h.classId || 'knight') === 'knight' && !h.dead) drawPaladinWall(g, warrior, h, now, pool);
    if (!arts) return;
    const a = arts.cur;
    if (a?.cls === 'warrior') {
        const r = warrior.slashRange(h) * LEADER_ARTS.warrior.range, pulse = .5 + .5 * Math.sin(now / 160);
        g.lineStyle(2, 0xe04a3a, .25 + .2 * pulse).strokeCircle(h.x, h.y, r);
        g.fillStyle(0xe04a3a, .05 + .04 * pulse).fillCircle(h.x, h.y, r);
    }
    if (a?.cls === 'priest') {
        const fade = a.burst ? clamp(a.left / .35, 0, 1) : 1, warn = a.tick >= LEADER_ARTS.priest.ticks ? .5 + .5 * Math.sin(now / 60) : 0;
        if (!pool?.stamp('aegis', h.x, h.y - 2, 0, a.r * 2.1, a.r * 2.2, .5 * fade, .45))
            g.fillStyle(0xfff0b0, .12 * fade).fillCircle(h.x, h.y, a.r);
        g.lineStyle(2, 0xffe08a, (.55 + .35 * warn) * fade).strokeCircle(h.x, h.y, a.r);
        g.lineStyle(1, 0xffffff, .25 * fade).strokeCircle(h.x, h.y, a.r * .72);
    }
    if (a?.cls === 'gunner' && !a.fired) {
        const k = clamp(a.age / LEADER_ARTS.gunner.charge, 0, 1), att = HERO_CLASSES.gunner.attack;
        const len = att.range * formationStats(warrior.squad, h).range * LEADER_ARTS.gunner.range, nx = Math.cos(h.heading), ny = Math.sin(h.heading);
        g.lineStyle(1 + 2 * k, 0xff5a4a, .2 + .5 * k).lineBetween(h.x + nx * 10, h.y + ny * 10, h.x + nx * len, h.y + ny * len);
        const ex = h.x + nx * len, ey = h.y + ny * len, rr = 6 + 6 * (1 - k);
        g.lineStyle(1.5, 0xff5a4a, .5 + .4 * k).strokeCircle(ex, ey, rr).lineBetween(ex - rr - 3, ey, ex + rr + 3, ey).lineBetween(ex, ey - rr - 3, ex, ey + rr + 3);
        g.lineStyle(2, 0xffd27a, .8).beginPath(); g.arc(h.x, h.y, 14, -Math.PI / 2, -Math.PI / 2 + TAU * k, false); g.strokePath();
    }
    if (a?.cls === 'archer' && a.age < LEADER_ARTS.archer.flare + .25) {
        // Сигнальна стріла вгору.
        const k = clamp(a.age / LEADER_ARTS.archer.flare, 0, 1), y = h.y - 12 - 110 * k;
        g.lineStyle(2, 0xffe28a, .9 * (1 - k * .5)).lineBetween(h.x, y + 14, h.x, y);
        g.fillStyle(0xffb347, .9).fillCircle(h.x, y, 2.5 + 2 * k);
    }
    for (const f of arts.flights) {
        const k = clamp(f.t / f.dur, 0, 1), x = f.sx + (f.tx - f.sx) * k, y = f.sy + (f.ty - f.sy) * k - Math.sin(Math.PI * k) * 24;
        const ang = Math.atan2(f.ty - f.sy + Math.cos(Math.PI * k) * -24 * Math.PI, f.tx - f.sx);
        if (!pool?.stamp('arrow', x, y, ang, 22, 7, .95, VFX_CLIPS.arrow?.peak ?? .5))
            g.lineStyle(2, 0xd8bc79, .95).lineBetween(x - Math.cos(ang) * 8, y - Math.sin(ang) * 8, x, y);
        g.lineStyle(1, 0xffe28a, .25 + .5 * k).strokeCircle(f.tx, f.ty, f.r * (1.3 - .3 * k));
    }
    if (a?.cls === 'swordsman') {
        const k = clamp(a.left / LEADER_ARTS.swordsman.time, 0, 1);
        g.lineStyle(2, 0xd23a3a, .8).beginPath(); g.arc(h.x, h.y, 16, -Math.PI / 2, -Math.PI / 2 + TAU * k, false); g.strokePath();
        for (const e of a.targets) if (!e.dead) g.lineStyle(1.5, 0xff3030, .7).strokeEllipse(e.x, e.y + ENEMY_DEFS[e.defId].radius * .6, ENEMY_DEFS[e.defId].radius * 2.4, ENEMY_DEFS[e.defId].radius);
    }
    for (const s of arts.strikes) {
        const p = 1 - s.life / s.max, size = 54 * s.size * vfxHeroScale();
        if (!pool?.stamp('samurai_arc', s.x, s.y - 4, s.angle, size, size * .75, 1 - p * .6, Math.min(.999, p)))
            g.lineStyle(3, 0xffffff, 1 - p).lineBetween(s.x - 16, s.y - 10, s.x + 16, s.y + 10);
    }
    for (const w of arts.waves) {
        const k = w.r / LEADER_ARTS.bard.range, al = .75 * (1 - k);
        g.lineStyle(3, 0xffa7b9, al).strokeCircle(w.x, w.y, w.r);
        g.lineStyle(1, 0xffffff, al * .6).strokeCircle(w.x, w.y, Math.max(1, w.r - 4));
    }
}
// Півмісяць: зовнішня дуга більшого радіуса, внутрішня — зсунута до лідера, тож краї сходяться в ріжки.
function drawPaladinWall(g, warrior, h, now, pool) {
    const q = warrior.squad, half = clamp(q.frontGuardHalfArc || q.cfg.warriorShieldHalfArcDeg * Math.PI / 180, .4, Math.PI * .9);
    const dir = h.heading, R = 24, cx = h.x + Math.cos(dir) * 2, cy = h.y + Math.sin(dir) * 2 - 3;
    const left = warrior.abilityTimeLeft, fade = clamp(left / .4, 0, 1) * clamp((q.cfg.warriorAbilityDuration - left + .05) / .25, 0, 1);
    const pulse = .5 + .5 * Math.sin(now / 140), n = 18, outer = [], inner = [];
    for (let i = 0; i <= n; i++) {
        const t = dir - half + 2 * half * i / n, bulge = Math.sin(Math.PI * i / n);
        outer.push({x:cx + Math.cos(t) * (R + 5 * bulge), y:cy + Math.sin(t) * (R + 5 * bulge) * .8});
        inner.push({x:cx + Math.cos(t) * (R - 3 * bulge), y:cy + Math.sin(t) * (R - 3 * bulge) * .8});
    }
    g.fillStyle(0x8fd0ff, (.22 + .1 * pulse) * fade).beginPath(); g.moveTo(outer[0].x, outer[0].y);
    for (const p of outer.slice(1)) g.lineTo(p.x, p.y);
    for (const p of inner.slice().reverse()) g.lineTo(p.x, p.y);
    g.closePath(); g.fillPath();
    g.lineStyle(2, 0xd8f0ff, (.55 + .3 * pulse) * fade).beginPath(); g.moveTo(outer[0].x, outer[0].y); for (const p of outer.slice(1)) g.lineTo(p.x, p.y); g.strokePath();
    g.lineStyle(1, 0xffe6a0, .6 * fade).beginPath(); g.moveTo(inner[0].x, inner[0].y); for (const p of inner.slice(1)) g.lineTo(p.x, p.y); g.strokePath();
    // Руни-іскри, що повзуть по дузі.
    for (let k = 0; k < 4; k++) {
        const i = Math.floor(((now / 90) + k * n / 4) % n), p = outer[i], qn = inner[i];
        g.fillStyle(0xffffff, .8 * fade).fillCircle((p.x + qn.x) / 2, (p.y + qn.y) / 2, 1.3);
    }
    pool?.stamp('barrier', cx + Math.cos(dir) * R * .8, cy + Math.sin(dir) * R * .6, 0, 18, 20, .25 * fade * (.6 + .4 * pulse), (now / 2400) % 1);
}
