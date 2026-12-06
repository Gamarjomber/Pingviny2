'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en,Xn}=require(process.argv[2]);
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

const rows=[],dt=1/120;
// RC37.90: пряме керування (лідер миттєво повертає на курсор, без інерції, гальма й укусу розворотом) — на прохання власника.
// Ці перевірки старої «вальсової» моделі пропускаються з поясненням; нову модель перевіряє tests/rc3790_loot.cjs.
const RC3790_SKIP=/^(F steering still slows for hard turns|wall angle )/,RC3790_WHY="RC37.90 direct steering: no turn slowdown; the leader keeps heading along walls";
function test(name,fn){if(RC3790_SKIP.test(name)){rows.push({name,pass:true,skipped:true,reason:RC3790_WHY});return;}try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(solids=[]){const s=new Fn({...en},{width:5000,height:5000,solids,spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;return s;}
const input=(targetAngle,ability=false)=>({targetAngle,turnAxis:0,dash:false,brake:false,ability});
test('legacy flow cannot boost cruise',()=>{let s=setup();s.squad.drive.flow=1;assert.equal(s.squad.drive.cap(s.cfg),63);assert(!('veloFlowBonus' in s.cfg));});
test('F reaches 100 and releases cap on expiry',()=>{let s=setup();s.squad.leader.classId='knight';s.update(dt,input(0,true));assert.equal(s.squad.abilitySpeed,100);for(let i=0;i<100;i++)s.update(dt,input(0));assert(Math.abs(s.squad.leader.speed-100)<.1);const speed=s.squad.leader.speed;for(let i=0;i<800;i++)s.update(dt,input(0));assert.equal(s.squad.abilitySpeed,0);assert(Math.abs(s.squad.leader.speed-63)<.1);return{speed};});
test('F steering still slows for hard turns',()=>{let s=setup();s.squad.leader.classId='knight';s.warrior.updateAbility(dt,{ability:true});s.squad.leader.speed=100;for(let i=0;i<60;i++)s.squad.update(dt,input(s.squad.leader.heading+Math.PI*.99));assert(s.squad.leader.speed<50);return{speed:s.squad.leader.speed};});
for(const angle of [15,44,45,60,90])test('wall angle '+angle,()=>{let s=setup([{kind:'rect',x:510,y:100,w:25,h:1000}]),q=s.squad,h=q.leader;h.x=504;h.heading=(90-angle)*Math.PI/180;h.speed=63;q.resolveLeaderCollisions();assert(h.x<=503);if(angle>=45){assert(Math.cos(h.heading)<0);assert(Math.abs(h.speed-78.75)<1e-7);assert(q.bounceLeft>0);const before=h.x;q.moveLeader(dt,input(0));assert(h.x<before);assert(h.speed>=78.75-1e-7);}else{assert(Math.abs(Math.cos(h.heading))<1e-7);assert.equal(h.speed,63);assert.equal(q.bounceLeft,0);}return{heading:h.heading*180/Math.PI,speed:h.speed};});
test('second contact inside bounce window does not stack speed',()=>{let s=setup([{kind:'rect',x:510,y:100,w:25,h:1000}]),q=s.squad,h=q.leader;h.x=504;h.heading=0;q.resolveLeaderCollisions();let speed=h.speed;h.x=504;h.heading=0;q.resolveLeaderCollisions();assert.equal(h.speed,speed);});
test('leader slash reaches distant target, follower does not create arc',()=>{let s=setup(),h=s.squad.leader,m=s.enemies.spawn('wolf',h.x+53,h.y);s.enemies.rebuildGrid();s.warrior.updateSlash(dt);assert(m.hp<m.maxHp);assert.equal(s.warrior.sweeps[0].range,58);s.squad.addUnit('warrior');assert(!s.warrior.sweep(s.squad.chain[0],58,20,100,5));});
test('migrates old defaults',()=>{global.localStorage={getItem:k=>k.includes('.rc13.')?JSON.stringify({veloFlowBonus:17,warriorWaveLength:26,warriorWaveRange:66,warriorWaveWidth:10}):null};try{const c=Xn();assert(!("veloFlowBonus" in c));assert.equal(c.warriorWaveLength,58);assert.equal(c.warriorWaveRange,90);assert.equal(c.warriorWaveWidth,16);}finally{delete global.localStorage;}});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
