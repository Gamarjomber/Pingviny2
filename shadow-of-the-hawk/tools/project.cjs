'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'source-order.json'), 'utf8'));
const profiles = Object.freeze({
    balanced: {baseRate: 2.5, rateGrowthPerSec: 0.05, maxEnemies: 250, ringMargin: 40},
    horde: {baseRate: 3.6, rateGrowthPerSec: 0.075, maxEnemies: 320, ringMargin: 40},
    tactical: {baseRate: 1.6, rateGrowthPerSec: 0.028, maxEnemies: 160, ringMargin: 40},
});
const release = require('../package.json').version.replace(/^0\.0\.1-rc/, 'RC');
const buildName = profile => `Shadow-alpha-0.01-${release}-${profile}.html`;
const gameMarker = '/* SHADOW_GAME_SOURCE_START */';
function listSources(dir, prefix = '') {
    return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => entry.isDirectory()
        ? listSources(path.join(dir, entry.name), prefix + entry.name + '/')
        : entry.name.endsWith('.js') ? [prefix + entry.name] : []);
}
function readSources() {
    const actual = listSources(path.join(root, 'src')).sort();
    if (JSON.stringify([...manifest].sort()) !== JSON.stringify(actual)) {
        throw new Error('source-order.json must list every source exactly once');
    }
    return manifest.map(file => ({file, text: fs.readFileSync(path.join(root, 'src', file), 'utf8')}));
}
module.exports = {root, profiles, buildName, gameMarker, readSources};
