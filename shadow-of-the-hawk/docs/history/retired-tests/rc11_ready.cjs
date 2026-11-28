'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
const rows=[],classes=['warrior','swordsman','rogue','archer','mage','priest','gunner','bard','knight'];
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(n,natural){const s=new Fn({...en,naturalMode:natural,unitSpacing:20.5},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;classes.slice(0,n).forEach(c=>s.squad.addUnit(c));return s.squad;}
for(const natural of [0,1])for(const n of [2,5,9])test(`normal throw +60, compact unchanged ${n}/${natural}`,()=>{
 const q=setup(n,natural),c=setup(n,natural),old=setup(n,natural);old.cfg.splitThrowDistance=30;
 assert.equal(q.cfg.splitThrowDistance,60);assert(q.splitAt(1));assert(c.splitAt(1,true));assert(old.splitAt(1));
 const d=a=>Math.hypot(a.groups[0].cx-a.leader.x,a.groups[0].cy-a.leader.y);
 assert(d(q)>=d(c)+59.99);assert(d(q)>=d(old)+29.99);const g=q.groups[0];assert(g.leftContact);assert(g.age===0);assert(q.chain.every(u=>Math.hypot(u.x-g.cx,u.y-g.cy)>g.radius+q.cfg.unitRadius));
 q.checkRejoin();assert.equal(q.groups.length,1);return{normal:d(q),compact:d(c),previous:d(old)};
});
for(const compact of [false,true])for(const n of [2,5,9])test(`age-zero boundary pickup, all members ${n}/${compact}`,()=>{
 const q=setup(n,1),ids=q.chain.map(u=>u.id);assert(q.splitAt(1,compact));const g=q.groups[0],r=q.groupRadius(g)+q.cfg.leaderRadius;
 assert(g.leftContact);q.checkRejoin();assert.equal(q.groups.length,1);
 g.cx=q.leader.x;g.cy=q.leader.y+r-.1;g.units.forEach(u=>{u.x=g.cx+g.slots[u.slot].x;u.y=g.cy+g.slots[u.slot].y;});q.prevHead={x:q.leader.x,y:q.leader.y-2};
 assert.equal(g.age,0);q.checkRejoin();assert.equal(q.groups.length,0);assert.deepEqual(q.chain.map(u=>u.id),ids);assert.equal(q.transferEffects.filter(f=>f.kind==='rejoin'&&f.age===0).length,n-1);return{age:g.age,transferred:n-1};
});
test('no pickup when a fresh circle is held overlapped without entry',()=>{const q=setup(4,1);assert(q.splitAt(1));const g=q.groups[0];g.cx=q.leader.x;g.cy=q.leader.y;q.prevHead={x:q.leader.x,y:q.leader.y};q.checkRejoin();assert.equal(q.groups.length,1);assert(!g.pendingJoin);assert(!g.leftContact);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
