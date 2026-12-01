#!/usr/bin/env node
// Imports one extra PixelLab clip (green-keyed hair) into the game assets.
// Node port of the hair-key logic in tools/import-pixellab-rc3748.py, for a single clip.
//
//   npm i --no-save pngjs@7
//   node tools/import-pixellab-clip.cjs <framesDir> <clip> <loopStart> [firstIndex]
//
// <framesDir>  128x128 RGBA PNGs from PixelLab, sorted by name, hair still bright green.
// <clip>       e.g. pl_meditate_swordsman (asset folder, spriteFrames key and PIXEL_CLIPS key).
// <loopStart>  zero-based frame where the looping part begins (stored as PIXEL_CLIPS.contact).
// [firstIndex] skip source frames before this index (PixelLab returns the input frame as 00).
//
// Writes assets/sprites/<clip>/NN.png (hair recoloured to the original_blonde palette like the
// other pl_ clips), HAIR_MASKS entries spr_<clip>_N, manifest entries, a spriteFrames line in
// src/engine/bootstrap-assets.js and the PIXEL_CLIPS entry. Re-running replaces the same clip.
// NB: re-running import-pixellab-rc3748.py drops every pl_ clip it does not know; run this again after it.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {PNG} = require('pngjs');
const root = path.resolve(__dirname, '..');
const [framesDir, clip, loopStartArg, firstArg] = process.argv.slice(2);
if (!framesDir || !/^pl_[a-z_]+$/.test(clip ?? '') || loopStartArg === undefined) {
    console.error('usage: node tools/import-pixellab-clip.cjs <framesDir> <pl_clip_name> <loopStart> [firstIndex]');
    process.exit(1);
}
const first = Number(firstArg ?? 0), loopStart = Number(loopStartArg);
const files = fs.readdirSync(framesDir).filter(f => f.toLowerCase().endsWith('.png')).sort().slice(first);
if (!files.length) throw new Error('no frames');

const maskFile = path.join(root, 'src/data/hair-masks.js');
let maskText = fs.readFileSync(maskFile, 'utf8');
const palettes = JSON.parse(maskText.match(/var HAIR_PALETTES = (.*?);/)[1]);
const masks = JSON.parse(maskText.match(/var HAIR_MASKS = (.*?);/)[1]);
const pal = palettes.original_blonde;
const stops = [0, 85, 170, 255];
const interp = (x, ys) => { for (let i = 1; i < stops.length; i++) if (x <= stops[i]) { const t = (x - stops[i - 1]) / (stops[i] - stops[i - 1]); return ys[i - 1] + (ys[i] - ys[i - 1]) * t; } return ys[ys.length - 1]; };
// Python's round() is banker's rounding; match it so recoloured pixels equal the rc3748 import.
const pyRound = v => { const f = Math.floor(v), d = v - f; if (Math.abs(d - .5) < 1e-9) return f % 2 === 0 ? f : f + 1; return Math.round(v); };
const lut = Array.from({length: 256}, (_, i) => [0, 1, 2].map(j => pyRound(interp(i, pal.map(p => p[j])))));

for (const key of Object.keys(masks)) if (key.startsWith(`spr_${clip}_`)) delete masks[key];
const outDir = path.join(root, 'assets/sprites', clip);
fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(outDir, {recursive: true});
const rels = [];
files.forEach((file, j) => {
    const png = PNG.sync.read(fs.readFileSync(path.join(framesDir, file)));
    if (png.width !== 128 || png.height !== 128) throw new Error(`${file}: expected 128x128`);
    const d = png.data, inds = [], tones = [];
    for (let p = 0; p < 128 * 128; p++) {
        const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], a = d[p * 4 + 3];
        if (!(a > 0 && g > r * 1.12 + 4 && g > b * 1.13 + 4 && g > 20)) continue;
        const t = Math.floor(Math.min(255, Math.max(0, (g - 30) / 210 * 255)) / 8) * 8;
        inds.push(p); tones.push(t);
        [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]] = lut[t];
    }
    if (!inds.length) throw new Error(`${file}: no green hair pixels found`);
    const chunks = [];
    for (let k = 0; k < inds.length;) {
        let q = 1;
        while (k + q < inds.length && q < 16 && inds[k + q] === inds[k] + q && tones[k + q] === tones[k]) q++;
        chunks.push((inds[k] | ((q - 1) << 20) | (tones[k] << 24)) >>> 0);
        k += q;
    }
    const buf = Buffer.alloc(chunks.length * 4);
    chunks.forEach((c, i) => buf.writeUInt32LE(c, i * 4));
    masks[`spr_${clip}_${j}`] = buf.toString('base64');
    const name = String(j).padStart(2, '0') + '.png';
    fs.writeFileSync(path.join(outDir, name), PNG.sync.write(png));
    rels.push(`sprites/${clip}/${name}`);
});
maskText = maskText.replace(/var HAIR_MASKS = .*?;/, () => 'var HAIR_MASKS = ' + JSON.stringify(masks) + ';');
fs.writeFileSync(maskFile, maskText);

const manifestFile = path.join(root, 'assets/manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const entries = Object.values(manifest).filter(v => !v.file.startsWith(`sprites/${clip}/`));
for (const rel of rels) {
    const bytes = fs.readFileSync(path.join(root, 'assets', rel));
    entries.push({file: rel, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), width: 128, height: 128, mode: 'RGBA'});
}
fs.writeFileSync(manifestFile, JSON.stringify(Object.fromEntries(entries.map((v, i) => [String(i), v])), null, 2) + '\n');

const bootFile = path.join(root, 'src/engine/bootstrap-assets.js');
let boot = fs.readFileSync(bootFile, 'utf8');
const line = `    ${clip}: ${JSON.stringify(rels.map(r => `__SHADOW_ASSET_${r}__`)).replace(/","/g, '", "')},`;
const lineRe = new RegExp(`^    ${clip}: .*\\n`, 'm');
boot = lineRe.test(boot) ? boot.replace(lineRe, () => line + '\n') : boot.replace('var spriteFrames = {', () => 'var spriteFrames = {\n' + line);
fs.writeFileSync(bootFile, boot);

const clipsFile = path.join(root, 'src/data/pixellab-clips.js');
const clips = JSON.parse(fs.readFileSync(clipsFile, 'utf8').match(/var PIXEL_CLIPS = (.*);/)[1]);
clips[clip] = {count: rels.length, contact: loopStart};
fs.writeFileSync(clipsFile, 'var PIXEL_CLIPS = ' + JSON.stringify(clips) + ';\n');
console.log(clip, 'frames', rels.length, 'loopStart', loopStart, 'assets', entries.length);
