'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en,Vt}=require(process.argv[2]);
const rows=[],classes=['warrior','swordsman','rogue','archer','mage','priest','gunner','bard','knight'];
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(n,natural){const s=new Fn({...en,naturalMode:natural,unitSpacing:20.5},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;classes.slice(0,n).forEach(c=>s.squad.addUnit(c));return s;}
for(const natural of [0,1]) for(const n of [3,5,9]) test(`atomic boundary collection with obstructed tail ${n}/${natural}`,()=>{
 const q=setup(n,natural).squad,ids=q.chain.map(u=>u.id);assert(q.splitAt(1));const g=q.groups[0],size=g.units.length;
 g.cx=q.leader.x;g.cy=q.leader.y+q.groupRadius(g)+q.cfg.leaderRadius-.1;g.units.forEach(u=>{u.x=g.cx+g.slots[u.slot].x;u.y=g.cy+g.slots[u.slot].y;});g.age=2;g.leftContact=true;q.prevHead={x:q.leader.x,y:q.leader.y-2};
 const full=q.joinSlots(g);assert.equal(full.length,size);const p=full[1];q.world.solids.push({kind:'rect',x:p.x-1,y:p.y-1,w:2,h:2});
 assert.equal(q.joinSlots(g).length,1);const before=g.units.map(u=>[u.id,u.x,u.y,u.hp,u.hurtGrace]);let events=[];q.bus.on('rejoin',e=>events.push(e));
 q.checkRejoin();assert(g.pendingJoin);assert.equal(q.chain.length,1);assert.deepEqual(g.units.map(u=>[u.id,u.x,u.y,u.hp,u.hurtGrace]),before);assert.equal(events.length,0);assert.equal(q.transferEffects.filter(f=>f.kind==='rejoin').length,0);
 const time=g.timeLeft;for(let i=0;i<120;i++){q.updateGroups(1/120);q.checkRejoin();}assert.equal(g.timeLeft,time);assert.equal(q.chain.length,1);assert.equal(g.units.length,size);
 q.world.solids.pop();q.checkRejoin();assert.equal(q.groups.length,0);assert.deepEqual(q.chain.map(u=>u.id),ids);assert.equal(events.length,1);assert.equal(events[0].count,size);assert.equal(events[0].remaining,0);const effects=q.transferEffects.filter(f=>f.kind==='rejoin');assert.equal(effects.length,size);assert(effects.every(f=>f.age===0));assert(q.chain.every(u=>!u.unsettled&&!Vt(q.world.solids,u.x,u.y,q.cfg.unitRadius)));return{blockedSlots:1,transferred:size,events:events.length};
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
