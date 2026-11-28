'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),{Fn,en}=require(process.argv[2]);
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

const rows=[],dt=1/120;
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls,mode='travel'){
 const s=new Fn({...en},{width:3000,height:3000,solids:[],spawn:{x:500,y:500,heading:0}},123),q=s.squad,c=s.combat;
 s.autoSpawn=false;const u=q.addUnit(cls);Object.assign(q.leader,{classId:'priest',id:'leader',atkCd:999,skillCd:999});
 Object.assign(u,{x:500,y:500,heading:0,mode,atkCd:0,skillCd:999});const e=s.enemies.spawn('wolf',515,500);e.hp=e.maxHp=100000;s.enemies.rebuildGrid();return {s,q,c,u,e};
}
function step(a){const {q,c,u}=a;q.motionOrigins.set(u,{x:u.x-(u.mode==='hold'?0:63*dt),y:u.y});c.update(dt);}
for(const [cls,frame] of Object.entries({knight:5,warrior:4,swordsman:5,rogue:3,archer:7,mage:6,gunner:4,bard:4}))test(cls+' actual release event sees contact pose, once',()=>{
 const a=setup(cls),{s,c,u}=a;let events=0,damage=0;
 s.bus.on('attack',e=>{if(e.classId!==cls)return;events++;const p=c.actionSnapshot(u);assert.equal(p.phase,'recovery');assert.equal(p.frame,frame);assert.equal(e.unitId,u.id);});
 s.bus.on('damage',e=>{if(e.attackerId===u.id&&e.source==='melee'){damage++;assert.equal(c.actionSnapshot(u).frame,frame);}});
 for(let i=0;i<120&&!events;i++)step(a);assert.equal(events,1);return {damage};
});
test('gunner recoil starts on release, never moves unit, decays',()=>{const a=setup('gunner'),{s,c,u}=a;let shot=0;s.bus.on('attack',()=>shot++);for(let i=0;i<120&&!shot;i++)step(a);assert.equal(shot,1);assert.equal(u.recoilLeft,.11);assert.equal(u.x,500);for(let i=0;i<15;i++)step(a);assert.equal(u.recoilLeft,0);assert.equal(u.x,500);});
test('mage class skill event sees exact contact frame',()=>{const a=setup('mage'),{s,c,u}=a;u.skillCd=0;let hit=0;s.bus.on('classSkill',e=>{if(e.unitId===u.id){hit++;assert.equal(c.actionSnapshot(u).frame,7);}});for(let i=0;i<120&&!hit;i++)step(a);assert.equal(hit,1);});
test('projectile distinguishes wall from enemy and does not replay on expiry',()=>{const a=setup('gunner'),{s,c,e}=a;const hits=[];s.bus.on('projectileImpact',p=>hits.push(p));s.arena.solids.push({kind:'rect',x:505,y:480,w:3,h:40});let p={x:500,y:500,vx:100,vy:0,damage:8,life:1,radius:2,pierceLeft:0,visual:'bullet',sourceClass:'gunner',hit:new Set,dead:false};c.projectiles.push({...p});c.updateProjectiles(.3);assert.equal(hits.length,1);assert.equal(hits[0].wall,true);assert.equal(e.hp,e.maxHp);s.arena.solids.length=0;c.projectiles.push({...p,hit:new Set});c.updateProjectiles(.3);assert.equal(hits.length,2);assert.equal(hits[1].wall,false);assert(e.hp<e.maxHp);c.updateProjectiles(.3);assert.equal(hits.length,2);});
const ctx=vm.createContext({Math,Float32Array});vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/rendering/combat-audio.js'),'utf8'),ctx);
for(const key of Object.keys(ctx.CONTACT_SOUND))test('audio '+key+' finite, bounded, deterministic and no DC click',()=>{const a=ctx.contactSoundSamples(key,24000),b=ctx.contactSoundSamples(key,24000);let peak=0,energy=0;for(let i=0;i<a.length;i++){assert(Number.isFinite(a[i]));assert.equal(a[i],b[i]);peak=Math.max(peak,Math.abs(a[i]));energy+=a[i]**2;}assert(peak>.015&&peak<.85);assert.equal(a[0],0);assert(Math.abs(a.at(-1))<.001);assert(energy>0);return {peak,ms:a.length/24};});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
