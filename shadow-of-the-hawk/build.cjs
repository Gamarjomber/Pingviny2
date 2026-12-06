'use strict';
// Offline deterministic build. Edit src/, assets/ or ui/, never the generated HTML.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {root, profiles, buildName, gameMarker, readSources} = require('./tools/project.cjs');
require("./tools/localization.cjs");
const output = path.resolve(process.argv[2] || path.join(root, 'dist'));
const vendor = fs.readFileSync(path.join(root, 'vendor/phaser.bundle.js'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'shell.html'), 'utf8');
const css = ['ui/game.css','ui/efb-port.css'].map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
function embedEfb(text) {
    return text.replace(/@@EFB_UI:([A-Za-z0-9_/.-]+)@@/g, (_, file) => {
        const mime = file.endsWith('.ttf') ? 'font/ttf' : 'image/png';
        return `data:${mime};base64,${fs.readFileSync(path.join(root, 'assets/ui/efb-port', file)).toString('base64')}`;
    });
}
const assets = JSON.parse(fs.readFileSync(path.join(root, 'assets/manifest.json'), 'utf8'));
const textureData = new Map();
for (const asset of Object.values(assets)) {
    const bytes = fs.readFileSync(path.join(root, 'assets', asset.file));
    if (crypto.createHash('sha256').update(bytes).digest('hex') !== asset.sha256) throw new Error(`Asset hash mismatch: ${asset.file}`);
    if (textureData.has(asset.file)) throw new Error(`Duplicate asset: ${asset.file}`);
    const mime = asset.file.endsWith('.wav') ? 'audio/wav' : `image/${asset.file.endsWith('.webp') ? 'webp' : 'png'}`;
    textureData.set(asset.file, `data:${mime};base64,` + bytes.toString('base64'));
}
function replaceOnce(text, pattern, replacement) {
    if (typeof pattern === 'string' ? text.split(pattern).length !== 2 : (text.match(new RegExp(pattern.source, 'g')) ?? []).length !== 1) {
        throw new Error(`Expected exactly one build marker: ${pattern}`);
    }
    return text.replace(pattern, () => replacement);
}
const introMedia = {FIRST:['first.png','image/png'],LAST:['last.png','image/png'],VIDEO:['intro.webm','video/webm'],STUDIO_IMAGE:['studio.png','image/png'],STUDIO_AUDIO:['studio.wav','audio/wav']};
const source = readSources().map(({file,text}) => `// === ${file} ===\n${text}`).join('\n');
fs.mkdirSync(output, {recursive: true});
for (const [profile, spawn] of Object.entries(profiles)) {
    let code = replaceOnce(source, /var alphaProfile\s*=\s*`balanced`;/, `var alphaProfile = \`${profile}\`;`);
    code = replaceOnce(code, /var spawnConfig\s*=\s*\{[\s\S]*?\};/, `var spawnConfig = ${JSON.stringify(spawn)};`);
    for (const [key,[file,mime]] of Object.entries(introMedia)) {
        code = replaceOnce(code, `__SHADOW_INTRO_${key}__`, `data:${mime};base64,`+fs.readFileSync(path.join(root,'assets','intro',file)).toString('base64'));
    }
    const used = new Set();
    code = code.replace(/__SHADOW_ASSET_([\w/.-]+)__/g, (_, file) => {
        if (!textureData.has(file)) throw new Error(`Missing texture: ${file}`);
        used.add(file);
        return textureData.get(file);
    });
    if (used.size !== textureData.size || code.includes('__SHADOW_ASSET_')) throw new Error('Texture manifest/reference mismatch');
    const html = replaceOnce(replaceOnce(shell, '<!-- SHADOW_STYLES -->', embedEfb(css)), '<!-- SHADOW_SCRIPT -->', `<script type="module" crossorigin>${vendor}\n${gameMarker}\n${embedEfb(code)}\n</script>`);
    fs.writeFileSync(path.join(output, buildName(profile)), html);
    console.log(profile, Buffer.byteLength(html), 'bytes', used.size, 'textures');
}
