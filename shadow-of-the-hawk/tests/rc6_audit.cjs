'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {Fn,en,Vt,bt}=require(process.argv[2]);
// Тест рахує точну шкоду: випадковий щит паладина (пасивка, 5%) тут вимкнено — його перевіряє rc3775_passives.
{const p=Object.getPrototypeOf(new Fn({...en},{width:200,height:200,solids:[],spawn:{x:100,y:100,heading:0}},1).passives),inc=p.incoming;p.incoming=function(u,d,x,y){const k=this.of;this.of=c=>c==='knight'?[]:k.call(this,c);try{return inc.call(this,u,d,x,y);}finally{this.of=k;}};}

const rows=[],dt=1/120;
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function sim(solids=[],over={}){const s=new Fn({...en,...over},{width:6000,height:6000,solids,spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;return s;}
const input={targetAngle:0,turnAxis:0,brake:false,dash:false,ability:false};
test('ring removed; paladin F does not detach squad',()=>{const s=sim(),q=s.squad;q.leader.classId='knight';['warrior','mage','priest'].forEach(c=>q.addUnit(c));s.update(dt,{...input,ability:true});assert.equal(q.chain.length,3);assert.equal(q.groups.length,0);assert.equal(q.startRingGroup,undefined);});
test('repeat collection cannot reset damage immunity',()=>{const q=sim().squad,u=q.addUnit('warrior');q.markRejoined([u]);assert.equal(u.hurtGrace,1.1);u.hurtGrace=.1;q.markRejoined([u]);assert.equal(u.hurtGrace,.1);u.hurtGrace=0;assert.equal(q.damageUnit(u,1),true);});
test('catch-up slider changes bounded reserve and preserves default',()=>{const caps=[1,2,4].map(catchUpSpeedMult=>{const q=sim([],{catchUpSpeedMult}).squad;q.prepareFollow(dt);return q.joinCap/q.regularFollowCap;});assert.ok(caps[0]<caps[1]&&caps[1]<caps[2]);assert.equal(caps[1],1.48);return {caps};});
test('warrior slow cannot reach enemy behind a wall',()=>{const s=sim([{kind:'rect',x:515,y:450,w:10,h:100}]);const m=s.enemies.spawn('rat',540,500);s.enemies.rebuildGrid();s.squad.leader.classId='knight';s.warrior.updateAbility(dt,{ability:true});assert.equal(m.slowTime,0);});
test('game over stops subsequent combat and spawn in same step',()=>{const s=sim();let fired=0;s.enemies.update=()=>s.squad.damageLeader(99999);s.combat.update=()=>fired++;s.warrior.update=()=>fired++;s.autoSpawn=true;s.updateSpawner=()=>fired++;s.update(dt,input);assert.ok(s.gameOver);assert.equal(fired,0);});
for(const [type,wall,start,goal] of [
 ['rat',{kind:'rect',x:550,y:470,w:20,h:60},{x:500,y:500},{x:620,y:500}],
 ['wolf',{kind:'rect',x:550,y:460,w:20,h:80},{x:500,y:500},{x:620,y:500}],
 ['rat',{kind:'circle',x:560,y:500,r:25},{x:500,y:500},{x:620,y:500}]
])test(`enemy ${type} detours ${wall.kind}`,()=>{const s=sim([wall]);s.squad.leader.x=goal.x;s.squad.leader.y=goal.y;s.squad.godMode=true;const m=s.enemies.spawn(type,start.x,start.y);let closest=Infinity,wallHits=0;for(let i=0;i<120*14;i++){s.enemies.update(dt);closest=Math.min(closest,Math.hypot(m.x-goal.x,m.y-goal.y));if(Vt([wall],m.x,m.y,bt[type].radius))wallHits++;if(closest<17)break;}assert.ok(closest<17,`closest ${closest}, pos ${m.x},${m.y}`);assert.equal(wallHits,0);return {closest,wallHits};});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
