'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

const rows=[],dt=1/120;
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(cls,mode='chain'){
 const s=new Fn({...en},{width:3000,height:3000,solids:[],spawn:{x:500,y:500,heading:0}},123),q=s.squad,c=s.combat;
 s.autoSpawn=false;const u=q.addUnit(cls);Object.assign(q.leader,{classId:'priest',id:'leader',atkCd:999,skillCd:999});
 Object.assign(u,{x:500,y:500,heading:0,mode,atkCd:0,skillCd:999});
 const e=s.enemies.spawn('wolf',515,500);e.hp=e.maxHp=100000;s.enemies.rebuildGrid();
 return {s,q,c,u,e};
}
function step(a,moving=true){const {q,c,u,e,s}=a;q.motionOrigins.set(u,{x:u.x-(moving?63*dt:0),y:u.y});c.update(dt);}
const contacts={knight:5,warrior:4,swordsman:5,rogue:3,archer:7,mage:6,gunner:4,bard:4};
for(const [cls,contact] of Object.entries(contacts))test(cls+' moving: all nine frames, exactly one contact at correct frame',()=>{
 const a=setup(cls,'travel'),{s,c,u}=a;let hits=0,frames=new Set,at=null;let started=false;
 // Capture the effect event on the very same simulation update as the contact pose.
 s.bus.on('attack',()=>hits++);
 for(let i=0;i<180;i++){
  const old=hits;step(a,true);const p=c.actionSnapshot(u);
  if(p.type==='basic'&&p.frame!==null){frames.add(p.frame);started=true;assert.equal(p.art,'pl_basic_move_');}
  if(hits>old){assert.equal(hits,1);assert.equal(p.phase,'recovery');assert.equal(p.frame,contact);at=i;}
  if(started&&p.phase===null)break;
 }
 assert.equal(hits,1);assert.equal(frames.size,9);assert(at>0);return{frames:[...frames],contactTick:at};
});
for(const cls of ['knight','warrior','swordsman','rogue','mage','gunner','bard'])test(cls+' held uses standing clip',()=>{
 const a=setup(cls,'hold'),{c,u}=a;let frames=new Set;let started=false;for(let i=0;i<180;i++){step(a,false);const p=c.actionSnapshot(u);if(p.frame!==null){started=true;assert.equal(p.art,'pl_basic_hold_');frames.add(p.frame);}if(started&&p.phase===null)break;}assert.equal(frames.size,9);
});
test('gunner lost line of sight before contact cannot fire or deal damage',()=>{const a=setup('gunner','travel'),{s,c,u,e}=a;step(a,true);assert.equal(c.actionSnapshot(u).phase,'windup');s.arena.solids.push({kind:'rect',x:505,y:480,w:3,h:40});let hits=0;s.bus.on('attack',()=>hits++);for(let i=0;i<100;i++)step(a,true);assert.equal(hits,0);assert.equal(e.hp,e.maxHp);});
test('transfer invalidates prepared contact without free shot',()=>{const a=setup('gunner','travel'),{s,c,u}=a;step(a,true);assert.equal(c.actionSnapshot(u).phase,'windup');let hits=0;s.bus.on('attack',()=>hits++);u.transferSerial=101;u.atkCd=999;step(a,true);assert.equal(c.actionSnapshot(u).phase,null);assert.equal(hits,0);});
test('continuous attack rate remains close to configured gunner interval',()=>{const a=setup('gunner','travel'),{s,c,u,e}=a;let time=0,contacts=[];s.bus.on('attack',()=>contacts.push(time));for(let i=0;i<600;i++){time+=dt;step(a,true);e.x=515;e.y=500;s.enemies.rebuildGrid();}// Базова швидкість атаки — одна АА раз на 1.5 с для всіх класів (data/class-stats.js).
assert(contacts.length>=3,JSON.stringify(contacts));for(let i=2;i<contacts.length;i++)assert(Math.abs((contacts[i]-contacts[i-1])-1.5)<.04,JSON.stringify(contacts));return{contacts};});
test('mage class skill owns full clip and contact, basic waits',()=>{const a=setup('mage','travel'),{s,c,u}=a;u.skillCd=0;let casts=0,basics=0,frames=new Set;s.bus.on('classSkill',()=>casts++);s.bus.on('attack',()=>basics++);let started=false;for(let i=0;i<120;i++){const old=casts;step(a,true);const p=c.actionSnapshot(u);if(p.type==='skill'&&p.frame!==null){started=true;assert.equal(p.art,'pl_skill_move_');frames.add(p.frame);assert.equal(basics,0);}if(casts>old){assert.equal(p.phase,'recovery');assert.equal(p.frame,7);}if(started&&p.type!=='skill')break;}assert.equal(casts,1);assert.equal(frames.size,9);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
