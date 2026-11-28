'use strict';
// Headless deterministic gameplay parity. No artificial invulnerability or direct kills.
const fs=require('node:fs'),assert=require('node:assert/strict');
function run(path,seed,roster,seconds){
 const {Fn,en}=require(path);const s=new Fn({...en},{width:5000,height:5000,solids:[],spawn:{x:2500,y:2500,heading:0}},seed),q=s.squad,h=q.leader;
 Object.assign(h,{classId:roster[0],id:'leader',atkCd:0,skillCd:1.2});roster.slice(1).forEach(c=>q.addUnit(c));s.mastery.enabled=true;
 const counts={};for(const event of ['enemyDied','split','rejoin','unitDown','unitDied','catalyst','classSkill','abilityUseful','masteryUp'])s.bus.on(event,()=>counts[event]=(counts[event]??0)+1);
 const snapshots=[];let steps=0;
 for(;steps<Math.round(seconds*120)&&!s.gameOver;steps++){
   const t=s.time;const cx=2500,cy=2500,rad=190;const phi=t*.29;
   const tx=cx+Math.cos(phi)*rad,ty=cy+Math.sin(phi)*rad;
   const targetAngle=Math.atan2(ty-h.y,tx-h.x);
   s.setViewport({x:h.x-240,y:h.y-135,width:480,height:270});
   s.update(1/120,{targetAngle,turnAxis:0,brake:Math.floor(t)%17===8,dash:Math.floor(t)%13===5,ability:Math.floor(t)%19===4});
   while(s.mastery.pending){for(const u of s.mastery.pending.units)s.mastery.choose(u,u.mastery?.branch??'a');if(!s.mastery.commit())throw Error('level up blocked');}
   if(steps%3600===0)snapshots.push([s.time,h.x,h.y,h.hp,s.mastery.level,s.mastery.xp,s.enemies.list.length,JSON.stringify(counts)]);
   assert(Number.isFinite(h.x)&&Number.isFinite(h.y)&&Number.isFinite(h.hp));
 }
 return {seconds:s.time,gameOver:s.gameOver,hp:h.hp,alive:q.aliveUnits().length+(!h.dead?1:0),level:s.mastery.level,xp:s.mastery.xp,counts,snapshots,steps,finalPosition:[h.x,h.y],followers:q.aliveUnits().map(u=>({id:u.id,cls:u.classId,x:u.x,y:u.y,hp:u.hp,mode:u.mode}))};
}
const [oldCore,newCore,output,secondsArg='90']=process.argv.slice(2);const seconds=Number(secondsArg);assert(Number.isFinite(seconds)&&seconds>0);const rows=[];
for(const [seed,roster] of [[123,['warrior','knight','mage','priest']],[456,['gunner','knight','archer','bard']]]){const old=run(oldCore,seed,roster,seconds),now=run(newCore,seed,roster,seconds);assert.deepEqual(now,old,'patch altered gameplay');rows.push({seed,roster,pass:true,...now});console.log(JSON.stringify(rows.at(-1)));}
fs.writeFileSync(output,JSON.stringify(rows,null,2)+'\n');
