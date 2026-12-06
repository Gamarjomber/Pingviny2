'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en,Vt}=require(process.argv[2]);
const rows=[],dt=1/120;
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(solids=[]){const q=new Fn({...en,naturalMode:1},{width:5000,height:5000,solids,spawn:{x:500,y:500,heading:0}},123).squad;['knight','mage','rogue','priest','bard','archer'].forEach(c=>q.addUnit(c));assert(q.splitAt(1,true));for(const g of q.groups)g.pendingJoin=true;q.checkRejoin(false);assert.equal(q.chain.length,6);assert.equal(q.groups.length,0);return q;}
function surround(q){const r=q.cfg.leaderRadius+q.cfg.unitRadius;q.chain.forEach((u,i)=>{u.x=500+r*Math.cos(i*Math.PI/3);u.y=500+r*Math.sin(i*Math.PI/3);});q.biteCooldownLeft=.6;q.biteNeedsExit=true;}
function step(q,i,dx=.5,dy=0){const old={x:q.leader.x,y:q.leader.y};q.headBlockedTime=i*dt;q.leader.x+=dx;q.leader.y+=dy;q.resolveCatHead(old);const d=Math.hypot(q.leader.x-old.x,q.leader.y-old.y);assert(d<=Math.hypot(dx,dy)+1e-7);return d;}
test('collected squad can enclose head; open-arena escape remains bounded',()=>{const q=setup();surround(q);for(let i=0;i<60;i++)step(q,i);assert(q.leader.x>510,`head remained at ${q.leader.x}`);assert.equal(q.chain.length,6);assert.equal(q.groups.length,0);assert.equal(q.biteCooldownLeft,.6);return{x:q.leader.x,y:q.leader.y};});
test('normal contacts keep tangential movement without pass',()=>{const q=setup();q.chain.slice(1).forEach((u,i)=>{u.x=400-i*20;u.y=500;});q.chain[0].x=513;q.chain[0].y=500;step(q,60);assert(!q.chain.some(u=>u.headPass));assert(Math.hypot(q.leader.x-513,q.leader.y-500)>=13-.002);});
test('escape never crosses solid wall',()=>{const q=setup();surround(q);q.world.solids.push({kind:'rect',x:507,y:450,w:20,h:100});for(let i=0;i<60;i++){step(q,i);assert(!Vt(q.world.solids,q.leader.x,q.leader.y,q.cfg.leaderRadius));}assert(q.leader.x<=500+1e-7);});
test('contact pass expires after leaving body',()=>{const q=setup();surround(q);for(let i=0;i<160;i++)step(q,i);assert(q.leader.x>540);assert(!q.chain.some(u=>u.headPass));});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
