'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {root,profiles,buildName}=require('./project.cjs');
const resultsDir=path.join(root,'verification');
fs.mkdirSync(resultsDir,{recursive:true});
fs.rmSync(path.join(resultsDir,'differential.json'),{force:true});
function run(script,args){const p=spawnSync(process.execPath,[path.join(root,script),...args],{stdio:'inherit',cwd:root,timeout:180000});if(p.status!==0)throw Error(`${script} failed (${p.status})`);}
run('build.cjs',[]);
let results=[];
for(const profile of Object.keys(profiles)){
    const core=path.join(resultsDir,`core-${profile}.cjs`), output=path.join(resultsDir,`differential-${profile}.json`);
    fs.rmSync(output,{force:true});
    run('tests/extract-core.cjs',[path.join(root,'dist',buildName(profile)),core]);
    run('tests/differential.cjs',[path.join(root,'tests','baseline',`core-${profile}.cjs`),core,output]);
    results.push(...JSON.parse(fs.readFileSync(output,'utf8')).map(row=>({profile,...row})));
}
const summary={passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length,steps:results.reduce((n,r)=>n+r.steps,0),results};
fs.writeFileSync(path.join(resultsDir,'differential.json'),JSON.stringify(summary,null,2)+'\n');
console.log(summary.passed,'scenarios,',summary.steps,'paired simulation steps');
