'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);const rows=[];
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls){const s=new Fn({...en,tacticalCommand:true},{width:3000,height:3000,solids:[],spawn:{x:700,y:700,heading:0}},123),q=s.squad,k=s.combat.skills;s.autoSpawn=false;Object.assign(q.leader,{classId:'knight',id:'leader',x:690,y:700});const u=q.addUnit(cls);Object.assign(u,{x:700,y:700,skillCd:0,skillProbe:0,heading:0});const spawn=(x,y)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();return e;};return {s,q,k,u,spawn};}
test('mage chooses actual area of effect, burns full cluster, leaves isolated enemy',()=>{const {k,u,spawn}=setup('mage');const lone=spawn(700,724),group=[spawn(768,700),spawn(780,710),spawn(770,720),spawn(790,700)];assert(k.cast(u));assert(group.every(e=>e.hp<1000&&e.burnUntil>0));assert.equal(lone.hp,1000);});
test('explicit focus stays authoritative for skill aim',()=>{const {q,k,u,spawn}=setup('mage');const lone=spawn(700,724);const group=[spawn(780,700),spawn(784,710),spawn(790,720),spawn(795,700)];q.focus={x:lone.x,y:lone.y,target:lone,left:2};assert(k.cast(u));assert(lone.hp<1000);assert(group.every(e=>e.hp===1000));});
test('moving warrior impacts six targets',()=>{const {k,u,spawn}=setup('warrior');const es=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return spawn(700+25*Math.cos(a),700+25*Math.sin(a));});assert(k.cast(u));assert(es.every(e=>e.hp<1000&&Math.hypot(e.kx,e.ky)>0));return{hit:6};});
test('samurai interrupts up to five attackers',()=>{const {k,u,spawn}=setup('swordsman');const es=Array.from({length:5},(_,i)=>{const e=spawn(730,680+i*10);e.state='windup';return e;});assert(k.cast(u));assert(es.every(e=>e.hp<1000&&e.state!=='windup'));});
test('gunner moving ability can hit six aligned targets',()=>{const {k,u,spawn}=setup('gunner');const es=Array.from({length:6},(_,i)=>spawn(730+i*17,700));assert(k.cast(u));assert(es.every(e=>e.hp<1000));});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(rows);if(rows.some(r=>!r.pass))process.exitCode=1;
