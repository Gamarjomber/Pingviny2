// Малювання пасивок класів: хвилі воїна, промені жриці, ривок розбійниці, ноти скальда, самурай на самоті,
// стаки мага, мішечки золота й компас мисливця. Арт — наявні VFX; решта — проста графіка.
var NOTE_COLORS = Object.freeze({yellow:0xffd84a, blue:0x5aa8ff, red:0xff5252});
var passiveCompassText = new WeakMap();
// Висота стовпа світла жриці на екрані (до масштабу героя), світові одиниці.
var PRIEST_BEAM_HEIGHT = 110;
function drawClassPassives(g, p, pool) {
    if (!p) return;
    const now = pool?.scene.time.now ?? 0, clock = p.clock;
    // Хвиля воїна: півмісяць, що летить крізь ворогів. pixelfx hawk_wave (вогонь клинка), під «Екскалібуром» — hawk_wave_holy
    // (золоте світло). Передній край спрайта = w.x, w.y; радіус дуги в кадрі 34 px = w.length.
    for (const w of p.waves) {
        const fade = clamp(1 - w.traveled / w.range, 0, 1) * clamp(w.life / .06, 0, 1), key = w.big > 1 ? 'hawk_wave_holy' : 'hawk_wave';
        if (stampVfxScaled(pool, key, w.x, w.y, w.dir, w.length / 34, Math.min(1, fade * 1.6), vfxLoopPhase(key, w.life * 1000), Math.cos(w.dir) < 0)) continue;
        const pts = wavePoints(w, 10);
        g.lineStyle(w.halfWidth * 1.4, 0xffb46a, .22 * fade).strokePoints(pts, false);
        g.lineStyle(w.halfWidth * .7, 0xffe2b0, .55 * fade).strokePoints(pts, false);
        g.lineStyle(2, 0xffffff, .9 * fade).strokePoints(pts, false);
    }
    // Промінь жриці: спрайт holy_impact (стовп світла з неба й сплеск біля ніг); без текстури — тонка лінія.
    for (const b of p.beams) {
        const k = b.life / b.max, size = PRIEST_BEAM_HEIGHT * vfxHeroScale();
        if (pool?.stamp('holy_impact', b.x, b.y + 4, 0, size * 2, size, Math.min(1, k * 4), Math.min(.999, vfxPresentationPhase('holy_impact', 1 - k)))) continue;
        const top = b.y - 170;
        g.lineStyle(5, 0xfff2b0, .18 * k).lineBetween(b.x, top, b.x, b.y);
        g.lineStyle(1.5, 0xffffff, .9 * k).lineBetween(b.x, top, b.x, b.y);
        g.fillStyle(0xfff2b0, .35 * k).fillEllipse(b.x, b.y + 1, 18 * (1.4 - k * .4), 7 * (1.4 - k * .4));
    }
    // Ривок розбійниці до нападника: тіньовий слід.
    for (const s of p.dashes) {
        const k = s.life / s.max;
        g.lineStyle(3, 0x6a3aa8, .45 * k).lineBetween(s.fromX, s.fromY - 4, s.x, s.y - 4);
        g.lineStyle(1, 0xd8b8ff, .8 * k).lineBetween(s.fromX, s.fromY - 4, s.x, s.y - 4);
    }
    for (const u of p.units) {
        // Нота скальда над головою.
        if (u.note && u.note.until > clock) {
            const left = u.note.until - clock, al = clamp(left / .3, 0, 1) * clamp((clock - u.note.from) / .2, 0, 1), y = u.y - 24 - Math.sin(now / 250 + u.id) * 1.5;
            drawNote(g, u.x + 6, y, NOTE_COLORS[u.note.kind] ?? 0xffffff, al);
        }
        const cls = p.cls(u);
        // Самурай на самоті: тонке червоне коло під ногами.
        if (cls === 'swordsman' && p.lone(u)) g.lineStyle(1, 0xff4a4a, .45 + .2 * Math.sin(now / 200)).strokeEllipse(u.x, u.y + 8, 20, 7);
        // Стаки мага: дуга під ногами, заповнюється до 50.
        if (cls === 'mage' && p.alpha(u) > 0) {
            const k = (u.mageBurst ?? 0) > 0 ? 1 : (u.mageStacks ?? 0) / CLASS_PASSIVES.mage.stacks;
            if (k > 0) { g.lineStyle(1.5, (u.mageBurst ?? 0) > 0 ? 0xffe07a : 0xff7a2a, .75).beginPath(); g.arc(u.x, u.y + 8, 9, Math.PI / 2, Math.PI / 2 + TAU * k, false); g.strokePath(); }
        }
        // Стаки воїна: маленькі риски над головою.
        if (cls === 'warrior' && (u.warriorStacks ?? 0) > 0)
            for (let i = 0; i < u.warriorStacks; i++) g.fillStyle(0xff6a4a, .85).fillRect(u.x - 10 + i * 2.1, u.y - 21, 1.4, 3);
    }
    // Мішечки золота.
    for (const s of p.pouches) {
        const al = clamp(s.life / 1.5, 0, 1), bob = Math.sin(now / 220 + s.x) * 1.2;
        g.fillStyle(0x000000, .25 * al).fillEllipse(s.x, s.y + 5, 10, 3);
        g.fillStyle(0x8a5a2b, al).fillCircle(s.x, s.y + bob, 4.2);
        g.fillStyle(0x6a4220, al).fillRect(s.x - 1.8, s.y - 5.5 + bob, 3.6, 2.2);
        g.fillStyle(0xffd84a, al).fillCircle(s.x + 1.5, s.y - 1 + bob, 1.4);
    }
    drawHunterCompass(g, p, pool);
}
function drawNote(g, x, y, color, alpha) {
    g.fillStyle(0x000000, .35 * alpha).fillEllipse(x + .6, y + .6, 6.6, 5);
    g.fillStyle(color, alpha).fillEllipse(x, y, 6, 4.6);
    g.fillRect(x + 2.2, y - 9, 1.4, 9);
    g.fillTriangle(x + 3.6, y - 9, x + 7, y - 6.5, x + 3.6, y - 5.5);
}
// Компас мисливця: стрілка біля краю екрана в бік найближчої неперевіреної зони + її назва.
function drawHunterCompass(g, p, pool) {
    const scene = pool?.scene, cam = scene?.cameras?.main;
    let label = scene ? passiveCompassText.get(scene) : null;
    const z = p.compassTarget(), v = cam?.worldView;
    if (!z || !v || v.width <= 0 || (z.x > v.x && z.x < v.right && z.y > v.y && z.y < v.bottom)) { label?.setVisible(false); return; }
    const cx = v.centerX, cy = v.centerY, dx = z.x - cx, dy = z.y - cy, ang = Math.atan2(dy, dx), inset = 22 / cam.zoom;
    const t = Math.min((v.width / 2 - inset) / Math.max(1e-6, Math.abs(dx)), (v.height / 2 - inset) / Math.max(1e-6, Math.abs(dy)));
    const x = cx + dx * t, y = cy + dy * t, s = 1 / cam.zoom, c = Math.cos(ang), n = Math.sin(ang);
    const pt = (a, b) => ({x:x + (c * a - n * b) * s, y:y + (n * a + c * b) * s});
    g.fillStyle(0x1b1d24, .65).fillPoints([pt(11, 0), pt(-7, 8), pt(-3, 0), pt(-7, -8)], true);
    g.fillStyle(0xe8d08a, .95).fillPoints([pt(9, 0), pt(-5, 6), pt(-2, 0), pt(-5, -6)], true);
    if (!label) { label = scene.add.text(0, 0, '', {fontFamily:'monospace', fontSize:'11px', color:'#e8d08a', stroke:'#1b1d24', strokeThickness:3}).setOrigin(.5).setDepth(30); passiveCompassText.set(scene, label); }
    const dist = Math.round(Math.hypot(z.x - p.leader.x, z.y - p.leader.y) / 10);
    label.setText(`${z.name ?? z.id} · ${dist}m`).setScale(s).setVisible(true).setPosition(x - c * 26 * s, y - n * 26 * s + (n > .5 ? -10 * s : 10 * s));
}
