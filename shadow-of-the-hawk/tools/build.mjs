#!/usr/bin/env node
// Те саме, що tools/build.py, але на Node (якщо Python не встановлено):
//   node tools/build.mjs [shadow-of-the-hawk.html]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2] ?? 'shadow-of-the-hawk.html';
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'manifest.json'), 'utf8'));
const tpl = fs.readFileSync(path.join(root, 'src', 'template.html'), 'utf8');
const out = tpl.replace(/@@ASSET:([0-9a-f]{12})@@/g, (_, id) => {
  const e = manifest[id];
  if (!e) throw new Error(`asset ${id} missing from manifest`);
  return `data:${e.mime};base64,${fs.readFileSync(path.join(root, 'assets', e.file)).toString('base64')}`;
});
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', name), out, 'utf8');
console.log(`dist/${name}: ${(Buffer.byteLength(out) / 1e6).toFixed(2)} MB`);
