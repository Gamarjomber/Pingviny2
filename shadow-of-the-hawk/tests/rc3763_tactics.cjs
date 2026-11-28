'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls){const s=new Fn({...en,tacticalCommand:true},{width:2000,height:2000,solids:[],spawn:{x:1000,y:1000,heading:0}},123);s.autoSpawn=false;const q=s.squad,u=q.addUnit(cls);q.tactical=true;Object.assign(u,{x:1000,y:1000,mode:'hold'});const spawn=(x,y)=>{const e=s.enemies.spawn('wolf',x,y);s.enemies.rebuildGrid();return e;};return {s,q,u,spawn};}
test('tactical gunner picks a packed firing line without explicit focus',()=>{const {s,u,spawn}=setup('gunner');const lone=spawn(1000,1035),a=spawn(1060,1000);spawn(1070,1000);spawn(1080,1000);spawn(1090,1000);assert.notEqual(s.combat.selectTargets(u,155,1)[0],lone);assert.equal(s.combat.selectTargets(u,155,1)[0],a);});
test('explicit focus wins when there is no local threat',()=>{const {s,q,u,spawn}=setup('gunner');const lone=spawn(1000,1035);spawn(1060,1000);spawn(1070,1000);spawn(1080,1000);q.focus={x:lone.x,y:lone.y,target:lone,left:2};assert.equal(s.combat.selectTargets(u,155,1)[0],lone);});
test('local threats override remote focus',()=>{const {s,q,u,spawn}=setup('gunner');const far=spawn(1080,1000),near=spawn(1015,1000);q.focus={x:far.x,y:far.y,target:far,left:2};assert.equal(s.combat.selectTargets(u,155,1)[0],near);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass)){console.error(rows);process.exitCode=1;}
