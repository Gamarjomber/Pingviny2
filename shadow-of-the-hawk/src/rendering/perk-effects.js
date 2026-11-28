// Малювання бафів поверх поля: наземний вогонь мага, вогники жарової корони, телеграф стовпа вогню.
// Арт — наявні текстури (field_fire, fire); де їх немає — проста графіка.
function drawPerkEffects(g, perks, fieldsArt) {
    if (!perks) return;
    for (const f of perks.grounds) {
        const fade = Math.min(1, f.life / Math.min(.4, f.max)), clock = fieldsArt?.scene.time.now ?? 0;
        if (!fieldsArt?.stamp('field_fire', f.x, vfxGroundY(f.y), 0, f.r * 2.15, f.r * 1.35, .85 * fade, .19 + ((clock / 2000) % 1) * .17))
            g.fillStyle(0xff6a2a, .22 * fade).fillCircle(f.x, f.y, f.r);
    }
    for (const p of perks.pillars) {
        // Телеграф: коло, що стискається до моменту удару.
        const k = clamp(1 - p.left / .5, 0, 1);
        g.lineStyle(2, 0xffa046, .35 + .5 * k).strokeCircle(p.x, p.y, 22 * (1.4 - .4 * k));
        g.fillStyle(0xff7a2a, .10 + .18 * k).fillCircle(p.x, p.y, 22 * (1.4 - .4 * k));
    }
    for (const u of perks.units) {
        if (u.classId !== 'mage' || perkStyle(u) !== 'corona') continue;
        const o = perks.coronaOrbit(u), size = 2.6 + .5 * perkRank(u, 'mage.aa.giant');
        for (let k = 0; k < o.count; k++) {
            const a = (u.coronaAngle ?? 0) + k * TAU / o.count, x = u.x + Math.cos(a) * o.r, y = u.y + Math.sin(a) * o.r - 4;
            g.fillStyle(0xff6a1a, .35).fillCircle(x, y, size * 1.9);
            g.fillStyle(0xffd27a, .95).fillCircle(x, y, size);
        }
    }
}
