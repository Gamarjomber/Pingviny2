'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

const rows=[];
function test(name,f){try{f();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='knight'){const s=new Fn({...en},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;Object.assign(s.squad.leader,{classId:cls,speed:63,heading:0});return s;}
function spawn(s,x,y){const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();return e;}
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])test('shield bash target '+angle,()=>{const s=setup(),h=s.squad.leader,k=s.combat.skills;h.skillCd=0;const e=spawn(s,h.x+20*Math.cos(angle),h.y+20*Math.sin(angle));assert(k.cast(h));const fx=k.effects.find(f=>f.kind==='shield');assert(fx);assert(Math.abs(Math.sin(fx.angle-angle))<1e-6&&Math.cos(fx.angle-angle)>.999);assert(e.hp<1000);});
test('Paladin releases buffs on class change',()=>{const s=setup(),h=s.squad.leader,w=s.warrior;w.update(.01,{ability:true});assert(s.squad.frontGuardHalfArc>0);h.classId='mage';w.update(.01,{ability:false});assert.equal(s.squad.frontGuardHalfArc,0);assert.equal(s.squad.abilitySpeed,0);assert.equal(w.abilityTimeLeft,0);});
test('Paladin walking pose switches off at stop',()=>{const s=setup(),h=s.squad.leader,w=s.warrior;w.update(.01,{ability:true});w.update(.4,{ability:false});assert(w.leaderArtPose().guardWalk);h.speed=0;assert(!w.leaderArtPose().guardWalk);assert.equal(w.leaderArtPose().art,'leader_');});
test('detached hunter does not spend cooldown on empty trap field',()=>{const s=setup(),q=s.squad,k=s.combat.skills;q.addUnit('knight');const u=q.addUnit('archer');assert(q.splitAt(1));Object.assign(u,{x:700,y:700,skillCd:0,skillProbe:0});const e=spawn(s,750,700);s.combat.selectTargets=()=>[e];s.enemies.lineClear=()=>false;assert(!k.cast(u));assert.equal(u.skillCd,0);assert.equal(k.fields.length,0);assert(!e.markUntil);});
test('rear ward visual follows actual rear enemy',()=>{const s=setup(),q=s.squad,k=s.combat.skills,u=q.addUnit('knight');Object.assign(u,{x:520,y:500});const front=spawn(s,530,500),rear=spawn(s,500,500);assert(k.roleArt(u,'rear',front));const fx=k.effects.at(-1);assert.equal(fx.kind,'guardArc');assert.equal(fx.tx,rear.x);assert.equal(fx.ty,rear.y);assert(rear.slowTime>0);assert(!front.slowTime);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
