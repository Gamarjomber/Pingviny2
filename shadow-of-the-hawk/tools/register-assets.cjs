#!/usr/bin/env node
// Додає (або оновлює) файли з assets/<dir> у assets/manifest.json: sha256, розмір PNG. Аудіо (.wav) — без розмірів.
//   node tools/register-assets.cjs loot audio
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), file = path.join(root, 'assets/manifest.json');
const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
const byFile = new Map(Object.entries(manifest).map(([k, v]) => [v.file, k]));
let next = Math.max(-1, ...Object.keys(manifest).map(Number)) + 1, added = 0;
const walk = dir => fs.readdirSync(path.join(root, 'assets', dir), {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(dir + '/' + e.name) : [dir + '/' + e.name]);
for (const dir of process.argv.slice(2)) for (const rel of walk(dir).sort()) {
    if (!/\.(png|webp|wav)$/i.test(rel)) continue;
    const bytes = fs.readFileSync(path.join(root, 'assets', rel));
    const entry = {file: rel, sha256: crypto.createHash('sha256').update(bytes).digest('hex')};
    if (rel.endsWith('.png')) Object.assign(entry, {width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), mode: 'RGBA'});
    if (rel.endsWith('.wav')) entry.mode = 'audio';
    const key = byFile.get(rel) ?? String(next++);
    if (!byFile.has(rel)) added++;
    manifest[key] = entry; byFile.set(rel, key);
}
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
console.log('manifest:', Object.keys(manifest).length, 'entries,', added, 'added');
