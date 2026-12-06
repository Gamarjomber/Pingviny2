#!/usr/bin/env node
// RC37.90: генерує піксельні кульки EXP у стилі Minecraft (зелено-жовті, переливаються) для номіналів 1/2/5/10/50.
// Пише assets/loot/xp<value>_<frame>.png (16×16, 8 кадрів) без сторонніх залежностей (власний PNG-енкодер на zlib).
//   node tools/gen-xp-orbs.cjs
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'assets/loot');
const crcTable = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
function png(w, h, rgba) {
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
    const raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// Діаметр кульки і зсув відтінку за номіналом (вищий номінал — жовтіший і більший).
const TIERS = {1: {d: 5, warm: 0}, 2: {d: 6, warm: .1}, 5: {d: 8, warm: .2}, 10: {d: 10, warm: .35}, 50: {d: 13, warm: .55}};
const GREEN = [126, 255, 32], YELLOW = [236, 255, 64], DARK = [38, 112, 8], GOLD = [255, 214, 64];
const FRAMES = 8, S = 16;
fs.mkdirSync(out, {recursive: true});
for (const [value, t] of Object.entries(TIERS)) {
    for (let f = 0; f < FRAMES; f++) {
        const pulse = (1 - Math.cos(f / FRAMES * Math.PI * 2)) / 2;            // 0→1→0: зелений → жовтий → зелений
        const body = mix(mix(GREEN, YELLOW, pulse), GOLD, t.warm * (value === '50' ? 1 : .6));
        const edge = mix(DARK, mix(body, [0, 0, 0], .55), .5);
        const buf = Buffer.alloc(S * S * 4), c = (S - 1) / 2, r = t.d / 2;
        const put = (x, y, col, a = 255) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y * S + x) * 4; buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = a; };
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            // Трохи незграбний «блоб», як у Minecraft: квадратні кути зрізані, край на піксель темніший.
            const dx = x - c, dy = y - c, dist = Math.max(Math.abs(dx), Math.abs(dy)) * .55 + Math.hypot(dx, dy) * .45;
            if (dist > r + .25) continue;
            const shade = clamp01(.5 + (dx + dy) / (t.d * 1.4));
            put(x, y, dist > r - .9 ? edge : mix(body, mix(body, DARK, .45), shade * .7));
        }
        // Блік угорі ліворуч.
        const hx = Math.round(c - r * .35), hy = Math.round(c - r * .35);
        put(hx, hy, [255, 255, 230]); if (t.d >= 8) put(hx + 1, hy, mix(body, [255, 255, 255], .6)); if (t.d >= 10) put(hx, hy + 1, mix(body, [255, 255, 255], .5));
        // 50: іскри навколо, що мерехтять по кадрах.
        if (value === '50') for (const [sx, sy, k] of [[1, 3, 0], [14, 5, 3], [3, 14, 5], [13, 13, 6]]) if ((f + k) % FRAMES < 3) { put(sx, sy, [255, 255, 200]); put(sx - 1, sy, GOLD, 160); put(sx + 1, sy, GOLD, 160); put(sx, sy - 1, GOLD, 160); put(sx, sy + 1, GOLD, 160); }
        fs.writeFileSync(path.join(out, `xp${value}_${f}.png`), png(S, S, buf));
    }
}
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
console.log('XP orbs written to', out);
