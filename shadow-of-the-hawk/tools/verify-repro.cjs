'use strict';
// A release must rebuild byte-for-byte from the same source and preserve its frozen reference.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { root, profiles, buildName, readSources } = require('./project.cjs');
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const reportPath = path.join(root, 'verification/reproducibility.json');
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.rmSync(reportPath, { force: true });
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'shadow-repro-'));
try {
    const frozen = require('./frozen-inputs.json');
    for (const [file, expected] of Object.entries(frozen)) {
        assert.equal(hash(path.join(root, file)), expected, `Frozen input changed: ${file}`);
    }
    const run = spawnSync(process.execPath, [path.join(root, 'build.cjs'), temp], { cwd: root, stdio: 'inherit' });
    assert.equal(run.status, 0, 'Independent build failed');
    const builds = {};
    for (const profile of Object.keys(profiles)) {
        const filename = buildName(profile);
        const built = hash(path.join(temp, filename));
        assert.equal(built, hash(path.join(root, 'dist', filename)), `Stale or nondeterministic build: ${profile}`);
        builds[profile] = { filename, sha256: built };
    }
    const inputs = ['build.cjs', 'shell.html', 'ui/game.css', 'source-order.json', 'tools/project.cjs', 'package.json', 'package-lock.json', 'assets/manifest.json', ...readSources().map(({file})=>`src/${file}`)];
    const report = {pass:true, builds, frozenInputs:frozen, sourceInputs:Object.fromEntries(inputs.map(file=>[file,hash(path.join(root,file))]))};
    fs.writeFileSync(reportPath, JSON.stringify(report,null,2)+'\n');
    console.log('PASS: all 3 builds are byte-for-byte reproducible; frozen inputs unchanged.');
} finally {
    fs.rmSync(temp, { recursive:true, force:true });
}
