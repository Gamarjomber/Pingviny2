'use strict';
// Імпорт PixelLab VFX (2026-11-29) з assets/vfx/<папка>/ у формат гри:
// vfx/rc3757/<key>.png (пік) + <key>_N.png, записи в manifest.json, combatArtTextures, VFX_CLIPS, VFX_LAYOUT.
// Кадри не змінюються (ні тону, ні альфи). Повторний запуск перезаписує ті самі ключі.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), assets = path.join(root, 'assets');
const bootPath = path.join(root, 'src/engine/bootstrap-assets.js');

// key: [папка, точка прив'язки в кадрі (px), петля, ім'я файлу листа (за замовчуванням = папка)]
// Аргументи командного рядка — ключі, які імпортувати (без аргументів — усі).
const CLIPS = {
    hammer_spin:     ['paladin_hammer_spin',   [20, 20],  true],
    flame_pillar:    ['flame_pillar_burst',    [31, 99],  false],
    fire_shield:     ['fire_absorb_shield',    [45, 55],  true],
    light_dome:      ['light_dome_pop',        [50, 66],  false],
    wax_pentagram:   ['wax_pentagram',         [48, 54],  false],
    meteor_strike:   ['meteor_strike_camera',  [55, 133], false],
    signal_flare:    ['signal_flare_arrow',    [41, 200], false],
    plasma_barrier:  ['plasma_barrier_arc',    [65, 52],  true],
    priest_barrier:  ['priest_light_barrier',  [14, 43],  true],
    paladin_barrier: ['paladin_light_barrier', [40, 40],  true],
    // Розбійниця: бомби (картки «Бомба», «Сюрприз», арсенали) і їхній вибух. Бомба: прив'язка — низ тіла.
    bomb_black:      ['bomb_fuse',             [9, 26],   true, 'bomb_black'],
    bomb_red:        ['bomb_fuse',             [9, 26],   true, 'bomb_red'],
    bomb_green:      ['bomb_fuse',             [9, 26],   true, 'bomb_green_star'],
    bomb_blue:       ['bomb_fuse',             [9, 26],   true, 'bomb_blue'],
    bomb_blast:      ['bomb_explosion',        [45, 42],  false, 'bomb_explosion'],
    // Стокові ассети (assets/stock): серп тіні розбійниці — «Pixel Art Animations - Slashes», Slash 3 color3 64×64;
    // склянка розбійниці — зілля торговця з «EPIC RPG World Pack — Ancient Ruins» (32×32, 8 кадрів).
    rogue_sickle:    ['stock_slashes',         [33, 28],  false, 'rogue_sickle'],
    rogue_vial:      ['stock_potion',          [15, 20],  true,  'rogue_vial'],
    // АА ближників (PixelLab VFX workbench, 2026-12-04): замінюють затички-дуги RC37.57. Усі дивляться вправо (+x),
    // гра повертає їх за кутом удару; прив'язка — центр ефекту, у mace_smash — точка удару об землю.
    cleave:          ['pixellab_melee',        [33, 48],  false, 'warrior_slash'],
    quickdraw:       ['pixellab_melee',        [59, 28],  false, 'samurai_iaido'],
    cross:           ['pixellab_melee',        [36, 32],  false, 'samurai_cross'],
    samurai_arc:     ['pixellab_melee',        [33, 45],  false, 'samurai_arc'],
    knight_bash:     ['pixellab_melee',        [32, 41],  false, 'shield_bash'],
    mace_smash:      ['pixellab_melee',        [41, 53],  false, 'mace_smash'],
    rogue_slash:     ['pixellab_melee',        [30, 21],  false, 'rogue_slash'],
    // Воїн (pixelfx, код ефектів — ../pixelfx/src/fx/hawk/*, листи — records/hawk/<n>/<n>.png|json): власні ключі hawk_*,
    // спільні cleave/warrior_spin (самурай, боси, класовий скіл) не змінюються. Прив'язка — pivot із JSON листа.
    hawk_cleave:      ['pixelfx_hawk', [48, 58], false, 'cleave'],
    hawk_frenzy:      ['pixelfx_hawk', [56, 56], false, 'frenzy'],
    hawk_whirl:       ['pixelfx_hawk', [74, 52], false, 'whirl'],
    hawk_bladestorm:  ['pixelfx_hawk', [68, 50], true,  'bladestorm'],
    hawk_rupture:     ['pixelfx_hawk', [10, 50], false, 'rupture'],
    hawk_warcry:      ['pixelfx_hawk', [102, 114], false, 'warcry'],
    hawk_rage:        ['pixelfx_hawk', [28, 46], false, 'rage'],
    hawk_leap:        ['pixelfx_hawk', [60, 52], false, 'leap'],
    hawk_slam:        ['pixelfx_hawk', [88, 70], false, 'slam'],
    hawk_axe:         ['pixelfx_hawk', [18, 18], true,  'axe'],
    hawk_undying:     ['pixelfx_hawk', [36, 70], true,  'undying'],
    hawk_taunt:       ['pixelfx_hawk', [72, 80], false, 'taunt'],
    hawk_excalibur:   ['pixelfx_hawk', [6, 34], false, 'excalibur'],
    hawk_excal_scar:  ['pixelfx_hawk', [6, 28], false, 'excalibur-scar'],
    hawk_excal_call:  ['pixelfx_hawk', [62, 158], false, 'excalibur-call'],
    hawk_excal_aura:  ['pixelfx_hawk', [32, 68], true, 'excalibur-aura'],
    hawk_wave:        ['pixelfx_hawk', [56, 42], true, 'wave'],
    hawk_wave_holy:   ['pixelfx_hawk', [56, 42], true, 'wave-holy'],
    // Мисливець (pixelfx ../pixelfx/src/fx/hunt/*): мітка, наконечники, сітка, капкан, яструб, ріг, засідка.
    hunt_mark:        ['pixelfx_hawk', [24, 50], true, 'hunt_mark'],
    hunt_bleed:       ['pixelfx_hawk', [20, 18], false, 'hunt_bleed'],
    hunt_claws:       ['pixelfx_hawk', [30, 28], false, 'hunt_claws'],
    hunt_dynamite:    ['pixelfx_hawk', [52, 66], false, 'hunt_dynamite'],
    hunt_tar:         ['pixelfx_hawk', [52, 62], false, 'hunt_tar'],
    hunt_herbs:       ['pixelfx_hawk', [32, 66], false, 'hunt_herbs'],
    hunt_net:         ['pixelfx_hawk', [42, 28], true, 'hunt_net'],
    hunt_trap:        ['pixelfx_hawk', [26, 17], true, 'hunt_trap'],
    hunt_trap_snap:   ['pixelfx_hawk', [40, 34], false, 'hunt_trap_snap'],
    hunt_hawk:        ['pixelfx_hawk', [24, 24], true, 'hunt_hawk'],
    hunt_intercept:   ['pixelfx_hawk', [28, 24], false, 'hunt_intercept'],
    hunt_horn:        ['pixelfx_hawk', [70, 64], false, 'hunt_horn'],
    hunt_hide:        ['pixelfx_hawk', [30, 30], true, 'hunt_hide'],
    hunt_rustle:      ['pixelfx_hawk', [32, 40], false, 'hunt_rustle'],
    hunt_glint:       ['pixelfx_hawk', [14, 26], false, 'hunt_glint'],
    hunt_blood:       ['pixelfx_hawk', [14, 26], false, 'hunt_blood'],
    // Скальд «Сагописець» (pixelfx src/fx/saga/*)
    saga_barrow:      ['pixelfx_hawk', [50, 56], true, 'saga_barrow'],
    saga_carve:       ['pixelfx_hawk', [26, 32], false, 'saga_carve'],
    saga_doom1:       ['pixelfx_hawk', [20, 52], true, 'saga_doom1'],
    saga_doom2:       ['pixelfx_hawk', [20, 52], true, 'saga_doom2'],
    saga_doom3:       ['pixelfx_hawk', [20, 52], true, 'saga_doom3'],
    saga_feud:        ['pixelfx_hawk', [14, 14], true, 'saga_feud'],
    saga_feud_hit:    ['pixelfx_hawk', [26, 24], false, 'saga_feud_hit'],
    saga_galdr:       ['pixelfx_hawk', [24, 50], true, 'saga_galdr'],
    saga_galdr_break: ['pixelfx_hawk', [30, 30], false, 'saga_galdr_break'],
    saga_horn:        ['pixelfx_hawk', [12, 36], false, 'saga_horn'],
    saga_mead:        ['pixelfx_hawk', [28, 62], false, 'saga_mead'],
    saga_nith:        ['pixelfx_hawk', [38, 70], true, 'saga_nith'],
    saga_nith_plant:  ['pixelfx_hawk', [58, 46], false, 'saga_nith_plant'],
    saga_norns:       ['pixelfx_hawk', [30, 92], false, 'saga_norns'],
    saga_oath:        ['pixelfx_hawk', [16, 14], true, 'saga_oath'],
    saga_oath_broken: ['pixelfx_hawk', [24, 18], false, 'saga_oath_broken'],
    saga_oath_kept:   ['pixelfx_hawk', [32, 74], false, 'saga_oath_kept'],
    saga_reap:        ['pixelfx_hawk', [36, 76], false, 'saga_reap'],
    saga_rowers:      ['pixelfx_hawk', [32, 50], false, 'saga_rowers'],
    saga_rune0:       ['pixelfx_hawk', [12, 22], true, 'saga_rune0'],
    saga_rune1:       ['pixelfx_hawk', [12, 22], true, 'saga_rune1'],
    saga_rune2:       ['pixelfx_hawk', [12, 22], true, 'saga_rune2'],
    saga_rune3:       ['pixelfx_hawk', [12, 22], true, 'saga_rune3'],
    saga_rune4:       ['pixelfx_hawk', [12, 22], true, 'saga_rune4'],
    saga_storm:       ['pixelfx_hawk', [94, 84], true, 'saga_storm'],
    saga_storm_start: ['pixelfx_hawk', [92, 88], false, 'saga_storm_start'],
    saga_wall:        ['pixelfx_hawk', [20, 12], true, 'saga_wall'],
    // Маг (pixelfx, код — ../pixelfx/src/fx/pyre/*): стилі АА, бафи, автокасти; Вихор фенікса лишається на mage_tornado.
    pyre_assault:         ['pixelfx_hawk', [26, 26], true, 'pyre_assault'],
    pyre_breath:          ['pixelfx_hawk', [6, 72], true, 'pyre_breath'],
    pyre_charm:           ['pixelfx_hawk', [11, 11], true, 'pyre_charm'],
    pyre_charm_hit:       ['pixelfx_hawk', [22, 22], false, 'pyre_charm_hit'],
    pyre_fervor:          ['pixelfx_hawk', [88, 64], false, 'pyre_fervor'],
    pyre_hellmark:        ['pixelfx_hawk', [16, 12], true, 'pyre_hellmark'],
    pyre_ignite:          ['pixelfx_hawk', [18, 44], false, 'pyre_ignite'],
    pyre_meteor_fall:     ['pixelfx_hawk', [58, 248], false, 'pyre_meteor_fall'],
    pyre_meteor_impact:   ['pixelfx_hawk', [72, 82], false, 'pyre_meteor_impact'],
    pyre_orb_burst:       ['pixelfx_hawk', [30, 32], false, 'pyre_orb_burst'],
    pyre_orb_fly:         ['pixelfx_hawk', [38, 12], true, 'pyre_orb_fly'],
    pyre_orb_idle:        ['pixelfx_hawk', [9, 14], true, 'pyre_orb_idle'],
    pyre_pentagram:       ['pixelfx_hawk', [66, 52], false, 'pyre_pentagram'],
    pyre_phoenix:         ['pixelfx_hawk', [42, 50], true, 'pyre_phoenix'],
    pyre_phoenix_burst:   ['pixelfx_hawk', [74, 58], false, 'pyre_phoenix_burst'],
    pyre_pillar:          ['pixelfx_hawk', [36, 104], false, 'pyre_pillar'],
    pyre_pressure:        ['pixelfx_hawk', [28, 20], false, 'pyre_pressure'],
    pyre_rebirth:         ['pixelfx_hawk', [56, 72], false, 'pyre_rebirth'],
    pyre_salamander_burst:['pixelfx_hawk', [92, 72], false, 'pyre_salamander_burst'],
    pyre_shield:          ['pixelfx_hawk', [26, 26], true, 'pyre_shield'],
    pyre_sigil:           ['pixelfx_hawk', [26, 20], false, 'pyre_sigil'],
    pyre_spread:          ['pixelfx_hawk', [42, 40], false, 'pyre_spread'],
    pyre_wisp:            ['pixelfx_hawk', [12, 24], true, 'pyre_wisp'],
    pyre_wisp_jump:       ['pixelfx_hawk', [14, 24], false, 'pyre_wisp_jump'],
};

// ── мінімальний PNG (RGBA8, без інтерлейсу) ──
function decodePng(buf) {
    let pos = 8, w, h, idat = [];
    while (pos < buf.length) {
        const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
        if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('need RGBA8 non-interlaced'); }
        if (type === 'IDAT') idat.push(data);
        pos += 12 + len;
    }
    const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * 4, out = Buffer.alloc(stride * h);
    for (let y = 0; y < h; y++) {
        const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), row = y * stride;
        for (let x = 0; x < stride; x++) {
            const a = x >= 4 ? out[row + x - 4] : 0, b = y ? out[row - stride + x] : 0, c = x >= 4 && y ? out[row - stride + x - 4] : 0;
            let v = src[x];
            if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
            else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
            out[row + x] = v & 255;
        }
    }
    return {w, h, data: out};
}
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function encodePng({w, h, data}) {
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
    const raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}
function crop(img, x, y, w, h) {
    const data = Buffer.alloc(w * h * 4);
    for (let r = 0; r < h; r++) img.data.copy(data, r * w * 4, ((y + r) * img.w + x) * 4, ((y + r) * img.w + x + w) * 4);
    return {w, h, data};
}
function bbox(img) {
    let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.data[(y * img.w + x) * 4 + 3] >= 12) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
const energy = img => { let s = 0; for (let i = 0; i < img.data.length; i += 4) s += img.data[i + 3] * (Math.max(img.data[i], img.data[i + 1], img.data[i + 2]) / 255) ** 2; return s; };

let boot = fs.readFileSync(bootPath, 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(assets, 'manifest.json'), 'utf8'));
const clipsRe = /var VFX_CLIPS = (\{[^\n]+\});/, layoutRe = /var VFX_LAYOUT = (\{[^\n]+\});/;
const clips = JSON.parse(boot.match(clipsRe)[1]), layouts = JSON.parse(boot.match(layoutRe)[1]);
const r6 = v => Math.round(v * 1e6) / 1e6;

const only = process.argv.slice(2);
for (const [key, [folder, [ax, ay], loop, file = folder]] of Object.entries(CLIPS)) {
    if (only.length && !only.includes(key)) continue;
    const dir = path.join(assets, 'vfx', folder), sheet = decodePng(fs.readFileSync(path.join(dir, file + '.png')));
    let frames;
    const atlas = path.join(dir, file + '.json');
    if (fs.existsSync(atlas)) frames = JSON.parse(fs.readFileSync(atlas, 'utf8')).frames.map(f => ({...f.frame, duration: f.duration}));
    else frames = Array.from({length: sheet.w / sheet.h}, (_, i) => ({x: i * sheet.h, y: 0, w: sheet.h, h: sheet.h, duration: 70}));
    const pics = frames.map(f => crop(sheet, f.x, f.y, f.w, f.h)), durations = frames.map(f => f.duration);
    // прибрати старі файли цього ключа
    boot = boot.replace(new RegExp('^    ' + key + '(?:_\\d+)?: "__SHADOW_ASSET_vfx/rc3757/[^\\n]+\\n', 'gm'), '');
    for (const [id, m] of Object.entries(manifest)) if (new RegExp('^vfx/rc3757/' + key + '(?:_\\d+)?\\.png$').test(m.file)) { fs.rmSync(path.join(assets, m.file), {force: true}); delete manifest[id]; }
    const peak = pics.reduce((best, p, i) => energy(p) > energy(pics[best]) ? i : best, 0), entries = [];
    for (const [suffix, im] of [['', pics[peak]], ...pics.map((im, i) => ['_' + i, im])]) {
        const name = key + suffix, file = `vfx/rc3757/${name}.png`, bytes = encodePng(im);
        fs.writeFileSync(path.join(assets, file), bytes);
        manifest['vfx59_' + name] = {file, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), width: im.w, height: im.h, mode: 'RGBA'};
        entries.push(`    ${name}: "__SHADOW_ASSET_${file}__",\n`);
    }
    boot = boot.replace('var combatArtTextures = {', 'var combatArtTextures = {\n' + entries.join(''));
    const total = durations.reduce((a, b) => a + b, 0); let t = 0;
    const ends = durations.map(d => r6((t += d) / total)); ends[ends.length - 1] = 1;
    const boxes = pics.map(bbox).filter(Boolean), w = pics[0].w, h = pics[0].h;
    const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1])), x1 = Math.max(...boxes.map(b => b[2])), y1 = Math.max(...boxes.map(b => b[3]));
    layouts[key] = {w: x1 - x0, h: y1 - y0, ox: r6(ax / w), oy: r6(ay / h), tw: w, th: h};
    // smooth:false — піксель-арт, nearest-фільтр і без «презентаційної» перемотки фаз.
    clips[key] = {ends, ms: Math.round(total), loop, aspect: w / h, smooth: false, peak: r6((ends[peak] + (peak ? ends[peak - 1] : 0)) / 2)};
    console.log(key, pics.length, 'frames', Math.round(total) + 'ms', 'peak', peak, 'bbox', layouts[key].w + 'x' + layouts[key].h);
}
boot = boot.replace(clipsRe, () => 'var VFX_CLIPS = ' + JSON.stringify(clips) + ';').replace(layoutRe, () => 'var VFX_LAYOUT = ' + JSON.stringify(layouts) + ';');
fs.writeFileSync(bootPath, boot);
fs.writeFileSync(path.join(assets, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
