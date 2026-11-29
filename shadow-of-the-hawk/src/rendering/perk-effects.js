// Малювання бафів поверх поля: наземний вогонь, стилі АА й автокасти мага (gameplay/mage-perks.js).
// Арт — наявні текстури (field_fire); решта — проста графіка, поки нема окремих спрайтів.
function drawPerkEffects(g, perks, fieldsArt) {
    if (!perks) return;
    const clock = fieldsArt?.scene.time.now ?? 0;
    for (const f of perks.grounds) {
        const fade = Math.min(1, f.life / Math.min(.4, f.max));
        if (!fieldsArt?.stamp('field_fire', f.x, vfxGroundY(f.y), 0, f.r * 2.15, f.r * 1.35, .85 * fade, .19 + ((clock / 2000) % 1) * .17))
            g.fillStyle(0xff6a2a, .22 * fade).fillCircle(f.x, f.y, f.r);
    }
    if (perks.mage) drawMagePerks(g, perks.mage, clock, fieldsArt);
    if (perks.knight) drawKnightPerks(g, perks.knight, perks.combat.projectiles, clock);
}
// Паладин: молот у польоті, відкинутий ворог, аура захисту, ударні хвилі.
function drawKnightPerks(g, k, projectiles, clock) {
    for (const p of projectiles) {
        if (p.visual !== 'hammer' || p.dead) continue;
        // Молот обертається: руків'я + головка.
        const a = clock / 70, c = Math.cos(a), s = Math.sin(a), x = p.x, y = p.y - 6;
        g.lineStyle(2, 0x7a5a3a, 1).lineBetween(x - c * 6, y - s * 6, x + c * 4, y + s * 4);
        g.fillStyle(0xd8d0c0, 1).fillCircle(x + c * 5, y + s * 5, 3.4);
        g.fillStyle(0xfff2c0, .35).fillCircle(x, y, 8);
    }
    for (const s of k.smashes) {
        // Слід відкинутого ворога.
        for (let i = 1; i < s.trail.length; i++) { const a = s.trail[i - 1], b = s.trail[i], f = i / s.trail.length; g.lineStyle(4 * f, 0xffffff, .35 * f).lineBetween(a.x, a.y - 4, b.x, b.y - 4); }
    }
    for (const a of k.auras) {
        // Аура захисту: золоте кільце, що розходиться, і легка заливка.
        const fade = Math.min(1, a.left / .4), pulse = .85 + .15 * Math.sin(clock / 120);
        g.fillStyle(0xffe6a0, .07 * fade).fillCircle(a.x, a.y, a.r);
        g.lineStyle(3, 0xffd27a, .75 * fade * pulse).strokeCircle(a.x, a.y, a.r);
        g.lineStyle(1.5, 0xffffff, .5 * fade).strokeCircle(a.x, a.y, a.r * .97);
    }
    for (const w of k.waves) {
        const f = w.life / w.max;
        g.lineStyle(3, w.color, .8 * f).strokeCircle(w.x, w.y, w.r * (1.1 - .4 * f));
        g.fillStyle(w.color, .18 * f).fillCircle(w.x, w.y, w.r * (1 - .5 * f));
    }
}
function drawMagePerks(g, m, clock, art) {
    const flick = t => .75 + .25 * Math.sin(clock / 60 + t);
    // Стовп вогню: коло під ворогом, що стискається до удару.
    for (const p of m.pillars) {
        const k = clamp(1 - p.left / p.max, 0, 1), r = MAGE_FIRE.pillar.radius * (1.5 - .5 * k);
        g.lineStyle(1.5, 0xffa046, .4 + .5 * k).strokeCircle(p.x, p.y, r);
        g.fillStyle(0xff7a2a, .12 + .2 * k).fillCircle(p.x, p.y, r);
    }
    for (const b of m.blasts) {
        const k = b.life / b.max;
        if (b.kind === 'pillar') {
            // Стовп: висока колона полум'я з землі.
            const h = 34 * (1 - (1 - k) * (1 - k));
            g.fillStyle(0xff5a1a, .55 * k).fillRect(b.x - b.r * .5, b.y - h, b.r, h);
            g.fillStyle(0xffd27a, .8 * k).fillRect(b.x - b.r * .22, b.y - h, b.r * .44, h);
            g.fillStyle(0xff8a3a, .35 * k).fillEllipse(b.x, b.y, b.r * 2.2, b.r);
        } else if (b.kind === 'jump') {
            g.lineStyle(2, 0xffb04a, .8 * k).lineBetween(b.x, b.y - 6, b.tx, b.ty - 6);
        } else if (b.kind === 'charm') {
            g.fillStyle(0xffd27a, .8 * k).fillCircle(b.x, b.y - 8, b.r * (1.6 - k * .6));
        } else {
            // Вибухи: сфера, щит, метеор, кільце запалу, фенікс.
            const color = b.kind === 'phoenix' ? 0xffe08a : 0xff6a1a;
            g.lineStyle(b.kind === 'ring' ? 4 : 2.5, color, .85 * k).strokeCircle(b.x, b.y, b.r * (1.08 - .3 * k));
            g.fillStyle(color, .25 * k).fillCircle(b.x, b.y, b.r * (1 - .4 * k));
        }
    }
    // Маги загону та їхні ілюзії (ЗЛ мага копіює й стиль АА).
    for (const u of [...m.mages, ...m.clones]) {
        const f = u.mf; if (!f) continue;
        const s = perkStyle(u);
        if (s === 'flame') {
            // Конус вогнемета, що розширюється від мага.
            if (f.firing) {
                const c = MAGE_FIRE.flame, a = f.flameAngle;
                for (let i = 3; i >= 1; i--) {
                    const r = c.range * i / 3 * flick(i), w = c.halfAngle * (.7 + .1 * i);
                    g.fillStyle(i === 1 ? 0xffd27a : 0xff6a1a, .16 + .06 * (3 - i));
                    g.fillTriangle(u.x, u.y - 4, u.x + Math.cos(a - w) * r, u.y - 4 + Math.sin(a - w) * r, u.x + Math.cos(a + w) * r, u.y - 4 + Math.sin(a + w) * r);
                }
            }
            // Шкала енергії: 6 позначок над магом (в ілюзій не малюємо).
            const n = m.flameMax(u), w = 3.2;
            for (let i = 0; i < (u.artClone ? 0 : n); i++) {
                const x = u.x - (n * w) / 2 + i * w, fill = clamp(f.energy - i, 0, 1);
                g.fillStyle(0x2a1a10, .7).fillRect(x, u.y - 24, w - .8, 3);
                if (fill > 0) g.fillStyle(0xff9a3a, .95).fillRect(x, u.y - 24, (w - .8) * fill, 3);
            }
        }
        if (s === 'orbs') for (let i = 0; i < f.orbs; i++) {
            // Запасені сфери кружляють навколо мага.
            const a = clock / 500 + i * TAU / Math.max(1, f.orbs), x = u.x + Math.cos(a) * 12, y = u.y - 8 + Math.sin(a) * 6;
            g.fillStyle(0xff6a1a, .35).fillCircle(x, y, 4.2); g.fillStyle(0xffd27a, .95).fillCircle(x, y, 2.2);
        }
        if (f.sal) { const k = f.sal.amount / Math.max(1, f.sal.max); g.lineStyle(2, 0xff7a2a, .45 + .4 * k).strokeCircle(u.x, u.y - 4, 13); g.fillStyle(0xff7a2a, .08 + .1 * k).fillCircle(u.x, u.y - 4, 13); }
        if (f.phoenix) {
            const p = f.phoenix, k = p.max ? p.shield / p.max : 0;
            g.fillStyle(0xffe08a, .14 * flick(1)).fillCircle(u.x, u.y - 4, MAGE_FIRE.phoenix.pulseRadius);
            g.lineStyle(2.5, 0xffc04a, .5 + .45 * k).strokeCircle(u.x, u.y - 4, 15);
            // Дуга-таймер 5 с.
            g.lineStyle(2, 0xffffff, .8).beginPath();
            g.arc(u.x, u.y - 4, 19, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p.left / MAGE_FIRE.phoenix.time, 0, 1));
            g.strokePath();
        }
    }
    for (const u of m.perks.units) if (u.fireCharm > 0) g.fillStyle(0xff8a2a, .9 * flick(u.x)).fillCircle(u.x + 6, u.y - 14, 2.2);
    // Самонавідні сфери в польоті.
    for (const s of m.shots) { g.fillStyle(0xff6a1a, .35).fillCircle(s.x, s.y, 5.5); g.fillStyle(0xffd27a, 1).fillCircle(s.x, s.y, 2.8); }
    // Пентаграма ритуалу.
    for (const p of m.pentagrams) {
        const k = Math.min(1, p.life / .3, (p.max - p.life) / .15 + .2), rot = clock / 1500;
        g.lineStyle(2, 0xff4a1a, .75 * k).strokeCircle(p.x, p.y, p.r);
        g.fillStyle(0xff3a0a, .12 * k).fillCircle(p.x, p.y, p.r);
        g.lineStyle(1.6, 0xffa04a, .85 * k).beginPath();
        for (let i = 0; i <= 5; i++) { const a = rot - Math.PI / 2 + i * 2 * TAU / 5, x = p.x + Math.cos(a) * p.r * .92, y = p.y + Math.sin(a) * p.r * .92; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.strokePath();
    }
    // Вихор фенікса: анімований вогняний торнадо (арт mage_tornado), трохи хитається; без арту — вогники.
    m.vortices.forEach((x, i) => {
        const k = Math.min(1, x.left / .4, x.age / .25), r = MAGE_FIRE.vortex.radius, sway = Math.sin(x.age * 7 + i) * .08;
        g.fillStyle(0x000000, .15 * k).fillEllipse(x.x, x.y + 2, r * 1.8, r * .7);
        if (art?.stamp('mage_tornado', x.x, x.y + 6, sway, r * 2.4, r * 3.1, .95 * k, ((clock / 650 + i * .37) % 1) * .999)) return;
        for (let i = 0; i < 3; i++) { const a = x.spin + i * TAU / 3; g.fillStyle(i ? 0xff6a1a : 0xffd27a, .55 * k).fillCircle(x.x + Math.cos(a) * r * .45, x.y - 6 + Math.sin(a) * r * .25, 4 - i * .6); }
        g.lineStyle(2, 0xff8a2a, .5 * k).strokeEllipse(x.x, x.y, r * 2, r * 1.1);
    });
    // Метеор: тінь-телеграф і куля, що падає згори.
    for (const t of m.meteors) {
        const k = 1 - t.left / t.max, r = MAGE_FIRE.meteor.radius;
        g.lineStyle(2, 0xff5a1a, .3 + .6 * k).strokeCircle(t.x, t.y, r);
        g.fillStyle(0x000000, .12 + .2 * k).fillEllipse(t.x, t.y, r * 1.2 * k + 1, r * .6 * k + 1);
        const y = t.y - 160 * (1 - k);
        g.fillStyle(0xff6a1a, .5).fillCircle(t.x + 50 * (1 - k), y, 9); g.fillStyle(0xffd27a, .95).fillCircle(t.x + 50 * (1 - k), y, 5);
    }
    // Живий вогонь на цілі.
    for (const s of m.sparks) { g.fillStyle(0xff6a1a, .45).fillCircle(s.x, s.y - 10, 5 * flick(s.x)); g.fillStyle(0xffe08a, .95).fillCircle(s.x, s.y - 11, 2.4); }
}
