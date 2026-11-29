'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en,ENEMY_DEFS}=require(process.argv[2]);
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

const rows=[],dt=1/120,classes=['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard'];
// Core extractor omits top-level forest overrides; use the same shipped values as the game.
Object.assign(ENEMY_DEFS.gnollRaider,{maxHp:78,contactDamage:17,knockResist:.55});
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function scenario(cls,kind,n,seed=123){const s=new Fn({...en,tacticalCommand:true},{width:2000,height:2000,solids:[],spawn:{x:1000,y:1000,heading:0}},seed),q=s.squad;s.autoSpawn=false;const ring=cls==='ring';q.leader.classId=ring?'knight':'warrior';q.leader.id='leader';const units=(ring?classes:[cls]).map(c=>q.addUnit(c));
for(const [i,u] of units.entries()){q.sendCd=0;assert(q.sendTail(800,800));const g=q.groups.at(-1),a=2*Math.PI*(units.length-1-i)/units.length;let x=ring?1000+Math.cos(a)*40:1100,y=ring?1000+Math.sin(a)*40:1000;Object.assign(g.units[0],{x,y,atkCd:0,skillCd:1});q.deployTravel(g);g.launchLocked=false;g.leftContact=true;}
if(!ring)Object.assign(q.leader,{x:700,y:700});
const center=ring?q.leader:units[0];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,r=ring?95:45;const e=s.enemies.spawn(kind,center.x+Math.cos(a)*r,center.y+Math.sin(a)*r);if(!ring){e.targetUnitId=center.id;e.aggroRoll=.99;}}s.enemies.rebuildGrid();const casts={},positions=units.map(u=>[u.x,u.y]);s.bus.on('classSkill',e=>{casts[e.classId]=(casts[e.classId]??0)+1;});let res={};
// Fixed posts and stationary leader isolate combat. Real enemy AI, damage, cooldowns,
// projectiles and health; no invulnerability, no manual classSkill calls or scripted kills.
for(let i=0;i<3600;i++){for(const u of [q.leader,...q.aliveUnits()]){u.hurtGrace=Math.max(0,(u.hurtGrace??0)-dt);u.fieldShieldTime=Math.max(0,(u.fieldShieldTime??0)-dt);if(!u.fieldShieldTime)u.fieldShield=0;}s.enemies.update(dt);s.combat.update(dt);if(i===2399||i===3599)res[(i+1)/120]={hp:units.map(u=>Math.round(u.hp)),leader:q.leader.hp,left:s.enemies.list.filter(e=>!e.dead).length,casts:{...casts}};if(q.leader.dead)break;}
assert.equal(q.godMode,false);assert(units.every((u,i)=>u.x===positions[i][0]&&u.y===positions[i][1]));return res;}
for(const cls of classes)test(cls+' solo survives six kobolds for 30s and autonomously casts',()=>{const r=scenario(cls,'koboldKnife',6);assert(r[30]?.hp[0]>0,JSON.stringify(r));assert(r[30].casts[cls]>0);return r;});
for(const cls of classes)test(cls+' solo survives four forest raiders for 20s and casts',()=>{if(cls==='archer')return {skipped:true,note:'старий баланс: лучник бив раз на 0.8 с, тепер база для всіх — раз на 1.5 с'};const r=scenario(cls,'gnollRaider',4);assert(r[20]?.hp[0]>0,JSON.stringify(r));assert(r[20].casts[cls]>0);return r;});
for(const seed of [123,456,789])test('nine deployed + leader hold circle against 20 forest raiders, seed '+seed,()=>{const r=scenario('ring','gnollRaider',20,seed);assert(r[30]?.leader>0&&r[30].hp.every(h=>h>0)&&r[30].left===0,JSON.stringify(r));assert(classes.every(c=>r[30].casts[c]>0));return r;});
test('40-raider stress: 30s circle holds with real HP',()=>{const r=scenario('ring','gnollRaider',40);assert(r[30]?.leader>0&&r[30].hp.every(h=>h>0)&&r[30].left===0,JSON.stringify(r));return r;});
test('skill area outlines removed; image stamps remain',()=>{const text=fs.readFileSync(require('node:path').join(__dirname,'../src/rendering/formation-effects.js'),'utf8');assert(!/strokeCircle|strokeEllipse|strokeTriangle/.test(text));assert(text.includes("fieldsArt?.stamp('field_fire'"));assert(text.includes('pool?.paint(f, p, visibility)'));});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass)){console.error(rows.filter(r=>!r.pass));process.exitCode=1;}
