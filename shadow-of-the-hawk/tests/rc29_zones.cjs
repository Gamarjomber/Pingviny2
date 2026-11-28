'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
const rows=[];
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function layout(ids,compact=false){const s=new Fn({...en,naturalMode:1,unitSpacing:20.5},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;const q=s.squad;['warrior',...ids].forEach(c=>q.addUnit(c));q.chain.forEach((u,i)=>{u.x=500-(i+1)*20.5;u.y=500;});assert(q.splitAt(1,compact));const p=q.groups.map(g=>({cls:g.units[0].classId,x:500-g.cx,y:g.cy-500,d:Math.hypot(g.cx-500,g.cy-500),a:Math.atan2(g.cy-500,500-g.cx)}));for(let i=0;i<p.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y)>=50-1e-6);return p;}
const mean=(p,k)=>p.reduce((s,u)=>s+u[k],0)/p.length;
const extent=p=>Math.max(...p.map(u=>u.d));
for(const compact of [false,true]){
 test(`same classes retain zones regardless of chain order (${compact})`,()=>{const a=['knight','warrior','swordsman','rogue','priest','bard','mage','gunner'];const b=[...a].reverse();const sort=p=>p.sort((a,b)=>a.cls.localeCompare(b.cls));assert.deepEqual(sort(layout(a,compact)),sort(layout(b,compact)));});
 test(`support pair is not promoted to extreme depth (${compact})`,()=>{const p=layout(['priest','bard'],compact),front=layout(['knight','warrior'],compact),rear=layout(['mage','gunner'],compact);assert(mean(p,'d')<mean(front,'d'));assert(mean(p,'d')>mean(rear,'d'));return{support:mean(p,'d'),front:mean(front,'d'),rear:mean(rear,'d'),points:p};});
 test(`flanks further off-axis than central roles (${compact})`,()=>{const p=layout(['knight','swordsman','rogue','priest','bard','archer','mage','gunner'],compact);const abs=ids=>mean(p.filter(u=>ids.includes(u.cls)).map(u=>({...u,a:Math.abs(u.a)})),'a');assert(abs(['swordsman','rogue','archer'])>abs(['knight','priest','bard'])+.15);assert(p.every(u=>u.x>=-1e-6),'open mixed roster stays inside the forward semicircle');return{points:p};});
}
for(const ids of [['priest','bard'],['mage','gunner'],['knight','warrior','swordsman','rogue','priest','bard','mage','gunner'],['priest','priest','priest','priest','priest','priest','priest','priest']])test('compact footprint '+ids.join('/'),()=>{const a=layout(ids),b=layout(ids,true);assert(extent(b)<=extent(a)+1e-6);return{normal:extent(a),compact:extent(b)};});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
