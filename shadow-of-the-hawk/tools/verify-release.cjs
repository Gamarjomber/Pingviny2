'use strict';
// Sequential gates: no stale or partially completed report can be mistaken for a release pass.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {root} = require('./project.cjs');
const reports = path.join(root,'verification');
fs.mkdirSync(reports,{recursive:true});
const gate = path.join(reports,'release-gate.json');
const outputs = ['summary.json','static.json','browser.json','dossier-browser.json','hp-browser.json','reactions-browser.json','localization-browser.json','momentum-browser.json','formation-browser.json','reaction-events-browser.json','deployment-browser.json','wing-browser.json','rc30-browser.json','rc31-browser.json','reproducibility.json','xp-pause-browser.json'];
for (const file of [...outputs,'release-gate.json']) fs.rmSync(path.join(reports,file),{force:true});
const steps = [
    ['regression', process.execPath, ['verify.cjs']],
    ['browser', process.env.PYTHON || 'python', ['tests/browser-smoke.py']],
    ['dossier', process.env.PYTHON || 'python', ['tests/browser-dossier.py']],
    ['hp-hud', process.env.PYTHON || 'python', ['tests/browser-hp.py']],
    ['reaction-pack', process.execPath, ['tests/reactions-pack.cjs']],
    ['reaction-events', process.env.PYTHON || 'python', ['tests/browser-reaction-events.py']],
    ['reactions', process.env.PYTHON || 'python', ['tests/browser-reactions.py']],
    ['localization', process.env.PYTHON || 'python', ['tests/browser-localization.py']],
    ['momentum', process.env.PYTHON || 'python', ['tests/browser-momentum.py']],
    ['formation', process.env.PYTHON || 'python', ['tests/browser-formation.py']],
    ['deployment', process.env.PYTHON || 'python', ['tests/browser-deployment.py']],
    ['wing', process.env.PYTHON || 'python', ['tests/browser-wing.py']],
    ['rc30-class-F', process.env.PYTHON || 'python', ['tests/browser-rc30.py']],
    ['rc31-tactics', process.env.PYTHON || 'python', ['tests/browser-rc31.py']],
    ['xp-pause', process.env.PYTHON || 'python', ['tests/browser-xp-pause.py']],
    ['reproducibility', process.execPath, ['tools/verify-repro.cjs']],
];
const result = {pass:false, checks:[]};
try {
    for (const [name, command, args] of steps) {
        const run = spawnSync(command,args,{cwd:root,stdio:'inherit',timeout:180000});
        result.checks.push({name, status:run.status, pass:run.status===0 && !run.error, ...(run.error?{error:String(run.error)}:{})});
        if (run.status!==0 || run.error) throw Error(`${name} failed; do not release`);
    }
    for (const file of outputs) if (!fs.existsSync(path.join(reports,file))) throw Error(`Missing fresh ${file}`);
    result.pass = true;
} finally {
    fs.writeFileSync(gate,JSON.stringify(result,null,2)+'\n');
}
