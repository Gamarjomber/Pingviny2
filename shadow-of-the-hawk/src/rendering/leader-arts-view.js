// Малювання лідерських здібностей (F): стіна паладина, купол жриці, приціл мушкетерки,
// злива стріл мисливця, хвилі скальда, удари самурая. Арт — наявні VFX; де нема — проста графіка.
// Сигнальна стріла: кадри 1–6 (зліт до спалаху, фаза 0.5) стискаються у фазу flare, салют — ще 0.5 с.
var SIGNAL_FLARE_BURST_PHASE = .5, SIGNAL_FLARE_TAIL = .5;
// Купол жерця light_dome: 1–3 виростає (до .1875), 4–12 «дихає» в циклі (до .75), 13–16 лопається.
var LIGHT_DOME_GROW = .1875, LIGHT_DOME_HOLD = .75;
function drawLeaderArts(g, warrior, pool, fxArt = pool) {
    if (!warrior) return;
    const h = warrior.squad.leader, arts = warrior.arts, now = pool?.scene.time.now ?? 0;
    // Паладин: магічна стіна-півмісяць перед собою, поки діє щит.
    if (warrior.abilityTimeLeft > 0 && (h.classId || 'knight') === 'knight' && !h.dead) drawPaladinWall(g, warrior, h, now, pool, fxArt);
    if (!arts) return;
    const a = arts.cur;
    // Воїн: удари «Екскалібур» — світлий клинок падає зверху й лишає на землі сяючий слід.
    for (const s of arts.slams) if (!drawExcalibur(s, fxArt)) drawSlam(g, s);
    // Поки діє «Екскалібур» — золоте кільце й іскри світла довкола воїна.
    if (a?.cls === 'warrior' && !h.dead) {
        const fade = clamp(a.left / .3, 0, 1) * clamp(a.age / .5, 0, 1);
        stampVfxScaled(fxArt, 'hawk_excal_aura', h.x, vfxGroundY(h.y), 0, vfxHeroScale(), .9 * fade, vfxLoopPhase('hawk_excal_aura', now));
    }
    if (a?.cls === 'priest') {
        const fade = a.burst ? clamp(a.left / .35, 0, 1) : 1, warn = a.tick >= LEADER_ARTS.priest.ticks ? .5 + .5 * Math.sin(now / 60) : 0;
        // Купол світла: основа під ногами, ширина = діаметр зони; лопається разом зі сплеском.
        const domeMs = VFX_CLIPS.light_dome?.ms ?? 1328, grow = LIGHT_DOME_GROW * domeMs / 1000;
        const phase = a.burst ? LIGHT_DOME_HOLD + (1 - LIGHT_DOME_HOLD) * clamp(1 - a.left / .35, 0, .999)
            : a.age < grow ? LIGHT_DOME_GROW * a.age / grow
            : LIGHT_DOME_GROW + (LIGHT_DOME_HOLD - LIGHT_DOME_GROW) * (((a.age - grow) * 1000 / (domeMs * (LIGHT_DOME_HOLD - LIGHT_DOME_GROW))) % 1);
        const dome = VFX_LAYOUT.light_dome;
        if (!dome || !stampVfxScaled(fxArt, 'light_dome', h.x, vfxGroundY(h.y), 0, a.r * 2 / dome.w, .85, phase)) {
            if (!pool?.stamp('aegis', h.x, h.y - 2, 0, a.r * 2.1, a.r * 2.2, .5 * fade, .45))
                g.fillStyle(0xfff0b0, .12 * fade).fillCircle(h.x, h.y, a.r);
            g.lineStyle(2, 0xffe08a, (.55 + .35 * warn) * fade).strokeCircle(h.x, h.y, a.r);
            g.lineStyle(1, 0xffffff, .25 * fade).strokeCircle(h.x, h.y, a.r * .72);
        } else if (warn) g.lineStyle(1.5, 0xffe08a, .35 * warn).strokeEllipse(h.x, vfxGroundY(h.y), a.r * 2, a.r * 2 * dome.h / dome.w * .35);
    }
    if (a?.cls === 'gunner' && !a.fired) {
        const k = clamp(a.age / LEADER_ARTS.gunner.charge, 0, 1), att = HERO_CLASSES.gunner.attack;
        const len = att.range * formationStats(warrior.squad, h).range * LEADER_ARTS.gunner.range, nx = Math.cos(a.aim ?? h.heading), ny = Math.sin(a.aim ?? h.heading);
        g.lineStyle(1 + 2 * k, 0xff5a4a, .2 + .5 * k).lineBetween(h.x + nx * 10, h.y + ny * 10, h.x + nx * len, h.y + ny * len);
        const ex = h.x + nx * len, ey = h.y + ny * len, rr = 6 + 6 * (1 - k);
        g.lineStyle(1.5, 0xff5a4a, .5 + .4 * k).strokeCircle(ex, ey, rr).lineBetween(ex - rr - 3, ey, ex + rr + 3, ey).lineBetween(ex, ey - rr - 3, ex, ey + rr + 3);
        g.lineStyle(2, 0xffd27a, .8).beginPath(); g.arc(h.x, h.y, 14, -Math.PI / 2, -Math.PI / 2 + TAU * k, false); g.strokePath();
    }
    const flare = LEADER_ARTS.archer.flare;
    if (a?.cls === 'archer' && a.age < flare + SIGNAL_FLARE_TAIL && a.flareX !== undefined) {
        const phase = a.age < flare ? SIGNAL_FLARE_BURST_PHASE * a.age / flare : SIGNAL_FLARE_BURST_PHASE + (1 - SIGNAL_FLARE_BURST_PHASE) * (a.age - flare) / SIGNAL_FLARE_TAIL;
        const drawn = stampVfxScaled(fxArt, 'signal_flare', a.flareX, a.flareY - 4, 0, .7 * vfxHeroScale(), 1, Math.min(.999, phase));
        if (!drawn && a.age < flare + .25) {
            const k = clamp(a.age / flare, 0, 1), y = a.flareY - 12 - 110 * k;
            g.lineStyle(2, 0xffe28a, .9 * (1 - k * .5)).lineBetween(a.flareX, y + 14, a.flareX, y);
            g.fillStyle(0xffb347, .9).fillCircle(a.flareX, y, 2.5 + 2 * k);
        }
    }
    for (const f of arts.flights) {
        const k = clamp(f.t / f.dur, 0, 1), x = f.sx + (f.tx - f.sx) * k, y = f.sy + (f.ty - f.sy) * k - Math.sin(Math.PI * k) * 24;
        const ang = Math.atan2(f.ty - f.sy + Math.cos(Math.PI * k) * -24 * Math.PI, f.tx - f.sx);
        // М'яке золоте світіння навколо стріли.
        g.fillStyle(0xffd27a, .18).fillCircle(x, y, 9); g.fillStyle(0xfff0c0, .28).fillCircle(x, y, 4.5);
        g.lineStyle(5, 0xffd27a, .16).lineBetween(x - Math.cos(ang) * 16, y - Math.sin(ang) * 16, x, y);
        if (!pool?.stamp('arrow', x, y, ang, 36, 11, .97, VFX_CLIPS.arrow?.peak ?? .5))
            g.lineStyle(3, 0xd8bc79, .95).lineBetween(x - Math.cos(ang) * 14, y - Math.sin(ang) * 14, x, y);
        g.lineStyle(.6, 0xffe28a, .2 + .35 * k).strokeCircle(f.tx, f.ty, f.r * (1.25 - .25 * k));
    }
    // Стріли, що встромились у землю: світяться stuck секунд, останні fade секунд згасають.
    for (const s of arts.stuck) {
        const al = clamp(s.life / LEADER_ARTS.archer.fade, 0, 1), pulse = .75 + .25 * Math.sin((s.max - s.life) * 9), tilt = s.angle > -Math.PI / 2 && s.angle < Math.PI / 2 ? .9 : Math.PI - .9;
        const bx = s.x - Math.cos(tilt) * 9, by = s.y - 11;
        if (!pool?.stamp('arrow', (s.x + bx) / 2, (s.y + by) / 2, Math.atan2(s.y - by, s.x - bx), 22, 8, .95 * al, VFX_CLIPS.arrow?.peak ?? .5))
            g.lineStyle(2, 0xd8bc79, al).lineBetween(bx, by, s.x, s.y);
        g.fillStyle(0x2a2018, .35 * al).fillEllipse(s.x, s.y + 1, 7, 3);
        g.fillStyle(0xffd27a, .16 * al * pulse).fillCircle((s.x + bx) / 2, (s.y + by) / 2, 9);
        g.fillStyle(0xfff0c0, .22 * al * pulse).fillEllipse(s.x, s.y, 10, 4);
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
    // Хвилі скальда: м'яке світіння (кілька кілець різної товщини), плавно гасне до краю.
    for (const w of arts.waves) {
        const k = w.r / LEADER_ARTS.bard.range, al = .7 * Math.pow(1 - k, 1.4) * clamp(w.t / .12, 0, 1);
        for (const [width, alpha, dr] of [[10, .10, -5], [6, .18, -2], [3, .45, 0], [1, .7, 1]])
            g.lineStyle(width, dr === 1 ? 0xffffff : 0xffa7b9, al * alpha / .45).strokeCircle(w.x, w.y, Math.max(1, w.r + dr));
    }
}
// Півмісяць: зовнішня дуга більшого радіуса, внутрішня — зсунута до лідера, тож краї сходяться в ріжки.
// F паладина (knight): світлий бар'єр-серп priest_barrier (той самий, що в жерця) перед собою, опуклістю за напрямком;
// без текстури — процедурна стіна. (Раніше — plasma_barrier; замінено на прохання власника.)
function drawPaladinWall(g, warrior, h, now, pool, fxArt = pool) {
    const q = warrior.squad, half = clamp(q.frontGuardHalfArc || q.cfg.warriorShieldHalfArcDeg * Math.PI / 180, .4, Math.PI * .9);
    const dir = h.heading, R = 24, cx = h.x + Math.cos(dir) * 2, cy = h.y + Math.sin(dir) * 2 - 3;
    const left = warrior.abilityTimeLeft, fade = clamp(left / .4, 0, 1) * clamp((q.cfg.warriorAbilityDuration - left + .05) / .25, 0, 1);
    const arc = VFX_LAYOUT.priest_barrier, chord = 2 * R * Math.sin(Math.min(half, Math.PI / 2));
    if (arc && stampVfxScaled(fxArt, 'priest_barrier', cx + Math.cos(dir) * R * 1.15, cy + Math.sin(dir) * R * .9, dir, Math.max(chord * 1.25, 34) / arc.h, .95 * fade)) return;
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

// Клинок-«Екскалібур»: перші 20% часу — падає згори (смуга світла над лінією), далі — сяючий розріз на землі.
// «Екскалібур» з pixelfx: hawk_excalibur — клинок уздовж лінії удару (руків'я біля воїна, 140 px до вістря),
// падає згори EXCALIBUR_FALL с (підйом по екрану, а не в кадрі), далі hawk_excal_scar — розлом світла на землі.
// false — текстур нема, тоді стара графіка drawSlam.
var EXCALIBUR_BLADE_PX = 140;
function drawExcalibur(s, pool) {
    if (!VFX_LAYOUT.hawk_excalibur || !VFX_LAYOUT.hawk_excal_scar || !pool) return false;
    const t = s.max - s.life, scale = Math.max(.25, s.len / EXCALIBUR_BLADE_PX), left = Math.cos(s.angle) < 0;
    const bladeMs = (VFX_CLIPS.hawk_excalibur?.ms ?? 760) / 1000, scarMs = (VFX_CLIPS.hawk_excal_scar?.ms ?? 890) / 1000;
    if (t >= EXCALIBUR_FALL) {
        const ph = (t - EXCALIBUR_FALL) / scarMs;
        if (ph < 1) stampVfxScaled(pool, 'hawk_excal_scar', s.x, s.y, s.angle, scale, 1, Math.min(.999, ph), left);
    }
    const ph = t / bladeMs;
    if (ph >= 1) return true;
    const k = clamp(t / EXCALIBUR_FALL, 0, 1), lift = 40 * vfxHeroScale() * (1 - k) * (1 - k);
    // відбиток падіння: тьмяна копія трохи вище
    if (k < 1) stampVfxScaled(pool, 'hawk_excalibur', s.x, s.y - lift - 9 * vfxHeroScale() * (1 - k), s.angle, scale, .35, Math.min(.999, ph), left);
    stampVfxScaled(pool, 'hawk_excalibur', s.x, s.y - lift, s.angle, scale, 1, Math.min(.999, ph), left);
    return true;
}
function drawSlam(g, s) {
    const p = 1 - s.life / s.max, nx = Math.cos(s.angle), ny = Math.sin(s.angle);
    const rect = (len, w, lift, color, alpha) => {
        const px = -ny * w / 2, py = nx * w / 2, x0 = s.x, y0 = s.y - lift, x1 = s.x + nx * len, y1 = s.y + ny * len - lift;
        g.fillStyle(color, alpha).fillPoints([{x:x0 + px, y:y0 + py}, {x:x1 + px, y:y1 + py}, {x:x1 - px, y:y1 - py}, {x:x0 - px, y:y0 - py}], true);
    };
    if (p < .2) {
        const k = p / .2, lift = 46 * (1 - k) * (1 - k);
        rect(s.len, s.w * 1.7, lift, 0xffd27a, .22 + .2 * k);
        rect(s.len, s.w * .7, lift, 0xfff4cf, .55 + .35 * k);
        rect(s.len, s.w * .22, lift, 0xffffff, .95);
        return;
    }
    const k = (p - .2) / .8, fade = 1 - k;
    rect(s.len, s.w * (1.5 + .6 * k), 0, 0xffc45a, .28 * fade);
    rect(s.len, s.w * .55 * (1 - .5 * k), 0, 0xfff0c0, .75 * fade);
    rect(s.len, Math.max(1, s.w * .14 * (1 - k)), 0, 0xffffff, .95 * fade);
}
