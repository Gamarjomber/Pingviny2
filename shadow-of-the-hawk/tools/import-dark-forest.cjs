#!/usr/bin/env node
// Імпорт пака «Тёмный лес: 13 арен» (efb_dark_forest_prod) у гру.
//   node tools/import-dark-forest.cjs <шлях до розпакованої теки efb_prod>
// Копіює ground/foreground/occluders і листи вогню в assets/arenas/, ворогів без власних спрайтів
// (lizard, ratman) — у assets/sprites/, будує прямокутники колізії з collision.png і пише
// згенерований src/data/arena-pack.js. Прев'ю, _reference_full і python-інструменти пака не беруться.
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const src = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(src, 'zones'))) { console.error('usage: node tools/import-dark-forest.cjs <efb_prod dir>'); process.exit(1); }

/** Мінімальний PNG-декодер (8 біт, без interlace): повертає {width,height,channels,data}. */
function decodePng(file) {
    const b = fs.readFileSync(file);
    let p = 8, width = 0, height = 0, depth = 0, type = 0, palette = null; const idat = [];
    while (p < b.length) {
        const len = b.readUInt32BE(p), tag = b.toString('ascii', p + 4, p + 8), body = b.subarray(p + 8, p + 8 + len);
        if (tag === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); depth = body[8]; type = body[9]; if (body[12]) throw new Error('interlaced ' + file); }
        else if (tag === 'PLTE') palette = body;
        else if (tag === 'IDAT') idat.push(body);
        else if (tag === 'IEND') break;
        p += 12 + len;
    }
    if (depth !== 8) throw new Error(`bit depth ${depth}: ${file}`);
    const channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[type], stride = width * channels, raw = zlib.inflateSync(Buffer.concat(idat));
    const out = Buffer.alloc(height * stride);
    for (let y = 0; y < height; y++) {
        const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), o = y * stride;
        for (let x = 0; x < stride; x++) {
            const a = x >= channels ? out[o + x - channels] : 0, up = y ? out[o - stride + x] : 0, c = y && x >= channels ? out[o - stride + x - channels] : 0;
            let v = line[x];
            if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
            else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
            out[o + x] = v & 255;
        }
    }
    if (type === 3) { const rgb = Buffer.alloc(width * height); for (let i = 0; i < rgb.length; i++) rgb[i] = palette[out[i] * 3]; return {width, height, channels: 1, data: rgb}; }
    return {width, height, channels, data: out};
}

/** Маска колізії → прямокутники в пікселях арту: сітка CELL, клітинка тверда, якщо >50 % білого; рядки зливаються в смуги, однакові смуги — по вертикалі. */
const CELL = 8;
function collisionRects(file) {
    const m = decodePng(file), gw = Math.ceil(m.width / CELL), gh = Math.ceil(m.height / CELL), solid = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
        let on = 0, n = 0;
        for (let y = gy * CELL; y < Math.min(m.height, gy * CELL + CELL); y++) for (let x = gx * CELL; x < Math.min(m.width, gx * CELL + CELL); x++) { n++; if (m.data[(y * m.width + x) * m.channels] > 127) on++; }
        solid[gy * gw + gx] = on * 2 > n ? 1 : 0;
    }
    const open = new Map(), rects = [];
    for (let gy = 0; gy <= gh; gy++) {
        const runs = [];
        if (gy < gh) for (let gx = 0; gx < gw;) { if (!solid[gy * gw + gx]) { gx++; continue; } const s = gx; while (gx < gw && solid[gy * gw + gx]) gx++; runs.push(`${s}:${gx}`); }
        const next = new Map();
        for (const key of runs) next.set(key, open.has(key) ? open.get(key) : gy);
        for (const [key, y0] of open) if (!next.has(key)) { const [a, b] = key.split(':').map(Number); rects.push([a * CELL, y0 * CELL, Math.min(m.width, b * CELL) - a * CELL, Math.min(m.height, gy * CELL) - y0 * CELL]); }
        open.clear(); for (const [k, v] of next) open.set(k, v);
    }
    return rects;
}

const copy = (from, to) => { fs.mkdirSync(path.dirname(to), {recursive: true}); fs.copyFileSync(from, to); };
const asset = rel => `'__SHADOW_ASSET_${rel}__'`;
const out = path.join(root, 'assets/arenas');
fs.rmSync(out, {recursive: true, force: true});
const zones = fs.readdirSync(path.join(src, 'zones')).filter(n => fs.existsSync(path.join(src, 'zones', n, 'zone.json'))).sort();
const lines = [];
let totalRects = 0;
for (const name of zones) {
    const dir = path.join(src, 'zones', name), z = JSON.parse(fs.readFileSync(path.join(dir, 'zone.json'), 'utf8'));
    copy(path.join(dir, 'ground.png'), path.join(out, name, 'ground.png'));
    copy(path.join(dir, 'foreground.png'), path.join(out, name, 'foreground.png'));
    const occ = z.occluders.map(o => { copy(path.join(dir, 'occluders', o.file), path.join(out, name, 'occ', o.file)); return `[${asset(`arenas/${name}/occ/${o.file}`)},${o.x},${o.y},${o.sort_y}]`; });
    const rects = collisionRects(path.join(dir, 'collision.png')); totalRects += rects.length;
    const props = z.props.map(p => [p.name, p.x, p.y]);
    lines.push(`  ${name}: {size:${JSON.stringify(z.size)}, ground:${asset(`arenas/${name}/ground.png`)}, foreground:${asset(`arenas/${name}/foreground.png`)},`,
        `    mood:${JSON.stringify(z.mood)}, marks:${JSON.stringify(z.marks.map(m => [m.kind, m.x, m.y]))},`,
        `    lights:${JSON.stringify(z.lights.map(l => [l.x, l.y, l.radius, l.color]))}, fx:${JSON.stringify(z.fx.map(f => [f.kind, f.x, f.y, f.prop ?? null]))},`,
        `    props:${JSON.stringify(props)},`,
        `    solids:${JSON.stringify(rects)},`,
        `    occluders:[${occ.join(',')}]},`);
    console.log(name, z.size.join('x'), 'occluders', occ.length, 'solids', rects.length);
}
const fire = JSON.parse(fs.readFileSync(path.join(src, 'sheets/fx_fire.json'), 'utf8')), fireLines = [];
for (const [prop, f] of Object.entries(fire)) {
    const rel = `arenas/fx/${path.basename(f.sheet)}`; copy(path.join(src, f.sheet), path.join(root, 'assets', rel));
    fireLines.push(`  ${prop}: {sheet:${asset(rel)}, frames:${f.frames}, w:${f.frame_w}, h:${f.frame_h}, fps:${f.fps}, offset:${JSON.stringify(f.offset_from_pivot)}, replace:${f.mode === 'replace_sprite'}},`);
}
for (const id of ['lizard', 'ratman']) copy(path.join(src, 'enemies', id + '.png'), path.join(root, 'assets/sprites', id, '00.png'));
const header = `// ЗГЕНЕРОВАНО tools/import-dark-forest.cjs з пака «Тёмный лес: 13 арен». Не редагувати вручну.\n// Координати — пікселі арту (герой ~120 px); у світ переводить ARENA_ART_SCALE (world/arena-pack.js).\n// solids: [x,y,w,h] із collision.png (сітка ${CELL} px), occluders: [текстура, x, y, sort_y], marks/fx: [вид, x, y, ...].\n`;
fs.writeFileSync(path.join(root, 'src/data/arena-pack.js'), `${header}/** @type {Record<string, any>} */\nvar ARENA_PACK = {\n${lines.join('\n')}\n};\n/** @type {Record<string, any>} */\nvar ARENA_FIRE_FX = {\n${fireLines.join('\n')}\n};\n`);
console.log('zones', zones.length, 'solids total', totalRects);
