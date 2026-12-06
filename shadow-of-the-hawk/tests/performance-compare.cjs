'use strict';
// Usage: node tests/performance-compare.cjs OLD_CORE NEW_CORE [report.json]
const {performance}=require('node:perf_hooks'), crypto=require('node:crypto'), fs=require('node:fs'), assert=require('node:assert/strict');
const old=require(process.argv[2]), fresh=require(process.argv[3]);
function scene(core,n,withWalls) {
 const solids=[];
 if(withWalls){for(let i=0;i<36;i++)solids.push({kind:'rect',x:300+(i%9)*110,y:300+Math.floor(i/9)*220,w:45,h:65}); for(let i=0;i<12;i++)solids.push({kind:'circle',x:1100+i*23,y:1050,r:10});}
 const s=new core.Fn({...core.en,naturalMode:1,leaderSpeed:63},{width:5000,height:5000,solids,spawn:{x:1500,y:1500,heading:0}},12345);s.autoSpawn=false;s.squad.godMode=true;
 ['warrior','swordsman','rogue','archer','mage','priest','gunner','bard','knight'].forEach(c=>s.squad.addUnit(c));
 for(let i=0;i<n;i++){let angle=i*2.399963,r=30+Math.sqrt(i)*7.5;s.enemies.spawn(i%5===0?'wolf':'rat',1500+Math.cos(angle)*r,1500+Math.sin(angle)*r);}
 return s;
}
function run(core,n,walls,steps){const s=scene(core,n,walls);const start=performance.now();for(let i=0;i<steps;i++){s.update(1/120,{targetAngle:i<120?0:i<240?1.8:-.7,turnAxis:0,brake:false,dash:i===180,ability:i===1});}const ms=performance.now()-start;
 const state={leader:s.squad.leader,chain:s.squad.chain,groups:s.squad.groups,fallen:s.squad.fallen,enemies:s.enemies.list,projectiles:s.combat.projectiles,trance:s.trance.snapshot(),events:s.alphaEvents,rng:s.rng};const digest=crypto.createHash('sha256').update(JSON.stringify(state)).digest('hex');return{ms,digest,enemies:s.enemies.list.length};}
run(old,80,true,100);run(fresh,80,true,100);
const results=[];for(const [n,walls] of [[250,false],[250,true],[320,true]]){const a=[],b=[];for(let i=0;i<3;i++){let before,after;if(i%2===0){before=run(old,n,walls,360);after=run(fresh,n,walls,360);}else{after=run(fresh,n,walls,360);before=run(old,n,walls,360);}assert.equal(after.digest,before.digest,'simulation state differs');a.push(before.ms);b.push(after.ms);}const median=v=>v.sort((a,b)=>a-b)[1];const before=median(a),after=median(b);const row={n,walls,steps:360,repeats:3,beforeMs:before,afterMs:after,speedup:before/after,identical:true};results.push(row);console.log(JSON.stringify(row));}
if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify(results,null,2)+'\n');
