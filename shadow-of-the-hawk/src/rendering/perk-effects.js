// Малювання бафів поверх поля: наземний вогонь, стилі АА й автокасти мага (gameplay/mage-perks.js).
// Арт — спрайти PixelLab (assets/vfx/rc3757, імпорт tools/import-vfx-pixellab.cjs); процедурна графіка лишається
// запасним варіантом, якщо текстура не завантажилась. fieldsArt — під героями, fxArt — над ними.
// Спрайт за точкою прив'язки в натуральному розмірі × scale (VFX_LAYOUT.w/h — межі кадрів кліпу).
function stampVfxScaled(pool, key, x, y, angle, scale, alpha, phase = null, flipY = false) {
    const m = VFX_LAYOUT[key];
    return !!(m && pool?.stamp(key, x, y, angle, m.w * scale, m.h * scale, alpha, phase, flipY));
}
// Аура захисту паладина: спрайт paladin_barrier напівпрозорий, щоб під ним було видно бій.
var KNIGHT_AURA_OPACITY = .6;
// Вогняні сфери мага (кліп pyre_orb_fly — комета з хвостом): довжина в польоті, світові одиниці.
var ORB_FLIGHT_LENGTH = 34;
// Фаза петлі для кліпу без позначки loop (mage_breath): без неї vfxFrame віддає лише перший кадр.
// Бомби розбійниці: колір спрайта за типом арсеналу (без арсеналу — чорна) і масштаб відносно кадру 24×28.
var ROGUE_BOMB_ART = Object.freeze({poison:'bomb_green', frag:'bomb_blue', napalm:'bomb_red'});
var ROGUE_BOMB_ART_SCALE = .7;
// Серп тіні (стоковий слеш rogue_sickle, пік — повний півмісяць) і склянка (стокове зілля rogue_vial): масштаб від натурального кадру.
var ROGUE_SICKLE_ART_SCALE = .48, ROGUE_VIAL_ART_SCALE = .8;
function vfxLoopPhase(key, clock) { const ms = VFX_CLIPS[key]?.ms ?? 1000; return ((clock % ms) + ms) % ms / ms; }
function drawPerkEffects(g, perks, fieldsArt, fxArt = fieldsArt) {
    if (!perks) return;
    const clock = fieldsArt?.scene.time.now ?? 0;
    for (const f of perks.grounds) {
        const fade = Math.min(1, f.life / Math.min(.4, f.max));
        if (!fieldsArt?.stamp('field_fire', f.x, vfxGroundY(f.y), 0, f.r * 2.15, f.r * 1.35, .85 * fade, .19 + ((clock / 2000) % 1) * .17))
            g.fillStyle(0xff6a2a, .22 * fade).fillCircle(f.x, f.y, f.r);
    }
    if (perks.mage) drawMagePerks(g, perks.mage, clock, fieldsArt, fxArt);
    if (perks.knight) drawKnightPerks(g, perks.knight, perks.combat.projectiles, clock, fxArt);
    if (perks.samurai) drawSamuraiPerks(g, perks.samurai, clock, fieldsArt, fxArt);
    if (perks.rogue) drawRoguePerks(g, perks.rogue, clock, fieldsArt, fxArt);
    if (perks.priest) drawPriestPerks(g, perks.priest, clock, fieldsArt, fxArt);
    if (perks.gunner) drawGunnerPerks(g, perks.gunner, clock, fxArt);
    if (perks.warrior) drawWarriorPerks(g, perks.warrior, perks.combat.projectiles, clock, fxArt);
    if (perks.hunter) drawHunterPerks(g, perks.hunter, clock, fieldsArt, fxArt);
    if (perks.skald) drawSkaldPerks(g, perks.skald, clock, fieldsArt, fxArt);
    if (perks.deploy) drawDeploySkills(g, perks.deploy, perks.units, clock, fieldsArt);
}
// Deploy-скіли (gameplay/deploy-skills.js), процедурно: вогнище мага, коло самурая, світлова мережа жриці,
// удар щитом паладина, мітка Прицілу мушкетерки й стаки «Позиції» (крапки над котом).
function drawDeploySkills(g, d, units, clock, art) {
    const t = clock / 1000;
    for (const b of d.bonfires) {
        if (!art?.stamp('field_fire', b.x, vfxGroundY(b.y), 0, b.r * 2.15, b.r * 1.35, .8, .19 + ((clock / 2000) % 1) * .17))
            g.fillStyle(0xff6a2a, .18).fillCircle(b.x, b.y, b.r);
        g.lineStyle(1.5, 0xffa040, .45 + .2 * Math.sin(t * 6)).strokeCircle(b.x, b.y, b.r);
    }
    for (const c of d.circles) {
        g.lineStyle(1, 0xf4f0e6, c.calm ? .55 : .3);
        const n = 24; for (let i = 0; i < n; i += 2) { const a0 = i / n * TAU + t * .4, a1 = (i + 1) / n * TAU + t * .4; g.lineBetween(c.x + Math.cos(a0) * c.r, c.y + Math.sin(a0) * c.r * .75, c.x + Math.cos(a1) * c.r, c.y + Math.sin(a1) * c.r * .75); }
    }
    for (const l of d.links) {
        const p = .6 + .4 * Math.sin(t * 5);
        g.lineStyle(5, 0xffe08a, .12 * p).lineBetween(l.x0, l.y0 - 6, l.x1, l.y1 - 6);
        g.lineStyle(1.5, 0xfff7da, .55 * p).lineBetween(l.x0, l.y0 - 6, l.x1, l.y1 - 6);
    }
    for (const s of d.slams) { const k = 1 - s.life / s.max; g.lineStyle(3 * (1 - k), 0xc8a060, .8 * (1 - k)).strokeEllipse(s.x, s.y, s.r * 2 * (.4 + .6 * k), s.r * 1.4 * (.4 + .6 * k)); }
    for (const u of units) {
        const ds = u.ds; if (!ds?.on) continue;
        const max = d.maxStacks(u);
        for (let i = 0; i < max; i++) g.fillStyle(i < ds.stacks ? 0xffe6a6 : 0x3a3530, i < ds.stacks ? .95 : .6).fillRect(u.x - max * 2.5 + i * 5, u.y - 30, 3, 3);
        const e = ds.focus;
        if (e && !e.dead) { const r = 9 + Math.sin(t * 8); g.lineStyle(1.5, 0xff4040, .85).strokeCircle(e.x, e.y - 6, r).lineBetween(e.x - r - 3, e.y - 6, e.x - r + 3, e.y - 6).lineBetween(e.x + r - 3, e.y - 6, e.x + r + 3, e.y - 6).lineBetween(e.x, e.y - 6 - r - 3, e.x, e.y - 6 - r + 3).lineBetween(e.x, e.y - 6 + r - 3, e.x, e.y - 6 + r + 3); }
    }
}
// Жриця: усе процедурно (світло — золото й білий, Злодій — пурпур). Порядок: земля → дим → вири → промені → хвилі → спалахи → мітки.
var PRIEST_FX = Object.freeze({gold:0xffe08a, white:0xfff7da, smoke:0x9c90a8, villain:0xb34bff});
function drawPriestPerks(g, pp, clock, art, fxArt = art) {
    const C = PRIEST_FX;
    // Благословенна земля: тепле коло, що дихає; краї гаснуть в останню секунду.
    for (const l of pp.lands) {
        const fade = Math.min(1, l.left / 1, (l.max - l.left) / .4), pulse = .5 + .5 * Math.sin(clock / 260);
        if (!art?.stamp('field_holy', l.x, vfxGroundY(l.y), 0, l.r * 2.15, l.r * 1.35, .7 * fade, .2 + ((clock / 2400) % 1) * .16))
            g.fillStyle(C.gold, (.14 + .06 * pulse) * fade).fillEllipse(l.x, l.y, l.r * 2, l.r * 1.3);
        g.lineStyle(1.5, C.white, (.45 + .25 * pulse) * fade).strokeEllipse(l.x, l.y, l.r * 2, l.r * 1.3);
    }
    // Дим кадила: кілька клубків, що повільно крутяться; золоті іскри — тік шкоди/лікування.
    for (const k of pp.clouds) {
        const fade = Math.min(1, k.left / .5, (k.max - k.left) / .25 + .2);
        for (let i = 0; i < 6; i++) {
            const a = i * TAU / 6 + clock / 900 + k.seed, d = k.r * (.35 + .25 * Math.sin(clock / 500 + i * 1.7));
            g.fillStyle(C.smoke, .22 * fade).fillCircle(k.x + Math.cos(a) * d, k.y + Math.sin(a) * d * .6 - 3, k.r * (.45 + .1 * Math.sin(clock / 300 + i)));
        }
        const spark = (clock / 110 + k.seed) % 6;
        g.fillStyle(C.gold, .8 * fade).fillRect(Math.round(k.x + Math.cos(spark) * k.r * .5), Math.round(k.y - 6 + Math.sin(spark * 2) * 4), 1.5, 1.5);
    }
    // Шляхи світла: спрайт cast_song (по колу, поки вир живий); без текстури — золота спіраль до центру.
    for (const v of pp.vortices) {
        const fade = Math.min(1, v.left / .3, (v.max - v.left) / .2), r = Math.max(v.r, 14);
        if (stampVfxWidth(fxArt, 'cast_song', v.x, v.y - 4, 0, Math.max(v.r * 2.6, 44), .95 * fade, ((v.max - v.left) / 1.6) % 1)) continue;
        for (let arm = 0; arm < 3; arm++) {
            g.lineStyle(1.6, arm ? C.gold : C.white, .7 * fade).beginPath();
            for (let i = 0; i <= 14; i++) { const t = i / 14, a = arm * TAU / 3 + t * 4 - clock / 160, d = r * (1 - t); const px = v.x + Math.cos(a) * d, py = v.y + Math.sin(a) * d * .6; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
            g.strokePath();
        }
    }
    // Відплата: прицільне коло, що стискається, і промінь, що згущується; удар — fx skybeam.
    for (const s of pp.strikes) {
        const p = 1 - s.t / s.max, R = PRIEST_PERKS.retribution.radius;
        g.lineStyle(1.5, C.gold, .4 + .5 * p).strokeEllipse(s.x, s.y, R * 2 * (1.4 - .4 * p), R * 1.3 * (1.4 - .4 * p));
        g.fillStyle(C.white, .08 + .25 * p).fillRect(s.x - 3 - 6 * p, s.y - 160, 6 + 12 * p, 160);
    }
    // Хвилі світла «Скрутного становища»: півмісяць, що летить уперед.
    for (const w of pp.waves) {
        const a = w.a, r = 9;
        g.lineStyle(4, C.gold, .35).beginPath(); g.arc(w.x, w.y - 4, r, a - 1.1, a + 1.1); g.strokePath();
        g.lineStyle(1.8, C.white, .95).beginPath(); g.arc(w.x, w.y - 4, r, a - 1, a + 1); g.strokePath();
    }
    // Засліплення: точка-прицільник до спалаху.
    for (const f of pp.flashes) { const p = 1 - f.t / PRIEST_PERKS.blind.delay; g.lineStyle(1, C.white, .3 + .5 * p).strokeCircle(f.x, f.y - 4, PRIEST_PERKS.blind.radius * (1.2 - .5 * p)); }
    // Одноразові ефекти.
    for (const f of pp.fxList) {
        const p = Math.min(.999, 1 - f.life / f.max), k = 1 - p;
        switch (f.key) {
            case 'flash': g.fillStyle(C.white, .85 * k).fillCircle(f.x, f.y - 4, f.size * (.4 + .8 * p)); g.lineStyle(2, C.gold, .9 * k).strokeCircle(f.x, f.y - 4, f.size * (.6 + .7 * p)); break;
            case 'back': g.lineStyle(3, C.gold, .8 * k).strokeEllipse(f.x, f.y, f.size * 2 * (.3 + .9 * p), f.size * 1.3 * (.3 + .9 * p)); g.fillStyle(C.white, .35 * k).fillEllipse(f.x, f.y, f.size * (.6 + p), f.size * .65 * (.6 + p)); break;
            case 'beam': {
                const w = (f.width ?? 12) * (1 - .6 * p);
                g.lineStyle(w + (f.glow ?? 6), C.gold, .3 * k).lineBetween(f.x, f.y, f.x1, f.y1); g.lineStyle(w, C.white, .9 * k).lineBetween(f.x, f.y, f.x1, f.y1); break;
            }
            case 'sacrifice': g.lineStyle(1.6, C.gold, .95 * k).lineBetween(f.x0, f.y0, f.x, f.y); break;

            case 'skybeam': g.fillStyle(C.white, .9 * k).fillRect(f.x - 10 * k, f.y - 200, 20 * k, 200); g.fillStyle(C.gold, .35 * k).fillEllipse(f.x, f.y, f.size * 2 * (.6 + .5 * p), f.size * 1.3 * (.6 + .5 * p)); break;
            case 'rescue': g.fillStyle(C.white, .55 * k).fillRect(f.x - 5, f.y - 60 * (1 - .3 * p), 10, 60 * (1 - .3 * p)); g.lineStyle(2, C.gold, .8 * k).strokeEllipse(f.x, f.y, 24 * (.6 + p), 14 * (.6 + p)); break;
            case 'relief': for (let i = 0; i < 3; i++) g.fillStyle(C.white, .9 * k).fillRect(Math.round(f.x - 5 + i * 5), Math.round(f.y - p * 10 - i * 2), 1.5, 1.5); break;
            case 'villainPop': g.lineStyle(2, C.villain, .9 * k).strokeCircle(f.x, f.y, f.size * (.3 + .7 * p)); break;
            case 'telegraph': break;
        }
    }
    // Злодій: зменшений спрайт bard_burst над ворогом (по колу); без текстури — пурпурний ромб, що пульсує.
    for (const e of pp.marked) {
        if (e.dead || !e.villain) continue;
        const y = e.y - (ENEMY_DEFS[e.defId]?.radius ?? 8) - 12, s = 3.2 + .6 * Math.sin(clock / 150);
        if (stampVfxWidth(fxArt, 'bard_burst', e.x, y, 0, 14, .95, (clock / 4000) % 1)) continue;
        g.fillStyle(C.villain, .9).fillTriangle(e.x, y - s, e.x + s * .8, y, e.x, y + s).fillTriangle(e.x, y - s, e.x - s * .8, y, e.x, y + s);
        g.lineStyle(1, 0xffffff, .7).strokeTriangle(e.x, y - s, e.x + s * .8, y, e.x, y + s);
    }
}
// Паладин: молот у польоті, відкинутий ворог, аура захисту, ударні хвилі.
function drawKnightPerks(g, k, projectiles, clock, art) {
    for (const p of projectiles) {
        if (p.visual !== 'hammer' || p.dead) continue;
        // Спрайт молота, що обертається (петля 8 кадрів по 70 мс); без текстури — руків'я + головка.
        if (stampVfxScaled(art, 'hammer_spin', p.x, p.y - 6, 0, .6 * vfxHeroScale(), 1)) continue;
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
        // Аура захисту: тендітний світлий бар'єр паладина (paladin_light_barrier) на весь радіус, непрозорість 60%.
        const fade = Math.min(1, a.left / .4), pulse = .85 + .15 * Math.sin(clock / 120), bubble = VFX_LAYOUT.paladin_barrier;
        if (bubble && a.r > 1 && stampVfxScaled(art, 'paladin_barrier', a.x, a.y, 0, a.r * 2 / bubble.w, KNIGHT_AURA_OPACITY * fade)) continue;
        g.fillStyle(0xffe6a0, .07 * fade).fillCircle(a.x, a.y, a.r);
        g.lineStyle(3, 0xffd27a, .75 * fade * pulse).strokeCircle(a.x, a.y, a.r);
        g.lineStyle(1.5, 0xffffff, .5 * fade).strokeCircle(a.x, a.y, a.r * .97);
    }
    // «Я захищу!»: тендітна світла бульбашка на паладині й союзнику, доки не заблоковано наступний удар.
    for (const u of k.perks?.units ?? []) {
        if (!u.protectBlock || !(u.protectLeft > 0) || u.dead) continue;
        if (!stampVfxScaled(art, 'paladin_barrier', u.x, u.y - 4 * vfxHeroScale(), 0, .5 * vfxHeroScale(), .9))
            g.lineStyle(1.5, 0xe4ecff, .7).strokeCircle(u.x, u.y - 4, 15);
    }
    for (const w of k.waves) {
        const f = w.life / w.max;
        g.lineStyle(3, w.color, .8 * f).strokeCircle(w.x, w.y, w.r * (1.1 - .4 * f));
        g.fillStyle(w.color, .18 * f).fillCircle(w.x, w.y, w.r * (1 - .5 * f));
    }
}
// Мисливець: арт pixelfx (hunt_*, assets/vfx/pixelfx_hawk; код ефектів — ../pixelfx/src/fx/hunt/*).
// HUNTER_ART: ключ ефекту HunterPerks.fxList → кліп; px — розмір у пікселях кліпу, що відповідає f.size (радіус вибуху,
// кільця); інакше scale — світових одиниць на піксель × vfxHeroScale(). ground — прив'язка до землі під точкою.
var HUNTER_ART = Object.freeze({
    bleed:{clip:'hunt_bleed', scale:.6}, notch:{clip:'hunt_claws', scale:.4},
    dynamite:{clip:'hunt_dynamite', px:30, ground:true}, tar:{clip:'hunt_tar', px:30, ground:true},
    prepared:{clip:'hunt_glint', scale:.7}, gift:{clip:'hunt_glint', scale:.7}, gift_hit:{clip:'hunt_intercept', scale:.4},
    herbs:{clip:'hunt_herbs', scale:.8, ground:true}, horn:{clip:'hunt_horn', px:60, ground:true},
    trap_set:{clip:'hunt_rustle', scale:.45, ground:true}, trap_snap:{clip:'hunt_trap_snap', px:30, ground:true},
    claws:{clip:'hunt_claws', scale:.7, dir:true}, intercept:{clip:'hunt_intercept', scale:.6}, hide_in:{clip:'hunt_rustle', scale:.8, ground:true}
});
// Постійні: мітка Сигнальної стріли, капкан, сітка (радіус 36 px у кліпі), яструб, схованка Засідки.
var HUNTER_LOOP_ART = Object.freeze({mark:.75, trap:.75, netPx:36, hawk:.6, perch:.42, hide:.85});
function hunterClipSec(key) { return (VFX_CLIPS[key]?.ms ?? 500) / 1000; }
function drawHunterPerks(g, hp, clock, art, fxArt = art) {
    const hs = vfxHeroScale(), L = HUNTER_LOOP_ART, now = hp.clock;
    const unitOf = id => hp.perks.units.find(a => (a.id ?? 'leader') === id);
    // мітка Сигнальної стріли під ворогом
    for (const e of hp.enemies.list) {
        if (e.dead || (e.signalUntil ?? 0) <= now) continue;
        const fade = Math.min(1, (e.signalUntil - now) / .3);
        if (!stampVfxScaled(art, 'hunt_mark', e.x, vfxGroundY(e.y), 0, L.mark * hs, fade, vfxLoopPhase('hunt_mark', clock + (e.id ?? 0) * 97)))
            g.lineStyle(1, 0xff9a3a, .8 * fade).strokeEllipse(e.x, e.y + 4, 22, 12);
    }
    // капкани
    for (const t of hp.traps) {
        const fade = Math.min(1, t.life / .6, (t.max - t.life) / .15 + .3);
        if (!stampVfxScaled(art, 'hunt_trap', t.x, vfxGroundY(t.y), 0, L.trap * hs, fade, vfxLoopPhase('hunt_trap', clock + t.x * 7)))
            g.lineStyle(2, 0x848c9c, fade).strokeEllipse(t.x, t.y, 16, 9);
    }
    // ловча сітка: летить від мисливця дугою, потім лежить на групі
    for (const n of hp.nets) {
        const el = n.max - n.life;
        if (el < n.fly) {
            const k = el / n.fly, x = n.fromX + (n.x - n.fromX) * k, y = n.fromY + (n.y - n.fromY) * k - Math.sin(Math.PI * k) * 26, sc = n.r / L.netPx * (.35 + .65 * k);
            if (!stampVfxScaled(fxArt, 'hunt_net', x, y, 0, sc, .9, vfxLoopPhase('hunt_net', clock))) g.lineStyle(1, 0xc9a05a, .9).strokeCircle(x, y, n.r * k);
            continue;
        }
        const fade = Math.min(1, n.life / .3);
        if (!stampVfxScaled(art, 'hunt_net', n.x, vfxGroundY(n.y), 0, n.r / L.netPx, fade, vfxLoopPhase('hunt_net', clock)))
            g.lineStyle(1, 0xc9a05a, .8 * fade).strokeEllipse(n.x, n.y, n.r * 2, n.r * 1.16);
    }
    // схованка Засідки під мисливцем у Deployment і запас Заготовлених стріл над головою
    for (const u of hp.hunters) {
        if (u.dead) continue;
        if (deployArrived(u) && u.ds?.on) stampVfxScaled(fxArt, 'hunt_hide', u.x, vfxGroundY(u.y), 0, L.hide * hs, .95, vfxLoopPhase('hunt_hide', clock + (u.id ?? 0) * 131));
        const stock = u.hf?.stock ?? 0;
        if (stock > 0) {
            const y = u.y - 30 * hs, w = 3;
            for (let i = 0; i < stock; i++) {
                const x = u.x + (i - (stock - 1) / 2) * w;
                g.lineStyle(1, 0xefd59a, .9).lineBetween(x, y, x, y - 5);
                g.fillStyle(0xffd88a, 1).fillTriangle(x - 1.2, y - 5, x + 1.2, y - 5, x, y - 7);
            }
        }
    }
    // яструби: сидить над мисливцем (менший), пікірує, кружляє вартовим
    for (const h of hp.hawks.values()) {
        const u = hp.byId(h.owner); if (!u || u.dead) continue;
        const perch = h.state === 'perch', a = perch ? (Math.cos(u.heading ?? 0) < 0 ? Math.PI : 0) : h.angle;
        const flip = Math.cos(a) < 0, sc = (perch ? L.perch : L.hawk) * hs;
        const y = perch ? u.y - 24 * hs : h.y - (h.state === 'circle' ? 10 : 0);
        if (!stampVfxScaled(fxArt, 'hunt_hawk', h.x, y, a, sc, 1, vfxLoopPhase('hunt_hawk', clock * (perch ? .5 : 1)), flip)) {
            g.fillStyle(0x86582c, 1).fillTriangle(h.x + Math.cos(a) * 6, y + Math.sin(a) * 6, h.x - Math.sin(a) * 8, y + Math.cos(a) * 8, h.x + Math.sin(a) * 8, y - Math.cos(a) * 8);
        }
    }
    // разові спалахи
    for (const f of hp.fxList) {
        const v = HUNTER_ART[f.key]; if (!v) continue;
        const el = f.max - f.life, phase = el / hunterClipSec(v.clip); if (phase >= 1) continue;
        const u = f.unit !== undefined ? unitOf(f.unit) : null;
        let x = f.x, y = f.y;
        if (u) { x = u.x; y = f.key === 'herbs' || f.key === 'hide_in' ? u.y : u.y - (f.y < u.y ? 18 : 0); }
        if (v.ground) y = vfxGroundY(y);
        const sc = v.px ? f.size / v.px : v.scale * hs, ang = v.dir ? f.angle ?? 0 : 0;
        if (!stampVfxScaled(v.ground ? art : fxArt, v.clip, x, y, ang, sc, 1, Math.min(.999, phase), v.dir && Math.cos(ang) < 0)) {
            const k = 1 - phase; g.lineStyle(2, 0xffb547, .7 * k).strokeCircle(x, y, (f.size ?? 12) * (1.2 - .6 * k));
        }
    }
}
// Скальд «Сагописець»: арт pixelfx (saga_*, assets/vfx/pixelfx_hawk; код ефектів — ../pixelfx/src/fx/saga/*).
// SKALD_ART_CLIPS: ключ ефекту SkaldPerks.fxList (і постійних петель) → кліп saga_<...> (рядок JSON — його читає тест).
var SKALD_ART_CLIPS = {"carve":"carve","reap":"reap","galdr_break":"galdr_break","horn":"horn","oath_kept":"oath_kept","oath_broken":"oath_broken","rowers":"rowers","norns":"norns","mead":"mead","nith_plant":"nith_plant","storm_start":"storm_start","feud_hit":"feud_hit","feud_mark":"feud_hit","rune0":"rune0","rune1":"rune1","rune2":"rune2","rune3":"rune3","rune4":"rune4","doom1":"doom1","doom2":"doom2","doom3":"doom3","galdr":"galdr","feud":"feud","oath":"oath","wall":"wall","barrow":"barrow","nith":"nith","storm":"storm"};
// Розмір: px — скільки пікселів кліпу відповідає f.size (радіус у світі); scale — × vfxHeroScale().
// at: ground — земля під точкою, head — над головою, rune — місце строфи над скальдом.
var SKALD_ART = Object.freeze({
    carve:{scale:.55, at:'rune'}, reap:{scale:.8, at:'ground'}, galdr_break:{scale:.6, at:'head'}, horn:{px:60, dir:true},
    oath_kept:{scale:.8, at:'ground'}, oath_broken:{scale:.6, at:'head'}, rowers:{scale:.8, at:'ground'}, norns:{scale:.75, at:'ground'},
    mead:{scale:.8, at:'ground'}, nith_plant:{px:50, at:'ground'}, storm_start:{px:80, at:'ground'}, feud_hit:{scale:.55}, feud_mark:{scale:.9, at:'head'}
});
var SKALD_LOOP_ART = Object.freeze({rune:.55, doom:.75, galdr:.75, feud:.6, oath:.6, wall:.75, nith:.85, barrowPx:40, stormPx:80});
function skaldClip(key) { return 'saga_' + (SKALD_ART_CLIPS[key] ?? key); }
// Місце строфи i з n над скальдом: невелика дуга.
function skaldRuneSpot(u, i, n) { const hs = vfxHeroScale(), k = i - (n - 1) / 2; return {x:u.x + k * 8 * hs, y:u.y - 36 * hs + Math.abs(k) * 2.5 * hs}; }
function drawSkaldPerks(g, sk, clock, art, fxArt = art) {
    const hs = vfxHeroScale(), L = SKALD_LOOP_ART, now = sk.clock;
    const unitOf = id => sk.perks.units.find(a => (a.id ?? 'leader') === id);
    const loop = (pool, key, x, y, sc, alpha, seed = 0, ang = 0) => stampVfxScaled(pool, skaldClip(key), x, y, ang, sc, alpha, vfxLoopPhase(skaldClip(key), clock + seed));
    // Курганний спів над упалими котами
    if (sk.perks.best('bard.barrow') > 0) for (const f of sk.squad.fallen) {
        if (!loop(art, 'barrow', f.x, vfxGroundY(f.y), SKALD_PERKS.barrow.radius / L.barrowPx, .95, (f.id ?? 0) * 211))
            g.lineStyle(1, 0xc25a22, .5).strokeEllipse(f.x, f.y, 80, 46);
    }
    // жердини Нідстангу
    for (const p of sk.poles) {
        const fade = Math.min(1, p.left / .5, (p.max - p.left) / .2 + .2);
        if (!loop(art, 'nith', p.x, vfxGroundY(p.y), L.nith * hs, fade, p.x * 13))
            g.lineStyle(2, 0x54381e, fade).lineBetween(p.x, p.y, p.x, p.y - 40);
    }
    // Сутінки богів: попеляста буря навколо скальда
    for (const st of sk.storms) {
        const u = st.owner, fade = Math.min(1, st.left / .4, (st.max - st.left) / .25 + .3);
        if (!loop(fxArt, 'storm', u.x, vfxGroundY(u.y), SKALD_PERKS.ragnarok.radius / L.stormPx, .9 * fade, 0))
            g.lineStyle(2, 0x8a827a, .5 * fade).strokeEllipse(u.x, u.y, 160, 92);
    }
    // аура Плачу: ледь помітне коло під скальдом
    for (const u of sk.skalds) if (perkStyle(u) === 'dirge' && !u.dead && u.mode !== 'down') {
        const r = SKALD_PERKS.dirge.radius, y = vfxGroundY(u.y), pulse = .5 + .5 * Math.sin(clock / 900);
        g.lineStyle(1, 0x9a86b0, .14 + .06 * pulse).strokeEllipse(u.x, y, r * 2, r * 1.15);
        g.fillStyle(0x9a86b0, .03).fillEllipse(u.x, y, r * 2, r * 1.15);
    }
    // вороги: Зачарування, руна Гальдру, Кровна помста
    for (const e of sk.enemies.list) {
        if (e.dead) continue;
        // Зачарування Плачу: 1–5 стаків → кліп doom1–3; у Танці — doom3 на повну.
        const dancing = (e.danceUntil ?? 0) > now;
        if (dancing || (e.charm ?? 0) >= 1) loop(art, 'doom' + (dancing ? 3 : Math.min(3, Math.ceil(e.charm * 3 / SKALD_PERKS.dirge.stacks))), e.x, vfxGroundY(e.y), L.doom * hs, dancing ? 1 : .55 + .09 * e.charm, (e.id ?? 0) * 97);
        if (e.galdr) loop(art, 'galdr', e.x, vfxGroundY(e.y), L.galdr * hs, 1, (e.id ?? 0) * 71);
        if ((e.feudUntil ?? 0) > now) loop(fxArt, 'feud', e.x, e.y - 26 * hs, L.feud * hs, Math.min(1, (e.feudUntil - now) / .3), (e.id ?? 0) * 53);
    }
    // коти: руни Саги над скальдом, клятви, Щитова стіна
    const deeds = sk.activeDeeds();
    if (deeds.length) for (const u of sk.sagaOwners()) {
        if (u.dead) continue;
        deeds.forEach((d, i) => { const at = skaldRuneSpot(u, i, deeds.length); if (!loop(fxArt, 'rune' + i, at.x, at.y, L.rune * hs, 1, i * 320)) g.fillStyle(0xe8913c, .9).fillRect(at.x - 1, at.y - 4, 2, 8); });
    }
    for (const o of sk.oaths) {
        const a = unitOf(o.unit); if (!a) continue;
        if (!loop(fxArt, 'oath', a.x, a.y - 30 * hs, L.oath * hs, Math.min(1, o.left / .3 + .3), 0)) g.lineStyle(1, 0xe0a63a, .9).strokeEllipse(a.x, a.y - 30 * hs, 12, 5);
    }
    if (sk.perks.with('bard.shieldwall').length) for (const a of sk.perks.units) if (sk.wallFor(a) > 0) loop(art, 'wall', a.x, vfxGroundY(a.y), L.wall * hs, .85, (a.id ?? 0) * 151);
    // разові спалахи
    for (const f of sk.fxList) {
        const v = SKALD_ART[f.key]; if (!v) continue;
        const clip = skaldClip(f.key), el = f.max - f.life, phase = f.stretch ? el / f.max : el / ((VFX_CLIPS[clip]?.ms ?? 500) / 1000); if (phase >= 1) continue;
        const u = f.unit !== undefined ? unitOf(f.unit) : null;
        let x = u?.x ?? f.x, y = u?.y ?? f.y;
        if (v.at === 'rune' && u) { const n = Math.max(1, deeds.length, (f.slot ?? 0) + 1), at = skaldRuneSpot(u, f.slot ?? 0, n); x = at.x; y = at.y; }
        else if (v.at === 'ground') y = vfxGroundY(y);
        else if (v.at === 'head') y -= 26 * hs;
        const sc = v.px ? f.size / v.px : v.scale * hs, ang = v.dir ? f.angle ?? 0 : 0;
        if (!stampVfxScaled(v.at === 'ground' && !v.dir ? art : fxArt, clip, x, y, ang, sc, 1, Math.min(.999, phase), v.dir && Math.cos(ang) < 0)) {
            const k = 1 - phase; g.lineStyle(2, 0xc25a22, .7 * k).strokeCircle(x, y, (f.size ?? 12) * (1.2 - .6 * k));
        }
    }
}
// Воїн: метальна сокира в польоті, тріщина Розлому, ударні хвилі (клич, стрибок, удар об землю), Буря клинків, Невмирущий.
// Воїн: арт pixelfx (hawk_*, assets/vfx/pixelfx_hawk) — хвилі-ефекти (gameplay/warrior-perks.js, kind 'art'), сокира
// в польоті, петлі Бурі клинків і Невмирущого поверх кота. Процедурна графіка — якщо текстур нема.
function warriorArtY(v, y) {
    const hs = vfxHeroScale();
    return v.anchor === 'head' ? y - 20 * hs : v.anchor === 'weapon' ? y - 5 * hs : vfxGroundY(y);
}
function drawWarriorPerks(g, w, projectiles, clock, art) {
    for (const p of projectiles) {
        if (p.visual !== 'axe' || p.dead) continue;
        if (stampVfxScaled(art, 'hawk_axe', p.x, p.y - 6, 0, WARRIOR_ART.axe, 1, vfxLoopPhase('hawk_axe', clock))) continue;
        const a = clock / 60, c = Math.cos(a), s = Math.sin(a), x = p.x, y = p.y - 6;
        g.lineStyle(2, 0x6a4a2a, 1).lineBetween(x - c * 6, y - s * 6, x + c * 5, y + s * 5);
        g.fillStyle(0xd0d4dc, 1).fillTriangle(x + c * 5, y + s * 5, x + c * 2 - s * 4, y + s * 2 + c * 4, x + c * 8 - s * 3, y + s * 8 + c * 3);
    }
    for (const v of w.waves) {
        const f = v.life / v.max;
        if (v.kind === 'art') {
            const u = v.unit !== undefined ? w.byId?.(v.unit) : null, x = u ? u.x : v.x, y = warriorArtY(v, u ? u.y : v.y);
            if (stampVfxScaled(art, v.key, x, y, v.angle ?? 0, v.scale, 1, Math.min(.999, 1 - f))) continue;
        }
        if (v.len) {
            const ex = v.x + v.dx * v.len, ey = v.y + v.dy * v.len;
            g.lineStyle(v.width * f, v.color, .45 * f).lineBetween(v.x, v.y, ex, ey);
            g.lineStyle(2, 0xffe0c0, .8 * f).lineBetween(v.x, v.y, ex, ey);
            continue;
        }
        if (!v.r) continue;
        g.lineStyle(3, v.color, .8 * f).strokeCircle(v.x, v.y, v.r * (1.1 - .4 * f));
        g.fillStyle(v.color, .18 * f).fillCircle(v.x, v.y, v.r * (1 - .5 * f));
    }
    for (const u of w.perks?.units ?? []) {
        if (u.dead) continue;
        if ((u.wf?.storm ?? 0) > 0) {
            const r = WARRIOR_PERKS.bladestorm.radius;
            if (!stampVfxScaled(art, 'hawk_bladestorm', u.x, u.y - 5 * vfxHeroScale(), 0, r / WARRIOR_ART.bladestorm, 1, vfxLoopPhase('hawk_bladestorm', clock))) {
                const a = clock / 50; g.lineStyle(2, 0xff6a50, .55).strokeCircle(u.x, u.y, r);
                for (let i = 0; i < 3; i++) { const t = a + i * 2.094; g.lineStyle(3, 0xe8e8f0, .8).lineBetween(u.x, u.y, u.x + Math.cos(t) * r, u.y + Math.sin(t) * r * .7); }
            }
        }
        if ((u.undyingLeft ?? 0) > 0 && !stampVfxScaled(art, 'hawk_undying', u.x, vfxGroundY(u.y), 0, WARRIOR_ART.undying, 1, vfxLoopPhase('hawk_undying', clock)))
            g.lineStyle(2, 0xff4030, .5 + .3 * Math.sin(clock / 90)).strokeCircle(u.x, u.y - 4, 13);
    }
}
// Маг: усе намальовано в pixelfx (../pixelfx/src/fx/pyre/*, кліпи pyre_*); Вихор фенікса — арт mage_tornado.
// Розмір: px — скільки пікселів кліпу відповідає радіусу/довжині у світі (кліп масштабується під справжній радіус
// механіки); hero — × vfxHeroScale() для ефектів на котах і ворогах.
var MAGE_ART = Object.freeze({
    sigil:{px:20}, pillar:{px:16}, orbBurst:{px:20}, spread:{px:26}, ring:{px:76}, burst:{px:72}, phoenixBurst:{px:62},
    meteorFall:{px:40}, meteorImpact:{px:46}, pentagram:{px:52}, breath:{px:112}, jump:{px:64}, orbFly:{px:30},
    ignite:{hero:.8}, pressure:{hero:.75}, charmHit:{hero:.7}, rebirth:{hero:.9}, phoenix:{hero:.85}, shield:{hero:.85},
    orbIdle:{hero:.8}, wisp:{hero:.75}, hellmark:{hero:.7}, assault:{hero:.8}, charm:{hero:.6}
});
// Масштаб кліпу: world — радіус/довжина у світі (для px), інакше — розмір героя.
function mageArtScale(key, world = 0) { const v = MAGE_ART[key]; return v.px ? world / v.px : v.hero * vfxHeroScale(); }
function drawMagePerks(g, m, clock, art, fxArt = art) {
    const flick = t => .75 + .25 * Math.sin(clock / 60 + t), hs = vfxHeroScale(), now = m.enemies.clock;
    // Петля, прив'язана до об'єкта: seed розводить фази, щоб сусіди не блимали в такт.
    const loop = (pool, key, x, y, sc, alpha, seed = 0, angle = 0, flip = false) => stampVfxScaled(pool, 'pyre_' + key, x, y, angle, sc, alpha, vfxLoopPhase('pyre_' + key, clock + seed), flip);
    const once = (pool, key, x, y, sc, phase, angle = 0, flip = false) => stampVfxScaled(pool, 'pyre_' + key, x, y, angle, sc, 1, Math.min(.999, Math.max(0, phase)), flip);
    // Пекельна мітка: тавро під кожним палаючим ворогом, поки в загоні є картка.
    if (m.perks.best('mage.hellmark')) for (const e of m.enemies.list) {
        if (e.dead || (e.burnUntil ?? 0) <= now) continue;
        loop(art, 'hellmark', e.x, vfxGroundY(e.y), mageArtScale('hellmark'), Math.min(1, (e.burnUntil - now) / .4) * .9, (e.id ?? 0) * 71);
    }
    // Стовп вогню: сигіл під ціллю випалюється за час телеграфу.
    for (const p of m.pillars) {
        const k = clamp(1 - p.left / p.max, 0, 1);
        if (once(art, 'sigil', p.x, vfxGroundY(p.y), mageArtScale('sigil', MAGE_FIRE.pillar.radius * 1.4), k)) continue;
        const r = MAGE_FIRE.pillar.radius * (1.5 - .5 * k);
        g.lineStyle(1.5, 0xffa046, .4 + .5 * k).strokeCircle(p.x, p.y, r);
    }
    // Ритуал: пентаграма з рідкого вогню (кліп 1.5 с = життя ритуалу).
    for (const p of m.pentagrams) {
        if (once(art, 'pentagram', p.x, p.y, mageArtScale('pentagram', p.r), 1 - p.life / p.max)) continue;
        g.lineStyle(2, 0xff4a1a, .75).strokeCircle(p.x, p.y, p.r);
    }
    // Вогняний штурм: кільце полум'я під магом у Deployment.
    for (const u of m.mages) if (perkHas(u, 'mage.storm') && isDeployed(u) && !u.dead) loop(art, 'assault', u.x, vfxGroundY(u.y), mageArtScale('assault'), .9, (u.id ?? 0) * 113);
    for (const b of m.blasts) {
        const ph = 1 - b.life / b.max;
        const at = b.unit && !b.unit.dead ? b.unit : b.enemy && !b.enemy.dead ? b.enemy : b;
        let ok = false;
        if (b.kind === 'pillar') ok = once(fxArt, 'pillar', b.x, vfxGroundY(b.y), mageArtScale('pillar', b.r), ph);
        else if (b.kind === 'orb') ok = once(fxArt, 'orb_burst', b.x, vfxGroundY(b.y), mageArtScale('orbBurst', b.r), ph);
        else if (b.kind === 'meteor') ok = once(fxArt, 'meteor_impact', b.x, vfxGroundY(b.y), mageArtScale('meteorImpact', b.r), ph);
        else if (b.kind === 'ring') ok = once(art, 'fervor', b.x, vfxGroundY(b.y), mageArtScale('ring', b.r), ph);
        else if (b.kind === 'burst') ok = once(fxArt, 'salamander_burst', b.x, vfxGroundY(b.y), mageArtScale('burst', b.r), ph);
        else if (b.kind === 'phoenixBurst') ok = once(fxArt, 'phoenix_burst', b.x, vfxGroundY(b.y), mageArtScale('phoenixBurst', b.r), ph);
        else if (b.kind === 'phoenix') ok = once(fxArt, 'rebirth', at.x, vfxGroundY(at.y), mageArtScale('rebirth'), ph);
        else if (b.kind === 'spread') ok = once(art, 'spread', b.x, vfxGroundY(b.y), mageArtScale('spread', b.r), ph);
        else if (b.kind === 'ignite') ok = once(fxArt, 'ignite', at.x, vfxGroundY(at.y), mageArtScale('ignite'), ph);
        else if (b.kind === 'pressure') ok = once(fxArt, 'pressure', at.x, at.y - 8 * hs, mageArtScale('pressure'), ph);
        else if (b.kind === 'charm') ok = once(fxArt, 'charm_hit', b.x, b.y - 8 * hs, mageArtScale('charmHit'), ph);
        else if (b.kind === 'jump') { const d = Math.hypot(b.tx - b.x, b.ty - b.y), a = Math.atan2(b.ty - b.y, b.tx - b.x); ok = once(fxArt, 'wisp_jump', b.x, b.y - 10 * hs, mageArtScale('jump', d), ph, a, Math.cos(a) < 0); }
        if (ok) continue;
        // Без текстури — проста графіка.
        const k = b.life / b.max;
        if (b.kind === 'jump') g.lineStyle(2, 0xffb04a, .8 * k).lineBetween(b.x, b.y - 6, b.tx, b.ty - 6);
        else { const color = b.kind === 'phoenix' ? 0xffe08a : 0xff6a1a; g.lineStyle(b.kind === 'ring' ? 4 : 2.5, color, .85 * k).strokeCircle(at.x, at.y, b.r * (1.08 - .3 * k)); }
    }
    // Маги загону та їхні ілюзії (ЗЛ мага копіює й стиль АА).
    for (const u of [...m.mages, ...m.clones]) {
        const f = u.mf; if (!f) continue;
        const s = perkStyle(u);
        if (s === 'flame') {
            // Струмінь вогнемета з руки мага на всю дальність струї (кліп намальований направо; ліворуч — дзеркально по вертикалі).
            const hand = vfxContactAnchor('mage', u.x, u.y, f.flameAngle);
            if (f.firing && !loop(fxArt, 'breath', hand.x, hand.y, mageArtScale('breath', MAGE_FIRE.flame.range), .95, (u.id ?? 0) * 137, f.flameAngle, Math.cos(f.flameAngle) < 0)) {
                const c = MAGE_FIRE.flame, a = f.flameAngle;
                for (let i = 3; i >= 1; i--) {
                    const r = c.range * i / 3 * flick(i), w = c.halfAngle * (.7 + .1 * i);
                    g.fillStyle(i === 1 ? 0xffd27a : 0xff6a1a, .16 + .06 * (3 - i));
                    g.fillTriangle(u.x, u.y - 4, u.x + Math.cos(a - w) * r, u.y - 4 + Math.sin(a - w) * r, u.x + Math.cos(a + w) * r, u.y - 4 + Math.sin(a + w) * r);
                }
            }
            // Шкала енергії: позначки над магом (в ілюзій не малюємо).
            const n = m.flameMax(u), w = 3.2;
            for (let i = 0; i < (u.artClone ? 0 : n); i++) {
                const x = u.x - (n * w) / 2 + i * w, fill = clamp(f.energy - i, 0, 1);
                g.fillStyle(0x2a1a10, .7).fillRect(x, u.y - 24, w - .8, 3);
                if (fill > 0) g.fillStyle(0xff9a3a, .95).fillRect(x, u.y - 24, (w - .8) * fill, 3);
            }
        }
        if (s === 'orbs') for (let i = 0; i < f.orbs; i++) {
            // Запасені сфери кружляють навколо мага; дальні — за ним (тьмяніші).
            const a = clock / 500 + i * TAU / Math.max(1, f.orbs), x = u.x + Math.cos(a) * 12 * hs, y = u.y - 8 * hs + Math.sin(a) * 6 * hs;
            if (loop(fxArt, 'orb_idle', x, y, mageArtScale('orbIdle'), Math.sin(a) < 0 ? .7 : 1, i * 211 + (u.id ?? 0) * 31)) continue;
            g.fillStyle(0xff6a1a, .35).fillCircle(x, y, 4.2); g.fillStyle(0xffd27a, .95).fillCircle(x, y, 2.2);
        }
        // Щит саламандри: прозорість — скільки щита лишилось.
        if (f.sal) { const k = f.sal.amount / Math.max(1, f.sal.max); if (!loop(fxArt, 'shield', u.x, u.y - 4 * hs, mageArtScale('shield'), .45 + .45 * k, (u.id ?? 0) * 17)) g.lineStyle(2, 0xff7a2a, .45 + .4 * k).strokeCircle(u.x, u.y - 4, 13); }
        // Дар фенікса: вогняні крила за магом і щит; дуга-таймер 5 с.
        if (f.phoenix) {
            const p = f.phoenix, k = p.max ? p.shield / p.max : 0;
            if (!loop(art, 'phoenix', u.x, vfxGroundY(u.y), mageArtScale('phoenix'), .95, (u.id ?? 0) * 7))
                g.fillStyle(0xffe08a, .14 * flick(1)).fillCircle(u.x, u.y - 4, MAGE_FIRE.phoenix.pulseRadius);
            if (!loop(fxArt, 'shield', u.x, u.y - 4 * hs, mageArtScale('shield') * 1.15, .5 + .4 * k, (u.id ?? 0) * 17))
                g.lineStyle(2.5, 0xffc04a, .5 + .45 * k).strokeCircle(u.x, u.y - 4, 15);
            g.lineStyle(2, 0xffe08a, .8).beginPath();
            g.arc(u.x, u.y - 4, 19 * hs, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p.left / MAGE_FIRE.phoenix.time, 0, 1));
            g.strokePath();
        }
    }
    // Вогняне зачарування чекає на наступний удар кота.
    for (const u of m.perks.units) if (u.fireCharm > 0 && !loop(fxArt, 'charm', u.x + 6 * hs, u.y - 16 * hs, mageArtScale('charm'), 1, (u.id ?? 0) * 59)) g.fillStyle(0xff8a2a, .9 * flick(u.x)).fillCircle(u.x + 6, u.y - 14, 2.2);
    // Самонавідні сфери в польоті.
    for (const s of m.shots) {
        if (loop(fxArt, 'orb_fly', s.x, s.y, mageArtScale('orbFly', ORB_FLIGHT_LENGTH), 1, 0, Math.atan2(s.vy, s.vx), s.vx < 0)) continue;
        g.fillStyle(0xff6a1a, .35).fillCircle(s.x, s.y, 5.5); g.fillStyle(0xffd27a, 1).fillCircle(s.x, s.y, 2.8);
    }
    // Вихор фенікса: анімований вогняний торнадо (арт mage_tornado), трохи хитається; без арту — вогники.
    m.vortices.forEach((x, i) => {
        const k = Math.min(1, x.left / .4, x.age / .25), r = MAGE_FIRE.vortex.radius, sway = Math.sin(x.age * 7 + i) * .08;
        g.fillStyle(0x000000, .15 * k).fillEllipse(x.x, x.y + 2, r * 1.8, r * .7);
        if (art?.stamp('mage_tornado', x.x, x.y + 6, sway, r * 2.4, r * 3.1, .95 * k, ((clock / 650 + i * .37) % 1) * .999)) return;
        for (let i = 0; i < 3; i++) { const a = x.spin + i * TAU / 3; g.fillStyle(i ? 0xff6a1a : 0xffd27a, .55 * k).fillCircle(x.x + Math.cos(a) * r * .45, x.y - 6 + Math.sin(a) * r * .25, 4 - i * .6); }
        g.lineStyle(2, 0xff8a2a, .5 * k).strokeEllipse(x.x, x.y, r * 2, r * 1.1);
    });
    // Метеор: камінь падає згори на позначене місце, під ним — кільце-ціль і тінь.
    for (const t of m.meteors) {
        const k = 1 - t.left / t.max, r = MAGE_FIRE.meteor.radius;
        if (once(fxArt, 'meteor_fall', t.x, vfxGroundY(t.y), mageArtScale('meteorFall', r), k)) continue;
        g.lineStyle(2, 0xff5a1a, .3 + .6 * k).strokeCircle(t.x, t.y, r);
        const y = t.y - 160 * (1 - k);
        g.fillStyle(0xff6a1a, .5).fillCircle(t.x + 50 * (1 - k), y, 9); g.fillStyle(0xffd27a, .95).fillCircle(t.x + 50 * (1 - k), y, 5);
    }
    // Живий вогонь: дух полум'я на цілі.
    for (const s of m.sparks) {
        if (loop(fxArt, 'wisp', s.x, s.y - 12 * hs, mageArtScale('wisp'), 1, s.jumps * 97)) continue;
        g.fillStyle(0xff6a1a, .45).fillCircle(s.x, s.y - 10, 5 * flick(s.x)); g.fillStyle(0xffe08a, .95).fillCircle(s.x, s.y - 11, 2.4);
    }
}
// Самурай: удари стилів (samurai_arc, quickdraw, cleave), Йокогірі (warrior_spin), Блискавичний удар (spear),
// медитація (xp_pickup), Кровотеча (wound); без текстури — проста графіка.
function stampVfxWidth(pool, key, x, y, angle, width, alpha, phase) {
    const m = VFX_LAYOUT[key]; return !!(m && stampVfxScaled(pool, key, x, y, angle, width / m.w, alpha, phase));
}
function drawSamuraiPerks(g, sm, clock, art, fxArt = art) {
    for (const f of sm.fxList) {
        const p = Math.min(.999, 1 - f.life / f.max), k = 1 - p;
        // Біла підсвітка під спрайтом, щоб удар читався навіть дрібним.
        if (f.glow === 'arc') {
            const sweep = f.side > 0 ? [f.a0, f.a0 + (f.a1 - f.a0) * Math.min(1, p * 2.2)] : [f.a1 - (f.a1 - f.a0) * Math.min(1, p * 2.2), f.a1];
            g.lineStyle(7, 0x9fe6ff, .22 * k).beginPath(); g.arc(f.cx, f.cy, f.r, sweep[0], sweep[1]); g.strokePath();
            g.lineStyle(2.5, 0xffffff, .9 * k).beginPath(); g.arc(f.cx, f.cy, f.r, sweep[0], sweep[1]); g.strokePath();
        } else if (f.glow === 'line') {
            const t = Math.min(1, p * 2.5), x1 = f.x0 + (f.x1 - f.x0) * t, y1 = f.y0 + (f.y1 - f.y0) * t;
            g.lineStyle(7, 0x9fe6ff, .22 * k).lineBetween(f.x0, f.y0, x1, y1);
            g.lineStyle(2.5, 0xffffff, .95 * k).lineBetween(f.x0, f.y0, x1, y1);
        } else if (f.glow === 'slash') {
            const c = Math.cos(f.angle), s2 = Math.sin(f.angle);
            g.lineStyle(2.5, 0xffffff, .95 * k).lineBetween(f.x - c * f.r, f.y - s2 * f.r, f.x + c * f.r, f.y + s2 * f.r);
        }
        if (stampVfxWidth(fxArt, f.key, f.x, f.y, f.angle, f.size, 1, p)) continue;
        if (!f.glow) g.lineStyle(2, 0xffffff, .8 * k).strokeCircle(f.x, f.y, f.size * .3 * (.6 + p * .6));
    }
    // Ріжуча хвиля «Майстра меча».
    for (const w of sm.waves) {
        const ws = SAMURAI_PERKS.master.scale;
        g.lineStyle(6, 0x9fe6ff, .25).beginPath(); g.arc(w.x, w.y, 12 * ws, w.a - 1.15, w.a + 1.15); g.strokePath();
        g.lineStyle(2.5, 0xffffff, .95).beginPath(); g.arc(w.x, w.y, 12 * ws, w.a - 1.15, w.a + 1.15); g.strokePath();
        stampVfxWidth(fxArt, 'cleave', w.x, w.y - 3, w.a, 56 * ws, 1, Math.min(.999, .3 + (1 - Math.min(1, w.left * 2)) * .5));
    }
    // Кровотеча на ворогах: петля wound + краплі-стаки.
    for (const e of sm.bleeding) {
        const b = e.bleed; if (!b || e.dead) continue;
        if (!stampVfxWidth(art, 'wound', e.x, e.y - 6, 0, 16, .85, null)) g.fillStyle(0xb01818, .6).fillCircle(e.x, e.y - 6, 3);
        for (let i = 0; i < Math.min(10, b.stacks); i++) g.fillStyle(0xd02020, .95).fillRect(e.x - 10 + i * 2.1, e.y + 6, 1.4, 2);
    }
    for (const u of sm.samurai) {
        const s = u.sf; if (!s) continue;
        // Рампейдж: червоне кільце, поки діє +33% шансу криту.
        if (sm.clock < (s.rampUntil ?? 0)) g.lineStyle(2, 0xff4a4a, .6 + .3 * Math.sin(clock / 80)).strokeCircle(u.x, u.y - 4, 14);
        // Блискавичний удар: ламана блискавка від старту до голови, яскрава голова.
        const b = s.bolt;
        if (b && b.phase !== 'hold') {
            const sx = b.phase === 'go' ? b.x0 : b.tx, sy = b.phase === 'go' ? b.y0 : b.ty, dx = b.x - sx, dy = b.y - sy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
            const pts = [[sx, sy - 4]];
            for (let i = 1; i < 7; i++) { const t = i / 7, j = (((b.seed + i * 37 + Math.floor(clock / 40)) % 9) - 4) * 1.6; pts.push([sx + dx * t + nx * j, sy + dy * t + ny * j - 4]); }
            pts.push([b.x, b.y - 4]);
            for (const [w, col, al] of [[7, 0x7fd8ff, .3], [3, 0xdff6ff, .95], [1.2, 0xffffff, 1]]) { g.lineStyle(w, col, al).beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.strokePath(); }
            g.fillStyle(0xdff6ff, .45).fillCircle(b.x, b.y - 4, 9); g.fillStyle(0xffffff, 1).fillCircle(b.x, b.y - 4, 4);
            stampVfxWidth(fxArt, 'spear', b.x, b.y - 4, Math.atan2(dy, dx), 40, .9, null);
        }
        // Клинок мандрівника: заряд — кільце, що стискається; заряджено — пульсує.
        if (perkStyle(u) === 'wanderer') {
            if (s.charge > 0) { const k = 1 - s.charge / SAMURAI_PERKS.wanderer.delay; g.lineStyle(1.5, 0xdff6ff, .3 + .5 * k).strokeCircle(u.x, u.y - 4, 18 - 8 * k); }
            else if (!(s.flurry > 0)) { const pl = .6 + .4 * Math.sin(clock / 90); g.lineStyle(2, 0xffffff, .8 * pl).strokeCircle(u.x, u.y - 4, 10); g.fillStyle(0xdff6ff, .15 * pl).fillCircle(u.x, u.y - 4, 10); }
        }
        // Концентрація: світлі риски над головою.
        for (let i = 0; i < s.focus; i++) g.fillStyle(0xbfe6ff, .95).fillRect(u.x - s.focus * 1.6 + i * 3.2, u.y - 22, 2.2, 2.2);
        if (s.meditating) g.lineStyle(1, 0xbfe6ff, .35 + .2 * Math.sin(clock / 300)).strokeCircle(u.x, u.y - 2, 14);
        if ((s.immortal ?? 0) > 0) g.lineStyle(2, 0xffe08a, .8).strokeCircle(u.x, u.y - 4, 15);
    }
}
// Розбійниця: удари стилів (dagger, rogue_flurry), ножі й голки, бомби, склянки, серпи тіні,
// Отрута (зелені краплі) і Надріз від Голок (червона риска) на ворогах.
var GROUND_DUST_COLORS = Object.freeze([0xd9c49a, 0xbfa57c, 0x9c8462]);
/**
 * Невеликий пил із землі на місці відриву: клубки низько розходяться в боки (зі світлішою верхівкою)
 * і кілька крихт злітають дугою. p — 0…1 прогрес, size — розліт у world units, seed — розкид форми.
 */
function drawGroundDust(g, x, y, size, p, seed) {
    const ease = 1 - (1 - p) ** 3, fade = Math.min(1, (1 - p) * 1.8), rnd = i => ((seed * 29 + i * 53) % 17) / 17;
    for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1, reach = .25 + .75 * rnd(i);
        const px = x + side * size * reach * ease, py = y - (.5 + 3.5 * rnd(i + 7)) * ease;
        const r = (1.6 + 1.8 * rnd(i + 3)) * (.55 + .75 * ease);
        g.fillStyle(GROUND_DUST_COLORS[2], .55 * fade).fillCircle(px, py, r);
        g.fillStyle(GROUND_DUST_COLORS[0], .7 * fade).fillCircle(px - r * .25, py - r * .3, r * .55);
    }
    // Крихти: вилітають угору-вбік і падають назад.
    for (let i = 0; i < 5; i++) {
        const side = i % 2 ? 1 : -1, px = x + side * size * (.3 + .9 * rnd(i + 11)) * ease, py = y - (5 + 5 * rnd(i + 5)) * Math.sin(Math.PI * Math.min(1, p * 1.2));
        g.fillStyle(GROUND_DUST_COLORS[1], .9 * fade).fillRect(Math.round(px), Math.round(py), 1, 1);
    }
}
/**
 * Червоний Х розбійниці: два вигнуті надрізи — спершу «\», трохи пізніше «/». Кожен швидко прорізається
 * (гострий кінчик іде вперед), тримається мить і тане; лінія звужується до кінців.
 * p — 0…1 прогрес, s — піврозмах у world units, tilt — нахил усього Х, рад.
 */
function drawXSlash(g, x, y, s, tilt, p) {
    const strokes = [{from:0, a:-Math.PI * .75, bow:1}, {from:.22, a:-Math.PI * .25, bow:-1}];
    const draw = .28, hold = .2;
    for (const st of strokes) {
        const local = (p - st.from) / (1 - st.from); if (local <= 0) continue;
        const grow = Math.min(1, local / draw), fade = local < draw + hold ? 1 : Math.max(0, 1 - (local - draw - hold) / (1 - draw - hold));
        if (fade <= 0) continue;
        const a = st.a + tilt, dx = Math.cos(a) * s, dy = Math.sin(a) * s;
        // Квадратична крива від (x+d) до (x−d), вигнута вбік; контрольна точка зсунута перпендикулярно.
        const cx = x - dy * .45 * st.bow, cy = y + dx * .45 * st.bow, n = 12, pts = [];
        for (let i = 0; i <= Math.ceil(n * grow); i++) {
            const t = Math.min(grow, i / n), u = 1 - t;
            pts.push([u * u * (x + dx) + 2 * u * t * cx + t * t * (x - dx), u * u * (y + dy) + 2 * u * t * cy + t * t * (y - dy)]);
        }
        for (const [w, col, al] of [[5, 0x5a0008, .45], [2.6, 0xe0141e, .95], [1, 0xffb0a8, .9]]) {
            for (let i = 1; i < pts.length; i++) {
                const t = i / n, taper = Math.sin(Math.PI * Math.min(1, t)) * .8 + .2;
                g.lineStyle(Math.max(.6, w * taper * (.6 + .4 * fade)), col, al * fade).lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
            }
        }
    }
}
// Мушкетерка: спалахи, вибухи пороху й гранат (bomb_blast), Останній аргумент (конус), Запальний постріл (вогняна лінія), гранати в польоті.
function drawGunnerPerks(g, gp, clock, fxArt) {
    for (const f of gp.fxList) {
        const p = Math.min(.999, 1 - f.life / f.max), k = 1 - p;
        if (f.cone) {
            g.fillStyle(0xffd08a, .35 * k).slice(f.cx, f.cy, f.r * Math.min(1, p * 3), f.a0, f.a1, false).fillPath();
            g.lineStyle(2, 0xfff0c0, .8 * k).beginPath(); g.arc(f.cx, f.cy, f.r * Math.min(1, p * 3), f.a0, f.a1); g.strokePath();
            stampVfxWidth(fxArt, 'rifleHit', f.cx + Math.cos(f.angle) * 8, f.cy + Math.sin(f.angle) * 8, f.angle, 30, 1, p);
            continue;
        }
        if (f.key === 'ring') { g.lineStyle(2.5 * k + .5, f.color ?? 0xffffff, .9 * k).strokeCircle(f.x, f.y, f.size * (.3 + .7 * p)); continue; }
        // «БАХ» 6-го пострілу рулетки: червона зірка-спалах, що росте й тане.
        if (f.key === 'bang') {
            const r = f.size * (.6 + .6 * Math.min(1, p * 3)), pts = [];
            for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * .45 : r; pts.push({x:f.x + Math.cos(a) * rr, y:f.y + Math.sin(a) * rr}); }
            g.fillStyle(0xff3a2a, .9 * k).fillPoints(pts, true); g.fillStyle(0xffe07a, k).fillCircle(f.x, f.y, r * .35);
            continue;
        }
        if (f.key === 'fireline') {
            const c = Math.cos(f.angle), s = Math.sin(f.angle), len = f.len * Math.min(1, p * 4);
            g.lineStyle(f.width, 0xff5a1a, .35 * k).lineBetween(f.x, f.y, f.x + c * len, f.y + s * len);
            g.lineStyle(f.width * .4, 0xffd27a, .9 * k).lineBetween(f.x, f.y, f.x + c * len, f.y + s * len);
            continue;
        }
        if (stampVfxWidth(fxArt, f.key, f.x, f.y, f.angle, f.size, 1, p)) continue;
        g.lineStyle(2, 0xffe0a0, .8 * k).strokeCircle(f.x, f.y, f.size * .3 * (.6 + p * .6));
    }
    // Російська рулетка: 6 позначок над головою — скільки пострілів до великого; наступний 6-й — позначки червоні й блимають.
    for (const u of gp.gunners) {
        if (perkStyle(u) !== 'roulette') continue;
        const done = (u.gf?.shots ?? 0) % GUNNER_PERKS.roulette.every, armed = done === GUNNER_PERKS.roulette.every - 1, blink = armed && Math.floor(clock / 120) % 2 === 0;
        for (let i = 0; i < GUNNER_PERKS.roulette.every; i++) {
            const x = u.x - 7.5 + i * 3, y = u.y - 24;
            g.fillStyle(armed ? (blink ? 0xff3a2a : 0xffb0a0) : i < done ? 0xffe0a0 : 0x2a2a2a, armed || i < done ? 1 : .6).fillCircle(x, y, 1.1);
        }
    }
    for (const n of gp.grenades) {
        // Сірий димний слід Підстволки: від дула до гранати, старіші точки тьмяніші; зникає, коли граната вибухає.
        for (let i = 1; i < n.trail.length; i++) { const a = n.trail[i - 1], b = n.trail[i], f = i / n.trail.length; g.lineStyle(1 + 1.6 * f, 0x8c8c8c, .2 + .45 * f).lineBetween(a.x, a.y, b.x, b.y); }
        const y = n.y - 3 - (n.arc ?? 0);
        g.fillStyle(0x000000, .25).fillEllipse(n.x, n.y + 2, 6, 3);
        g.fillStyle(0x3a4a2a, 1).fillCircle(n.x, y, 2.6); g.fillStyle(0xffd060, 1).fillCircle(n.x + 1.5, y - 2, 1);
    }
}
function drawRoguePerks(g, rp, clock, art, fxArt = art) {
    for (const f of rp.fxList) {
        const p = Math.min(.999, 1 - f.life / f.max), k = 1 - p, col = f.color ?? 0xe6d2ff;
        // Пил відриву (Нічне полювання): кілька піксельних клубків розходяться по землі вбоки й угору, тануть.
        if (f.key === 'dust') { drawGroundDust(g, f.x, f.y, f.size, p, f.seed ?? 0); continue; }
        if (f.key === 'xslash') { drawXSlash(g, f.x, f.y, f.size, f.angle, p); continue; }
        if (f.glow === 'arc') {
            const sweep = f.side > 0 ? [f.a0, f.a0 + (f.a1 - f.a0) * Math.min(1, p * 2.4)] : [f.a1 - (f.a1 - f.a0) * Math.min(1, p * 2.4), f.a1];
            g.lineStyle(6, 0xb58cff, .22 * k).beginPath(); g.arc(f.cx, f.cy, f.r, sweep[0], sweep[1]); g.strokePath();
            g.lineStyle(2, 0xffffff, .9 * k).beginPath(); g.arc(f.cx, f.cy, f.r, sweep[0], sweep[1]); g.strokePath();
        } else if (f.glow === 'line') {
            const t = Math.min(1, p * 3), x1 = f.x0 + (f.x1 - f.x0) * t, y1 = f.y0 + (f.y1 - f.y0) * t;
            g.lineStyle(6, 0xb58cff, .22 * k).lineBetween(f.x0, f.y0, x1, y1);
            g.lineStyle(2, col, .95 * k).lineBetween(f.x0, f.y0, x1, y1);
        }
        if (stampVfxWidth(fxArt, f.key, f.x, f.y, f.angle, f.size, f.key === 'smoke' ? .7 : 1, p)) continue;
        if (!f.glow) g.lineStyle(2, col, .8 * k).strokeCircle(f.x, f.y, f.size * .3 * (.6 + p * .6));
    }
    // Ножі (Віяло) і голки (стиль).
    for (const b of rp.blades) {
        const c = Math.cos(b.a), s = Math.sin(b.a), len = b.kind === 'needle' ? 9 : 6;
        if (b.kind === 'knife' && stampVfxWidth(fxArt, 'dagger', b.x, b.y - 3, b.a, 14, 1, .5)) continue;
        g.lineStyle(b.kind === 'needle' ? 1.5 : 2, b.kind === 'needle' ? 0xd8ffd0 : 0xffffff, 1).lineBetween(b.x - c * len, b.y - 3 - s * len, b.x, b.y - 3);
        g.fillStyle(0xffffff, 1).fillCircle(b.x, b.y - 3, 1.2);
    }
    // Бомби: у польоті — дугою, на землі — гніт блимає частіше перед вибухом.
    const tint = {poison:0x6fd04a, frag:0xffd04a, napalm:0xff6a2a};
    for (const b of rp.bombs) {
        const y = b.y - 3 - (b.arc ?? 0);
        g.fillStyle(0x000000, .25).fillEllipse(b.x, b.y + 2, 9, 4);
        // Спрайт бомби з палаючим ґнотом (колір — за типом арсеналу); прив'язка — низ тіла бомби.
        const key = ROGUE_BOMB_ART[b.type] ?? 'bomb_black';
        if (!stampVfxScaled(fxArt, key, b.x, y + 4, 0, ROGUE_BOMB_ART_SCALE * vfxHeroScale(), 1, vfxLoopPhase(key, clock))) {
            g.fillStyle(0x2a2630, 1).fillCircle(b.x, y, 4.5); g.lineStyle(1.2, tint[b.type] ?? 0x9a8cb0, 1).strokeCircle(b.x, y, 4.5);
        }
        if (b.landed) {
            const rate = 120 + 600 * Math.max(0, b.fuse) / ROGUE_PERKS.bomb.fuse, on = Math.floor(clock / rate) % 2 === 0;
            if (on) g.fillStyle(0xffe08a, 1).fillCircle(b.x + 2.5, y - 5, 1.8);
            g.lineStyle(1, tint[b.type] ?? 0xffffff, .25 + .25 * (1 - b.fuse / ROGUE_PERKS.bomb.fuse)).strokeCircle(b.x, b.y, ROGUE_PERKS.bomb.radius);
        }
    }
    // Склянки: зелене світіння під спрайтом зілля (rogue_vial, петля); без текстури — проста склянка.
    for (const v of rp.vials) {
        const bob = Math.sin(clock / 220) * 1.2, a = Math.min(1, v.life);
        g.fillStyle(0x6fd04a, .25 * a).fillCircle(v.x, v.y, 7);
        if (stampVfxScaled(fxArt, 'rogue_vial', v.x, v.y + bob, 0, ROGUE_VIAL_ART_SCALE * vfxHeroScale(), a, vfxLoopPhase('rogue_vial', clock))) continue;
        g.fillStyle(0x9cff7a, .95 * a).fillRect(v.x - 2.5, v.y - 6 + bob, 5, 6); g.fillStyle(0xe8e8e8, a).fillRect(v.x - 1.5, v.y - 9 + bob, 3, 3);
    }
    // Серпи тіні (саму тінь малює squad-view.drawShadowDouble).
    for (const s of rp.sickles) {
        // Спрайт півмісяця (пік кліпу rogue_sickle), що обертається; без текстури — дуга.
        if (stampVfxScaled(fxArt, 'rogue_sickle', s.x, s.y - 3, s.spin, ROGUE_SICKLE_ART_SCALE * vfxHeroScale(), 1, VFX_CLIPS.rogue_sickle?.peak ?? null)) continue;
        g.lineStyle(2.2, 0xe6d2ff, .95).beginPath(); g.arc(s.x, s.y - 3, 5, s.spin, s.spin + 3.6); g.strokePath();
        g.fillStyle(0xffffff, .9).fillCircle(s.x + Math.cos(s.spin) * 5, s.y - 3 + Math.sin(s.spin) * 5, 1.4);
    }
    // Отрута: зелені краплі-стаки; Надріз: червона риска, що наливається до спрацювання.
    for (const e of rp.poisoned) {
        const p = e.poison; if (!p || e.dead) continue;
        for (let i = 0; i < p.stacks; i++) g.fillStyle(0x7fe05a, .95).fillCircle(e.x - (p.stacks - 1) * 2.2 + i * 4.4, e.y - 16, 1.6);
    }
    for (const e of rp.notched) {
        const n = e.notch; if (!n || e.dead) continue;
        const k = 1 - Math.max(0, n.at - rp.clock) / ROGUE_PERKS.notch.delay;
        g.lineStyle(2, 0xff3a3a, .5 + .5 * k).lineBetween(e.x - 5, e.y - 9, e.x + 5, e.y - 1);
    }
}
